// ./js/views/toolsUI.js (1812_R109) - CertiFly Tools View UI & Gesture Controller
// Developed by: Capt. Mohd Sallehuddin Zaidy
// CertiFly PWA - Flight Crew Compliance & Validity Calculator Suite

import { showAlertModal } from '../notifications.js';
import { initToolsModule, calculatePpcWindows, calculateCourseExpiry, calculateMedicalWindow, getMaxAllowableFdp, getSectorCount, setSectorCount, getToolsState, resetToolInputs, setStandbyLocation } from '../tools.js';
import { initToolsViewUI, switchActiveTool, dispatchActiveToolCalculation, switchToolCategory } from '../ui.js';

window.initToolsModule = function() {
  if (typeof initToolsModule === 'function') {
    initToolsModule();
  }
};

// ----------------------------------------------------------------------------
// SHARED 4-SLOT CARD-BACK & AUDIT OVERLAY TEMPLATE (STEP 1 CONSOLIDATION)
// ----------------------------------------------------------------------------

const TOOL_CARD_BACK_CONFIGS = [
  {
    key: 'medical',
    heroTitle: 'NEW MEDICAL EXPIRY',
    heroValue: '31 OCT 2026',
    clockLabel: '45-DAYS RENEWAL WINDOW',
    clockValue: '--:--',
    gridLabels: ['AGE AT EXAM', 'VALIDITY DURATION', 'CREW LIMITATION'],
    auditText: 'Grounded in CAAM CAD 1 PEL Section 1.2.5.2 & OM-A 5.1.4.4.'
  },
  {
    key: 'ppc',
    heroTitle: 'NEW PPC / LPC EXPIRY',
    heroValue: '31 JUL 2027',
    clockLabel: 'NEXT OPC WINDOW (4–8 MONTHS)',
    clockValue: '--:--',
    gridLabels: ['REVALIDATION RULE', 'NEXT OPC TARGET', 'OPERATING STATUS'],
    auditText: 'Grounded in CAAM CAD 6.9.4.4, CAD 1 PEL 2.1.5.10 & OM-A 5.1.4.6.'
  },
  {
    key: 'recurrent',
    heroTitle: 'RECURRENT EXPIRY DATE',
    heroValue: '31 DEC 2026',
    clockLabel: 'Qualification Module:',
    clockValue: 'LINE CHECK (LC)',
    gridLabels: ['COMPLETION DATE', 'MODULE CATEGORY', 'RENEWAL RULE'],
    auditText: 'Grounded in CAAM CAD 6.9.4 & OM-D Chapter 2 Recurrent Standards.'
  },
  {
    key: 'recency',
    heroTitle: 'LANDING RECENCY STATUS',
    heroValue: '3 / 3 LANDINGS MET',
    clockLabel: 'Next Required Landing Cutoff (45d/90d)',
    clockValue: '90-Day Rolling Window',
    gridLabels: ['90-DAY LANDINGS', 'LAST PF LANDING', 'VARIANT STATUS'],
    auditText: 'Grounded in CAAM CAD 6 Part 1 & OM-A 5.3.4.'
  },
  {
    key: 'standby',
    heroTitle: 'NET PERMISSIBLE FDP',
    heroValue: '13:00 HOURS',
    clockLabel: 'Latest On-Chocks Cutoff:',
    clockValue: '14:00 UTC',
    gridLabels: ['STANDBY DURATION', 'FDP DEDUCTION', 'CASE RATIONALE'],
    auditText: 'Grounded in CAAM CAD 1901 Section 2.11 Standby FDP Adjustments.'
  },
  {
    key: 'maxfdp',
    heroTitle: 'MAX ALLOWABLE FDP',
    heroValue: '13:00 HOURS',
    clockLabel: 'On-Chocks Cutoff Time:',
    clockValue: '13:15 UTC',
    gridLabels: ['BASE ALLOWABLE FDP', 'EXTENSIONS CREDIT', 'MAX DISCRETION CAP'],
    auditText: 'Grounded in CAAM CAD 1901 Table A/B & OM-A Section 7.5.'
  },
  {
    key: 'preflight',
    heroTitle: 'PRE-FLIGHT MINIMUM REST',
    heroValue: '12:00 HOURS',
    clockLabel: 'Earliest Reporting Time:',
    clockValue: '06:00 UTC / 14:00 MYT',
    gridLabels: ['PRECEDING DUTY', 'TRAVEL ADDITION', 'REST REDUCTION'],
    auditText: 'Grounded in CAAM CAD 1901 Section 2.14 & OM-A Section 7.5.12.'
  },
  {
    key: 'cumulative',
    heroTitle: '7-DAY CUMULATIVE DUTY',
    heroValue: '32:15 / 55:00',
    clockLabel: '7-Day Rolling Duty Budget:',
    clockValue: '22:45 Hours Margin Remaining',
    gridLabels: ['14-DAY DUTY (CAP 95H)', '28-DAY DUTY (CAP 190H)', '28-DAY FLIGHT (CAP 100H)'],
    auditText: 'Grounded in CAAM CAD 1901 Rolling Flight & Duty Time Caps.'
  }
];

function buildToolCardBackHTML(cfg) {
  const k = cfg.key;
  return `
<div class="card-back absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-md select-none flex flex-col justify-start">
  <!-- Slot 1: Hero Banner -->
  <div id="output-slot-1-hero-${k}" class="p-4 bg-emerald-500 text-white transition-colors duration-300 rounded-t-2xl">
    <div class="flex items-center justify-between pb-1 shrink-0">
      <span id="output-hero-title-${k}" class="text-[12px] font-extrabold uppercase tracking-wide text-white/80 mt-2 block">${cfg.heroTitle}</span>
      <button type="button" class="text-xs font-semibold text-white hover:text-slate-200 transition-colors cursor-pointer" onclick="flipCardBackToInput('${k}')">↺ Edit</button>
    </div>
    <p id="output-hero-subtitle-${k}" class="text-2xl font-black text-white tracking-tight leading-none mt-1">${cfg.heroValue}</p>
  </div>

  <!-- Slot 2: Target Window / Clock Banner -->
  <div id="output-slot-2-clock-${k}" class="p-3.5 bg-emerald-100 dark:bg-emerald-900/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
    <div>
      <span id="output-clock-label-${k}" class="block text-[10px] font-bold text-slate-500 dark:text-slate-100 uppercase tracking-wider">${cfg.clockLabel}</span>
      <span id="output-clock-value-${k}" class="text-sm font-extrabold text-emerald-600 dark:text-emerald-500 font-sans">${cfg.clockValue}</span>
    </div>
  </div>

  <!-- Slot 3: Breakdown Grid -->
  <div id="output-slot-3-grid-${k}" class="px-3.5 py-2 bg-white dark:bg-slate-900/50 grid grid-cols-1 gap-3">
    <div class="flex items-start justify-between text-xs py-1 border-b border-slate-200/50 dark:border-slate-700/40 gap-2">
      <span id="grid-label-1-${k}" class="text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider shrink-0">${cfg.gridLabels[0]}</span>
      <span id="grid-value-1-${k}" class="text-xs font-bold text-slate-800 dark:text-slate-100 font-sans text-right whitespace-pre-line">--</span>
    </div>
    <div class="flex items-start justify-between text-xs py-1 border-b border-slate-200/50 dark:border-slate-700/40 gap-2">
      <span id="grid-label-2-${k}" class="text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider shrink-0">${cfg.gridLabels[1]}</span>
      <span id="grid-value-2-${k}" class="text-xs font-bold text-slate-800 dark:text-slate-100 font-sans text-right whitespace-pre-line">--</span>
    </div>
    <div class="flex items-start justify-between text-xs py-1 gap-2">
      <span id="grid-label-3-${k}" class="text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider shrink-0">${cfg.gridLabels[2]}</span>
      <span id="grid-value-3-${k}" class="text-xs font-bold text-slate-800 dark:text-slate-100 font-sans text-right whitespace-pre-line">--</span>
    </div>
  </div>

  <!-- IN-CARD AUDIT OVERLAY CONTAINER -->
  <div id="audit-overlay-${k}" class="absolute inset-0 z-30 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl p-3.5 flex flex-col justify-between hidden shadow-md border border-slate-200 dark:border-slate-700/60">
    <div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-700/60 pb-2 shrink-0">
      <div class="flex items-center gap-1.5">
        <svg class="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">CALCULATION AUDIT &amp; NOTES</span>
      </div>
      <button type="button" class="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 text-xs font-bold cursor-pointer" onclick="closeAuditOverlay('${k}')">✕</button>
    </div>
    <div id="audit-overlay-content-${k}" class="flex-1 my-2 overflow-y-auto space-y-2 no-scrollbar text-xs text-slate-700 dark:text-slate-300">
    </div>
    <div class="pt-2 border-t border-slate-200 dark:border-slate-700/60 shrink-0 flex justify-end">
      <button type="button" class="py-1 px-3 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer" onclick="closeAuditOverlay('${k}')">Done</button>
    </div>
  </div>

  <!-- Slot 4: Audit Citation Footer -->
  <div id="output-slot-4-audit-${k}" class="px-3.5 pb-3.5 pt-2 bg-white dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
    <div class="flex items-start gap-1.5 flex-1 min-w-0">
      <span class="text-[10px] font-bold text-slate-500 uppercase tracking-wider shrink-0 mt-0.5">AUDIT:</span>
      <p id="output-audit-text-${k}" class="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-snug">${cfg.auditText}</p>
    </div>
    <button type="button" id="btn-audit-notes-trigger-${k}" class="shrink-0 hidden inline-flex items-center gap-1 py-1 px-2.5 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 text-blue-600 dark:text-blue-400 text-[10px] font-bold cursor-pointer transition-colors" onclick="openAuditOverlay('${k}')"><svg class="w-3 h-3 text-blue-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg><span>Notes</span></button>
  </div>
</div>`;
}

export function injectToolCardBacks() {
  const innerIdMap = {
    medical: 'card-3d-inner-medical',
    ppc: 'card-3d-inner-ppc',
    recurrent: 'card-3d-inner-recurrent',
    recency: 'card-3d-inner-recency',
    standby: 'card-3d-inner-standby',
    maxfdp: 'card-3d-inner-max-fdp',
    preflight: 'card-3d-inner-pre-flight-rest',
    cumulative: 'card-3d-inner-cumulative'
  };

  TOOL_CARD_BACK_CONFIGS.forEach(cfg => {
    const innerEl = document.getElementById(innerIdMap[cfg.key]);
    if (!innerEl || innerEl.querySelector('.card-back')) return;
    innerEl.insertAdjacentHTML('beforeend', buildToolCardBackHTML(cfg));
  });
}

export function initToolsUI() {
  injectToolCardBacks();
  initToolsModule();
  if (typeof initToolsViewUI === 'function') {
    initToolsViewUI();
  }

  document.getElementById("btn-calc-ppc")?.addEventListener("click", async () => {
    const conduct = document.getElementById("ppc-conduct-date")?.value;
    const expiry = document.getElementById("ppc-expiry-date")?.value;
    const res = calculatePpcWindows(conduct, expiry);
    const resBox = document.getElementById("ppc-results-box");

    if (!res) {
      await showAlertModal("Invalid Date", "Please select a valid LPC Expiry Date.", "warning");
      return;
    }

    document.getElementById("ppc-res-expiry").innerText = res.newLpcExpiry;
    document.getElementById("ppc-res-opc-start").innerText = res.opcEarliest;
    document.getElementById("ppc-res-opc-end").innerText = res.opcLatest;
    if (resBox) resBox.classList.remove("hidden");
  });

  document.getElementById("btn-calc-recurrent")?.addEventListener("click", async () => {
    const type = document.getElementById("recurrent-drill-type")?.value || "linecheck";
    const conduct = document.getElementById("recurrent-conduct-date")?.value;
    const res = calculateCourseExpiry(type, conduct);
    const resBox = document.getElementById("recurrent-results-box");

    if (!res) {
      await showAlertModal("Invalid Date", "Please select a valid Conducted Date.", "warning");
      return;
    }

    document.getElementById("recurrent-res-expiry").innerText = res.expiryDate;
    if (resBox) resBox.classList.remove("hidden");
  });

  document.getElementById("btn-calc-medical")?.addEventListener("click", async () => {
    const last = document.getElementById("medical-last-date")?.value;
    const age = document.getElementById("medical-pilot-age")?.value;
    const res = calculateMedicalWindow(last, age);
    const resBox = document.getElementById("medical-results-box");

    if (!res) {
      await showAlertModal("Invalid Date", "Please select a valid Medical Expiry Date.", "warning");
      return;
    }

    document.getElementById("medical-res-expiry").innerText = res.expiryDate;
    document.getElementById("medical-res-dame").innerText = res.dameEarliest;
    const ageText = document.getElementById("medical-res-age-text");
    if (ageText) ageText.innerText = res.ageNotice;
    if (resBox) resBox.classList.remove("hidden");
  });

  document.getElementById("btn-calc-preflight")?.addEventListener("click", async () => {
    const report = document.getElementById("fdp-report-time")?.value;
    const count = getSectorCount();
    const maxHours = getMaxAllowableFdp(report, count);
    const resBox = document.getElementById("preflight-results-box");

    if (!report) {
      await showAlertModal("Report Time Required", "Please enter a Report Time (e.g. 08:00).", "warning");
      return;
    }

    const h = Math.floor(maxHours);
    const m = Math.round((maxHours % 1) * 60);
    document.getElementById("fdp-res-max").innerText = `${h} Hours ${m > 0 ? m + ' Mins' : ''}`;

    const [rH, rM] = report.replace(/[^\d:]/g, "").split(":").map(n => parseInt(n, 10));
    if (!isNaN(rH)) {
      let lobtH = rH + h;
      let lobtM = (rM || 0) + m;
      if (lobtM >= 60) { lobtH += 1; lobtM -= 60; }
      if (lobtH >= 24) lobtH %= 24;
      document.getElementById("fdp-res-lobt").innerText = `${lobtH.toString().padStart(2, '0')}:${lobtM.toString().padStart(2, '0')} UTC`;
    }
    if (resBox) resBox.classList.remove("hidden");
  });

  document.getElementById("btn-fdp-dec")?.addEventListener("click", () => {
    const count = getSectorCount();
    setSectorCount(count - 1);
    const badge = document.getElementById("fdp-sector-count");
    if (badge) badge.innerText = getSectorCount();
  });

  document.getElementById("btn-fdp-inc")?.addEventListener("click", () => {
    const count = getSectorCount();
    setSectorCount(count + 1);
    const badge = document.getElementById("fdp-sector-count");
    if (badge) badge.innerText = getSectorCount();
  });
}

// ----------------------------------------------------------------------------
// EFB MODAL OBSERVERS FOR HIDDEN INPUTS
// ----------------------------------------------------------------------------

const DISPLAY_ID_MAP = {
  'input-med-license-type': 'btn-med-license-display',
  'input-med-age-bracket': 'btn-med-age-display',
  'input-recency-capacity': 'btn-recency-capacity-display',
  'input-maxfdp-acclimatised': 'btn-maxfdp-acclim-display',
  'input-maxfdp-relief': 'btn-maxfdp-relief-display',
  'input-preflight-duty-hours': 'btn-preflight-duty-display',
  'input-preflight-location': 'btn-preflight-loc-display',
  'input-preflight-travel-time': 'btn-preflight-travel-display',
  'input-preflight-discretion-reduction': 'btn-preflight-discretion-display'
};

const RELIEF_LABEL_MAP = {
  'NONE': 'None',
  'CLASS_1_BUNK': 'Class 1 Bunk',
  'BUNK': 'Class 1 Bunk',
  'CLASS_2_SEAT': 'Class 2 Seat',
  'SEAT': 'Class 2 Seat'
};

const CAPACITY_LABEL_MAP = {
  'PIC': 'Captain (PIC)',
  'FO': 'First Officer (FO)'
};

const AGE_BRACKET_LABEL_MAP = {
  'UNDER_40': 'Under 40',
  '40_TO_59': '40 to 59',
  '60_PLUS': '60 & Above'
};

const DISCRETION_LABEL_MAP = {
  '0': 'None (0h)',
  '0.5': '0.5 Hours',
  '1': '1.0 Hour'
};

export function observeHiddenInputs() {
  const hiddenInputs = document.querySelectorAll('.tool-card input[type="hidden"]');
  hiddenInputs.forEach(input => {
    if (input.dataset.observerAttached) return;
    input.dataset.observerAttached = "true";

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'attributes' && mutation.attributeName === 'value') {
          const inputId = input.id;
          const val = input.value;
          const displayId = DISPLAY_ID_MAP[inputId] || `btn-${inputId.replace('input-', '')}-display`;
          const displayElem = document.getElementById(displayId);

          if (displayElem) {
            if (inputId.includes('sectors')) {
              const num = parseInt(val, 10) || 1;
              displayElem.textContent = num === 1 ? '1 Sector' : `${num} Sectors`;
            } else if (inputId === 'input-maxfdp-relief') {
              displayElem.textContent = RELIEF_LABEL_MAP[val] || val;
            } else if (inputId === 'input-recency-capacity') {
              displayElem.textContent = CAPACITY_LABEL_MAP[val] || val;
            } else if (inputId === 'input-med-age-bracket') {
              displayElem.textContent = AGE_BRACKET_LABEL_MAP[val] || val;
            } else if (inputId === 'input-preflight-location') {
              displayElem.textContent = val === 'OUTSTATION' ? 'Outstation' : 'Home Base (KUL)';
            } else if (inputId.includes('location')) {
              displayElem.textContent = val === 'AIRPORT' ? 'Airport' : 'Home';
            } else if (inputId.includes('acclimatised')) {
              displayElem.textContent = val === 'true' || val === 'ACCLIMATISED' ? 'Acclimatised' : 'Unacclimatised';
            } else if (inputId.includes('duty-hours')) {
              const hrs = parseFloat(val) || 0;
              displayElem.textContent = hrs === 1 ? '1 Hour' : `${hrs} Hours`;
            } else if (inputId === 'input-preflight-travel-time') {
              displayElem.textContent = `${val} Mins`;
            } else if (inputId === 'input-preflight-discretion-reduction') {
              displayElem.textContent = DISCRETION_LABEL_MAP[val] || `${val} Hours`;
            } else {
              displayElem.textContent = val;
            }
          }

          if (typeof dispatchActiveToolCalculation === 'function') {
            dispatchActiveToolCalculation();
          }
        }
      });
    });

    observer.observe(input, { attributes: true, attributeFilter: ['value'] });
  });
}

// ----------------------------------------------------------------------------
// STEP 3: 2-TIER TOOLS CONTROLLER, SWIPE GESTURES & SMART PIPELINING
// ----------------------------------------------------------------------------

export function initToolsUIController() {
  initToolsModule();

  const catQualsBtn = document.getElementById("cat-tab-qualifications");
  const catDutyBtn = document.getElementById("cat-tab-dutyrest");

  if (catQualsBtn) catQualsBtn.addEventListener("click", () => switchToolCategory("qualifications"));
  if (catDutyBtn) catDutyBtn.addEventListener("click", () => switchToolCategory("dutyrest"));

  const catAPillsMap = [
    { pill: "pill-tool-medical", card: "tool-card-medical" },
    { pill: "pill-tool-ppc", card: "tool-card-ppc" },
    { pill: "pill-tool-recurrent", card: "tool-card-recurrent" },
    { pill: "pill-tool-recency", card: "tool-card-recency" }
  ];

  catAPillsMap.forEach(item => {
    const pill = document.getElementById(item.pill);
    if (pill) {
      pill.addEventListener("click", () => {
        switchActiveTool(item.card);
      });
    }
  });

  const catBPillsMap = [
    { pill: "pill-tool-standby", card: "tool-card-standby" },
    { pill: "pill-tool-maxfdp", card: "tool-card-maxfdp" },
    { pill: "pill-tool-preflight", card: "tool-card-preflight" },
    { pill: "pill-tool-cumulative", card: "tool-card-cumulative" }
  ];

  catBPillsMap.forEach(item => {
    const pill = document.getElementById(item.pill);
    if (pill) {
      pill.addEventListener("click", () => {
        switchActiveTool(item.card);
      });
    }
  });

  const tzUtcBtn = document.getElementById("tz-btn-utc");
  const tzLocalBtn = document.getElementById("tz-btn-local");

  if (tzUtcBtn) tzUtcBtn.addEventListener("click", () => setStandbyLocation("UTC"));
  if (tzLocalBtn) tzLocalBtn.addEventListener("click", () => setStandbyLocation("LOCAL"));

  const stbyHomeBtn = document.getElementById("btn-stby-loc-home");
  const stbyAirportBtn = document.getElementById("btn-stby-loc-airport");

  if (stbyHomeBtn) stbyHomeBtn.addEventListener("click", () => setStandbyLocation("HOME"));
  if (stbyAirportBtn) stbyAirportBtn.addEventListener("click", () => setStandbyLocation("AIRPORT"));

  const courseTrigger = document.getElementById("btn-recurrent-course-trigger");
  const courseModalClose = document.getElementById("btn-close-recurrent-modal");
  const courseSearchInput = document.getElementById("recurrent-search-input");

  if (courseTrigger && typeof openRecurrentCourseModal === 'function') {
    courseTrigger.addEventListener("click", openRecurrentCourseModal);
  }
  if (courseModalClose && typeof closeRecurrentCourseModal === 'function') {
    courseModalClose.addEventListener("click", closeRecurrentCourseModal);
  }

  if (courseSearchInput && typeof filterRecurrentCourses === 'function') {
    courseSearchInput.addEventListener("input", (e) => filterRecurrentCourses(e.target.value));
  }

  document.querySelectorAll(".recurrent-module-card").forEach(card => {
    card.addEventListener("click", () => {
      const key = card.dataset.courseKey;
      const name = card.dataset.courseName;
      const category = card.dataset.courseCategory;
      if (key && name && category && typeof selectRecurrentCourse === 'function') {
        selectRecurrentCourse(key, name, category);
        dispatchActiveToolCalculation();
      }
    });
  });

  setupToolsCardSwipeGestures();

  document.querySelectorAll('[onclick^="resetToolInputs"]').forEach(btn => {
    btn.removeAttribute("onclick");
    btn.addEventListener("click", (e) => {
      const toolCard = e.target.closest(".tool-card");
      if (toolCard) {
        const toolId = toolCard.id;
        resetToolInputs(toolId);
        dispatchActiveToolCalculation();
      }
    });
  });

  ["card-wrapper-cat-a", "card-wrapper-cat-b"].forEach(wrapperId => {
    const wrapper = document.getElementById(wrapperId);
    if (wrapper) {
      wrapper.addEventListener("input", () => dispatchActiveToolCalculation());
      wrapper.addEventListener("change", () => dispatchActiveToolCalculation());
    }
  });

  observeHiddenInputs();
  restoreToolsLocalStorage();
  dispatchActiveToolCalculation();
}

export function setupCardSwipeGestures(wrapperId, toolIdList) {
  const wrapper = document.getElementById(wrapperId);
  if (!wrapper) return;

  let startX = 0;
  let startY = 0;

  wrapper.addEventListener("touchstart", (e) => {
    if (e.touches.length === 1) {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }
  }, { passive: true });

  wrapper.addEventListener("touchend", (e) => {
    if (e.changedTouches.length === 1) {
      const endX = e.changedTouches[0].clientX;
      const endY = e.changedTouches[0].clientY;
      const deltaX = endX - startX;
      const deltaY = endY - startY;

      if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
        const state = typeof getToolsState === 'function' ? getToolsState() : null;
        const activeToolId = state ? state.activeSubTab : null;
        const currentIndex = toolIdList.indexOf(activeToolId);

        if (currentIndex !== -1) {
          if (deltaX < 0 && currentIndex < toolIdList.length - 1) {
            const nextToolId = toolIdList[currentIndex + 1];
            switchActiveTool(nextToolId);
            dispatchActiveToolCalculation();
          } else if (deltaX > 0 && currentIndex > 0) {
            const prevToolId = toolIdList[currentIndex - 1];
            switchActiveTool(prevToolId);
            dispatchActiveToolCalculation();
          }
        }
      }
    }
  }, { passive: true });
}

export function restoreToolsLocalStorage() {
  try {
    const recDay = localStorage.getItem("certifly_tool_recency_day");
    const recNight = localStorage.getItem("certifly_tool_recency_night");

    if (recDay && document.getElementById("input-recency-day")) document.getElementById("input-recency-day").value = recDay;
    if (recNight && document.getElementById("input-recency-night")) document.getElementById("input-recency-night").value = recNight;

    const cum7d = localStorage.getItem("certifly_tool_cum_duty_7d");
    const cum28d = localStorage.getItem("certifly_tool_cum_flight_28d");

    if (cum7d && document.getElementById("input-cum-duty-7d")) document.getElementById("input-cum-duty-7d").value = cum7d;
    if (cum28d && document.getElementById("input-cum-flight-28d")) document.getElementById("input-cum-flight-28d").value = cum28d;
  } catch (e) {
    console.warn("LocalStorage access error in tools:", e);
  }
}

let isSwipeAnimating = false;

export function setupToolsCardSwipeGestures() {
  const catACards = ['tool-card-medical', 'tool-card-ppc', 'tool-card-recurrent', 'tool-card-recency'];
  const catBCards = ['tool-card-standby', 'tool-card-maxfdp', 'tool-card-preflight', 'tool-card-cumulative'];

  const categoryConfigs = [
    { wrapperId: 'card-wrapper-cat-a', menuId: 'subtab-strip-cat-a', cards: catACards },
    { wrapperId: 'card-wrapper-cat-b', menuId: 'subtab-strip-cat-b', cards: catBCards }
  ];

  categoryConfigs.forEach(config => {
    const wrapper = document.getElementById(config.wrapperId);
    const menu = document.getElementById(config.menuId);
    const targetContainers = [wrapper, menu].filter(Boolean);

    targetContainers.forEach(container => {
      let touchStartX = 0;
      let touchStartY = 0;

      container.addEventListener('touchstart', (e) => {
        if (e.touches && e.touches.length === 1) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }
      }, { passive: true });

      container.addEventListener('touchend', (e) => {
        if (!e.changedTouches || e.changedTouches.length === 0) return;

        const touchEndX = e.changedTouches[0].clientX;
        const touchEndY = e.changedTouches[0].clientY;
        const diffX = touchEndX - touchStartX;
        const diffY = touchEndY - touchStartY;

        if (Math.abs(diffX) > 35 && Math.abs(diffX) > Math.abs(diffY) * 1.2) {
          const activeCardEl = (wrapper ? wrapper.querySelector('.tool-card.active') : null) || document.querySelector('.tool-card.active');
          if (!activeCardEl) return;

          const currentCardId = activeCardEl.id;
          const cardsList = config.cards;
          const currentIndex = cardsList.indexOf(currentCardId);

          if (currentIndex === -1) return;

          const isLeftSwipe = diffX < 0;
          const isRightSwipe = diffX > 0;

          if (isLeftSwipe && currentIndex < cardsList.length - 1) {
            const targetCardId = cardsList[currentIndex + 1];
            if (typeof switchActiveTool === 'function') switchActiveTool(targetCardId);
          } else if (isRightSwipe && currentIndex > 0) {
            const targetCardId = cardsList[currentIndex - 1];
            if (typeof switchActiveTool === 'function') switchActiveTool(targetCardId);
          }
        }
      }, { passive: true });
    });
  });
}

if (typeof window !== 'undefined') {
  window.initToolsUI = initToolsUI;
  window.initToolsUIController = initToolsUIController;
  window.observeHiddenInputs = observeHiddenInputs;
}
