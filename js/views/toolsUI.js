// ./js/views/toolsUI.js (1912_R111) - CertiFly Tools View UI, Consolidated Card Shell & Gesture Controller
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

// ----------------------------------------------------------------------------
// CONSOLIDATED TOOLS VIEW SHELL & FRONT-FACE TEMPLATES (STEP 2 CONSOLIDATION)
// ----------------------------------------------------------------------------

const CALENDAR_ICON_SVG = '<svg class="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>';
const CLOCK_ICON_SVG = '<svg class="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';

function buildToolCardShellHTML({ cardId, innerId, title, active = false, bodyClass = 'flex-1 my-3 overflow-y-auto space-y-3 no-scrollbar', bodyHTML, checkKey, backKey }) {
  const visibilityClass = active ? 'active' : 'hidden';
  const backCfg = TOOL_CARD_BACK_CONFIGS.find(c => c.key === backKey);
  const backHTML = backCfg ? buildToolCardBackHTML(backCfg) : '';
  return `
<div id="${cardId}" class="tool-card ${visibilityClass} tool-card-3d-wrapper relative w-full h-[350px] perspective-1000">
  <div id="${innerId}" class="card-3d-inner w-full h-full relative transform-style-3d">
    <div class="card-front absolute inset-0 w-full h-full backface-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-md select-none">
      <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 shrink-0">
        <span class="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wide">${title}</span>
        <button type="button" class="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-blue-600 transition-colors cursor-pointer" onclick="resetToolInputs('${cardId}')"> ↺ Reset</button>
      </div>
      <div class="${bodyClass}">
        ${bodyHTML}
      </div>
      <div class="shrink-0 pt-2 border-t border-slate-100 dark:border-slate-800">
        <button type="button" class="w-full py-2.5 px-4 rounded-xl text-xs font-extrabold bg-blue-600 hover:bg-blue-500 text-white shadow-md transition-all active:scale-[0.98] cursor-pointer text-center" onclick="executeAndFlipCard('${checkKey}')">Check</button>
      </div>
    </div>${backHTML}
  </div>
</div>`;
}

function buildDateTriggerFieldHTML({ label, triggerId, inputId, displayId, defaultLabel, modalTitle, activeScale = false, wrapperClass = '' }) {
  const scaleClass = activeScale ? ' active:scale-[0.99]' : '';
  const wrapAttr = wrapperClass ? ` class="${wrapperClass}"` : '';
  const labelHTML = label ? `<label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">${label}</label>` : '';
  return `
<div${wrapAttr}>
  ${labelHTML}
  <button type="button" id="${triggerId}" class="efb-date-trigger w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer${scaleClass}" onclick="openEfbDatePicker('${inputId}', '${modalTitle}')">
    <span id="${displayId}" class="font-sans">${defaultLabel}</span>
    ${CALENDAR_ICON_SVG}
  </button>
  <input type="hidden" id="${inputId}" value="">
</div>`;
}

function buildSubTabStripHTML(stripId, dotsId, pills) {
  const pillsHTML = pills.map((p, idx) => {
    const activeCls = idx === 0
      ? 'active flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium border border-blue-500/40 bg-blue-500/20 text-blue-400 dark:text-blue-300 cursor-pointer'
      : 'flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium border border-slate-300 dark:border-slate-700 bg-slate-200/60 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer';
    return `<button id="${p.pillId}" type="button" class="subtab-pill ${activeCls}" onclick="switchActiveTool('${p.cardId}')">${p.label}</button>`;
  }).join('\n');

  const dotsHTML = pills.map((_, idx) => {
    const dotCls = idx === 0
      ? 'page-dot active w-5 h-1.5 rounded-full bg-blue-500 transition-all duration-300'
      : 'page-dot w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 transition-all duration-300';
    return `<span class="${dotCls}"></span>`;
  }).join('\n');

  return `
<div class="relative">
  <div id="${stripId}" class="tools-subtab-strip flex items-center gap-2 overflow-x-auto py-1 px-0.5 no-scrollbar scroll-smooth">
    ${pillsHTML}
  </div>
  <div id="${dotsId}" class="flex justify-center items-center gap-1.5 mt-1.5">
    ${dotsHTML}
  </div>
</div>`;
}

export function buildToolsViewHTML() {
  const medicalCard = buildToolCardShellHTML({
    cardId: 'tool-card-medical',
    innerId: 'card-3d-inner-medical',
    title: 'Medical Expiry',
    active: true,
    checkKey: 'medical',
    backKey: 'medical',
    bodyHTML: `
      ${buildDateTriggerFieldHTML({
        label: 'Date of Birth',
        triggerId: 'btn-med-dob-trigger',
        inputId: 'input-med-dob',
        displayId: 'input-med-dob-display',
        defaultLabel: 'Select DOB',
        modalTitle: 'DATE OF BIRTH',
        activeScale: true
      })}
      <div class="grid grid-cols-2 gap-2.5">
        ${buildDateTriggerFieldHTML({
          label: 'Examination Date',
          triggerId: 'btn-med-exam-date-trigger',
          inputId: 'input-med-exam-date',
          displayId: 'input-med-exam-date-display',
          defaultLabel: 'Select Date',
          modalTitle: 'MEDICAL EXAM DATE',
          activeScale: true
        })}
        ${buildDateTriggerFieldHTML({
          label: 'Current Expiry Date',
          triggerId: 'btn-med-current-expiry-trigger',
          inputId: 'input-med-current-expiry',
          displayId: 'input-med-current-expiry-display',
          defaultLabel: 'Select Expiry',
          modalTitle: 'CURRENT EXPIRY DATE',
          activeScale: true
        })}
      </div>
      <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1">Calculates medical renewal expiry and dame re-exam window based on CAAM CAD 1 Personnel Licensing and OM-A 5.1.4 regulations.</p>`
  });

  const ppcCard = buildToolCardShellHTML({
    cardId: 'tool-card-ppc',
    innerId: 'card-3d-inner-ppc',
    title: 'LPC / OPC Currency',
    active: false,
    checkKey: 'ppc',
    backKey: 'ppc',
    bodyHTML: `
      ${buildDateTriggerFieldHTML({
        label: 'PPC / LPC Conduct Date',
        triggerId: 'btn-ppc-conduct-date-trigger',
        inputId: 'input-ppc-conduct-date',
        displayId: 'input-ppc-conduct-date-display',
        defaultLabel: 'Select Date',
        modalTitle: 'PPC / LPC CONDUCT DATE'
      })}
      ${buildDateTriggerFieldHTML({
        label: 'Current Expiry Date',
        triggerId: 'btn-ppc-expiry-date-trigger',
        inputId: 'input-ppc-expiry-date',
        displayId: 'input-ppc-expiry-date-display',
        defaultLabel: 'Select Date',
        modalTitle: 'CURRENT EXPIRY DATE'
      })}
      <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1">Evaluates 3-month lookback revalidation window and validity preservation rules for PPC / LPC under CAAM CAD 6.9.4.4 and OM-A 5.1.4.6.</p>`
  });

  const recurrentCard = buildToolCardShellHTML({
    cardId: 'tool-card-recurrent',
    innerId: 'card-3d-inner-recurrent',
    title: 'Recurrent Training',
    active: false,
    checkKey: 'recurrent',
    backKey: 'recurrent',
    bodyHTML: `
      <div>
        <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Qualification Course</label>
        <button type="button" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openRecurrentCourseModal()">
          <span id="recurrent-selected-course-label">Line Check (LC)</span>
          <span class="text-blue-600 dark:text-blue-400 text-xs font-semibold">Change ➔</span>
        </button>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        ${buildDateTriggerFieldHTML({
          label: 'Completion Date',
          triggerId: 'btn-recurrent-conduct-date-trigger',
          inputId: 'input-recurrent-conduct-date',
          displayId: 'input-recurrent-conduct-date-display',
          defaultLabel: 'Select Date',
          modalTitle: 'COMPLETION DATE',
          wrapperClass: 'flex flex-col justify-between'
        })}
        ${buildDateTriggerFieldHTML({
          label: 'Current Expiry Date (Optional)',
          triggerId: 'btn-recurrent-expiry-date-trigger',
          inputId: 'input-recurrent-expiry-date',
          displayId: 'input-recurrent-expiry-date-display',
          defaultLabel: 'Select Date',
          modalTitle: 'CURRENT EXPIRY DATE'
        })}
      </div>
      <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1">Tracks validity and lookback renewal windows across all recurrent training modules under OM-D Chapter 2 standards.</p>`
  });

  const recencyCard = buildToolCardShellHTML({
    cardId: 'tool-card-recency',
    innerId: 'card-3d-inner-recency',
    title: 'Landing Recency (90-Day)',
    active: false,
    bodyClass: 'flex-1 my-3 overflow-y-auto space-y-1 no-scrollbar',
    checkKey: 'recency',
    backKey: 'recency',
    bodyHTML: `
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-0.5">Capacity</label>
          <button type="button" id="btn-recency-capacity-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbSelectModal('input-recency-capacity', 'PILOT CAPACITY', [{value:'PIC', label:'Captain (PIC)'}, {value:'FO', label:'First Officer (FO)'}])">
            <span id="btn-recency-capacity-display">Captain (PIC)</span>
            <span class="text-slate-400 text-[10px]">▼</span>
          </button>
          <input type="hidden" id="input-recency-capacity" value="PIC">
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-0.5">Proposed Flight Date</label>
          <button type="button" id="btn-recency-flight-date-trigger" class="efb-date-trigger w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbDatePicker('input-recency-flight-date', 'PROPOSED FLIGHT DATE')">
            <span id="input-recency-flight-date-display" class="font-sans">Select Date</span>
            ${CALENDAR_ICON_SVG}
          </button>
          <input type="hidden" id="input-recency-flight-date" value="">
        </div>
      </div>
      <div class="grid grid-cols-3 gap-1.5 pt-0.5">
        <div>
          <button type="button" id="btn-recency-l1-date-trigger" class="efb-date-trigger w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-lg py-2 px-1 text-xs font-bold text-slate-800 dark:text-slate-100 text-center cursor-pointer" onclick="openEfbDatePicker('input-recency-l1-date', 'LANDING #1 DATE')">
            <span id="input-recency-l1-date-display">Landing 1</span>
          </button>
          <input type="hidden" id="input-recency-l1-date" value="">
        </div>
        <div>
          <button type="button" id="btn-recency-l2-date-trigger" class="efb-date-trigger w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-lg py-2 px-1 text-xs font-bold text-slate-800 dark:text-slate-100 text-center cursor-pointer" onclick="openEfbDatePicker('input-recency-l2-date', 'LANDING #2 DATE')">
            <span id="input-recency-l2-date-display">Landing 2</span>
          </button>
          <input type="hidden" id="input-recency-l2-date" value="">
        </div>
        <div>
          <button type="button" id="btn-recency-l3-date-trigger" class="efb-date-trigger w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-lg py-2 px-1 text-xs font-bold text-slate-800 dark:text-slate-100 text-center cursor-pointer" onclick="openEfbDatePicker('input-recency-l3-date', 'LANDING #3 DATE')">
            <span id="input-recency-l3-date-display">Landing 3</span>
          </button>
          <input type="hidden" id="input-recency-l3-date" value="">
        </div>
      </div>
      <div>
        <label class="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5 uppercase tracking-wider pt-1">Operation Type</label>
        <div class="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button type="button" id="btn-recency-single-fleet" class="py-1 px-2 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-700 shadow-sm transition-all cursor-pointer text-center" onclick="setRecencyMultiVariant(false)">Single Fleet</button>
          <button type="button" id="btn-recency-multi-variant" class="py-1 px-2 rounded-lg text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-all cursor-pointer text-center" onclick="setRecencyMultiVariant(true)">Multi-Variant (MFF)</button>
        </div>
        <input type="hidden" id="input-recency-multivariant" value="false">
      </div>
      <div id="wrapper-recency-variant-date" class="hidden">
        <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-0.5">2nd Variant Last Landing Date</label>
        <button type="button" id="btn-recency-variant-date-trigger" class="efb-date-trigger w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbDatePicker('input-recency-variant-date', '2ND VARIANT LAST LANDING')">
          <span id="input-recency-variant-date-display" class="font-sans">Select Date</span>
          ${CALENDAR_ICON_SVG}
        </button>
        <input type="hidden" id="input-recency-variant-date" value="">
      </div>
      <p id="text-recency-footnote" class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1">Verifies 90-day statutory (CAD 6) &amp; 45-day Captain currency (OM-A) plus MFF variant rules.</p>`
  });

  const standbyCard = buildToolCardShellHTML({
    cardId: 'tool-card-standby',
    innerId: 'card-3d-inner-standby',
    title: 'Standby Call-Out',
    active: true,
    checkKey: 'standby',
    backKey: 'standby',
    bodyHTML: `
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Standby Location</label>
          <button type="button" id="btn-standby-location-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbSelectModal('input-standby-location', 'STANDBY LOCATION', [{value:'HOME', label:'Home'}, {value:'AIRPORT', label:'Airport'}])">
            <span id="btn-standby-location-display">Home</span>
            <span class="text-slate-400 text-[10px]">▼</span>
          </button>
          <input type="hidden" id="input-standby-location" value="HOME">
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Sectors Planned</label>
          <button type="button" id="btn-standby-sectors-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbNumberPicker('input-standby-sectors', 'SECTORS PLANNED', 1, 8)">
            <span id="btn-standby-sectors-display">1 Sector</span>
            <span class="text-slate-400 text-[10px]">#</span>
          </button>
          <input type="hidden" id="input-standby-sectors" value="1">
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="block text-xs font-medium text-slate-500 dark:text-slate-400">Standby Start Time</label>
            <span class="text-[9px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-tight text-right pr-2">LOCAL (MYT)</span>
          </div>
          <button type="button" id="btn-standby-start-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbTimePicker('input-standby-start-time', 'STANDBY START TIME (LOCAL MYT)')">
            <span id="btn-standby-start-display">06:00</span>
            ${CLOCK_ICON_SVG}
          </button>
          <input type="hidden" id="input-standby-start-time" value="06:00">
        </div>
        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="block text-xs font-medium text-slate-500 dark:text-slate-400">Duty Reporting Time</label>
            <span class="text-[9px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-tight text-right pr-2">LOCAL (MYT)</span>
          </div>
          <button type="button" id="btn-standby-report-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbTimePicker('input-standby-report-time', 'DUTY REPORTING TIME (LOCAL MYT)')">
            <span id="btn-standby-report-display">12:00</span>
            ${CLOCK_ICON_SVG}
          </button>
          <input type="hidden" id="input-standby-report-time" value="12:00">
        </div>
      </div>
      <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1">Calculates net FDP deductions for Case A &amp; B call-outs (CAD 1901 Sec 2.11). All times in <strong class="text-slate-700 dark:text-slate-300 font-semibold">Local Time (KUL / MYT, UTC+8)</strong>.</p>`
  });

  const maxfdpCard = buildToolCardShellHTML({
    cardId: 'tool-card-maxfdp',
    innerId: 'card-3d-inner-max-fdp',
    title: 'Max Allowable FDP',
    active: false,
    bodyClass: 'flex-1 my-2 overflow-y-auto space-y-2 no-scrollbar',
    checkKey: 'max-fdp',
    backKey: 'maxfdp',
    bodyHTML: `
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 flex justify-between items-center">
            <span>Report Time</span>
            <span class="text-[9px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">LOCAL (MYT)</span>
          </label>
          <button type="button" id="btn-maxfdp-report-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbTimePicker('input-maxfdp-report-time', 'REPORT TIME (LOCAL MYT)')">
            <span id="btn-maxfdp-report-display">06:00</span>
            ${CLOCK_ICON_SVG}
          </button>
          <input type="hidden" id="input-maxfdp-report-time" value="06:00">
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Sectors Planned</label>
          <button type="button" id="btn-maxfdp-sectors-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbNumberPicker('input-maxfdp-sectors', 'SECTORS PLANNED', 1, 8)">
            <span id="btn-maxfdp-sectors-display">2 Sectors</span>
            <span class="text-slate-400 text-[10px]">#</span>
          </button>
          <input type="hidden" id="input-maxfdp-sectors" value="2">
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Acclimatisation</label>
          <button type="button" id="btn-maxfdp-acclim-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbSelectModal('input-maxfdp-acclimatised', 'ACCLIMATISATION STATE', [{value:'true', label:'Acclimatised'}, {value:'false', label:'Unacclimatised'}])">
            <span id="btn-maxfdp-acclim-display">Acclimatised</span>
            <span class="text-slate-400 text-[10px]">▼</span>
          </button>
          <input type="hidden" id="input-maxfdp-acclimatised" value="true">
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">In-Flight Relief</label>
          <button type="button" id="btn-maxfdp-relief-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbSelectModal('input-maxfdp-relief', 'IN-FLIGHT RELIEF', [{value:'NONE', label:'None (Unaugmented)'}, {value:'CLASS_1_BUNK', label:'Class 1 Bunk'}, {value:'CLASS_2_SEAT', label:'Class 2 Seat'}])">
            <span id="btn-maxfdp-relief-display">None</span>
            <span class="text-slate-400 text-[10px]">▼</span>
          </button>
          <input type="hidden" id="input-maxfdp-relief" value="NONE">
        </div>
      </div>
      <button type="button" id="btn-maxfdp-advanced-trigger" class="w-full py-2 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 text-xs font-semibold flex items-center justify-between cursor-pointer transition-all" onclick="openMaxFdpModifiersModal()">
        <div class="flex items-center gap-1.5">
          <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"></path></svg>
          <span>Flight Modifiers</span>
        </div>
        <span id="badge-maxfdp-advanced-status" class="text-[10px] text-slate-400 font-medium">Standard</span>
      </button>`
  });

  const preflightCard = buildToolCardShellHTML({
    cardId: 'tool-card-preflight',
    innerId: 'card-3d-inner-pre-flight-rest',
    title: 'Pre-Flight Rest',
    active: false,
    bodyClass: 'flex-1 my-2 overflow-y-auto space-y-2.5 no-scrollbar',
    checkKey: 'pre-flight-rest',
    backKey: 'preflight',
    bodyHTML: `
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Preceding Duty</label>
          <button type="button" id="btn-preflight-duty-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbNumberPicker('input-preflight-duty-hours', 'PRECEDING DUTY HOURS', 0, 24)">
            <span id="btn-preflight-duty-display">10 Hours</span>
            <span class="text-slate-400 text-[10px]">#</span>
          </button>
          <input type="hidden" id="input-preflight-duty-hours" value="10">
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Duty Location</label>
          <button type="button" id="btn-preflight-loc-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbSelectModal('input-preflight-location', 'DUTY LOCATION', [{value:'HOME', label:'Home Base (KUL)'}, {value:'OUTSTATION', label:'Outstation'}])">
            <span id="btn-preflight-loc-display">Home Base (KUL)</span>
            <span class="text-slate-400 text-[10px]">▼</span>
          </button>
          <input type="hidden" id="input-preflight-location" value="HOME">
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Duty End Time</label>
          <button type="button" id="btn-preflight-duty-end-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbTimePicker('input-preflight-duty-end-time', 'PRECEDING DUTY END TIME (LOCAL MYT)')">
            <span id="btn-preflight-duty-end-display">18:00</span>
            ${CLOCK_ICON_SVG}
          </button>
          <input type="hidden" id="input-preflight-duty-end-time" value="18:00">
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Hotel Travel Time</label>
          <button type="button" id="btn-preflight-travel-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbSelectModal('input-preflight-travel-time', 'ONE-WAY HOTEL TRAVEL TIME', [{value:'30', label:'30 Mins'}, {value:'45', label:'45 Mins'}, {value:'60', label:'60 Mins'}, {value:'90', label:'90 Mins'}])">
            <span id="btn-preflight-travel-display">30 Mins</span>
            <span class="text-slate-400 text-[10px]">▼</span>
          </button>
          <input type="hidden" id="input-preflight-travel-time" value="30">
        </div>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Discretion Rest Reduction</label>
        <button type="button" id="btn-preflight-discretion-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbSelectModal('input-preflight-discretion-reduction', 'DISCRETION REST REDUCTION', [{value:'0', label:'None (0h)'}, {value:'0.5', label:'0.5 Hours'}, {value:'1', label:'1.0 Hour'}])">
          <span id="btn-preflight-discretion-display">None (0h)</span>
          <span class="text-slate-400 text-[10px]">▼</span>
        </button>
        <input type="hidden" id="input-preflight-discretion-reduction" value="0">
      </div>
      <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-0.5">Calculates mandatory minimum rest periods, earliest available report timestamp, and outstation additions under CAAM CAD 1901 Section 2.14 and OM-A 7.5.12.</p>`
  });

  const cumulativeCard = buildToolCardShellHTML({
    cardId: 'tool-card-cumulative',
    innerId: 'card-3d-inner-cumulative',
    title: 'Cumulative Hours',
    active: false,
    checkKey: 'cumulative',
    backKey: 'cumulative',
    bodyHTML: `
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">7-Day Duty</label>
          <button type="button" id="btn-cum-7d-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbTimePicker('input-cum-duty-7d', '7-DAY DUTY HOURS')">
            <span id="btn-cum-7d-display">55:00</span>
            ${CLOCK_ICON_SVG}
          </button>
          <input type="hidden" id="input-cum-duty-7d" value="55:00">
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">14-Day Duty</label>
          <button type="button" id="btn-cum-14d-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbTimePicker('input-cum-duty-14d', '14-DAY DUTY HOURS')">
            <span id="btn-cum-14d-display">95:00</span>
            ${CLOCK_ICON_SVG}
          </button>
          <input type="hidden" id="input-cum-duty-14d" value="95:00">
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">28-Day Duty</label>
          <button type="button" id="btn-cum-28d-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbTimePicker('input-cum-duty-28d', '28-DAY DUTY HOURS')">
            <span id="btn-cum-28d-display">190:00</span>
            ${CLOCK_ICON_SVG}
          </button>
          <input type="hidden" id="input-cum-duty-28d" value="190:00">
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">28-Day Flight</label>
          <button type="button" id="btn-cum-flt28d-trigger" class="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer" onclick="openEfbTimePicker('input-cum-flight-28d', '28-DAY FLIGHT HOURS')">
            <span id="btn-cum-flt28d-display">100:00</span>
            ${CLOCK_ICON_SVG}
          </button>
          <input type="hidden" id="input-cum-flight-28d" value="100:00">
        </div>
      </div>
      <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1">Monitors rolling 7-day, 14-day, 28-day, and annual flight and duty limits against CAAM CAD 1901 regulations.</p>`
  });

  const catAStrip = buildSubTabStripHTML('subtab-strip-cat-a', 'page-dots-cat-a', [
    { pillId: 'pill-tool-medical', cardId: 'tool-card-medical', label: 'Medical Expiry' },
    { pillId: 'pill-tool-ppc', cardId: 'tool-card-ppc', label: 'LPC / OPC Currency' },
    { pillId: 'pill-tool-recurrent', cardId: 'tool-card-recurrent', label: 'Recurrent Training' },
    { pillId: 'pill-tool-recency', cardId: 'tool-card-recency', label: 'Landing Recency' }
  ]);

  const catBStrip = buildSubTabStripHTML('subtab-strip-cat-b', 'page-dots-cat-b', [
    { pillId: 'pill-tool-standby', cardId: 'tool-card-standby', label: 'Standby Call-Out' },
    { pillId: 'pill-tool-maxfdp', cardId: 'tool-card-maxfdp', label: 'Max Allowable FDP' },
    { pillId: 'pill-tool-preflight', cardId: 'tool-card-preflight', label: 'Pre-Flight Rest' },
    { pillId: 'pill-tool-cumulative', cardId: 'tool-card-cumulative', label: 'Cumulative Hours' }
  ]);

  return `
<!-- TIER 1: CATEGORY SEGMENTED CONTROL (Primary Category Filter) -->
<nav class="bg-slate-200/80 dark:bg-slate-800/80 p-1.5 rounded-2xl shadow-xs select-none">
  <div class="grid grid-cols-2 gap-1" role="tablist" aria-label="Tool Categories">
    <button id="cat-tab-qualifications" type="button" role="tab" aria-selected="true" aria-controls="cat-pane-qualifications" class="cat-tab-btn active py-2.5 px-3 rounded-xl text-xs font-bold transition-colors text-center flex items-center justify-center gap-1.5 bg-blue-600 text-white shadow-xs cursor-pointer" onclick="switchToolCategory('qualifications')">
      <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
      </svg>
      <span class="inline-block">Date</span>
    </button>
    <button id="cat-tab-dutyrest" type="button" role="tab" aria-selected="false" aria-controls="cat-pane-dutyrest" class="cat-tab-btn py-2.5 px-3 rounded-xl text-xs font-bold transition-colors text-center flex items-center justify-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer" onclick="switchToolCategory('dutyrest')">
      <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span class="inline-block">Time</span>
    </button>
  </div>
</nav>

<!-- CATEGORY A PANE: QUALIFICATIONS & VALIDITY (Date-Centric) -->
<div id="cat-pane-qualifications" class="category-pane space-y-3.5" role="tabpanel" aria-labelledby="cat-tab-qualifications">
  ${catAStrip}
  <div id="card-wrapper-cat-a" class="w-full px-1 py-0.5">
    ${medicalCard}
    ${ppcCard}
    ${recurrentCard}
    ${recencyCard}
  </div>
</div>

<!-- CATEGORY B PANE: DUTY & REST LIMITS (Time-Centric) -->
<div id="cat-pane-dutyrest" class="category-pane hidden space-y-3.5" role="tabpanel" aria-labelledby="cat-tab-dutyrest">
  ${catBStrip}
  <div id="card-wrapper-cat-b" class="w-full px-1 py-0.5">
    ${standbyCard}
    ${maxfdpCard}
    ${preflightCard}
    ${cumulativeCard}
  </div>
</div>`;
}

export function injectToolsViewShell() {
  const toolsView = document.getElementById('tools-view');
  if (toolsView && !toolsView.querySelector('#cat-pane-qualifications')) {
    toolsView.innerHTML = buildToolsViewHTML();
  }
  injectToolCardBacks();
}

export function initToolsUI() {
  injectToolsViewShell();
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
  window.injectToolsViewShell = injectToolsViewShell;
  window.initToolsUIController = initToolsUIController;
  window.observeHiddenInputs = observeHiddenInputs;
}
