// ./engines/medical-validity-calculator.js (1712_R294) - Medical Certificate Validity Engine & CAAM End-Of-Month Rule
/**
 * Medical Certificate Validity & Interruption Engine (v2)
 * Grounded in MCAR / CAAM Regulations and OM-A Policies
 *
 * Supports:
 * - Standard Examination Mode (examDate + dob + optional currentExpiryDate)
 * - Window-Check Mode (currentExpiryDate + dob without examDate)
 * - Initial Issue Guard (hasPriorExpiry flag)
 *
 * Excludes:
 * - Operational Status & Duty Clearance Results (evaluateOperationalStatus)
 */

class MedicalValidityEngine {
  static parseLocalDate(input) {
    if (input instanceof Date) {
      if (isNaN(input.getTime())) return new Date(NaN);
      return new Date(input.getFullYear(), input.getMonth(), input.getDate());
    }
    if (typeof input === 'string') {
      const trimmed = input.trim();
      const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
      if (isoMatch) {
        return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
      }
      const parsed = new Date(trimmed);
      if (isNaN(parsed.getTime())) return new Date(NaN);
      return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    }
    return new Date(NaN);
  }

  static formatLocalISO(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  static getTodayLocal() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  /**
   * Calculates the medical certificate validity, new expiry date, or 45-day renewal window.
   *
   * @param {Object} params
   * @param {string|Date} params.dob - Pilot Date of Birth (YYYY-MM-DD or Date)
   * @param {string|Date|null} [params.examDate=null] - Date of medical examination (optional if currentExpiryDate is provided)
   * @param {string|Date|null} [params.currentExpiryDate=null] - Current medical expiry date (if renewing or checking window)
   * @returns {Object} Calculation results including age, validity months, expiry date, DAME earliest date, and window status.
   */
  static calculateValidity({ dob = null, examDate = null, currentExpiryDate = null }) {
    const hasDob = Boolean(dob && String(dob).trim());
    const dobDate = hasDob ? this.parseLocalDate(dob) : null;
    if (hasDob && isNaN(dobDate.getTime())) {
      throw new Error("Invalid date provided for DOB.");
    }

    const hasExamDate = Boolean(examDate && String(examDate).trim());
    const hasPriorExpiry = Boolean(currentExpiryDate && String(currentExpiryDate).trim());

    if (!hasExamDate && !hasPriorExpiry) {
      throw new Error("Either Examination Date or Current Expiry Date must be provided.");
    }

    const currentExpiry = hasPriorExpiry ? this.parseLocalDate(currentExpiryDate) : null;
    if (hasPriorExpiry && isNaN(currentExpiry.getTime())) {
      throw new Error("Invalid date provided for Current Expiry Date.");
    }

    // Window-Check Mode: only Current Expiry Date provided (no Examination Date)
    if (!hasExamDate && hasPriorExpiry) {
      const today = this.getTodayLocal();
      // Snap Current Expiry Date to End of Month per CAAM CAD 1 PEL 1.2.5.2 Note 2
      const eomCurrentExpiry = new Date(
        currentExpiry.getFullYear(),
        currentExpiry.getMonth() + 1,
        0
      );
      const currentExpiryStr = this.formatLocalISO(eomCurrentExpiry);

      const age = hasDob ? this.calculateAge(dobDate, today) : null;

      if (age !== null && age >= 65) {
        return {
          isWindowCheckOnly: true,
          hasPriorExpiry: true,
          age,
          isEligible: false,
          reason: "Commercial Air Transport pilot privileges cease at Age 65.",
          validityMonths: 0,
          examDate: null,
          currentExpiryDate: currentExpiryStr,
          newExpiryDate: null,
          dameEarliestDate: null,
          restrictions: ["Ceased - Age 65+"]
        };
      }

      const validityMonths = age === null ? null : ((age >= 60) ? 6 : 12);
      const windowStart = new Date(
        eomCurrentExpiry.getFullYear(),
        eomCurrentExpiry.getMonth(),
        eomCurrentExpiry.getDate() - 45
      );
      const dameEarliestStr = this.formatLocalISO(windowStart);

      const daysUntilExpiry = Math.round((eomCurrentExpiry.getTime() - today.getTime()) / 86400000);
      let windowStatus = 'too_soon';
      if (daysUntilExpiry < 0) {
        windowStatus = 'expired';
      } else if (daysUntilExpiry <= 45) {
        windowStatus = 'open';
      }
      const daysUntilWindowOpens = daysUntilExpiry > 45 ? daysUntilExpiry - 45 : 0;

      const notes = [];
      if (!hasDob) {
        notes.push("DOB not provided; age-based validity and OML crew limitations are shown as N/A.");
      }

      return {
        isWindowCheckOnly: true,
        hasPriorExpiry: true,
        age,
        isEligible: true,
        validityMonths,
        anniversaryPreserved: windowStatus === 'open',
        examDate: null,
        currentExpiryDate: currentExpiryStr,
        newExpiryDate: currentExpiryStr,
        dameEarliestDate: dameEarliestStr,
        windowStatus,
        daysUntilExpiry,
        daysUntilWindowOpens,
        restrictions: (age !== null && age >= 60) ? ["Multi-pilot crew operations only (Single-pilot prohibited)"] : [],
        notes
      };
    }

    // Standard Examination Mode
    const exam = this.parseLocalDate(examDate);
    if (isNaN(exam.getTime())) {
      throw new Error("Invalid date provided for Examination Date.");
    }

    if (!hasDob) {
      return {
        isWindowCheckOnly: false,
        hasPriorExpiry,
        missingDob: true,
        age: null,
        isEligible: true,
        validityMonths: null,
        anniversaryPreserved: false,
        examDate: this.formatLocalISO(exam),
        currentExpiryDate: hasPriorExpiry ? this.formatLocalISO(currentExpiry) : null,
        newExpiryDate: null,
        dameEarliestDate: null,
        restrictions: [],
        notes: ["Date of Birth is required to determine age-based medical validity (12 vs. 6 months) and new expiry date."]
      };
    }

    // 1. Calculate Age at time of examination
    const age = this.calculateAge(dobDate, exam);

    // Hard Age Ceiling Check
    if (age >= 65) {
      return {
        isWindowCheckOnly: false,
        hasPriorExpiry,
        age,
        isEligible: false,
        reason: "Commercial Air Transport pilot privileges cease at Age 65.",
        validityMonths: 0,
        examDate: this.formatLocalISO(exam),
        currentExpiryDate: hasPriorExpiry ? this.formatLocalISO(currentExpiry) : null,
        newExpiryDate: null,
        dameEarliestDate: null,
        restrictions: ["Ceased - Age 65+"]
      };
    }

    // 2. Determine Validity Duration (12 months < Age 60; 6 months >= Age 60)
    const validityMonths = (age >= 60) ? 6 : 12;
    let baseDate = new Date(exam);
    let anniversaryPreserved = false;

    // 3. Apply 45-Day Window Rule if existing expiry date is provided
    if (hasPriorExpiry && currentExpiry) {
      const diffDays = Math.round((currentExpiry.getTime() - exam.getTime()) / 86400000);
      // If exam is conducted within 45 days prior to current expiry
      if (diffDays >= 0 && diffDays <= 45) {
        baseDate = new Date(currentExpiry);
        anniversaryPreserved = true;
      }
    }

    // 4. Calculate New Expiry Date (Forced to End of Month per CAAM CAD 1 PEL 1.2.5.2)
    const targetYear = baseDate.getFullYear();
    const targetMonth = baseDate.getMonth() + validityMonths;
    const newExpiryDate = new Date(targetYear, targetMonth + 1, 0);
    const newExpiryStr = this.formatLocalISO(newExpiryDate);

    // Calculate DAME Earliest Date (45 days prior to newExpiryDate)
    const dameEarliestDate = new Date(
      newExpiryDate.getFullYear(),
      newExpiryDate.getMonth(),
      newExpiryDate.getDate() - 45
    );
    const dameEarliestStr = this.formatLocalISO(dameEarliestDate);

    return {
      isWindowCheckOnly: false,
      hasPriorExpiry,
      age,
      isEligible: true,
      validityMonths,
      anniversaryPreserved,
      examDate: this.formatLocalISO(exam),
      currentExpiryDate: hasPriorExpiry ? this.formatLocalISO(currentExpiry) : null,
      newExpiryDate: newExpiryStr,
      dameEarliestDate: dameEarliestStr,
      restrictions: age >= 60 ? ["Multi-pilot crew operations only (Single-pilot prohibited)"] : []
    };
  }

  /**
   * Assesses medical interruption, anaesthetics, and accident grounding buffers.
   *
   * @param {Object} params
   * @param {number} [params.absenceDays=0] - Continuous medical leave / illness duration in days
   * @param {string} [params.anaestheticType='none'] - 'none', 'local', or 'general_spinal'
   * @param {boolean} [params.hadAccident=false] - Whether pilot was involved in an accident/incident
   * @returns {Object} Clearance requirements and minimum grounding hours.
   */
  static evaluateInterruptionClearance({ absenceDays = 0, anaestheticType = 'none', hadAccident = false }) {
    const requirements = [];
    let minimumGroundingHours = 0;
    let RequiresDFOClearance = false;

    if (absenceDays > 45) {
      RequiresDFOClearance = true;
      requirements.push("Operational Check Flight and formal clearance from Director of Flight Operations (DFO) required due to absence > 45 days.");
    }

    if (anaestheticType === 'local') {
      minimumGroundingHours = Math.max(minimumGroundingHours, 12);
      requirements.push("Mandatory 12-hour grounding buffer post-local anaesthetic.");
    } else if (anaestheticType === 'general_spinal') {
      minimumGroundingHours = Math.max(minimumGroundingHours, 48);
      requirements.push("Mandatory 48-hour grounding buffer post-general/spinal anaesthetic.");
    }

    if (hadAccident) {
      requirements.push("Mandatory medical examination required following aircraft accident/incident.");
    }

    return {
      clearedForLineDuty: requirements.length === 0,
      RequiresDFOClearance,
      minimumGroundingHours,
      requirements
    };
  }

  /**
   * Helper function to calculate exact age in years
   */
  static calculateAge(birthDate, referenceDate) {
    let age = referenceDate.getFullYear() - birthDate.getFullYear();
    const monthDiff = referenceDate.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  }
}

// ES Module exports
export { MedicalValidityEngine };

export function calculateMedicalValidity(params) {
  return MedicalValidityEngine.calculateValidity(params);
}

// CommonJS module export compatibility
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MedicalValidityEngine;
}
