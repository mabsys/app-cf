// js/components/onboarding.js (0512_R109)
// Developed by: Capt. Mohd Sallehuddin Zaidy
// CertiFly PWA - Flight Crew Compliance & Validity Calculator Suite

const ONBOARDING_STORAGE_KEY = 'certifly_onboarding_completed_v1';

// Demo Payloads injected during Step 2 (Validity Radar)
const DEMO_CAAM_PAYLOAD = {
  scanTime: "08:00 (Demo)",
  pilotDetails: { name: "Capt.Obvious", licenceNo: "78747" },
  qualifications: [
    { name: "Medical Class 1", dateText: "15 JAN 2027", daysRemaining: 42, status: "WARNING" },
    { name: "B787 Rating", dateText: "30 JUN 2027", daysRemaining: 180, status: "VALID" }
  ]
};

const DEMO_MAB_PAYLOAD = {
  lineCheck: { expiryDate: "15 MAY 2027", daysLeft: 120, route: "KUL-LHR" },
  drills: [{ name: "Emergency CRM", daysLeft: 120 }]
};

export const CERTIFLY_ONBOARDING_PIPELINE = [
  {
    stepId: 'welcome',
    title: 'Welcome to CertiFly',
    subtitle: 'Flight Crew Compliance Suite',
    description: 'Your supplementary tool for license & e-attestation compliance. Let\'s quickly explore the key feature modules on screen.',
    targetId: null, // Centered Welcome Modal
    targetParent: false,
    dockTab: null,
    actionText: 'Start Feature Tour'
  },
  {
    stepId: 'validity-dashboard',
    title: 'Validity & Currency Tracking',
    subtitle: 'Licence & Attestation Monitoring',
    description: 'Real-time validity rings track Medical Class 1, PPC ratings, and Recurrent training windows with automatic color-coded warning badges (shown here with sample demo data).',
    targetId: 'overview-hero-container', // 3D Hero Validity Radar Card in Dashboard
    targetParent: false,
    fallbackId: 'dashboard-view',
    dockTab: 'dashboard',
    actionText: 'Next: Scan Hub'
  },
  {
    stepId: 'scan-hub',
    title: 'Scan Hub & My QR',
    subtitle: 'Camera Scanning & Offline Backup Badge',
    description: 'The Scan Hub lets you instantly scan crew eCLIPSE QR attestations (Camera) or display your own offline backup QR badge (My QR) for ramp inspections.',
    targetId: 'tab-camera-btn', // Targets Camera / My QR Tab Strip
    targetParent: true, // Elevates the tab strip container (Camera + My QR buttons)
    fallbackId: 'scanner-view',
    dockTab: 'scanner', // Switches directly to Scanner View
    actionText: 'Next: Duty Tools'
  },
  {
    stepId: 'fdp-tools',
    title: 'Compliance & Legality Tools',
    subtitle: 'Supplementary calculators based on CADs and OM-A',
    description: 'Interactive 3D tool cards calculate Max FDP, Case A/B Standby deductions, and On-Chocks cutoffs. Tap or flip cards to reveal live calculations and audit trails.',
    targetId: 'card-wrapper-cat-a', // 3D Calculator Deck Wrapper in Tools View
    targetParent: false,
    fallbackId: 'tools-view',
    dockTab: 'tools', // Switches directly to Tools View
    actionText: 'Finish Tour'
  }
];

let currentStepIndex = 0;

export function initOnboardingCheck() {
  const isDone = localStorage.getItem(ONBOARDING_STORAGE_KEY);
  if (!isDone) {
    setTimeout(() => startOnboardingTour(), 600);
  }
}

export function startOnboardingTour() {
  currentStepIndex = 0;
  executeStep(currentStepIndex);
}

function navigateToTab(tabName) {
  if (!tabName) return;

  if (tabName === 'dashboard') {
    const btn = document.getElementById('dock-dashboard-btn');
    if (btn) btn.click();
    else if (typeof window.showView === 'function') window.showView('dashboard-view');
  } else if (tabName === 'scanner') {
    const btn = document.getElementById('dock-scan-btn');
    if (btn) btn.click();
    else if (typeof window.showScannerView === 'function') window.showScannerView();
    else if (typeof window.showView === 'function') window.showView('scanner-view');
  } else if (tabName === 'tools') {
    const btn = document.getElementById('dock-tools-btn');
    if (btn) btn.click();
    else if (typeof window.showView === 'function') window.showView('tools-view');
  } else if (tabName === 'menu') {
    const btn = document.getElementById('dock-menu-btn');
    if (btn) btn.click();
    else if (typeof window.openMenu === 'function') window.openMenu();
    else if (typeof window.showView === 'function') window.showView('history-view');
  }
}

function executeStep(index) {
  const step = CERTIFLY_ONBOARDING_PIPELINE[index];
  if (!step) {
    completeOnboarding();
    return;
  }

  // 1. Clear previous element highlights & parent container elevations
  clearHighlights();

  // 2. Switch view tab cleanly using dock trigger / showView engine
  if (step.dockTab) {
    navigateToTab(step.dockTab);
  }

  // 3. Inject Demo Data when viewing Validity Radar Step
  if (step.stepId === 'validity-dashboard') {
    injectDemoData();
  }

  // 4. Position Modal and Highlight Specific In-Page Feature Content Element after layout settles
  setTimeout(() => {
    highlightTargetContentElement(step.targetId, step.fallbackId, step.targetParent);
    renderModalUI(step, index);
  }, 200);
}

export function nextOnboardingStep() {
  currentStepIndex++;
  if (currentStepIndex >= CERTIFLY_ONBOARDING_PIPELINE.length) {
    completeOnboarding();
  } else {
    executeStep(currentStepIndex);
  }
}

export function completeOnboarding() {
  // 1. Persist completed state
  localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');

  // 2. Clear highlights & restore clean user data
  clearHighlights();
  clearDemoData();

  // 3. Hide onboarding modal
  const modal = document.getElementById('efb-onboarding-modal');
  if (modal) modal.classList.add('hidden');

  // 4. Handoff: Switch directly to Credentials / Menu screen
  navigateToTab('menu');

  // Highlight Credentials section CTA
  setTimeout(() => {
    const credBtn = document.getElementById('btn-menu-credentials') || document.getElementById('credentials-section-card');
    if (credBtn) {
      credBtn.classList.add('ring-4', 'ring-emerald-500', 'ring-offset-2', 'ring-offset-slate-900', 'transition-all');
      setTimeout(() => credBtn.classList.remove('ring-4', 'ring-emerald-500', 'ring-offset-2', 'ring-offset-slate-900'), 2500);
    }
  }, 300);
}

function injectDemoData() {
  if (typeof window.renderDashboardResults === 'function') {
    window.renderDashboardResults(DEMO_CAAM_PAYLOAD, DEMO_MAB_PAYLOAD);
  }
}

function clearDemoData() {
  if (typeof window.restoreRealDashboard === 'function') {
    window.restoreRealDashboard();
  } else if (typeof window.renderDashboardView === 'function') {
    window.renderDashboardView();
  }
}

function highlightTargetContentElement(targetId, fallbackId, targetParent = false) {
  if (!targetId) return;

  let elem = document.getElementById(targetId);
  if (!elem && fallbackId) {
    elem = document.getElementById(fallbackId);
  }

  if (elem) {
    // If targetParent is requested, elevate and highlight the parent container (e.g. Tab Bar containing Camera & My QR)
    if (targetParent && elem.parentElement) {
      elem = elem.parentElement;
    }

    // 1. Elevate parent app view container (#dashboard-view, #scanner-view, #tools-view) above backdrop overlay (9990)
    const parentView = elem.closest('.app-view') || elem.closest('#persistent-dock') || elem.parentElement;
    if (parentView) {
      parentView.dataset.onboardingParentElevated = "true";
      parentView.dataset.origZ = parentView.style.zIndex || '';
      parentView.dataset.origPos = parentView.style.position || '';
      parentView.style.position = 'relative';
      parentView.style.zIndex = '9995'; // High z-index above backdrop (9990)
    }

    // 2. Save original element styling
    elem.dataset.onboardingOriginalZ = elem.style.zIndex || '';
    elem.dataset.onboardingOriginalPos = elem.style.position || '';

    // 3. Set relative positioning & z-9996 elevation
    elem.style.position = 'relative';
    elem.style.zIndex = '9996';

    // 4. Add glowing highlight outline & 3D shadow effect
    elem.classList.add(
      'ring-4',
      'ring-blue-500',
      'ring-offset-4',
      'ring-offset-slate-900',
      'scale-[1.02]',
      'shadow-[0_0_40px_rgba(59,130,246,0.95)]',
      'transition-all',
      'duration-300'
    );
    elem.dataset.onboardingHighlighted = "true";
  }
}

function clearHighlights() {
  // Restore highlighted elements
  document.querySelectorAll('[data-onboarding-highlighted="true"]').forEach(elem => {
    elem.classList.remove(
      'ring-4',
      'ring-blue-500',
      'ring-offset-4',
      'ring-offset-slate-900',
      'scale-[1.02]',
      'shadow-[0_0_40px_rgba(59,130,246,0.95)]'
    );
    elem.style.zIndex = elem.dataset.onboardingOriginalZ || '';
    elem.style.position = elem.dataset.onboardingOriginalPos || '';
    delete elem.dataset.onboardingHighlighted;
  });

  // Restore parent view container elevations
  document.querySelectorAll('[data-onboarding-parent-elevated="true"]').forEach(parent => {
    parent.style.zIndex = parent.dataset.origZ || '';
    parent.style.position = parent.dataset.origPos || '';
    delete parent.dataset.onboardingParentElevated;
  });
}

function renderModalUI(step, index) {
  let modal = document.getElementById('efb-onboarding-modal');
  if (!modal) {
    modal = createModalDOM();
    document.body.appendChild(modal);
  }

  // Set top-level modal wrapper z-index explicitly to 9990 via inline style to guarantee overlay covers all app views & bento grid boxes
  modal.style.zIndex = '9990';

  // Dynamic Adaptive Placement: Step 1 centered with backdrop blur; Steps 2-4 placed smartly without blur to keep content crisp
  if (step.stepId === 'welcome') {
    modal.className = 'fixed inset-0 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md select-none transition-all';
  } else if (step.stepId === 'validity-dashboard') {
    // Anchor modal to BOTTOM of screen so top 3D Hero Validity Radar Card (#overview-hero-container) is 100% visible
    modal.className = 'fixed inset-0 flex items-end justify-center p-4 pb-20 sm:pb-24 bg-slate-950/50 select-none transition-all';
  } else if (step.stepId === 'scan-hub') {
    // Anchor modal to BOTTOM of screen so top Camera / My QR Tab Strip & Reticle View are 100% visible
    modal.className = 'fixed inset-0 flex items-end justify-center p-4 pb-20 sm:pb-24 bg-slate-950/50 select-none transition-all';
  } else if (step.stepId === 'fdp-tools') {
    // Anchor modal to TOP of screen so middle 3D Tool Calculator Deck (#card-wrapper-cat-a) is 100% visible
    modal.className = 'fixed inset-0 flex items-start justify-center p-4 pt-10 sm:pt-14 bg-slate-950/50 select-none transition-all';
  } else {
    modal.className = 'fixed inset-0 flex items-center justify-center p-4 bg-slate-950/60 select-none transition-all';
  }

  document.getElementById('onboarding-step-count').textContent = `${index + 1} of ${CERTIFLY_ONBOARDING_PIPELINE.length}`;
  document.getElementById('onboarding-title').textContent = step.title;
  document.getElementById('onboarding-subtitle').textContent = step.subtitle;
  document.getElementById('onboarding-desc').textContent = step.description;
  document.getElementById('onboarding-btn-next').textContent = step.actionText;

  modal.classList.remove('hidden');
}

function createModalDOM() {
  const container = document.createElement('div');
  container.id = 'efb-onboarding-modal';
  container.style.zIndex = '9990';
  container.className = 'fixed inset-0 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md select-none transition-all';
  container.innerHTML = `
    <div id="onboarding-card-box" style="z-index: 9999; position: relative;" class="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-2xl flex flex-col justify-between transition-all">
      <div>
        <div class="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <span id="onboarding-step-count" class="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-widest">1 of 4</span>
          <button type="button" onclick="window.completeOnboarding()" class="text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">Skip Tour</button>
        </div>
        <div class="my-4">
          <h3 id="onboarding-title" class="text-base font-black text-slate-900 dark:text-white tracking-tight"></h3>
          <h4 id="onboarding-subtitle" class="text-xs font-bold text-blue-600 dark:text-blue-400 mt-0.5"></h4>
          <p id="onboarding-desc" class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mt-2.5"></p>
        </div>
      </div>
      <div class="pt-2 border-t border-slate-100 dark:border-slate-800">
        <button id="onboarding-btn-next" type="button" onclick="window.nextOnboardingStep()" class="w-full py-2.5 px-4 rounded-xl text-xs font-extrabold bg-blue-600 hover:bg-blue-500 text-white shadow-md active:scale-[0.98] transition-all cursor-pointer text-center">
          Next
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
