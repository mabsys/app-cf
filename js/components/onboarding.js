/**
 * CertiFly Interactive Onboarding Controller
 * File: js/components/onboarding.js
 * Version: 0512_R103
 * 
 * Manages the first-launch interactive onboarding guide for flight crew.
 * Directs pilots along the natural dock layout:
 *   Welcome -> Validity Radar (Dashboard Demo) -> Scan Hub -> Duty Tools -> Credentials Menu
 * 
 * Target DOM IDs mapped to CertiFly Dock (dock.js):
 *   - #dock-dashboard-btn
 *   - #dock-scan-btn
 *   - #dock-tools-btn
 *   - #dock-menu-btn
 */

const ONBOARDING_STORAGE_KEY = 'certifly_onboarding_completed_v1';

// Demo payloads injected into window.renderDashboardResults during Step 2 (Validity Radar)
const DEMO_CAAM_PAYLOAD = {
  scanTime: "08:00 (Demo)",
  pilotDetails: { name: "Capt. Obvious" },
  qualifications: [
    { name: "Medical Class 1", dateText: "15 JAN 2027", daysRemaining: 42, status: "WARNING" },
    { name: "A330 Rating", dateText: "30 JUN 2027", daysRemaining: 180, status: "VALID" }
  ]
};

const DEMO_MAB_PAYLOAD = {
  lineCheck: { expiryDate: "15 MAY 2027", daysLeft: 120, route: "KUL-LHR" },
  drills: [
    { name: "Emergency CRM", daysLeft: 120 }
  ]
};

export const CERTIFLY_ONBOARDING_PIPELINE = [
  {
    stepId: 'welcome',
    title: 'Welcome to CertiFly',
    subtitle: 'Flight Crew Compliance Suite',
    description: 'Your supplementary tool for license & e-attestation compliance.',
    targetId: null,
    dockTab: null,
    actionText: 'Start Tour'
  },
  {
    stepId: 'validity-dashboard',
    title: 'Validity & Currency Tracking',
    subtitle: 'Licence & Attestation Monitoring',
    description: 'Tracks licence and attestation training windows with color-coded warning badges.',
    targetId: 'dock-dashboard-btn',
    dockTab: 'dashboard',
    actionText: 'Next: Scan Hub'
  },
  {
    stepId: 'scan-hub',
    title: 'Scan Hub',
    subtitle: 'Licence QR Scanning & My QR',
    description: 'Tap here anytime to scan crew licence QR codes or display your backup QR.',
    targetId: 'dock-scan-btn',
    dockTab: 'dashboard',
    actionText: 'Next: Duty Tools'
  },
  {
    stepId: 'fdp-tools',
    title: 'Compliance & Legality Tools',
    subtitle: 'Supplementary calculators based on CADs and OM-A',
    description: 'Quick date and time calculators for legal and regulatory compliance.',
    targetId: 'dock-tools-btn',
    dockTab: 'tools',
    actionText: 'Finish Tour'
  }
];

let currentStepIndex = 0;
let previousTargetElem = null;

/**
 * Checks if onboarding has been completed.
 * Automatically launches the guide on first load after layout mount.
 */
export function initOnboardingCheck() {
  const isCompleted = localStorage.getItem(ONBOARDING_STORAGE_KEY);
  if (!isCompleted) {
    setTimeout(() => startOnboardingTour(), 600);
  }
}

/**
 * Starts or restarts the interactive onboarding tour.
 */
export function startOnboardingTour() {
  currentStepIndex = 0;
  executeStep(currentStepIndex);
}

/**
 * Executes a specific onboarding step.
 * @param {number} index Step index in CERTIFLY_ONBOARDING_PIPELINE
 */
function executeStep(index) {
  const step = CERTIFLY_ONBOARDING_PIPELINE[index];
  if (!step) {
    completeOnboarding();
    return;
  }

  // 1. Clear previous target element elevation & highlight
  clearTargetHighlight();

  // 2. Switch dock tab if required by step
  if (step.dockTab && typeof window.switchTab === 'function') {
    window.switchTab(step.dockTab);
  }

  // 3. Handle Demo Data Injection on Dashboard Step
  if (step.stepId === 'validity-dashboard') {
    injectDemoData();
  }

  // 4. Highlight target element in DOM with z-[80] elevation overlay
  if (step.targetId) {
    setTimeout(() => highlightTargetElement(step.targetId), 120);
  }

  // 5. Render Modal Card UI
  renderModalUI(step, index);
}

/**
 * Advances to the next step in the pipeline.
 */
export function nextOnboardingStep() {
  currentStepIndex++;
  if (currentStepIndex >= CERTIFLY_ONBOARDING_PIPELINE.length) {
    completeOnboarding();
  } else {
    executeStep(currentStepIndex);
  }
}

/**
 * Completes or skips the onboarding tour.
 * Ensures demo data is wiped, highlights are cleared, persistent flag is set,
 * and pilot is navigated directly to the Credentials Menu.
 */
export function completeOnboarding() {
  // 1. Persist completed flag in localStorage
  localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');

  // 2. Clear active target DOM highlights & z-index elevation
  clearTargetHighlight();

  // 3. Wipe temporary demo data (Fail-safe on complete or skip)
  clearDemoData();

  // 4. Dismiss Onboarding Overlay
  const modal = document.getElementById('efb-onboarding-modal');
  if (modal) {
    modal.classList.add('hidden');
  }

  // 5. Credentials Handoff: Navigate to Menu tab
  if (typeof window.switchTab === 'function') {
    window.switchTab('menu');
  }

  // 6. Focus Credentials section if trigger exists
  setTimeout(() => {
    const credentialsBtn = document.getElementById('btn-menu-credentials');
    if (credentialsBtn) {
      credentialsBtn.click();
    }
  }, 200);
}

/**
 * Injects sample demo payload into Dashboard view during tour step.
 * Uses window.renderDashboardResults(demoCaam, demoMab) to trigger live ring & badge rendering.
 */
function injectDemoData() {
  if (typeof window.renderDashboardResults === 'function') {
    window.renderDashboardResults(DEMO_CAAM_PAYLOAD, DEMO_MAB_PAYLOAD);
  }
}

/**
 * Restores real dashboard state from local storage.
 */
function clearDemoData() {
  if (typeof window.renderDashboardResults === 'function') {
    window.renderDashboardResults(null, null);
  } else if (typeof window.renderDashboardView === 'function') {
    window.renderDashboardView();
  }
}

/**
 * Adds a visual spotlight ring around target DOM element and elevates persistent dock above backdrop (z-[75]).
 */
function highlightTargetElement(targetId) {
  clearTargetHighlight();
  const elem = document.getElementById(targetId);
  if (!elem) {
    console.warn(`[Onboarding] Target element #${targetId} not found in DOM`);
    return;
  }

  // Elevate persistent dock z-index above modal backdrop (z-[60])
  const dockElem = document.getElementById('persistent-dock');
  if (dockElem) {
    dockElem.style.zIndex = '75';
  }

  previousTargetElem = elem;
  elem.classList.add(
    'relative',
    'z-[80]',
    'ring-4',
    'ring-blue-500',
    'ring-offset-2',
    'ring-offset-slate-900',
    'scale-110',
    'shadow-[0_0_30px_rgba(59,130,246,0.9)]',
    'transition-all',
    'duration-300'
  );
}

/**
 * Removes visual highlight ring and resets z-index elevation from targeted DOM element and dock.
 */
function clearTargetHighlight() {
  if (previousTargetElem) {
    previousTargetElem.classList.remove(
      'relative',
      'z-[80]',
      'ring-4',
      'ring-blue-500',
      'ring-offset-2',
      'ring-offset-slate-900',
      'scale-110',
      'shadow-[0_0_30px_rgba(59,130,246,0.9)]',
      'transition-all',
      'duration-300'
    );
    previousTargetElem = null;
  }

  const dockElem = document.getElementById('persistent-dock');
  if (dockElem) {
    dockElem.style.zIndex = '';
  }
}

/**
 * Renders or updates the onboarding modal card DOM.
 */
function renderModalUI(step, index) {
  let modal = document.getElementById('efb-onboarding-modal');
  if (!modal) {
    modal = createModalDOM();
    document.body.appendChild(modal);
  }

  const totalSteps = CERTIFLY_ONBOARDING_PIPELINE.length;
  document.getElementById('onboarding-step-count').textContent = `${index + 1} of ${totalSteps}`;
  document.getElementById('onboarding-title').textContent = step.title;
  document.getElementById('onboarding-subtitle').textContent = step.subtitle;
  document.getElementById('onboarding-desc').textContent = step.description;
  
  const nextBtn = document.getElementById('onboarding-btn-next');
  if (nextBtn) {
    nextBtn.textContent = step.actionText;
  }

  modal.classList.remove('hidden');
}

/**
 * Creates the initial onboarding overlay modal container with translucent backdrop and top-center positioning.
 */
function createModalDOM() {
  const container = document.createElement('div');
  container.id = 'efb-onboarding-modal';
  // Position modal top-center (pt-12 sm:pt-16) so it never obscures bottom dock elements
  container.className = 'fixed inset-0 z-[60] flex items-start justify-center p-4 pt-12 sm:pt-16 bg-slate-950/60 backdrop-blur-[2px] select-none transition-all duration-300';
  
  container.innerHTML = `
    <div class="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-2xl flex flex-col justify-between transition-all">
      <div>
        <div class="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <span id="onboarding-step-count" class="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-widest">1 of 4</span>
          <button type="button" onclick="window.completeOnboarding()" class="text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer">Skip Tour</button>
        </div>
        <div class="my-4">
          <h3 id="onboarding-title" class="text-base font-black text-slate-900 dark:text-white tracking-tight"></h3>
          <h4 id="onboarding-subtitle" class="text-xs font-bold text-blue-600 dark:text-blue-400 mt-0.5"></h4>
          <p id="onboarding-desc" class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mt-2.5"></p>
        </div>
      </div>
      <div class="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <button id="onboarding-btn-next" type="button" onclick="window.nextOnboardingStep()" class="w-full py-2.5 px-4 rounded-xl text-xs font-extrabold bg-blue-600 hover:bg-blue-500 text-white shadow-md active:scale-[0.98] transition-all cursor-pointer text-center">
          Start Tour
        </button>
      </div>
    </div>
  `;
  return container;
}

// Bind to global window object for inline onclick handlers & external app triggers
if (typeof window !== 'undefined') {
  window.initOnboardingCheck = initOnboardingCheck;
  window.startOnboardingTour = startOnboardingTour;
  window.nextOnboardingStep = nextOnboardingStep;
  window.completeOnboarding = completeOnboarding;
}
