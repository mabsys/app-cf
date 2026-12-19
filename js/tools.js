// ./js/tools.js (1912_R450) - CertiFly Tools Module, Calculation Engines & Modular EFB Modal Integration
// Developed by: Capt. Mohd Sallehuddin Zaidy
// CertiFly PWA - Flight Crew Compliance & Validity Calculator Suite

import { showAlertModal, showToast } from './notifications.js';

import * as StandbyEngineModule from './engines/standby-fdp-calculator.js';
import * as MaxFdpEngineModule from './engines/max-fdp-calculator.js';
import * as PreFlightRestEngineModule from './engines/pre-flight-rest-calculator.js';
import * as CumulativeEngineModule from './engines/cumulative-hours-calculator.js';
import * as MedicalEngineModule from './engines/medical-validity-calculator.js';
import * as RecurrentEngineModule from './engines/recurrent-training-calculator.js';
import * as LandingRecencyEngineModule from './engines/landing-recency-calculator.js';
import * as PPCEngineModule from './engines/ppc-validity-calculator.js';

// Modular EFB Components Imports
import {
  openEfbDatePicker,
  closeEfbDatePicker,
  renderEfbCalendarGrid,
  changeEfbMonth,
  setEfbDatePreset,
  selectEfbDate,
  openEfbYearSelectModal
} from './modals/datePickerModal.js';

import {
  openEfbTimePicker,
  closeEfbTimePicker,
  stepEfbTimeHour,
  stepEfbTimeMin,
  setEfbTimePreset,
  confirmEfbTimePicker
} from './modals/timePickerModal.js';

import {
  openEfbSelectModal,
  closeEfbSelectModal,
  selectEfbOption
} from './modals/selectOptionModal.js';

import {
  openEfbNumberPicker,
  closeEfbNumberPicker,
  stepEfbNumberVal,
  confirmEfbNumberPicker
} from './modals/numberPickerModal.js';

import {
  openMaxFdpModifiersModal,
  closeMaxFdpModifiersModal,
  toggleModifierAccordion,
  updateModifierInlineSelectionUI,
  selectModifierInlineOption,
  confirmMaxFdpModifiers
} from './modals/maxFdpModifiersModal.js';

import {
  openRecurrentCourseModal,
  closeRecurrentCourseModal,
  selectRecurrentCourse
} from './modals/recurrentCourseModal.js';

// Re-export EFB Modal Functions for Module Consumers
export {
  openEfbDatePicker,
  closeEfbDatePicker,
  renderEfbCalendarGrid,
  changeEfbMonth,
  setEfbDatePreset,
  selectEfbDate,
  openEfbYearSelectModal,
  openEfbTimePicker,
  closeEfbTimePicker,
  stepEfbTimeHour,
  stepEfbTimeMin,
  setEfbTimePreset,
  confirmEfbTimePicker,
  openEfbSelectModal,
  closeEfbSelectModal,
  selectEfbOption,
  openEfbNumberPicker,
  closeEfbNumberPicker,
  stepEfbNumberVal,
  confirmEfbNumberPicker,
  openMaxFdpModifiersModal,
  closeMaxFdpModifiersModal,
  toggleModifierAccordion,
  updateModifierInlineSelectionUI,
  selectModifierInlineOption,
  confirmMaxFdpModifiers,
  openRecurrentCourseModal,
  closeRecurrentCourseModal,
  selectRecurrentCourse
};

// ==================================================================
// TOOLS MODULE STATE
// ==================================================================
let toolsState = {
  activeCategory: 'qualifications', // 'qualifications' (Date) | 'dutyrest' (Time)
  activeToolId: 'tool-card-medical',
  recurrentCourseKey: 'LINE_CHECK',
  recurrentCourseName: 'Line Check (LC)',
  recurrentCourseCat: 'Annual (12 Calendar Months)',
  sectorCount: 2,
  maxfdpLongestSector: 0,
  maxfdpSplitDutyRestHours: 0,
  maxfdpInflightRestHours: 0,
  maxfdpCrewCount: 2,
  maxfdpPrecedingRest: 'UP_TO_18_OR_OVER_30'
};

// ==================================================================
// HELPER: DATE FORMATTER
// ==================================================================
export function formatDateDDMMMYYYY(dateInput) {
  if (!dateInput) return '--';
  let d;
  if (typeof dateInput === 'string') {
    if (dateInput.includes('T')) {
      d = new Date(dateInput);
    } else if (dateInput.includes('-')) {
      const parts = dateInput.split('-');
      if (parts.length === 3) {
        d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      } else {
        d = new Date(dateInput);
      }
    } else {
      d = new Date(dateInput);
    }
  } else if (dateInput instanceof Date) {
    d = dateInput;
  } else {
    d = new Date(dateInput);
  }

  if (isNaN(d.getTime())) return String(dateInput).toUpperCase();

  const day = String(d.getDate()).padStart(2, '0');
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

// ==================================================================
let efbDatePickerState = {
  targetInputId: null,
  currentYear: 2026,
  currentMonth: 9, // 0-indexed (Oct)
  selectedDate: null
};








// ==================================================================
let efbTimePickerState = {
  targetInputId: null,
  hh: 8,
  mm: 0
};



function updateEfbTimeDisplay() {
  const hhEl = document.getElementById('efb-time-val-hh');
  const mmEl = document.getElementById('efb-time-val-mm');
  if (hhEl) hhEl.innerText = String(efbTimePickerState.hh).padStart(2, '0');
  if (mmEl) mmEl.innerText = String(efbTimePickerState.mm).padStart(2, '0');
}





// ==================================================================
let efbSelectModalState = {
  targetInputId: null,
  options: []
};




// ==================================================================
let efbNumberPickerState = {
  targetInputId: null,
  val: 1,
  minVal: 0,
  maxVal: 99
};





// ==================================================================
// 3D CARD FLIP HANDLERS & CALCULATION EXECUTION
// ==================================================================
export function executeAndFlipCard(toolType) {
  const normKeyMap = {
    'medical': 'medical',
    'ppc': 'ppc',
    'recurrent': 'recurrent',
    'recency': 'recency',
    'standby': 'standby',
    'maxfdp': 'max-fdp',
    'max-fdp': 'max-fdp',
    'preflight': 'pre-flight-rest',
    'pre-flight-rest': 'pre-flight-rest',
    'cumulative': 'cumulative'
  };

  const normType = normKeyMap[toolType] || toolType;

  // Validate required inputs before flipping
  if (normType === 'medical') {
    const examVal = document.getElementById('input-med-exam-date')?.value?.trim();
    const expVal = document.getElementById('input-med-current-expiry')?.value?.trim();
    if (!examVal && !expVal) {
      openEfbDatePicker('input-med-exam-date', 'MEDICAL EXAM DATE');
      return;
    }
    if (examVal) {
      let dobVal = document.getElementById('input-med-dob')?.value?.trim() || '';
      if (!dobVal) {
        try {
          const pData = localStorage.getItem('certifly_profile_data');
          if (pData) {
            const parsed = JSON.parse(pData);
            dobVal = String(parsed?.dob || parsed?.cachedCaamResults?.dob || parsed?.cachedCaamResults?.dateOfBirth || '').trim();
          }
        } catch (e) {}
      }
      if (!dobVal) {
        openEfbDatePicker('input-med-dob', 'DATE OF BIRTH');
        return;
      }
    }
  } else if (normType === 'ppc') {
    const cVal = document.getElementById('input-ppc-conduct-date')?.value;
    if (!cVal) {
      openEfbDatePicker('input-ppc-conduct-date', 'PPC / LPC CONDUCT DATE');
      return;
    }
  } else if (normType === 'recurrent') {
    const val = document.getElementById('input-recurrent-conduct-date')?.value;
    if (!val) {
      openEfbDatePicker('input-recurrent-conduct-date', 'COURSE CONDUCT DATE');
      return;
    }
  } else if (normType === 'recency') {
    const fVal = document.getElementById('input-recency-flight-date')?.value;
    if (!fVal) {
      openEfbDatePicker('input-recency-flight-date', 'PROPOSED FLIGHT DATE');
      return;
    }
    const l1 = document.getElementById('input-recency-l1-date')?.value;
    if (!l1) { openEfbDatePicker('input-recency-l1-date', 'LANDING #1 DATE'); return; }
  }

  // 1. Gather inputs and execute calculation engine
  const rawResult = runToolCalculation(toolType);

  // 2. Normalize output format
  const normalized = normalizeOutput(toolType, rawResult);

  // 3. Render into output card back face
  renderToolsOutputCardForTool(toolType, normalized);

  // 4. Flip card 180deg
  const innerIdMap = {
    'medical': 'card-3d-inner-medical',
    'ppc': 'card-3d-inner-ppc',
    'recurrent': 'card-3d-inner-recurrent',
    'recency': 'card-3d-inner-recency',
    'standby': 'card-3d-inner-standby',
    'maxfdp': 'card-3d-inner-max-fdp',
    'max-fdp': 'card-3d-inner-max-fdp',
    'preflight': 'card-3d-inner-pre-flight-rest',
    'pre-flight-rest': 'card-3d-inner-pre-flight-rest',
    'cumulative': 'card-3d-inner-cumulative'
  };

  const innerId = innerIdMap[toolType] || `card-3d-inner-${suffix}`;
  const innerEl = document.getElementById(innerId);
  if (innerEl) {
    innerEl.classList.add('is-flipped');
  }
}

export function flipCardBackToInput(toolType) {
  const innerIdMap = {
    'medical': 'card-3d-inner-medical',
    'ppc': 'card-3d-inner-ppc',
    'recurrent': 'card-3d-inner-recurrent',
    'recency': 'card-3d-inner-recency',
    'standby': 'card-3d-inner-standby',
    'maxfdp': 'card-3d-inner-max-fdp',
    'max-fdp': 'card-3d-inner-max-fdp',
    'preflight': 'card-3d-inner-pre-flight-rest',
    'pre-flight-rest': 'card-3d-inner-pre-flight-rest',
    'cumulative': 'card-3d-inner-cumulative'
  };

  const innerId = innerIdMap[toolType] || `card-3d-inner-${toolType}`;
  const innerEl = document.getElementById(innerId);
  if (innerEl) {
    innerEl.classList.remove('is-flipped');
  }
}

// ==================================================================
// CALCULATION ENGINES ORCHESTRATOR
// ==================================================================
export function runToolCalculation(toolType, inputData = {}) {
  let result = null;
  const normType = (toolType === 'maxfdp') ? 'max-fdp' : ((toolType === 'preflight') ? 'pre-flight-rest' : toolType);

  try {
    switch (normType) {
      case 'medical': {
        const parseMedLocal = (val) => {
          if (val instanceof Date) {
            return isNaN(val.getTime()) ? new Date(NaN) : new Date(val.getFullYear(), val.getMonth(), val.getDate());
          }
          if (typeof val === 'string') {
            const trimmed = val.trim();
            const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
            if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
            const d = new Date(trimmed);
            return isNaN(d.getTime()) ? new Date(NaN) : new Date(d.getFullYear(), d.getMonth(), d.getDate());
          }
          return new Date(NaN);
        };
        const formatMedLocalISO = (d) => {
          const yy = d.getFullYear();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          return `${yy}-${mm}-${dd}`;
        };

        const rawExamInput = (inputData.examDate !== undefined ? inputData.examDate : document.getElementById('input-med-exam-date')?.value) || '';
        const rawExpInput = (inputData.currentExpiryDate !== undefined ? inputData.currentExpiryDate : document.getElementById('input-med-current-expiry')?.value) || '';
        const currentExpiryDate = String(rawExpInput).trim() || null;
        let examDate = String(rawExamInput).trim() || null;
        if (!examDate && !currentExpiryDate) {
          examDate = formatMedLocalISO(new Date());
        }

        let dobStr = inputData.dob || document.getElementById('input-med-dob')?.value || null;

        // Check stored profile DOB if not provided; otherwise leave null (defaults to N/A)
        if (!dobStr || isNaN(parseMedLocal(dobStr).getTime())) {
          dobStr = null;
          try {
            const pData = localStorage.getItem('certifly_profile_data');
            if (pData) {
              const parsed = JSON.parse(pData);
              const cachedDob = parsed?.dob || parsed?.cachedCaamResults?.dob || parsed?.cachedCaamResults?.dateOfBirth;
              if (cachedDob && !isNaN(parseMedLocal(cachedDob).getTime())) {
                dobStr = cachedDob;
              }
            }
          } catch (e) {}
        }

        const calcParams = { dob: dobStr, examDate, currentExpiryDate };

        if (typeof MedicalEngineModule !== 'undefined') {
          if (typeof MedicalEngineModule.calculateValidity === 'function') {
            result = MedicalEngineModule.calculateValidity(calcParams);
          } else if (MedicalEngineModule.MedicalValidityEngine && typeof MedicalEngineModule.MedicalValidityEngine.calculateValidity === 'function') {
            result = MedicalEngineModule.MedicalValidityEngine.calculateValidity(calcParams);
          } else if (MedicalEngineModule.default && typeof MedicalEngineModule.default.calculateValidity === 'function') {
            result = MedicalEngineModule.default.calculateValidity(calcParams);
          } else if (typeof MedicalEngineModule.calculateMedicalValidity === 'function') {
            try {
              result = MedicalEngineModule.calculateMedicalValidity(calcParams);
            } catch (e) {
              if (examDate) result = MedicalEngineModule.calculateMedicalValidity(examDate, dobStr);
            }
          }
        }

        if (!result && typeof MedicalValidityEngine !== 'undefined' && typeof MedicalValidityEngine.calculateValidity === 'function') {
          result = MedicalValidityEngine.calculateValidity(calcParams);
        }

        // Full fallback calculation if engine method not resolved
        if (!result) {
          const hasDob = Boolean(dobStr && !isNaN(parseMedLocal(dobStr).getTime()));
          const dobDate = hasDob ? parseMedLocal(dobStr) : null;
          const now = new Date();
          const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          const hasPriorExpiry = Boolean(currentExpiryDate);

          if (!examDate && hasPriorExpiry) {
            const rawExpiry = parseMedLocal(currentExpiryDate);
            const eomCurrentExpiry = new Date(rawExpiry.getFullYear(), rawExpiry.getMonth() + 1, 0);
            const eomExpiryStr = formatMedLocalISO(eomCurrentExpiry);

            let age = null;
            if (hasDob) {
              age = todayLocal.getFullYear() - dobDate.getFullYear();
              const mDiff = todayLocal.getMonth() - dobDate.getMonth();
              if (mDiff < 0 || (mDiff === 0 && todayLocal.getDate() < dobDate.getDate())) age--;
            }

            if (age !== null && age >= 65) {
              result = {
                isWindowCheckOnly: true,
                hasPriorExpiry: true,
                age,
                isEligible: false,
                reason: 'Commercial Air Transport pilot privileges cease at Age 65.',
                validityMonths: 0,
                examDate: null,
                currentExpiryDate: eomExpiryStr,
                newExpiryDate: null,
                dameEarliestDate: null,
                restrictions: ['Ceased - Age 65+']
              };
            } else {
              const validityMonths = age === null ? null : (age >= 60 ? 6 : 12);
              const dameEarliest = new Date(eomCurrentExpiry.getFullYear(), eomCurrentExpiry.getMonth(), eomCurrentExpiry.getDate() - 45);
              const daysUntilExpiry = Math.round((eomCurrentExpiry.getTime() - todayLocal.getTime()) / 86400000);
              let windowStatus = 'too_soon';
              if (daysUntilExpiry < 0) windowStatus = 'expired';
              else if (daysUntilExpiry <= 45) windowStatus = 'open';
              const daysUntilWindowOpens = daysUntilExpiry > 45 ? daysUntilExpiry - 45 : 0;

              result = {
                isWindowCheckOnly: true,
                hasPriorExpiry: true,
                age,
                isEligible: true,
                validityMonths,
                anniversaryPreserved: windowStatus === 'open',
                examDate: null,
                currentExpiryDate: eomExpiryStr,
                newExpiryDate: eomExpiryStr,
                dameEarliestDate: formatMedLocalISO(dameEarliest),
                windowStatus,
                daysUntilExpiry,
                daysUntilWindowOpens,
                restrictions: (age !== null && age >= 60) ? ['Multi-pilot crew operations only (Single-pilot prohibited)'] : [],
                notes: !hasDob ? ['DOB not provided; age-based validity and OML crew limitations are shown as N/A.'] : []
              };
            }
          } else {
            const exam = parseMedLocal(examDate);
            if (!hasDob) {
              result = {
                isWindowCheckOnly: false,
                hasPriorExpiry,
                missingDob: true,
                age: null,
                isEligible: true,
                validityMonths: null,
                anniversaryPreserved: false,
                examDate: formatMedLocalISO(exam),
                currentExpiryDate: hasPriorExpiry ? formatMedLocalISO(parseMedLocal(currentExpiryDate)) : null,
                newExpiryDate: null,
                dameEarliestDate: null,
                restrictions: [],
                notes: ['Date of Birth is required to determine age-based medical validity (12 vs. 6 months) and new expiry date.']
              };
            } else {
              let age = exam.getFullYear() - dobDate.getFullYear();
              const mDiff = exam.getMonth() - dobDate.getMonth();
              if (mDiff < 0 || (mDiff === 0 && exam.getDate() < dobDate.getDate())) age--;

              if (age >= 65) {
                result = {
                  isWindowCheckOnly: false,
                  hasPriorExpiry,
                  age,
                  isEligible: false,
                  reason: 'Commercial Air Transport pilot privileges cease at Age 65.',
                  validityMonths: 0,
                  examDate: formatMedLocalISO(exam),
                  currentExpiryDate: hasPriorExpiry ? formatMedLocalISO(parseMedLocal(currentExpiryDate)) : null,
                  newExpiryDate: null,
                  dameEarliestDate: null,
                  restrictions: ['Ceased - Age 65+']
                };
              } else {
                const validityMonths = age >= 60 ? 6 : 12;
                let baseDate = new Date(exam);
                let anniversaryPreserved = false;

                if (hasPriorExpiry) {
                  const currentExpiry = parseMedLocal(currentExpiryDate);
                  if (!isNaN(currentExpiry.getTime())) {
                    const diffTime = currentExpiry.getTime() - exam.getTime();
                    const diffDays = Math.round(diffTime / 86400000);
                    if (diffDays >= 0 && diffDays <= 45) {
                      baseDate = new Date(currentExpiry);
                      anniversaryPreserved = true;
                    }
                  }
                }

                const targetYear = baseDate.getFullYear();
                const targetMonth = baseDate.getMonth() + validityMonths;
                const exp = new Date(targetYear, targetMonth + 1, 0);
                const newExpStr = formatMedLocalISO(exp);
                const dameEarliest = new Date(exp.getFullYear(), exp.getMonth(), exp.getDate() - 45);

                result = {
                  isWindowCheckOnly: false,
                  hasPriorExpiry,
                  age,
                  isEligible: true,
                  validityMonths,
                  anniversaryPreserved,
                  examDate: formatMedLocalISO(exam),
                  currentExpiryDate: hasPriorExpiry ? formatMedLocalISO(parseMedLocal(currentExpiryDate)) : null,
                  newExpiryDate: newExpStr,
                  dameEarliestDate: formatMedLocalISO(dameEarliest),
                  restrictions: age >= 60 ? ['Multi-pilot crew operations only (Single-pilot prohibited)'] : []
                };
              }
            }
          }
        }

        if (result) {
          if (result.hasPriorExpiry === undefined) {
            result.hasPriorExpiry = Boolean(currentExpiryDate);
          }
          if (result.newExpiryDate && !result.dameEarliestDate) {
            const expDate = parseMedLocal(result.newExpiryDate);
            const dameEarliest = new Date(expDate.getFullYear(), expDate.getMonth(), expDate.getDate() - 45);
            result.dameEarliestDate = formatMedLocalISO(dameEarliest);
          }
        }
        break;
      }

      case 'ppc': {
        const conductDate = inputData.conductDate || document.getElementById('input-ppc-conduct-date')?.value || new Date().toISOString().split('T')[0];
        const currentExpiryDate = inputData.expiryDate || document.getElementById('input-ppc-expiry-date')?.value || null;

        const calcParams = { conductDate, currentExpiryDate };

        if (typeof PPCEngineModule !== 'undefined') {
          if (typeof PPCEngineModule.calculatePPCValidity === 'function') {
            result = PPCEngineModule.calculatePPCValidity(calcParams);
          } else if (PPCEngineModule.PPCValidityEngine && typeof PPCEngineModule.PPCValidityEngine.calculatePPCValidity === 'function') {
            result = PPCEngineModule.PPCValidityEngine.calculatePPCValidity(calcParams);
          } else if (PPCEngineModule.default && typeof PPCEngineModule.default.calculatePPCValidity === 'function') {
            result = PPCEngineModule.default.calculatePPCValidity(calcParams);
          }
        }

        if (!result && typeof PPCValidityEngine !== 'undefined' && typeof PPCValidityEngine.calculatePPCValidity === 'function') {
          result = PPCValidityEngine.calculatePPCValidity(calcParams);
        }

        // Full standalone fallback calculation matching PPCValidityEngine logic
        if (!result) {
          const conduct = new Date(conductDate);
          const currExp = currentExpiryDate ? new Date(currentExpiryDate) : null;
          let newExp;
          let anniversaryPreserved = false;
          let lapsedLPCWarning = null;

          if (currExp && !isNaN(currExp.getTime())) {
            const threeMonthsPost = new Date(Date.UTC(currExp.getFullYear(), currExp.getMonth() + 3 + 1, 0));
            if (conduct > threeMonthsPost) {
              lapsedLPCWarning = 'LPC Expired > 3 Months: Mandatory ATO / simulator refresher footprint required prior to conducting proficiency check.';
            }

            const windowStart = new Date(currExp.getTime());
            windowStart.setMonth(windowStart.getMonth() - 3);

            if (conduct >= windowStart && conduct <= currExp) {
              anniversaryPreserved = true;
              newExp = new Date(Date.UTC(currExp.getFullYear() + 1, currExp.getMonth() + 1, 0));
            }
          }

          if (!anniversaryPreserved) {
            newExp = new Date(Date.UTC(conduct.getFullYear() + 1, conduct.getMonth() + 1, 0));
          }

          const earliestOPC = new Date(conduct.getTime());
          earliestOPC.setMonth(earliestOPC.getMonth() + 4);
          earliestOPC.setDate(earliestOPC.getDate() + 1);

          const y = newExp.getUTCFullYear();
          const m = newExp.getUTCMonth();
          const latestOPC = new Date(Date.UTC(y, m - 4 + 1, 0));

          const targetOPC = new Date(conduct.getTime());
          targetOPC.setMonth(targetOPC.getMonth() + 6);

          const fmtDate = (d) => d ? d.toISOString().split('T')[0] : null;

          result = {
            lpcConductDate: conductDate,
            previousLPCExpiry: currentExpiryDate,
            newLPCExpiryDate: fmtDate(newExp),
            anniversaryPreserved,
            calculationMethod: anniversaryPreserved ? 'Preserved (+12M from prev expiry)' : 'Reset (+12M from exam EOM)',
            lapsedLPCWarning,
            earliestOPCDate: fmtDate(earliestOPC),
            latestOPCDate: fmtDate(latestOPC),
            targetOPCDate: fmtDate(targetOPC)
          };
        }
        break;
      }

    case 'recurrent': {
        const qualKey = inputData.courseType || toolsState.recurrentCourseKey || 'LINE_CHECK';
        const completionDate = inputData.completionDate || document.getElementById('input-recurrent-conduct-date')?.value || new Date().toISOString().split('T')[0];
        const currentExpiryDate = inputData.currentExpiryDate || document.getElementById('input-recurrent-expiry-date')?.value || null;

        const calcParams = { qualKey, completionDate, currentExpiryDate };

        if (typeof RecurrentEngineModule !== 'undefined') {
          if (typeof RecurrentEngineModule.calculateExpiry === 'function') {
            result = RecurrentEngineModule.calculateExpiry(qualKey, completionDate, currentExpiryDate);
          } else if (RecurrentEngineModule.RecurrentTrainingEngine && typeof RecurrentEngineModule.RecurrentTrainingEngine.calculateExpiry === 'function') {
            result = RecurrentEngineModule.RecurrentTrainingEngine.calculateExpiry(qualKey, completionDate, currentExpiryDate);
          } else if (RecurrentEngineModule.default && typeof RecurrentEngineModule.default.calculateExpiry === 'function') {
            result = RecurrentEngineModule.default.calculateExpiry(qualKey, completionDate, currentExpiryDate);
          }
        }

        if (!result && typeof RecurrentTrainingEngine !== 'undefined' && typeof RecurrentTrainingEngine.calculateExpiry === 'function') {
          result = RecurrentTrainingEngine.calculateExpiry(qualKey, completionDate, currentExpiryDate);
        }

        // Full standalone fallback calculation matching RecurrentTrainingEngine logic
        if (!result) {
          const rules = {
            LINE_CHECK: { id: 'LINE_CHECK', name: 'Line Check (LC)', validityMonths: 12, windowMonths: 3, endOfMonthExpiry: true, category: 'Annual Check' },
            SEP_AIRCRAFT_TYPE: { id: 'SEP_AIRCRAFT_TYPE', name: 'SEP (Aircraft Type Check)', validityMonths: 12, windowMonths: 3, endOfMonthExpiry: true, category: 'Annual SEP' },
            DOOR_DRILL: { id: 'DOOR_DRILL', name: 'Practical Door Drill', validityMonths: 12, windowMonths: 3, endOfMonthExpiry: true, category: 'Annual SEP' },
            CRM: { id: 'CRM', name: 'Crew Resource Management (CRM)', validityMonths: 12, windowMonths: 3, endOfMonthExpiry: true, category: 'Annual Refresher' },
            AVSEC: { id: 'AVSEC', name: 'Aviation Security (AVSEC)', validityMonths: 12, windowMonths: 3, endOfMonthExpiry: true, category: 'Annual Refresher' },
            ROUTE_AERODROME_COMPETENCE: { id: 'ROUTE_AERODROME_COMPETENCE', name: 'Route & Aerodrome Competence', validityMonths: 12, windowMonths: 0, endOfMonthExpiry: true, category: 'Annual Competence' },
            DGR_FUNCTION_7: { id: 'DGR_FUNCTION_7', name: 'Dangerous Goods (DGR - Function 7)', validityMonths: 24, windowMonths: 3, endOfMonthExpiry: true, category: '24-Month Module' },
            SMS: { id: 'SMS', name: 'Safety Management System (SMS)', validityMonths: 36, windowMonths: 3, endOfMonthExpiry: true, category: '36-Month Module' },
            FIRE_SMOKE_DRILL: { id: 'FIRE_SMOKE_DRILL', name: 'Fire & Smoke House Practical Drill', validityMonths: 36, windowMonths: 0, endOfMonthExpiry: true, category: '36-Month Practical' },
            WET_DITCHING_DRILL: { id: 'WET_DITCHING_DRILL', name: 'Wet / Swimming & Dinghy Drill', validityMonths: 36, windowMonths: 0, endOfMonthExpiry: true, category: '36-Month Practical' },
            LVO_AUTOLAND: { id: 'LVO_AUTOLAND', name: 'Low Visibility Operations (LVO / Autoland)', validityDays: 180, endOfMonthExpiry: false, category: 'Semi-Annual Recency' }
          };

          const rule = rules[qualKey] || rules['LINE_CHECK'];
          const parts = completionDate.split('-');
          const compDate = parts.length === 3 ? new Date(Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10))) : new Date(completionDate);
          
          let currExp = null;
          if (currentExpiryDate) {
            const expParts = currentExpiryDate.split('-');
            currExp = expParts.length === 3 ? new Date(Date.UTC(parseInt(expParts[0], 10), parseInt(expParts[1], 10) - 1, parseInt(expParts[2], 10))) : new Date(currentExpiryDate);
          }

          let newExp;
          let anniversaryPreserved = false;

          if (rule.validityDays) {
            newExp = new Date(compDate.getTime() + rule.validityDays * 24 * 60 * 60 * 1000);
          } else {
            if (rule.windowMonths > 0 && currExp) {
              const windowStart = new Date(currExp.getTime());
              windowStart.setUTCMonth(windowStart.getUTCMonth() - rule.windowMonths);
              if (compDate >= windowStart && compDate <= currExp) {
                anniversaryPreserved = true;
                newExp = new Date(currExp.getTime());
                newExp.setUTCMonth(newExp.getUTCMonth() + rule.validityMonths);
                if (rule.endOfMonthExpiry) {
                  newExp = new Date(Date.UTC(newExp.getUTCFullYear(), newExp.getUTCMonth() + 1, 0));
                }
              }
            }

            if (!anniversaryPreserved) {
              newExp = new Date(compDate.getTime());
              newExp.setUTCMonth(newExp.getUTCMonth() + rule.validityMonths);
              if (rule.endOfMonthExpiry) {
                newExp = new Date(Date.UTC(newExp.getUTCFullYear(), newExp.getUTCMonth() + 1, 0));
              }
            }
          }

          const fmtDate = (d) => {
            if (!d) return null;
            const y = d.getUTCFullYear();
            const m = String(d.getUTCMonth() + 1).padStart(2, '0');
            const day = String(d.getUTCDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
          };

          result = {
            qualId: rule.id,
            name: rule.name,
            category: rule.category,
            completionDate: fmtDate(compDate),
            currentExpiryDate: currExp ? fmtDate(currExp) : null,
            newExpiryDate: fmtDate(newExp),
            anniversaryPreserved,
            calculationMethod: anniversaryPreserved ? `Preserved Anniversary (+${rule.validityMonths}M)` : `Reset (+${rule.validityMonths || rule.validityDays + 'D'})`
          };
        }
        break;
      }

      case 'recency': {
        const rank = document.getElementById('input-recency-capacity')?.value || 'PIC';
        const flightDate = document.getElementById('input-recency-flight-date')?.value || new Date().toISOString().split('T')[0];
        const l1 = document.getElementById('input-recency-l1-date')?.value;
        const l2 = document.getElementById('input-recency-l2-date')?.value;
        const l3 = document.getElementById('input-recency-l3-date')?.value;
        const isMultiVariant = (document.getElementById('input-recency-multivariant')?.value === 'true');
        const lastVariantLandingDate = document.getElementById('input-recency-variant-date')?.value || null;

        const last3Landings = [l1, l2, l3].filter(Boolean);

        const calcParams = {
          rank,
          last3Landings,
          isMultiVariant,
          lastVariantLandingDate,
          referenceDate: flightDate
        };

        if (typeof LandingRecencyEngineModule !== 'undefined') {
          if (typeof LandingRecencyEngineModule.evaluateLandingRecency === 'function') {
            result = LandingRecencyEngineModule.evaluateLandingRecency(calcParams);
          } else if (LandingRecencyEngineModule.LandingRecencyEngine && typeof LandingRecencyEngineModule.LandingRecencyEngine.evaluateLandingRecency === 'function') {
            result = LandingRecencyEngineModule.LandingRecencyEngine.evaluateLandingRecency(calcParams);
          } else if (LandingRecencyEngineModule.default && typeof LandingRecencyEngineModule.default.evaluateLandingRecency === 'function') {
            result = LandingRecencyEngineModule.default.evaluateLandingRecency(calcParams);
          }
        }

        if (!result && typeof LandingRecencyEngine !== 'undefined' && typeof LandingRecencyEngine.evaluateLandingRecency === 'function') {
          result = LandingRecencyEngine.evaluateLandingRecency(calcParams);
        }

        // Standalone fallback calculation if module not imported
        if (!result) {
          const normRank = String(rank).toUpperCase().includes('FO') ? 'FO' : 'PIC';
          const refDate = flightDate ? new Date(flightDate) : new Date();
          const validLandings = last3Landings.map(d => new Date(d)).filter(d => !isNaN(d.getTime())).sort((a,b) => b - a);
          const mostRecentLanding = validLandings.length > 0 ? validLandings[0] : null;
          const daysSinceLastLanding = mostRecentLanding ? Math.floor((refDate - mostRecentLanding) / 86400000) : 999;
          const date90Ago = new Date(refDate.getTime());
          date90Ago.setDate(date90Ago.getDate() - 90);
          const landingsIn90Days = validLandings.filter(l => l >= date90Ago && l <= refDate).length;
          
          let cad90ExpiryDate = null;
          let daysRemaining90 = 0;
          if (validLandings.length >= 3) {
            const expDate = new Date(validLandings[2].getTime());
            expDate.setDate(expDate.getDate() + 90);
            cad90ExpiryDate = expDate.toISOString().split('T')[0];
            daysRemaining90 = Math.ceil((expDate - refDate) / 86400000);
          }
          const isCad90Lapsed = landingsIn90Days < 3 || daysRemaining90 < 0;

          let isPic45Lapsed = false;
          let pic45ExpiryDate = null;
          let daysRemaining45 = null;
          if (normRank === 'PIC') {
            if (mostRecentLanding) {
              const expDate45 = new Date(mostRecentLanding.getTime());
              expDate45.setDate(expDate45.getDate() + 45);
              pic45ExpiryDate = expDate45.toISOString().split('T')[0];
              daysRemaining45 = Math.ceil((expDate45 - refDate) / 86400000);
              isPic45Lapsed = daysRemaining45 < 0;
            } else {
              isPic45Lapsed = true;
              daysRemaining45 = 0;
            }
          }

          let isVariantLapsed = false;
          if (isMultiVariant) {
            if (lastVariantLandingDate) {
              const expVar = new Date(lastVariantLandingDate);
              expVar.setDate(expVar.getDate() + 90);
              isVariantLapsed = (Math.ceil((expVar - refDate) / 86400000) < 0);
            } else {
              isVariantLapsed = true;
            }
          }

          const isCompliant = !isCad90Lapsed && !isPic45Lapsed && (!isMultiVariant || !isVariantLapsed);
          const minDays = Math.max(0, Math.min(daysRemaining90 || 90, daysRemaining45 !== null ? daysRemaining45 : 90));

          result = {
            isCompliant,
            rank: normRank,
            referenceDate: flightDate,
            mostRecentLandingDate: mostRecentLanding ? mostRecentLanding.toISOString().split('T')[0] : null,
            daysSinceLastLanding: daysSinceLastLanding === 999 ? null : daysSinceLastLanding,
            landingsIn90Days,
            nextRequiredLandingCutoff: pic45ExpiryDate || cad90ExpiryDate,
            daysRemaining: isCompliant ? minDays : 0,
            statusMessage: isCompliant ? `${minDays} days remaining` : 'Recency Lapsed',
            breakdownGrid: [
              { label: '90-DAY LANDINGS', value: `${landingsIn90Days} / 3 Completed` },
              { label: 'LAST PF LANDING', value: mostRecentLanding ? `${daysSinceLastLanding}d ago` : 'None Recorded' },
              { label: 'VARIANT STATUS', value: isMultiVariant ? (isVariantLapsed ? 'MFF Lapsed' : 'Current') : 'Single Fleet' }
            ]
          };
        }
        break;
      }

      case 'standby': {
        const startTime = document.getElementById('input-standby-start-time')?.value || '06:00';
        const reportTime = document.getElementById('input-standby-report-time')?.value || '12:00';
        const loc = toolsState.standbyLocation || document.getElementById('input-standby-location')?.value || 'HOME';

        const now = new Date();
        const y = now.getFullYear();
        const m = now.getMonth();
        const d = now.getDate();

        const convertLocalTimeToUTCISO = (timeStr, isReportTime = false, startStr = null) => {
          const [hh, mm] = (timeStr || '06:00').split(':').map(val => parseInt(val, 10) || 0);
          let targetDay = d;
          if (isReportTime && startStr) {
            const [sH, sM] = startStr.split(':').map(val => parseInt(val, 10) || 0);
            if (hh < sH || (hh === sH && mm < sM)) {
              targetDay = d + 1;
            }
          }
          const localDate = new Date(Date.UTC(y, m, targetDay, hh - 8, mm, 0));
          return localDate.toISOString();
        };

        const standbyStartISO = convertLocalTimeToUTCISO(startTime, false);
        const calloutReportISO = convertLocalTimeToUTCISO(reportTime, true, startTime);

        const sectorsPlanned = parseInt(inputData.sectors || document.getElementById('input-standby-sectors')?.value || '1', 10);

        const calcParams = {
          standbyStartISO,
          calloutReportISO,
          localTimezoneOffsetHours: 8,
          standbyLocation: loc,
          noticeGivenHours: 2.0,
          isAcclimatised: true,
          precedingRestCategory: 'UP_TO_18_OR_OVER_30',
          flightCrewCount: 2,
          sectorsPlanned: sectorsPlanned,
          longestSectorHours: 0
        };

        if (typeof StandbyEngineModule !== 'undefined') {
          if (typeof StandbyEngineModule.calculateStandbyFDP === 'function') {
            result = StandbyEngineModule.calculateStandbyFDP(calcParams);
          } else if (StandbyEngineModule.StandbyFDPEngine && typeof StandbyEngineModule.StandbyFDPEngine.calculateStandbyFDP === 'function') {
            result = StandbyEngineModule.StandbyFDPEngine.calculateStandbyFDP(calcParams);
          } else if (StandbyEngineModule.default && typeof StandbyEngineModule.default.calculateStandbyFDP === 'function') {
            result = StandbyEngineModule.default.calculateStandbyFDP(calcParams);
          }
        }

        if (!result && typeof StandbyFDPEngine !== 'undefined' && typeof StandbyFDPEngine.calculateStandbyFDP === 'function') {
          result = StandbyFDPEngine.calculateStandbyFDP(calcParams);
        }
        break;
      }

      case 'max-fdp': {
        const reportTime = document.getElementById('input-maxfdp-report-time')?.value || '06:00';
        const sectors = parseInt(document.getElementById('input-maxfdp-sectors')?.value || '2', 10);
        const acclim = (document.getElementById('input-maxfdp-acclimatised')?.value === 'true');
        const reliefType = document.getElementById('input-maxfdp-relief')?.value || 'NONE';
        let mappedReliefType = reliefType;
        if (reliefType === 'CLASS_1_BUNK' || reliefType === 'BUNK') mappedReliefType = 'BUNK';
        else if (reliefType === 'CLASS_2_SEAT' || reliefType === 'SEAT') mappedReliefType = 'SEAT';

        const now = new Date();
        const y = now.getFullYear();
        const m = now.getMonth();
        const d = now.getDate();
        const [hh, mm] = reportTime.split(':').map(v => parseInt(v, 10) || 0);

        const reportDateUTC = new Date(Date.UTC(y, m, d, hh - 8, mm, 0));
        const reportTimestampISO = reportDateUTC.toISOString();

        const calcParams = {
          reportTimestampISO,
          localTimezoneOffsetHours: 8,
          isAcclimatised: acclim,
          precedingRestCategory: toolsState.maxfdpPrecedingRest || 'UP_TO_18_OR_OVER_30',
          flightCrewCount: toolsState.maxfdpCrewCount || 2,
          sectorsPlanned: sectors,
          longestSectorHours: toolsState.maxfdpLongestSector || 0,
          fleetType: 'B737',
          inflightReliefType: mappedReliefType,
          inflightRestHours: toolsState.maxfdpInflightRestHours || 0,
          splitDutyGroundRestHours: toolsState.maxfdpSplitDutyRestHours || 0
        };

        if (typeof MaxFdpEngineModule !== 'undefined') {
          if (typeof MaxFdpEngineModule.calculateMaxFDP === 'function') {
            result = MaxFdpEngineModule.calculateMaxFDP(calcParams);
          } else if (MaxFdpEngineModule.MaxFDPEngine && typeof MaxFdpEngineModule.MaxFDPEngine.calculateMaxFDP === 'function') {
            result = MaxFdpEngineModule.MaxFDPEngine.calculateMaxFDP(calcParams);
          } else if (MaxFdpEngineModule.default && typeof MaxFdpEngineModule.default.calculateMaxFDP === 'function') {
            result = MaxFdpEngineModule.default.calculateMaxFDP(calcParams);
          }
        }

        if (!result && typeof MaxFDPEngine !== 'undefined' && typeof MaxFDPEngine.calculateMaxFDP === 'function') {
          result = MaxFDPEngine.calculateMaxFDP(calcParams);
        }
        break;
      }

      case 'pre-flight-rest': {
        const dutyHours = parseInt(document.getElementById('input-preflight-duty-hours')?.value || '10', 10);
        const loc = document.getElementById('input-preflight-location')?.value || 'HOME';
        const dutyEndTime = document.getElementById('input-preflight-duty-end-time')?.value || '18:00';
        const travelMins = parseInt(document.getElementById('input-preflight-travel-time')?.value || '30', 10);
        const discretionHours = parseFloat(document.getElementById('input-preflight-discretion-reduction')?.value || '0');

        const now = new Date();
        const y = now.getFullYear();
        const m = now.getMonth();
        const d = now.getDate();
        const [hh, mm] = dutyEndTime.split(':').map(v => parseInt(v, 10) || 0);

        const dutyEndDateUTC = new Date(Date.UTC(y, m, d, hh - 8, mm, 0));
        const precedingDutyEndTimestampISO = dutyEndDateUTC.toISOString();

        const calcParams = {
          precedingDutyEndTimestampISO,
          precedingDutyHours: dutyHours,
          isHomeBase: loc === 'HOME',
          oneWayTravelMinutes: travelMins,
          discretionReductionHours: discretionHours,
          localTimezoneOffsetHours: 8
        };

        if (typeof PreFlightRestEngineModule !== 'undefined') {
          if (typeof PreFlightRestEngineModule.calculateMinRest === 'function') {
            result = PreFlightRestEngineModule.calculateMinRest(calcParams);
          } else if (PreFlightRestEngineModule.PreFlightRestEngine && typeof PreFlightRestEngineModule.PreFlightRestEngine.calculateMinRest === 'function') {
            result = PreFlightRestEngineModule.PreFlightRestEngine.calculateMinRest(calcParams);
          } else if (PreFlightRestEngineModule.default && typeof PreFlightRestEngineModule.default.calculateMinRest === 'function') {
            result = PreFlightRestEngineModule.default.calculateMinRest(calcParams);
          }
        }

        if (!result && typeof PreFlightRestEngine !== 'undefined' && typeof PreFlightRestEngine.calculateMinRest === 'function') {
          result = PreFlightRestEngine.calculateMinRest(calcParams);
        }
        break;
      }

      case 'cumulative': {
        const d7 = document.getElementById('input-cum-duty-7d')?.value || '55:00';
        const d14 = document.getElementById('input-cum-duty-14d')?.value || '95:00';
        const d28 = document.getElementById('input-cum-duty-28d')?.value || '190:00';
        const f28 = document.getElementById('input-cum-flight-28d')?.value || '100:00';

        const parseHHMM = (str) => {
          if (!str || typeof str !== 'string' || !str.includes(':')) return parseFloat(str) || 0;
          const parts = str.split(':');
          return (parseInt(parts[0], 10) || 0) + (parseInt(parts[1], 10) || 0) / 60;
        };

        const calcParams = {
          loggedDutyHours7Days: parseHHMM(d7),
          loggedDutyHours14Days: parseHHMM(d14),
          loggedDutyHours28Days: parseHHMM(d28),
          loggedFlightHours28Days: parseHHMM(f28)
        };

        if (typeof CumulativeEngineModule !== 'undefined') {
          if (typeof CumulativeEngineModule.calculateCumulativeBudget === 'function') {
            result = CumulativeEngineModule.calculateCumulativeBudget(calcParams);
          } else if (CumulativeEngineModule.CumulativeHoursEngine && typeof CumulativeEngineModule.CumulativeHoursEngine.calculateCumulativeBudget === 'function') {
            result = CumulativeEngineModule.CumulativeHoursEngine.calculateCumulativeBudget(calcParams);
          } else if (CumulativeEngineModule.default && typeof CumulativeEngineModule.default.calculateCumulativeBudget === 'function') {
            result = CumulativeEngineModule.default.calculateCumulativeBudget(calcParams);
          }
        }

        if (!result && typeof CumulativeHoursEngine !== 'undefined' && typeof CumulativeHoursEngine.calculateCumulativeBudget === 'function') {
          result = CumulativeHoursEngine.calculateCumulativeBudget(calcParams);
        }
        break;
      }
    }
  } catch (err) {
    console.warn(`Error calculating for ${toolType}:`, err);
  }

  return result;
}

// ==================================================================
// NORMALIZER FOR 4-SLOT OUTPUT CARDS
// ==================================================================
export function normalizeOutput(toolType, rawResult) {
  const normType = (toolType === 'maxfdp') ? 'max-fdp' : ((toolType === 'preflight') ? 'pre-flight-rest' : toolType);

  let statusTheme = 'emerald';

  switch (normType) {
    case 'medical': {
      const isEligible = rawResult && rawResult.isEligible !== undefined ? rawResult.isEligible : true;
      const hasAge = rawResult && typeof rawResult.age === 'number' && !isNaN(rawResult.age);
      const age = hasAge ? rawResult.age : null;
      const hasValidityMonths = rawResult && typeof rawResult.validityMonths === 'number' && !isNaN(rawResult.validityMonths);
      const validityMonths = hasValidityMonths ? rawResult.validityMonths : (hasAge ? (age >= 60 ? 6 : 12) : null);
      const isPreserved = rawResult ? !!rawResult.anniversaryPreserved : false;
      const isWindowCheckOnly = rawResult ? !!rawResult.isWindowCheckOnly : false;
      const hasPriorExpiry = rawResult && rawResult.hasPriorExpiry !== undefined
        ? !!rawResult.hasPriorExpiry
        : Boolean(rawResult && rawResult.currentExpiryDate);

      if (!isEligible || (hasAge && age >= 65)) {
        const calcNotes = (rawResult && rawResult.notes && Array.isArray(rawResult.notes)) ? [...rawResult.notes] : [];
        calcNotes.unshift('Commercial Air Transport pilot privileges cease at Age 65 per CAAM CAD 1 PEL.');
        return {
          calculationNotes: calcNotes,
          statusTheme: 'rose',
          statusBadge: 'CEASED (AGE 65+)',
          statusClass: 'bg-rose-600',
          headlineTitle: isWindowCheckOnly ? '45-DAY WINDOW OPENS' : 'NEW MEDICAL EXPIRY',
          headlineValue: 'CEASED (AGE 65+)',
          targetClockLabel: '45-DAYS RENEWAL WINDOW',
          targetClockValue: 'PRIVILEGES CEASED',
          breakdownGrid: [
            { label: 'AGE', value: `${age} Years` },
            { label: 'VALIDITY', value: '0 Months' },
            { label: 'CREW LIMITATION', value: 'Commercial Privileges Ceased' }
          ],
          auditNotes: ['Grounded in CAAM CAD 1 PEL Section 1.2.5.2 & OM-A 5.1.4.4.']
        };
      }

      const isOML = (hasAge && age >= 60) || (rawResult && rawResult.restrictions && rawResult.restrictions.length > 0);
      const ageDisplay = hasAge ? `${age} Years` : 'N/A';
      const validityDisplay = hasValidityMonths ? `${validityMonths} Months` : 'N/A';
      const crewLimitationDisplay = !hasAge ? 'N/A' : (isOML ? 'Multi-Pilot Only (OML)' : 'Unrestricted');
      const calcNotes = (rawResult && rawResult.notes && Array.isArray(rawResult.notes)) ? [...rawResult.notes] : [];

      if (isWindowCheckOnly) {
        const currExpRaw = rawResult.currentExpiryDate || rawResult.newExpiryDate;
        const currExpStr = currExpRaw ? formatDateDDMMMYYYY(currExpRaw) : '31 OCT 2027';
        const windowStartStr = rawResult.dameEarliestDate ? formatDateDDMMMYYYY(rawResult.dameEarliestDate) : '16 SEP 2027';
        const windowStr = `${windowStartStr} to ${currExpStr}`;
        const windowStatus = rawResult.windowStatus || 'too_soon';
        const daysUntilExpiry = typeof rawResult.daysUntilExpiry === 'number' ? rawResult.daysUntilExpiry : 0;
        const daysUntilWindowOpens = typeof rawResult.daysUntilWindowOpens === 'number' ? rawResult.daysUntilWindowOpens : 0;

        let statusTheme = 'emerald';
        let statusBadge = 'RENEWAL WINDOW OPEN';
        let statusClass = 'bg-emerald-600';

        if (windowStatus === 'expired') {
          statusTheme = 'rose';
          statusBadge = 'MEDICAL EXPIRED';
          statusClass = 'bg-rose-600';
          calcNotes.unshift(`Medical certificate expired on ${currExpStr} (${Math.abs(daysUntilExpiry)} day(s) overdue).`);
        } else if (windowStatus === 'too_soon') {
          statusTheme = 'amber';
          statusBadge = 'WINDOW NOT OPEN';
          statusClass = 'bg-amber-600';
          calcNotes.push(`45-day DAME renewal window opens on ${windowStartStr} (in ${daysUntilWindowOpens} day(s)).`);
        } else {
          calcNotes.push(`Within 45-day DAME renewal window (${daysUntilExpiry} day(s) remaining until ${currExpStr}).`);
        }

        return {
          calculationNotes: calcNotes,
          statusTheme,
          statusBadge,
          statusClass,
          headlineTitle: '45-DAY WINDOW OPENS',
          headlineValue: windowStartStr,
          targetClockLabel: '45-DAYS RENEWAL WINDOW',
          targetClockValue: windowStr,
          breakdownGrid: [
            { label: 'AGE', value: ageDisplay },
            { label: 'VALIDITY', value: validityDisplay },
            { label: 'CREW LIMITATION', value: crewLimitationDisplay }
          ],
          auditNotes: ['Grounded in CAAM CAD 1 PEL Section 1.2.5.2 & OM-A 5.1.4.4.']
        };
      }

      if (!hasAge || (rawResult && rawResult.missingDob)) {
        return {
          calculationNotes: calcNotes,
          statusTheme: 'amber',
          statusBadge: 'DOB REQUIRED',
          statusClass: 'bg-amber-600',
          headlineTitle: 'NEW MEDICAL EXPIRY',
          headlineValue: 'N/A',
          targetClockLabel: '45-DAYS RENEWAL WINDOW',
          targetClockValue: 'N/A',
          breakdownGrid: [
            { label: 'AGE', value: 'N/A' },
            { label: 'VALIDITY', value: 'N/A' },
            { label: 'CREW LIMITATION', value: 'N/A' }
          ],
          auditNotes: ['Grounded in CAAM CAD 1 PEL Section 1.2.5.2 & OM-A 5.1.4.4.']
        };
      }

      const expiry = rawResult && rawResult.newExpiryDate ? formatDateDDMMMYYYY(rawResult.newExpiryDate) : '31 OCT 2027';

      let dameStartStr = '16 SEP 2027';
      if (rawResult && rawResult.dameEarliestDate) {
        dameStartStr = formatDateDDMMMYYYY(rawResult.dameEarliestDate);
      } else if (rawResult && rawResult.newExpiryDate) {
        const d = new Date(rawResult.newExpiryDate);
        d.setDate(d.getDate() - 45);
        dameStartStr = formatDateDDMMMYYYY(d);
      }

      const windowStr = `${dameStartStr} to ${expiry}`;

      let statusTheme = 'emerald';
      let statusBadge = 'VALID / CLEARED';
      let statusClass = 'bg-emerald-600';
      if (!hasPriorExpiry) {
        statusTheme = 'emerald';
        statusBadge = 'INITIAL ISSUE / CLEARED';
        statusClass = 'bg-emerald-600';
      } else if (!isPreserved) {
        statusTheme = 'amber';
        statusBadge = 'EXPIRY RESET';
        statusClass = 'bg-amber-600';
      }

      return {
        calculationNotes: calcNotes,
        statusTheme,
        statusBadge,
        statusClass,
        headlineTitle: 'NEW MEDICAL EXPIRY',
        headlineValue: expiry,
        targetClockLabel: '45-DAYS RENEWAL WINDOW',
        targetClockValue: windowStr,
        breakdownGrid: [
          { label: 'AGE', value: ageDisplay },
          { label: 'VALIDITY', value: validityDisplay },
          { label: 'CREW LIMITATION', value: crewLimitationDisplay }
        ],
        auditNotes: ['Grounded in CAAM CAD 1 PEL Section 1.2.5.2 & OM-A 5.1.4.4.']
      };
    }

    case 'ppc': {
      const isPreserved = rawResult ? !!rawResult.anniversaryPreserved : true;
      const hasPriorExpiry = rawResult && (rawResult.previousLPCExpiry || rawResult.currentExpiryDate);
      const lapsedWarning = rawResult ? rawResult.lapsedLPCWarning : null;
      const expiryStr = rawResult && rawResult.newLPCExpiryDate ? formatDateDDMMMYYYY(rawResult.newLPCExpiryDate) : '31 JUL 2027';

      let opcWindowStr = '01 MAY 2027 to 31 JUL 2027';
      if (rawResult && rawResult.earliestOPCDate && rawResult.latestOPCDate) {
        opcWindowStr = `${formatDateDDMMMYYYY(rawResult.earliestOPCDate)} to ${formatDateDDMMMYYYY(rawResult.latestOPCDate)}`;
      }

      let targetOpcStr = '--';
      if (rawResult && rawResult.targetOPCDate) {
        targetOpcStr = formatDateDDMMMYYYY(rawResult.targetOPCDate);
      }

      let statusTheme = 'emerald';
      let statusBadge = 'VALID / CLEARED';
      let statusClass = 'bg-emerald-600';

      if (lapsedWarning) {
        statusTheme = 'rose';
        statusBadge = 'LAPSED (> 3 MONTHS)';
        statusClass = 'bg-rose-600';
      } else if (!hasPriorExpiry) {
        statusTheme = 'emerald';
        statusBadge = 'INITIAL ISSUE / CLEARED';
        statusClass = 'bg-emerald-600';
      } else if (!isPreserved) {
        statusTheme = 'amber';
        statusBadge = 'EXPIRY RESET';
        statusClass = 'bg-amber-600';
      }

      const calcNotes = (rawResult && rawResult.notes && Array.isArray(rawResult.notes)) ? [...rawResult.notes] : [];
      if (lapsedWarning) {
        calcNotes.unshift(lapsedWarning);
      }
      return {
        calculationNotes: calcNotes,
        statusTheme,
        statusBadge,
        statusClass,
        headlineTitle: 'NEW PPC / LPC EXPIRY',
        headlineValue: expiryStr,
        targetClockLabel: 'NEXT OPC WINDOW (4–8 MONTHS)',
        targetClockValue: opcWindowStr,
        breakdownGrid: [
          { label: 'REVALIDATION RULE', value: !hasPriorExpiry ? 'Initial Issue (12M EOM)' : (isPreserved ? 'Preserved (3M Window)' : 'Reset to EOM') },
          { label: 'NEXT OPC TARGET', value: targetOpcStr },
          { label: 'OPERATING STATUS', value: lapsedWarning ? 'ATO Refresher Req.' : 'Qualified & Cleared' }
        ],
        auditNotes: ['Grounded in CAAM CAD 6.9.4.4, CAD 1 PEL 2.1.5.10 & OM-A 5.1.4.6.']
      };
    }

    case 'recurrent': {
      let statusTheme = 'emerald';
      let statusBadge = 'VALID / CLEARED';
      let statusClass = 'bg-emerald-600';

      const expiry = rawResult ? formatDateDDMMMYYYY(rawResult.newExpiryDate) : '31 DEC 2026';
      const courseName = rawResult ? (rawResult.name || toolsState.recurrentCourseName) : 'Line Check (LC)';
      const completionDateStr = rawResult && rawResult.completionDate ? formatDateDDMMMYYYY(rawResult.completionDate) : '15 DEC 2025';

      let categoryDisplay = 'Annual (12 month)';
      const rawCat = rawResult ? (rawResult.category || toolsState.recurrentCourseCat || '') : '';
      const qualId = rawResult ? rawResult.qualId : toolsState.recurrentCourseKey;

      if (qualId === 'LVO_AUTOLAND' || rawCat.includes('Semi-Annual') || rawCat.includes('180')) {
        categoryDisplay = 'Semi-Annual (180 day)';
      } else if (rawCat.includes('24-Month') || rawCat.includes('24')) {
        categoryDisplay = 'Bi-Annual (24 month)';
      } else if (rawCat.includes('36-Month') || rawCat.includes('36')) {
        categoryDisplay = 'Triennial (36 month)';
      } else {
        categoryDisplay = 'Annual (12 month)';
      }

      let ruleDisplay = 'Reset to EOM';
      if (qualId === 'LVO_AUTOLAND' || (rawResult && rawResult.calculationMethod && rawResult.calculationMethod.includes('Days'))) {
        ruleDisplay = '180 Days Rolling';
      } else if (rawResult && rawResult.anniversaryPreserved) {
        ruleDisplay = 'Preserved (3M Window)';
      } else {
        ruleDisplay = 'Reset to EOM';
      }

      const calcNotes = (rawResult && rawResult.notes && Array.isArray(rawResult.notes)) ? [...rawResult.notes] : [];

      const rawCurrExp = rawResult ? rawResult.currentExpiryDate : null;
      const rawComp = rawResult ? rawResult.completionDate : null;
      const isPreserved = rawResult ? !!rawResult.anniversaryPreserved : false;

      if (rawCurrExp && rawComp) {
        const compD = new Date(rawComp);
        const currD = new Date(rawCurrExp);
        const diffDays = Math.ceil((compD - currD) / (1000 * 60 * 60 * 24));

        if (diffDays > 365) {
          statusTheme = 'rose';
          statusBadge = 'INITIAL RE-ENTRY REQUIRED';
          statusClass = 'bg-rose-600';
          calcNotes.unshift(`Critical: Previous expiry passed > 12 months ago (${formatDateDDMMMYYYY(rawCurrExp)}). Standard recurrent renewal void; full initial qualification course required.`);
          ruleDisplay = 'Initial Course Required';
        } else if (diffDays > 0) {
          statusTheme = 'rose';
          statusBadge = 'QUALIFICATION LAPSED';
          statusClass = 'bg-rose-600';
          calcNotes.unshift(`Alert: Course completed ${diffDays} day(s) after previous expiry (${formatDateDDMMMYYYY(rawCurrExp)}). OM-D short refresher audit required.`);
          ruleDisplay = `Lapsed (${diffDays}d Overdue)`;
        } else if (!isPreserved) {
          statusTheme = 'amber';
          statusBadge = 'ANNIVERSARY RESET';
          statusClass = 'bg-amber-600';
          calcNotes.push('Early completion (> 3M prior to expiry). Anniversary reset from conduct date EOM.');
          ruleDisplay = 'Reset (Early Conduct)';
        } else {
          calcNotes.push(`Anniversary preserved (+12M/24M/36M added to previous expiry date ${formatDateDDMMMYYYY(rawCurrExp)}).`);
        }
      } else if (rawCurrExp && !rawComp) {
        const today = new Date();
        const currD = new Date(rawCurrExp);
        const daysRemaining = Math.ceil((currD - today) / (1000 * 60 * 60 * 24));

        if (daysRemaining < 0) {
          statusTheme = 'rose';
          statusBadge = 'QUALIFICATION EXPIRED';
          statusClass = 'bg-rose-600';
          calcNotes.unshift(`Qualification expired on ${formatDateDDMMMYYYY(rawCurrExp)}. Recurrent retraining required before line flight.`);
        } else if (daysRemaining <= 30) {
          statusTheme = 'amber';
          statusBadge = 'EXPIRING SOON (< 30 DAYS)';
          statusClass = 'bg-amber-600';
          calcNotes.push(`Warning: Qualification expires in ${daysRemaining} day(s) (${formatDateDDMMMYYYY(rawCurrExp)}). Roster recurrent training module before end of month.`);
        }
      }

      return {
        calculationNotes: calcNotes,
        statusTheme,
        statusBadge,
        statusClass,
        headlineTitle: 'RECURRENT EXPIRY DATE',
        headlineValue: expiry,
        targetClockLabel: 'Qualification Module:',
        targetClockValue: String(courseName).toUpperCase(),
        breakdownGrid: [
          { label: 'COMPLETION DATE', value: completionDateStr },
          { label: 'MODULE CATEGORY', value: categoryDisplay },
          { label: 'RENEWAL RULE', value: ruleDisplay }
        ],
        auditNotes: ['Grounded in CAAM CAD 6.9.4 & OM-D Chapter 2 Recurrent Standards.']
      };
    }

    case 'recency': {
      const isCompliant = rawResult ? !!rawResult.isCompliant : true;
      const rank = rawResult ? (rawResult.rank || 'PIC') : 'PIC';
      statusTheme = isCompliant ? 'emerald' : 'rose';

      const headlineValue = isCompliant
        ? (rawResult && rawResult.daysRemaining !== undefined ? `${rawResult.daysRemaining} DAYS REMAINING` : '3 / 3 LANDINGS MET')
        : 'RECENCY LAPSED';

      const targetClockLabel = rank === 'PIC' ? 'Next Required Landing Cutoff (45d/90d)' : 'Statutory 90-Day Cutoff';
      const rawCutoff = rawResult && rawResult.nextRequiredLandingCutoff ? rawResult.nextRequiredLandingCutoff : '90-Day Rolling Window';
      const targetClockValue = formatDateDDMMMYYYY(rawCutoff);

      const grid = rawResult && rawResult.breakdownGrid ? rawResult.breakdownGrid : [
        { label: '90-DAY LANDINGS', value: rawResult && rawResult.landingsIn90Days !== undefined ? `${rawResult.landingsIn90Days} / 3 Completed` : '3 / 3 Completed' },
        { label: 'LAST PF LANDING', value: rawResult && rawResult.daysSinceLastLanding !== undefined ? `${rawResult.daysSinceLastLanding}d ago (${formatDateDDMMMYYYY(rawResult.mostRecentLandingDate)})` : 'None Recorded' },
        { label: 'VARIANT STATUS', value: 'Single Fleet' }
      ];

      const landingsCount = rawResult && typeof rawResult.landingsIn90Days === 'number' ? rawResult.landingsIn90Days : null;
      const daysSince = rawResult && typeof rawResult.daysSinceLastLanding === 'number' ? rawResult.daysSinceLastLanding : null;
      const isPic45 = rawResult && rawResult.pic45Status && rawResult.pic45Status.isLapsed;
      const isVar = rawResult && rawResult.variantStatus && rawResult.variantStatus.isLapsed;
      const isShort90CountOnly = !isCompliant && !isPic45 && !isVar && landingsCount !== null && landingsCount < 3 && daysSince !== null && daysSince <= 45;

      const calcNotes = (rawResult && rawResult.notes && Array.isArray(rawResult.notes)) ? [...rawResult.notes] : [];
      if (isCompliant) {
        calcNotes.push('CAD 6 & OM-A 5.3.4 Recency Cleared. 3 PF landings in 90 days.');
      } else if (isShort90CountOnly) {
        const remaining = 3 - landingsCount;
        calcNotes.unshift(
          `Only ${landingsCount} / 3 PF landings logged in preceding 90 days (most recent ${daysSince}d ago, within 45d). ${remaining} more PF landing${remaining === 1 ? '' : 's'} required before normal line operations, or enter all 3 recent landing dates.`
        );
      } else {
        const reason = isPic45 ? 'Captain 45d Rule' : (isVar ? 'MFF Variant Rule' : (landingsCount !== null && landingsCount < 3 ? `Only ${landingsCount} / 3 PF Landings in 90d` : 'CAD 6 90d Rule'));
        const fp = rawResult && rawResult.requalificationFootprint ? ` Req: ${rawResult.requalificationFootprint.summary}` : '';
        calcNotes.unshift(`CAD 6 / OM-A Lapsed (${reason}).${fp}`);
      }

      const auditFooter = isShort90CountOnly
        ? `Only ${landingsCount} / 3 PF landings in preceding 90 days (CAD 6 / OM-A 5.3.4).`
        : 'Grounded in CAAM CAD 6 Part 1 & OM-A 5.3.4.';

      return {
        calculationNotes: calcNotes,
        statusTheme,
        statusBadge: isCompliant ? 'RECENCY CLEARED' : 'RECENCY LAPSED',
        headlineTitle: 'LANDING RECENCY STATUS',
        headlineValue,
        targetClockLabel,
        targetClockValue,
        breakdownGrid: grid,
        auditNotes: [auditFooter]
      };
    }

    case 'standby': {
      const isAirport = rawResult ? (rawResult.caseType === 'AIRPORT_STANDBY' || rawResult.standbyLocation === 'AIRPORT') : false;
      const isCaseB = rawResult ? (rawResult.caseType === 'CASE_B') : false;
      const isExceeded = rawResult && rawResult.warnings && rawResult.warnings.length > 0;
      const isFdpExhausted = isAirport && rawResult && rawResult.netPermissibleFDPHours <= 0;
      
      let statusTheme = 'emerald';
      let statusBadge = isAirport
        ? 'AIRPORT STANDBY (1:1 DUTY)'
        : (isCaseB ? 'CASE B (>= 6H STBY)' : 'CASE A (< 6H STBY)');
      let statusClass = 'bg-emerald-600';

      if (isExceeded) {
        statusTheme = 'rose';
        statusBadge = isFdpExhausted ? 'AIRPORT FDP EXHAUSTED' : 'STBY LIMIT EXCEEDED (>12H)';
        statusClass = 'bg-rose-600';
      } else if (isCaseB || (isAirport && rawResult && rawResult.fdpDeductionHours > 0)) {
        statusTheme = 'amber';
        statusClass = 'bg-amber-600';
      }

      const fdp = rawResult ? `${rawResult.netPermissibleFDPFormatted || '13:00'} HOURS` : '13:00 HOURS';
      
      let cutoffStr = '18:00 UTC / 02:00 MYT';
      let utcS = '';
      if (rawResult && (rawResult.cutoffTimestampUTC || rawResult.cutoffTimestampUtc)) {
        const utcRaw = rawResult.cutoffTimestampUTC || rawResult.cutoffTimestampUtc;
        const uParts = utcRaw.split(' ');
        if (uParts.length >= 2) {
          utcS = `${uParts[1]} UTC`;
        } else {
          utcS = `${utcRaw} UTC`;
        }
      }

      let localS = '';
      if (rawResult && rawResult.cutoffTimestampLocal) {
        const lParts = rawResult.cutoffTimestampLocal.split(' ');
        localS = lParts.length >= 2 ? `${lParts[1]} MYT` : `${rawResult.cutoffTimestampLocal} MYT`;
      }

      if (utcS && localS) {
        cutoffStr = `${utcS} / ${localS}`;
      } else if (localS) {
        cutoffStr = localS;
      } else if (utcS) {
        cutoffStr = utcS;
      }

      const standbyDurationStr = rawResult && rawResult.standbyDurationFormatted 
        ? `${rawResult.standbyDurationFormatted.replace(':', 'h ')}m` 
        : '04h 00m';

      const deductionStr = rawResult && rawResult.fdpDeductionFormatted 
        ? `${rawResult.fdpDeductionFormatted.replace(':', 'h ')}m` 
        : '00h 00m';

      const caseRationaleStr = isAirport
        ? `Airport Readiness\nFDP Clock From Start`
        : (isCaseB
          ? `Case B (≥ 6h)\n${deductionStr} Excess Deducted`
          : `Case A (< 6h)\nNo Deduction Required`);

      const calcNotes = (rawResult && rawResult.notes && Array.isArray(rawResult.notes)) ? [...rawResult.notes] : [];
      if (isExceeded && rawResult && rawResult.warnings) {
        calcNotes.push(...rawResult.warnings);
      }
      return {
        calculationNotes: calcNotes,
        statusTheme,
        statusBadge,
        statusClass,
        headlineTitle: 'NET PERMISSIBLE FDP',
        headlineValue: fdp,
        targetClockLabel: 'Latest On-Chocks Cutoff:',
        targetClockValue: cutoffStr,
        breakdownGrid: [
          { label: 'STANDBY DURATION', value: standbyDurationStr },
          { label: 'FDP DEDUCTION', value: deductionStr },
          { label: 'CASE RATIONALE', value: caseRationaleStr }
        ],
        auditNotes: ['Grounded in CAAM CAD 1901 Section 2.11 Standby FDP Adjustments.']
      };
    }

      case 'max-fdp': {
      const isProhibited = rawResult ? !!rawResult.isProhibited : false;
      let statusTheme = 'emerald';
      let statusBadge = isProhibited ? 'PROHIBITED OPERATIONAL' : 'COMPLIANT (CAD 1901)';
      let statusClass = isProhibited ? 'bg-rose-600' : 'bg-emerald-600';

      if (isProhibited) statusTheme = 'rose';

      const fdp = isProhibited
        ? 'PROHIBITED'
        : (rawResult && rawResult.finalMaxPermissibleFDPFormatted ? `${rawResult.finalMaxPermissibleFDPFormatted} HOURS` : '13:00 HOURS');

      let cutoffStr = isProhibited ? 'NOT APPLICABLE' : '18:15 UTC / 02:15 MYT';
      if (!isProhibited && rawResult && rawResult.cutoffTimestampUTC && rawResult.cutoffTimestampLocal) {
        const uParts = rawResult.cutoffTimestampUTC.split(' ');
        const lParts = rawResult.cutoffTimestampLocal.split(' ');
        const utcS = uParts.length >= 2 ? `${uParts[1]} UTC` : `${rawResult.cutoffTimestampUTC} UTC`;
        const localS = lParts.length >= 2 ? `${lParts[1]} MYT` : `${rawResult.cutoffTimestampLocal} MYT`;
        cutoffStr = `${utcS} / ${localS}`;
      }

      const baseFdpStr = rawResult && rawResult.baseAllowableFDPFormatted
        ? `${rawResult.baseAllowableFDPFormatted.replace(':', 'h ')}m`
        : '13h 00m';

      const extStr = rawResult && rawResult.totalExtensionsFormatted
        ? `${rawResult.totalExtensionsFormatted.replace(':', 'h ')}m`
        : '00h 00m';

      const basisStr = rawResult
        ? `${rawResult.acclimatisedStatus || 'Acclimatised'}\nBand ${rawResult.timeBand || '0600-0759'}`
        : 'Acclimatised\nBand 0600-0759';

      const calcNotes = (rawResult && rawResult.notes && Array.isArray(rawResult.notes)) ? [...rawResult.notes] : [];
      if (isProhibited && rawResult && rawResult.prohibitionReason && !calcNotes.includes(rawResult.prohibitionReason)) {
        calcNotes.unshift(rawResult.prohibitionReason);
      }
      return {
        calculationNotes: calcNotes,
        statusTheme,
        statusBadge,
        statusClass,
        headlineTitle: 'MAX ALLOWABLE FDP',
        headlineValue: fdp,
        targetClockLabel: 'Latest On-Chocks Cutoff:',
        targetClockValue: cutoffStr,
        breakdownGrid: [
          { label: 'BASE ALLOWABLE FDP', value: baseFdpStr },
          { label: 'EXTENSIONS CREDIT', value: extStr },
          { label: 'CALCULATION BASIS', value: basisStr }
        ],
        auditNotes: ['Grounded in CAAM CAD 1901 Table A/B & OM-A Section 7.5.']
      };
    }

    case 'pre-flight-rest': {
      const isReduced = rawResult ? (rawResult.appliedReductionHours > 0) : false;
      const hasWarnings = rawResult && rawResult.warnings && rawResult.warnings.length > 0;

      statusTheme = isReduced ? 'amber' : (hasWarnings ? 'amber' : 'emerald');

      const restVal = rawResult
        ? (rawResult.finalRequiredRestFormatted ? `${rawResult.finalRequiredRestFormatted} HOURS` : '12:00 HOURS')
        : '12:00 HOURS';

      let reportStr = '06:00 UTC / 14:00 MYT';
      if (rawResult && rawResult.earliestReportUTC && rawResult.earliestReportLocal) {
        const uParts = rawResult.earliestReportUTC.split(' ');
        const lParts = rawResult.earliestReportLocal.split(' ');
        const utcS = uParts.length >= 2 ? `${uParts[1]} UTC` : `${rawResult.earliestReportUTC} UTC`;
        const localS = lParts.length >= 2 ? `${lParts[1]} MYT` : `${rawResult.earliestReportLocal} MYT`;
        reportStr = `${utcS} / ${localS}`;
      }

      const dutyStr = rawResult && rawResult.precedingDutyFormatted
        ? `${rawResult.precedingDutyFormatted.replace(':', 'h ')}m`
        : '10h 00m';

      const travelStr = rawResult && rawResult.excessTravelFormatted
        ? `+${rawResult.excessTravelFormatted.replace(':', 'h ')}m`
        : '+00h 00m';

      const redStr = rawResult && rawResult.appliedReductionFormatted
        ? `-${rawResult.appliedReductionFormatted.replace(':', 'h ')}m`
        : '-00h 00m';

      const calcNotes = (rawResult && rawResult.notes && Array.isArray(rawResult.notes)) ? [...rawResult.notes] : [];
      if (rawResult && rawResult.warnings && Array.isArray(rawResult.warnings)) {
        calcNotes.push(...rawResult.warnings);
      }

      return {
        calculationNotes: calcNotes,
        statusTheme,
        headlineTitle: 'PRE-FLIGHT MINIMUM REST',
        headlineValue: restVal,
        targetClockLabel: 'Earliest Reporting Time:',
        targetClockValue: reportStr,
        breakdownGrid: [
          { label: 'PRECEDING DUTY', value: dutyStr },
          { label: 'TRAVEL ADDITION', value: travelStr },
          { label: 'REST REDUCTION', value: redStr }
        ],
        auditNotes: ['Grounded in CAAM CAD 1901 Section 2.14 & OM-A Section 7.5.12.']
      };
    }

    case 'cumulative': {
      const isExceeded = rawResult ? (rawResult.isCleared === false || rawResult.duty7?.isExceeded || rawResult.duty14?.isExceeded || rawResult.duty28?.isExceeded || rawResult.flight28?.isExceeded) : false;
      statusTheme = isExceeded ? 'rose' : 'emerald';

      const d7Current = rawResult?.duty7?.currentFormatted || '55:00';
      const d7Cap = rawResult?.duty7?.limitFormatted || '55:00';
      const d7Remaining = rawResult?.duty7?.remainingFormatted || '00:00';

      const d14Current = rawResult?.duty14?.currentFormatted || '95:00';
      const d14Cap = rawResult?.duty14?.limitFormatted || '95:00';

      const d28Current = rawResult?.duty28?.currentFormatted || '190:00';
      const d28Cap = rawResult?.duty28?.limitFormatted || '190:00';

      const f28Current = rawResult?.flight28?.currentFormatted || '100:00';
      const f28Cap = rawResult?.flight28?.limitFormatted || '100:00';

      const calcNotes = (rawResult && rawResult.notes && Array.isArray(rawResult.notes)) ? [...rawResult.notes] : [];
      if (rawResult && rawResult.warnings && Array.isArray(rawResult.warnings)) {
        calcNotes.push(...rawResult.warnings);
      }

      return {
        calculationNotes: calcNotes,
        statusTheme,
        headlineTitle: '7-DAY CUMULATIVE DUTY',
        headlineValue: `${d7Current} / ${d7Cap}`,
        targetClockLabel: '7-Day Rolling Duty Budget:',
        targetClockValue: isExceeded ? 'BUDGET EXCEEDED' : `${d7Remaining} Hours Margin Remaining`,
        breakdownGrid: [
          { label: '14-DAY DUTY (CAP 95H)', value: `${d14Current} / ${d14Cap}` },
          { label: '28-DAY DUTY (CAP 190H)', value: `${d28Current} / ${d28Cap}` },
          { label: '28-DAY FLIGHT (CAP 100H)', value: `${f28Current} / ${f28Cap}` }
        ],
        auditNotes: ['Grounded in CAAM CAD 1901 Rolling Flight & Duty Time Caps.']
      };
    }
  }

  return null;
}


export const BASE_CITATIONS = {
  medical: 'Grounded in CAAM CAD 1 PEL Section 1.2.5.2 & OM-A 5.1.4.4.',
  ppc: 'Grounded in CAAM CAD 6.9.4.4, CAD 1 PEL 2.1.5.10 & OM-A 5.1.4.6.',
  recurrent: 'Grounded in CAAM CAD 6.9.4 & OM-D Chapter 2 Recurrent Standards.',
  recency: 'Grounded in CAAM CAD 6 Part 1 & OM-A 5.3.4.',
  standby: 'Grounded in CAAM CAD 1901 Section 2.11 Standby FDP Adjustments.',
  maxfdp: 'Grounded in CAAM CAD 1901 Table A/B & OM-A Section 7.5.',
  preflight: 'Grounded in CAAM CAD 1901 Section 2.14 & OM-A Section 7.5.12.',
  cumulative: 'Grounded in CAAM CAD 1901 Rolling Flight & Duty Time Caps.'
};

export function updateSlot4Audit(toolId, calculationNotes = [], baseCitation = '') {
  const keyMap = {
    'medical': 'medical',
    'ppc': 'ppc',
    'recurrent': 'recurrent',
    'recency': 'recency',
    'standby': 'standby',
    'maxfdp': 'maxfdp',
    'max-fdp': 'maxfdp',
    'preflight': 'preflight',
    'pre-flight-rest': 'preflight',
    'cumulative': 'cumulative'
  };
  const suffix = keyMap[toolId] || toolId;
  const targetCitation = baseCitation || BASE_CITATIONS[suffix] || '';
  const auditTextEl = document.getElementById(`output-audit-text-${suffix}`);
  const triggerBtn = document.getElementById(`btn-audit-notes-trigger-${suffix}`);
  const overlayContent = document.getElementById(`audit-overlay-content-${suffix}`);

  // 1. Footer paragraph strictly displays brief base citation only
  if (auditTextEl && targetCitation) {
    auditTextEl.innerText = targetCitation;
  }

  // 2. Unhide [ Notes ] trigger button ONLY if there are dynamic calculationNotes
  const rawNotes = Array.isArray(calculationNotes) ? calculationNotes : (calculationNotes ? [String(calculationNotes)] : []);
  const notesArr = Array.from(new Set(rawNotes.filter(Boolean)));
  if (notesArr.length > 0) {
    if (triggerBtn) triggerBtn.classList.remove('hidden');
    if (overlayContent) {
      overlayContent.innerHTML = notesArr.map(note => `<div class="flex items-start gap-2 py-1.5 border-b border-slate-200/80 dark:border-slate-800/50"><span class="text-blue-600 dark:text-blue-400 font-bold shrink-0">•</span><span class="leading-snug text-slate-700 dark:text-slate-300">${note}</span></div>`).join('');
    }
  } else {
    // Keep it clean and simple — keep Notes button hidden when no calculation notes exist
    if (triggerBtn) triggerBtn.classList.add('hidden');
    if (overlayContent) {
      overlayContent.innerHTML = '<p class="text-slate-400 dark:text-slate-500 italic py-2">No additional calculation notes for this entry.</p>';
    }
  }
}

function renderToolsOutputCardForTool(toolType, normalized) {
  if (!normalized) return;

  const keyMap = {
    'medical': 'medical',
    'ppc': 'ppc',
    'recurrent': 'recurrent',
    'recency': 'recency',
    'standby': 'standby',
    'maxfdp': 'maxfdp',
    'max-fdp': 'maxfdp',
    'preflight': 'preflight',
    'pre-flight-rest': 'preflight',
    'cumulative': 'cumulative'
  };

  const suffix = keyMap[toolType] || toolType;

  const themeMap = {
    'emerald': {
      heroBg: 'bg-emerald-500',
      clockBg: 'bg-emerald-100 dark:bg-emerald-900/50',
      clockText: 'text-emerald-600 dark:text-emerald-500'
    },
    'amber': {
      heroBg: 'bg-amber-500',
      clockBg: 'bg-amber-100 dark:bg-amber-900/50',
      clockText: 'text-amber-600 dark:text-amber-500'
    },
    'rose': {
      heroBg: 'bg-rose-600',
      clockBg: 'bg-rose-100 dark:bg-rose-900/50',
      clockText: 'text-rose-600 dark:text-rose-500'
    }
  };

  const theme = themeMap[normalized.statusTheme] || themeMap['emerald'];

  // Slot 1: Hero Banner
  const heroEl = document.getElementById(`output-slot-1-hero-${suffix}`);
  const titleEl = document.getElementById(`output-hero-title-${suffix}`);
  const subtitleEl = document.getElementById(`output-hero-subtitle-${suffix}`);

  if (heroEl) heroEl.className = `p-4 ${theme.heroBg} text-white transition-colors duration-300 rounded-t-2xl`;
  if (titleEl) titleEl.innerText = normalized.headlineTitle || `${suffix.toUpperCase()} RESULTS`;
  if (subtitleEl) subtitleEl.innerText = normalized.headlineValue || normalized.statusBadge || 'VALID / CLEARED';

  // Slot 2: Target Window / Clock
  const clockSlotEl = document.getElementById(`output-slot-2-clock-${suffix}`);
  const clockLabelEl = document.getElementById(`output-clock-label-${suffix}`);
  const clockValEl = document.getElementById(`output-clock-value-${suffix}`);

  if (clockSlotEl) clockSlotEl.className = `p-3.5 ${theme.clockBg} border-b border-slate-200 dark:border-slate-800 flex items-center justify-between`;
  if (clockLabelEl) clockLabelEl.innerText = normalized.targetClockLabel || 'Target Window / Deadline:';
  if (clockValEl) {
    clockValEl.innerText = normalized.targetClockValue || '--:--';
    clockValEl.className = `text-sm font-extrabold ${theme.clockText} font-sans`;
  }

  // Slot 3: Breakdown Grid (3 items)
  const items = normalized.breakdownGrid || [];
  for (let i = 1; i <= 3; i++) {
    const lblEl = document.getElementById(`grid-label-${i}-${suffix}`);
    const valEl = document.getElementById(`grid-value-${i}-${suffix}`);

    if (i <= items.length && items[i - 1]) {
      if (lblEl) lblEl.innerText = items[i - 1].label || '';
      if (valEl) {
        valEl.innerText = items[i - 1].value || '';
        valEl.className = 'text-xs font-bold text-slate-800 dark:text-slate-100 font-sans text-right whitespace-pre-line';
      }
    } else {
      if (lblEl) lblEl.innerText = '';
      if (valEl) valEl.innerText = '';
    }
  }

  // Slot 4: Brief Base Citation & Audit Overlay Routing (Strictly base citation in footer, calcNotes ONLY in overlay)
  const calcNotes = (normalized && normalized.calculationNotes && Array.isArray(normalized.calculationNotes)) ? normalized.calculationNotes : [];
  const baseCitation = BASE_CITATIONS[suffix] || (normalized && normalized.auditNotes ? (Array.isArray(normalized.auditNotes) ? normalized.auditNotes[0] : normalized.auditNotes) : '');
  updateSlot4Audit(suffix, calcNotes, baseCitation);
}

export function renderNormalizedOutput(normalized) {
  renderToolsOutputCardForTool(toolsState.activeToolId, normalized);
}

export function renderToolsOutputCard(normalized) {
  renderToolsOutputCardForTool(toolsState.activeToolId, normalized);
}

// ==================================================================
// CATEGORY & TOOL SWITCHERS
// ==================================================================
export function normalizeToolCardId(rawId) {
  if (!rawId) return 'tool-card-medical';
  const s = String(rawId).toLowerCase().replace('_', '-').trim();
  if (s.includes('med')) return 'tool-card-medical';
  if (s.includes('ppc') || s.includes('lpc')) return 'tool-card-ppc';
  if (s.includes('recurrent')) return 'tool-card-recurrent';
  if (s.includes('recency')) return 'tool-card-recency';
  if (s.includes('standby') || s.includes('stby')) return 'tool-card-standby';
  if (s.includes('max') || s.includes('fdp')) return 'tool-card-maxfdp';
  if (s.includes('pre') || s.includes('rest')) return 'tool-card-preflight';
  if (s.includes('cum')) return 'tool-card-cumulative';
  return s.startsWith('tool-card-') ? s : 'tool-card-' + s;
}

export function switchToolCategory(category) {
  toolsState.activeCategory = category;

  const tabA = document.getElementById('cat-tab-qualifications');
  const tabB = document.getElementById('cat-tab-dutyrest');
  const paneA = document.getElementById('cat-pane-qualifications');
  const paneB = document.getElementById('cat-pane-dutyrest');

  const activeTabClass = 'cat-tab-btn active py-2.5 px-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 text-center flex items-center justify-center gap-1.5 bg-blue-600 text-white shadow-md cursor-pointer';
  const inactiveTabClass = 'cat-tab-btn py-2.5 px-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 text-center flex items-center justify-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer';

  if (category === 'qualifications') {
    if (tabA) { tabA.className = activeTabClass; tabA.setAttribute('aria-selected', 'true'); }
    if (tabB) { tabB.className = inactiveTabClass; tabB.setAttribute('aria-selected', 'false'); }
    if (paneA) paneA.classList.remove('hidden');
    if (paneB) paneB.classList.add('hidden');
    switchActiveTool('tool-card-medical');
  } else {
    if (tabA) { tabA.className = inactiveTabClass; tabA.setAttribute('aria-selected', 'false'); }
    if (tabB) { tabB.className = activeTabClass; tabB.setAttribute('aria-selected', 'true'); }
    if (paneA) paneA.classList.add('hidden');
    if (paneB) paneB.classList.remove('hidden');
    switchActiveTool('tool-card-standby');
  }
}

export function switchActiveTool(rawId) {
  const toolId = normalizeToolCardId(rawId);
  toolsState.activeToolId = toolId;

  // Update pills
  const allPills = document.querySelectorAll('.subtab-pill');
  allPills.forEach(pill => {
    pill.classList.remove('active', 'border-blue-500/40', 'bg-blue-500/20', 'text-blue-400', 'dark:text-blue-300');
    pill.classList.add('border-slate-300', 'dark:border-slate-700', 'bg-slate-200/60', 'dark:bg-slate-800/60', 'text-slate-600', 'dark:text-slate-400');
  });

  const activePillIdMap = {
    'tool-card-medical': 'pill-tool-medical',
    'tool-card-ppc': 'pill-tool-ppc',
    'tool-card-recurrent': 'pill-tool-recurrent',
    'tool-card-recency': 'pill-tool-recency',
    'tool-card-standby': 'pill-tool-standby',
    'tool-card-maxfdp': 'pill-tool-maxfdp',
    'tool-card-preflight': 'pill-tool-preflight',
    'tool-card-cumulative': 'pill-tool-cumulative'
  };

  const pillId = activePillIdMap[toolId];
  if (pillId) {
    const activePill = document.getElementById(pillId);
    if (activePill) {
      activePill.classList.add('active', 'border-blue-500/40', 'bg-blue-500/20', 'text-blue-400', 'dark:text-blue-300');
      activePill.classList.remove('border-slate-300', 'dark:border-slate-700', 'bg-slate-200/60', 'dark:bg-slate-800/60', 'text-slate-600', 'dark:text-slate-400');
    }
  }

  // Hide all tool cards, show active
  const allCards = document.querySelectorAll('.tool-card');
  allCards.forEach(card => {
    card.classList.add('hidden');
    card.classList.remove('active');
    const inner3d = card.querySelector('.card-3d-inner');
    if (inner3d) inner3d.classList.remove('is-flipped');
  });

  const targetCard = document.getElementById(toolId);
  if (targetCard) {
    targetCard.classList.remove('hidden');
    targetCard.classList.add('active');
  }
}

export function resetToolInputs(toolId) {
  // Flip card back if flipped
  const keyMap = {
    'tool-card-medical': 'medical',
    'tool-card-ppc': 'ppc',
    'tool-card-recurrent': 'recurrent',
    'tool-card-recency': 'recency',
    'tool-card-standby': 'standby',
    'tool-card-maxfdp': 'maxfdp',
    'tool-card-preflight': 'preflight',
    'tool-card-cumulative': 'cumulative'
  };

  const key = keyMap[toolId] || toolId;
  flipCardBackToInput(key);

  if (key === 'medical') {
    const dobIn = document.getElementById('input-med-dob');
    const examIn = document.getElementById('input-med-exam-date');
    const expIn = document.getElementById('input-med-current-expiry');
    if (dobIn) dobIn.value = '';
    if (examIn) examIn.value = '';
    if (expIn) expIn.value = '';

    const dobDisplay = document.getElementById('input-med-dob-display');
    if (dobDisplay) dobDisplay.innerText = 'Select DOB';
    const examDisplay = document.getElementById('input-med-exam-date-display');
    if (examDisplay) examDisplay.innerText = 'Select Date';
    const expiryDisplay = document.getElementById('input-med-current-expiry-display');
    if (expiryDisplay) expiryDisplay.innerText = 'Select Expiry';
  } else if (key === 'ppc') {
    const cIn = document.getElementById('input-ppc-conduct-date');
    const eIn = document.getElementById('input-ppc-expiry-date');
    if (cIn) cIn.value = '';
    if (eIn) eIn.value = '';

    const cDisplay = document.getElementById('input-ppc-conduct-date-display');
    if (cDisplay) cDisplay.innerText = 'Select Date';
    const eDisplay = document.getElementById('input-ppc-expiry-date-display');
    if (eDisplay) eDisplay.innerText = 'Select Date';
  } else if (key === 'recurrent') {
    const cIn = document.getElementById('input-recurrent-conduct-date');
    if (cIn) cIn.value = '';
    const eIn = document.getElementById('input-recurrent-expiry-date');
    if (eIn) eIn.value = '';

    const cDisplay = document.getElementById('input-recurrent-conduct-date-display');
    if (cDisplay) cDisplay.innerText = 'Select Date';
    const eDisplay = document.getElementById('input-recurrent-expiry-date-display');
    if (eDisplay) eDisplay.innerText = 'Select Date';
    const lbl = document.getElementById('recurrent-selected-course-label');
    if (lbl) lbl.innerText = 'Line Check (LC)';
    toolsState.recurrentCourseKey = 'LINE_CHECK';
    toolsState.recurrentCourseName = 'Line Check (LC)';
    toolsState.recurrentCourseCat = 'Annual Check';
  } else if (key === 'recency') {
    const capInput = document.getElementById('input-recency-capacity');
    if (capInput) capInput.value = 'PIC';

    const flightDateInput = document.getElementById('input-recency-flight-date');
    if (flightDateInput) flightDateInput.value = '';

    const l1Input = document.getElementById('input-recency-l1-date');
    if (l1Input) l1Input.value = '';

    const l2Input = document.getElementById('input-recency-l2-date');
    if (l2Input) l2Input.value = '';

    const l3Input = document.getElementById('input-recency-l3-date');
    if (l3Input) l3Input.value = '';

    const varDateInput = document.getElementById('input-recency-variant-date');
    if (varDateInput) varDateInput.value = '';

    const capDisplay = document.getElementById('btn-recency-capacity-display');
    if (capDisplay) capDisplay.innerText = 'Captain (PIC)';

    const flightDateDisplay = document.getElementById('input-recency-flight-date-display');
    if (flightDateDisplay) flightDateDisplay.innerText = 'Select Date';

    const l1Display = document.getElementById('input-recency-l1-date-display');
    if (l1Display) l1Display.innerText = 'Landing 1';

    const l2Display = document.getElementById('input-recency-l2-date-display');
    if (l2Display) l2Display.innerText = 'Landing 2';

    const l3Display = document.getElementById('input-recency-l3-date-display');
    if (l3Display) l3Display.innerText = 'Landing 3';

    const varDateDisplay = document.getElementById('input-recency-variant-date-display');
    if (varDateDisplay) varDateDisplay.innerText = 'Select Date';

    setRecencyMultiVariant(false);
  } else if (key === 'standby') {
    setStandbyLocation('HOME');
    const locIn = document.getElementById('input-standby-location');
    const locDisp = document.getElementById('btn-standby-location-display');
    if (locIn) locIn.value = 'HOME';
    if (locDisp) locDisp.textContent = 'Home';

    const secIn = document.getElementById('input-standby-sectors');
    const secDisp = document.getElementById('btn-standby-sectors-display');
    if (secIn) secIn.value = '1';
    if (secDisp) secDisp.textContent = '1 Sector';

    const startIn = document.getElementById('input-standby-start-time') || document.getElementById('input-stby-start-time');
    const reportIn = document.getElementById('input-standby-report-time') || document.getElementById('input-stby-callout-time');
    const startDisp = document.getElementById('btn-standby-start-display');
    const reportDisp = document.getElementById('btn-standby-report-display');
    if (startIn) startIn.value = '06:00';
    if (reportIn) reportIn.value = '12:00';
    if (startDisp) startDisp.textContent = '06:00';
    if (reportDisp) reportDisp.textContent = '12:00';
  } else if (key === 'maxfdp' || key === 'max-fdp') {
    toolsState.maxfdpLongestSector = 0;
    toolsState.maxfdpSplitDutyRestHours = 0;
    toolsState.maxfdpInflightRestHours = 0;
    toolsState.maxfdpCrewCount = 2;
    toolsState.maxfdpPrecedingRest = 'UP_TO_18_OR_OVER_30';

    const rIn = document.getElementById('input-maxfdp-report-time');
    const rDisp = document.getElementById('btn-maxfdp-report-display');
    if (rIn) rIn.value = '06:00';
    if (rDisp) rDisp.textContent = '06:00';

    const sIn = document.getElementById('input-maxfdp-sectors');
    const sDisp = document.getElementById('btn-maxfdp-sectors-display');
    if (sIn) sIn.value = '2';
    if (sDisp) sDisp.textContent = '2 Sectors';

    const aIn = document.getElementById('input-maxfdp-acclimatised');
    const aDisp = document.getElementById('btn-maxfdp-acclim-display');
    if (aIn) aIn.value = 'true';
    if (aDisp) aDisp.textContent = 'Acclimatised';

    const relIn = document.getElementById('input-maxfdp-relief');
    const relDisp = document.getElementById('btn-maxfdp-relief-display');
    if (relIn) relIn.value = 'NONE';
    if (relDisp) relDisp.textContent = 'None (Unaugmented)';

    const mLongestIn = document.getElementById('modal-maxfdp-longest-sector');
    const mSplitIn = document.getElementById('modal-maxfdp-split-rest');
    const mInflightIn = document.getElementById('modal-maxfdp-inflight-rest');
    const mCrewIn = document.getElementById('modal-maxfdp-crew-count');
    const mPrecIn = document.getElementById('modal-maxfdp-preceding-rest');
    if (mLongestIn) mLongestIn.value = '0';
    if (mSplitIn) mSplitIn.value = '0';
    if (mInflightIn) mInflightIn.value = '0';
    if (mCrewIn) mCrewIn.value = '2';
    if (mPrecIn) mPrecIn.value = 'UP_TO_18_OR_OVER_30';

    const mLongestDisp = document.getElementById('btn-modal-maxfdp-longest-display');
    const mSplitDisp = document.getElementById('btn-modal-maxfdp-split-display');
    const mInflightDisp = document.getElementById('btn-modal-maxfdp-inflight-display');
    const mCrewDisp = document.getElementById('btn-modal-maxfdp-crew-display');
    const mPrecDisp = document.getElementById('btn-modal-maxfdp-preceding-display');
    if (mLongestDisp) mLongestDisp.textContent = 'Standard Sector (< 7h)';
    if (mSplitDisp) mSplitDisp.textContent = 'None (0h)';
    if (mInflightDisp) mInflightDisp.textContent = '0.0 Hours';
    if (mCrewDisp) mCrewDisp.textContent = '2 Pilots (Standard Crew)';
    if (mPrecDisp) mPrecDisp.textContent = 'Up to 18h OR Over 30h';

    updateModifierInlineSelectionUI('modal-maxfdp-longest-sector', '0');
    updateModifierInlineSelectionUI('modal-maxfdp-split-rest', '0');
    updateModifierInlineSelectionUI('modal-maxfdp-inflight-rest', '0');
    updateModifierInlineSelectionUI('modal-maxfdp-crew-count', '2');
    updateModifierInlineSelectionUI('modal-maxfdp-preceding-rest', 'UP_TO_18_OR_OVER_30');

    const badge = document.getElementById('badge-maxfdp-advanced-status');
    const trigger = document.getElementById('btn-maxfdp-advanced-trigger');
    if (badge) {
      badge.textContent = 'Standard';
      badge.className = 'text-[10px] text-slate-400 font-medium';
    }
    if (trigger) {
      trigger.className = 'w-full py-2 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 text-xs font-semibold flex items-center justify-between cursor-pointer transition-all';
    }
  } else if (key === 'preflight') {
    const dutyIn = document.getElementById('input-preflight-duty-hours');
    const locIn = document.getElementById('input-preflight-location');
    const dutyEndIn = document.getElementById('input-preflight-duty-end-time');
    const travelIn = document.getElementById('input-preflight-travel-time');
    const discIn = document.getElementById('input-preflight-discretion-reduction');

    const dutyDisp = document.getElementById('btn-preflight-duty-display');
    const locDisp = document.getElementById('btn-preflight-loc-display');
    const dutyEndDisp = document.getElementById('btn-preflight-duty-end-display');
    const travelDisp = document.getElementById('btn-preflight-travel-display');
    const discDisp = document.getElementById('btn-preflight-discretion-display');

    if (dutyIn) dutyIn.value = '10';
    if (locIn) locIn.value = 'HOME';
    if (dutyEndIn) dutyEndIn.value = '18:00';
    if (travelIn) travelIn.value = '30';
    if (discIn) discIn.value = '0';

    if (dutyDisp) dutyDisp.textContent = '10 Hours';
    if (locDisp) locDisp.textContent = 'Home Base (KUL)';
    if (dutyEndDisp) dutyEndDisp.textContent = '18:00 MYT';
    if (travelDisp) travelDisp.textContent = '30 Mins';
    if (discDisp) discDisp.textContent = 'None (0h)';
  } else if (key === 'cumulative') {
    const d7In = document.getElementById('input-cum-duty-7d');
    const d14In = document.getElementById('input-cum-duty-14d');
    const d28In = document.getElementById('input-cum-duty-28d');
    const f28In = document.getElementById('input-cum-flight-28d');

    const d7Disp = document.getElementById('btn-cum-7d-display');
    const d14Disp = document.getElementById('btn-cum-14d-display');
    const d28Disp = document.getElementById('btn-cum-28d-display');
    const f28Disp = document.getElementById('btn-cum-flt28d-display');

    if (d7In) d7In.value = '55:00';
    if (d14In) d14In.value = '95:00';
    if (d28In) d28In.value = '190:00';
    if (f28In) f28In.value = '100:00';

    if (d7Disp) d7Disp.textContent = '55:00';
    if (d14Disp) d14Disp.textContent = '95:00';
    if (d28Disp) d28Disp.textContent = '190:00';
    if (f28Disp) f28Disp.textContent = '100:00';
  }
}

export function setToolsTab(tier, subTab) {
  if (tier === 'validity' || tier === 'qualifications') {
    switchToolCategory('qualifications');
  } else {
    switchToolCategory('dutyrest');
  }
}

export function getToolsState() {
  return toolsState;
}

export function getSectorCount() {
  return toolsState.sectorCount;
}

export function setSectorCount(count) {
  toolsState.sectorCount = count;
}

// ==================================================================
// MULTI-VARIANT / SFF / MFF TOGGLE
// ==================================================================
export function setRecencyMultiVariant(isMulti) {
  const cardEl = document.getElementById('tool-card-recency');
  const variantWrapper = document.getElementById('wrapper-recency-variant-date');
  const inputEl = document.getElementById('input-recency-multivariant');
  const singleBtn = document.getElementById('btn-recency-single-fleet');
  const multiBtn = document.getElementById('btn-recency-multi-variant');

  if (inputEl) inputEl.value = isMulti ? 'true' : 'false';

  const activeBtnClass = "py-1 px-2 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-700 shadow-sm transition-all cursor-pointer text-center";
  const inactiveBtnClass = "py-1 px-2 rounded-lg text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-all cursor-pointer text-center";

  if (isMulti) {
    if (multiBtn) multiBtn.className = activeBtnClass;
    if (singleBtn) singleBtn.className = inactiveBtnClass;
  } else {
    if (singleBtn) singleBtn.className = activeBtnClass;
    if (multiBtn) multiBtn.className = inactiveBtnClass;
  }

  // Delegate Card Expansion & Motion to Centralized animations.js Engine
  if (typeof window !== 'undefined' && window.CertiFlyAnimations?.animateRecencyCardExpansion) {
    window.CertiFlyAnimations.animateRecencyCardExpansion(cardEl, variantWrapper, isMulti);
  } else if (typeof animateRecencyCardExpansion === 'function') {
    animateRecencyCardExpansion(cardEl, variantWrapper, isMulti);
  } else {
    // Pure CSS Fallback
    const footnoteEl = document.getElementById('text-recency-footnote');
    if (isMulti) {
      if (cardEl) cardEl.style.height = '350px';
      if (variantWrapper) {
        variantWrapper.classList.remove('hidden');
        variantWrapper.style.opacity = '1';
      }
      if (footnoteEl) footnoteEl.classList.add('hidden');
    } else {
      if (cardEl) cardEl.style.height = '350px';
      if (variantWrapper) variantWrapper.classList.add('hidden');
      if (footnoteEl) footnoteEl.classList.remove('hidden');
    }
  }
}

// RECURRENT COURSE SELECTOR MODAL
// ==================================================================



export function filterRecurrentCourses(query) {
  const q = String(query).toLowerCase();
  const cards = document.querySelectorAll('.recurrent-item-card');
  cards.forEach(card => {
    const txt = card.innerText.toLowerCase();
    if (txt.includes(q)) {
      card.classList.remove('hidden');
    } else {
      card.classList.add('hidden');
    }
  });
}

// ==================================================================
// ENGINE SHORTCUT EXPORTS
// ==================================================================
export function calculateMedicalWindow(dob, conductDate) {
  return runToolCalculation('medical', { dob, examDate: conductDate });
}

export function calculateCourseExpiry(courseType, conductDate) {
  return runToolCalculation('recurrent', { courseType, completionDate: conductDate });
}

export function calculatePpcWindows(conductDate, expiryDate) {
  return runToolCalculation('ppc', { lpcConductDateStr: conductDate, currentLPCExpiryDateStr: expiryDate });
}

export function calculateFdpAndDiscretion(opts) {
  return runToolCalculation('max-fdp', opts);
}

export function getMaxAllowableFdp(reportTime, sectors) {
  return runToolCalculation('max-fdp', { reportTime, sectors });
}

export function renderSectorCardsUI() {}
export function clearSignatureCanvas() {}
export function populateCommanderSelect() {}

export function initToolsModule() {
  // Set default initial state
  switchToolCategory('qualifications');
}

// ==================================================================
// WINDOW GLOBAL BINDINGS
// ==================================================================

export function setStandbyLocation(loc) {
  toolsState.standbyLocation = loc;
  const inputLoc = document.getElementById('input-standby-location');
  if (inputLoc) inputLoc.value = loc;
  const btnDisp = document.getElementById('btn-standby-location-display');
  if (btnDisp) btnDisp.textContent = loc === 'AIRPORT' ? 'Airport' : 'Home';
  const btnHome = document.getElementById('btn-stby-loc-home');
  const btnAirport = document.getElementById('btn-stby-loc-airport');

  if (loc === 'HOME') {
    if (btnHome) btnHome.className = 'py-2 px-3 rounded-xl text-xs font-semibold bg-blue-600 text-white cursor-pointer';
    if (btnAirport) btnAirport.className = 'py-2 px-3 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 cursor-pointer';
  } else {
    if (btnAirport) btnAirport.className = 'py-2 px-3 rounded-xl text-xs font-semibold bg-blue-600 text-white cursor-pointer';
    if (btnHome) btnHome.className = 'py-2 px-3 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 cursor-pointer';
  }
}

export function setStandbySectors(sectors) {
  const count = parseInt(sectors, 10) || 1;
  toolsState.standbySectors = count;
  const inputSec = document.getElementById('input-standby-sectors');
  if (inputSec) inputSec.value = count.toString();
  const btnDisp = document.getElementById('btn-standby-sectors-display');
  if (btnDisp) btnDisp.textContent = count === 1 ? '1 Sector' : `${count} Sectors`;
}

if (typeof window !== 'undefined') {
  window.formatDateDDMMMYYYY = formatDateDDMMMYYYY;
  
  // EFB Modals
  window.openEfbYearSelectModal = openEfbYearSelectModal;
  window.openEfbDatePicker = openEfbDatePicker;
  window.closeEfbDatePicker = closeEfbDatePicker;
  window.renderEfbCalendarGrid = renderEfbCalendarGrid;
  window.changeEfbMonth = changeEfbMonth;
  window.setEfbDatePreset = setEfbDatePreset;
  window.selectEfbDate = selectEfbDate;

  window.openEfbTimePicker = openEfbTimePicker;
  window.closeEfbTimePicker = closeEfbTimePicker;
  window.confirmEfbTimePicker = confirmEfbTimePicker;
  window.stepEfbTimeHour = stepEfbTimeHour;
  window.stepEfbTimeMin = stepEfbTimeMin;
  window.setEfbTimePreset = setEfbTimePreset;
  window.openAuditOverlay = openAuditOverlay;
  window.closeAuditOverlay = closeAuditOverlay;
  window.updateSlot4Audit = updateSlot4Audit;
  window.BASE_CITATIONS = BASE_CITATIONS;
  window.openMaxFdpModifiersModal = openMaxFdpModifiersModal;
  window.closeMaxFdpModifiersModal = closeMaxFdpModifiersModal;
  window.confirmMaxFdpModifiers = confirmMaxFdpModifiers;
  window.toggleModifierAccordion = toggleModifierAccordion;
  window.updateModifierInlineSelectionUI = updateModifierInlineSelectionUI;
  window.selectModifierInlineOption = selectModifierInlineOption;

  window.openEfbSelectModal = openEfbSelectModal;
  window.closeEfbSelectModal = closeEfbSelectModal;
  window.selectEfbOption = selectEfbOption;

  window.openEfbNumberPicker = openEfbNumberPicker;
  window.closeEfbNumberPicker = closeEfbNumberPicker;
  window.stepEfbNumberVal = stepEfbNumberVal;
  window.confirmEfbNumberPicker = confirmEfbNumberPicker;

  // 3D Flip Handlers
  window.executeAndFlipCard = executeAndFlipCard;
  window.flipCardBackToInput = flipCardBackToInput;

  // Tool Switching & Calculations
  window.switchToolCategory = switchToolCategory;
  window.switchActiveTool = switchActiveTool;
  window.resetToolInputs = resetToolInputs;
  window.setStandbyLocation = setStandbyLocation;
  window.setStandbySectors = setStandbySectors;
  window.runToolCalculation = runToolCalculation;
  window.renderToolsOutputCard = renderToolsOutputCard;
  window.renderNormalizedOutput = renderNormalizedOutput;
  
  window.openRecurrentCourseModal = openRecurrentCourseModal;
  window.closeRecurrentCourseModal = closeRecurrentCourseModal;
  window.selectRecurrentCourse = selectRecurrentCourse;
  window.filterRecurrentCourses = filterRecurrentCourses;
window.setRecencyMultiVariant = setRecencyMultiVariant;

  window.setSectorCount = setSectorCount;
  window.getSectorCount = getSectorCount;
  window.getToolsState = getToolsState;
  window.toolsState = toolsState;
  window.initToolsModule = initToolsModule;
  window.calculateMedicalWindow = calculateMedicalWindow;
  window.calculateCourseExpiry = calculateCourseExpiry;
  window.calculatePpcWindows = calculatePpcWindows;
  window.calculateFdpAndDiscretion = calculateFdpAndDiscretion;
  window.getMaxAllowableFdp = getMaxAllowableFdp;
}

export function openAuditOverlay(toolKey) {
  const overlay = document.getElementById(`audit-overlay-${toolKey}`);
  if (!overlay) return;
  overlay.classList.remove('hidden');
  if (typeof window !== 'undefined' && window.CertiFlyAnimations && typeof window.CertiFlyAnimations.runAnime === 'function') {
    window.CertiFlyAnimations.runAnime({
      targets: overlay,
      translateY: ['100%', '0%'],
      opacity: [0, 1],
      duration: 250,
      easing: 'easeOutCubic'
    });
  } else if (typeof anime === 'function') {
    anime({
      targets: overlay,
      translateY: ['100%', '0%'],
      opacity: [0, 1],
      duration: 250,
      easing: 'easeOutCubic'
    });
  } else if (typeof anime === 'object' && anime && typeof anime.animate === 'function') {
    anime.animate(overlay, {
      translateY: ['100%', '0%'],
      opacity: [0, 1],
      duration: 250,
      ease: 'outCubic'
    });
  }
}

export function closeAuditOverlay(toolKey) {
  const overlay = document.getElementById(`audit-overlay-${toolKey}`);
  if (!overlay) return;
  const onDone = () => { overlay.classList.add('hidden'); };
  if (typeof window !== 'undefined' && window.CertiFlyAnimations && typeof window.CertiFlyAnimations.runAnime === 'function') {
    window.CertiFlyAnimations.runAnime({
      targets: overlay,
      translateY: ['0%', '100%'],
      opacity: [1, 0],
      duration: 200,
      easing: 'easeInCubic',
      onComplete: onDone,
      complete: onDone
    });
  } else if (typeof anime === 'function') {
    anime({
      targets: overlay,
      translateY: ['0%', '100%'],
      opacity: [1, 0],
      duration: 200,
      easing: 'easeInCubic',
      complete: onDone
    });
  } else if (typeof anime === 'object' && anime && typeof anime.animate === 'function') {
    anime.animate(overlay, {
      translateY: ['0%', '100%'],
      opacity: [1, 0],
      duration: 200,
      ease: 'inCubic',
      onComplete: onDone
    });
  } else {
    onDone();
  }
}

// ==================================================================







// Global backdrop dismissal handler for modals
if (typeof window !== 'undefined') {
  document.addEventListener('click', (event) => {
    if (event.target && event.target.id && event.target.id.endsWith('-modal')) {
      const modalId = event.target.id;
      if (modalId === 'efb-maxfdp-modifiers-modal') {
        closeMaxFdpModifiersModal();
      } else if (modalId === 'recurrent-course-modal' && typeof window.closeRecurrentCourseModal === 'function') {
        window.closeRecurrentCourseModal();
      } else if (modalId === 'efb-date-picker-modal' && typeof window.closeEfbDatePicker === 'function') {
        window.closeEfbDatePicker();
      } else if (modalId === 'efb-time-picker-modal' && typeof window.closeEfbTimePicker === 'function') {
        window.closeEfbTimePicker();
      } else if (modalId === 'efb-select-option-modal' && typeof window.closeEfbSelectModal === 'function') {
        window.closeEfbSelectModal();
      } else if (modalId === 'efb-number-picker-modal' && typeof window.closeEfbNumberPicker === 'function') {
        window.closeEfbNumberPicker();
      }
    }
  });
}
