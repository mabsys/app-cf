// js/components/onboarding.js (0512_R111)
// Developed by: Capt. Mohd Sallehuddin Zaidy
// CertiFly PWA - Flight Crew Compliance & Validity Calculator Suite

const ONBOARDING_STORAGE_KEY = 'certifly_onboarding_completed_v1';

// Sample Demo Data Payload injected during CAAM & MAB tour steps
const DEMO_CAAM_PAYLOAD = {
  scanTime: "08:00 (Demo)",
  pilotDetails: { name: "Capt. Obvious", licenceNo: "78747" },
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
    description: 'Your supplementary tool for license & e-attestation compliance. Let\'s explore the interactive features step-by-step.',
    targetId: null,
    dockTab: null,
    actionText: 'Start Interactive Tour'
  },
  // Step 2 Series - Dashboard & Credentials
  {
    stepId: 'dock-dashboard',
    title: 'Dashboard & Credentials Hub',
    subtitle: 'Central Compliance Radar',
    description: 'Houses licence, attestation and passport details for personal reference.',
    targetId: 'dock-dashboard-btn',
    dockTab: 'dashboard',
    actionText: 'Next: Overview'
  },
  {
    stepId: 'overview-tab',
    title: 'Overview Radar',
    subtitle: 'Visual Credential Summary',
    description: 'Where all your credentials are visually represented for quick review.',
    targetId: 'res-tab-btn-overview',
    clickTargetId: 'res-tab-btn-overview',
    dockTab: 'dashboard',
    actionText: 'Next: CAAM Licence'
  },
  {
    stepId: 'caam-licence',
    title: 'CAAM Licence Validity',
    subtitle: 'Digital Licence & Validities',
    description: 'Your stored digital licence details and validities (shown here with sample demo data).',
    targetId: 'res-tab-btn-caam',
    clickTargetId: 'res-tab-btn-caam',
    dockTab: 'dashboard',
    actionText: 'Next: MAB Attestation'
  },
  {
    stepId: 'mab-attestation',
    title: 'MAB E-Attestation',
    subtitle: 'Attestation Currency & Validity',
    description: 'Your stored e-attestation currency and validity (shown here with sample demo data).',
    targetId: 'res-tab-btn-mab',
    clickTargetId: 'res-tab-btn-mab',
    dockTab: 'dashboard',
    actionText: 'Next: Scan Hub'
  },
  // Step 3 Series - Scan Hub
  {
    stepId: 'dock-scan',
    title: 'Scan Hub',
    subtitle: 'QR Scanning & Display Center',
    description: 'Main hub for all QR code scanning and displays.',
    targetId: 'dock-scan-btn',
    dockTab: 'scanner',
    actionText: 'Next: Camera Scan'
  },
  {
    stepId: 'scan-camera',
    title: 'Camera Scanner',
    subtitle: 'Live QR Attestation Decoder',
    description: 'Point the camera to any legit digital licence QR code to scan.',
    targetId: 'tab-camera-btn',
    clickTargetId: 'tab-camera-btn',
    dockTab: 'scanner',
    actionText: 'Next: Scan Photo'
  },
  {
    stepId: 'scan-photo',
    title: 'Scan Photo Album',
    subtitle: 'QR Import from Image File',
    description: 'You can also scan digital licence QR code from photo album.',
    targetId: 'upload-qr-btn',
    clickTargetId: 'tab-camera-btn',
    dockTab: 'scanner',
    actionText: 'Next: My QR Badge'
  },
  {
    stepId: 'scan-myqr',
    title: 'My Backup QR',
    subtitle: 'In-App Offline QR Generation',
    description: 'A backup in-app generated QR code of your digital licence.',
    targetId: 'tab-qrpass-btn',
    clickTargetId: 'tab-qrpass-btn',
    dockTab: 'scanner',
    actionText: 'Next: Compliance Tools'
  },
  // Step 4 Series - Tools
  {
    stepId: 'dock-tools',
    title: 'Compliance & Duty Tools',
    subtitle: 'Flight Crew Calculators',
    description: 'Handy calculators for quick compliance checking.',
    targetId: 'dock-tools-btn',
    dockTab: 'tools',
    actionText: 'Next: Date Calculators'
  },
  {
    stepId: 'tools-date',
    title: 'Date-Centric Calculators',
    subtitle: 'Validity & Recency (Category A)',
    description: 'Some essential validity and recency calculators for reference.',
    targetId: 'cat-tab-qualifications',
    clickTargetId: 'cat-tab-qualifications',
    dockTab: 'tools',
    actionText: 'Next: Time Calculators'
  },
  {
    stepId: 'tools-time',
    title: 'Time-Centric Calculators',
    subtitle: 'FDP, Standby & Rest (Category B)',
    description: 'Few essential time-centric compliance calculators for quick reference.',
    targetId: 'cat-tab-dutyrest',
    clickTargetId: 'cat-tab-dutyrest',
    dockTab: 'tools',
    actionText: 'Finish Tour & Setup'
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

function executeStep(index) {
  const step = CERTIFLY_ONBOARDING_PIPELINE[index];
  if (!step) {
    completeOnboarding();
    return;
  }

  // 1. Clear previous element highlights & parent container elevations
  clearHighlights();

  // 2. Perform view navigation & tab click actions
  navigateToStepState(step);

  // 3. Render modal and spotlight target element
  setTimeout(() => {
    highlightTargetContentElement(step.targetId);
    renderModalUI(step, index);
  }, 220);
}

export function nextOnboardingStep() {
  currentStepIndex++;
  if (currentStepIndex >= CERTIFLY_ONBOARDING_PIPELINE.length) {
    completeOnboarding();
  } else {
    executeStep(currentStepIndex);
  }
}

export function prevOnboardingStep() {
  if (currentStepIndex > 0) {
    currentStepIndex--;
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

  // 4. Actionable Credentials Handoff: Switch directly to Menu -> Open Profile / My Credentials Sub-Menu
  navigateToTab('menu');
  setTimeout(() => {
    const nav = document.querySelector('[data-target="pane-profile"]');
    if (nav && typeof nav.click === 'function') {
      nav.click();
    }
    const credBtn = document.getElementById('btn-menu-credentials') || document.getElementById('credentials-section-card');
    if (credBtn) {
      credBtn.classList.add('ring-4', 'ring-emerald-500', 'ring-offset-2', 'ring-offset-slate-900', 'transition-all');
      setTimeout(() => credBtn.classList.remove('ring-4', 'ring-emerald-500', 'ring-offset-2', 'ring-offset-slate-900'), 2500);
    }
  }, 250);
}

function navigateToStepState(step) {
  // 1. Switch Dock Tab if needed
  if (step.dockTab) {
    navigateToTab(step.dockTab);
  }

  // 2. Trigger subtab click action
  if (step.clickTargetId) {
    const btn = document.getElementById(step.clickTargetId);
    if (btn && typeof btn.click === 'function') {
      btn.click();
    }
  }

  // 3. Safely stop live scanner during camera tour step to avoid battery drain & camera locks
  if (step.stepId === 'scan-camera' && typeof window.stopScanner === 'function') {
    window.stopScanner();
  }

  // 4. Inject Demo Data when viewing CAAM or MAB steps
  if (step.stepId === 'caam-licence' || step.stepId === 'mab-attestation' || step.stepId === 'overview-tab') {
    injectDemoData();
  }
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
  }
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

function highlightTargetContentElement(targetId) {
  if (!targetId) return;

  const elem = document.getElementById(targetId);
  if (elem) {
    // 1. Elevate parent app view container above backdrop (9990) but below target element (9995)
    const parentView = elem.closest('.app-view') || elem.closest('#persistent-dock') || elem.parentElement;
    if (parentView) {
      parentView.dataset.onboardingParentElevated = "true";
      parentView.dataset.origZ = parentView.style.zIndex || '';
      parentView.style.position = 'relative';
      parentView.style.zIndex = '9992';
    }

    // 2. Elevate target element to z-index: 9995 with glowing blue spotlight
    elem.dataset.origZ = elem.style.zIndex || '';
    elem.dataset.origPos = elem.style.position || '';
    elem.style.position = 'relative';
    elem.style.zIndex = '9995';

    elem.classList.add(
      'ring-4',
      'ring-blue-500',
      'ring-offset-4',
      'ring-offset-slate-900',
      'scale-[1.03]',
      'shadow-[0_0_35px_rgba(59,130,246,0.9)]',
      'transition-all',
      'duration-300'
    );
    elem.dataset.onboardingHighlighted = "true";
  }
}

function clearHighlights() {
  document.querySelectorAll('[data-onboarding-highlighted="true"]').forEach(elem => {
    elem.classList.remove(
      'ring-4',
      'ring-blue-500',
      'ring-offset-4',
      'ring-offset-slate-900',
      'scale-[1.03]',
      'shadow-[0_0_35px_rgba(59,130,246,0.9)]'
    );
    elem.style.zIndex = elem.dataset.origZ || '';
    elem.style.position = elem.dataset.origPos || '';
    delete elem.dataset.onboardingHighlighted;
  });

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

  // Positioning: Ensure step card anchors dynamically to keep target content 100% visible
  if (step.stepId === 'welcome') {
    modal.style.alignItems = 'center';
    modal.style.justifyContent = 'center';
    modal.style.paddingBottom = '0';
  } else if (step.dockTab === 'scanner' || step.stepId.startsWith('tools-')) {
    modal.style.alignItems = 'flex-start';
    modal.style.justifyContent = 'center';
    modal.style.paddingTop = '3.5rem';
    modal.style.paddingBottom = '0';
  } else {
    modal.style.alignItems = 'flex-end';
    modal.style.justifyContent = 'center';
    modal.style.paddingBottom = '5.5rem';
    modal.style.paddingTop = '0';
  }

  // Header & Step Counter
  document.getElementById('onboarding-step-count').textContent = `STEP ${index + 1} OF ${CERTIFLY_ONBOARDING_PIPELINE.length}`;
  document.getElementById('onboarding-title').textContent = step.title;
  document.getElementById('onboarding-subtitle').textContent = step.subtitle;
  document.getElementById('onboarding-desc').textContent = step.description;
  document.getElementById('onboarding-btn-next').textContent = step.actionText;

  // Previous Button state
  const prevBtn = document.getElementById('onboarding-btn-prev');
  if (prevBtn) {
    if (index === 0) {
      prevBtn.classList.add('hidden');
    } else {
      prevBtn.classList.remove('hidden');
    }
  }

  modal.classList.remove('hidden');
}

function createModalDOM() {
  const container = document.createElement('div');
  container.id = 'efb-onboarding-modal';
  // Absolute top z-index (999999) & fixed pointer shield blocking all background interactions (NO BLUR, crisp background UI)
  container.style.cssText = 'position: fixed; inset: 0; z-index: 999999; pointer-events: auto; display: flex; align-items: center; justify-content: center; p: 1rem; transition: all 0.2s ease;';

  container.innerHTML = `
    <!-- Background Pointer Shield (NO BLUR: crisp app UI background, dim tint only) -->
    <div id="onboarding-backdrop-shield" style="position: absolute; inset: 0; background-color: rgba(15, 23, 42, 0.45); z-index: 999990; pointer-events: auto; transition: background-color 0.2s ease;"></div>

    <!-- Onboarding Card Box (Dual-layer vibrant blue glow outline + sharp elevation, visually separated without blur) -->
    <div id="onboarding-card-box" style="position: relative; z-index: 999999; pointer-events: auto; box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.5), 0 25px 50px -12px rgba(0, 0, 0, 0.75), 0 0 35px rgba(59, 130, 246, 0.3);" class="w-full max-w-sm bg-slate-900/95 dark:bg-slate-900/95 border-2 border-blue-500/50 dark:border-blue-400/50 rounded-3xl p-5 flex flex-col justify-between transition-all select-none text-white">
      <div>
        <div class="flex items-center justify-between pb-2.5 border-b border-slate-800 dark:border-slate-800">
          <div class="flex items-center gap-1.5">
            <span class="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
            <span id="onboarding-step-count" class="text-[10px] font-black text-blue-400 uppercase tracking-widest"></span>
          </div>
          <button type="button" onclick="window.completeOnboarding()" class="text-xs font-bold text-slate-400 hover:text-slate-200 cursor-pointer">Skip Tour</button>
        </div>
        <div class="my-3.5">
          <h3 id="onboarding-title" class="text-base font-black text-white tracking-tight"></h3>
          <h4 id="onboarding-subtitle" class="text-xs font-bold text-blue-400 mt-0.5"></h4>
          <p id="onboarding-desc" class="text-xs text-slate-300 leading-relaxed mt-2.5"></p>
        </div>
      </div>
      <div class="pt-3 border-t border-slate-800 flex items-center gap-2">
        <button id="onboarding-btn-prev" type="button" onclick="window.prevOnboardingStep()" class="py-2.5 px-3.5 rounded-xl text-xs font-extrabold bg-slate-800 hover:bg-slate-700 text-slate-200 transition-all cursor-pointer">
          Back
        </button>
        <button id="onboarding-btn-next" type="button" onclick="window.nextOnboardingStep()" class="flex-1 py-2.5 px-4 rounded-xl text-xs font-extrabold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 active:scale-[0.98] transition-all cursor-pointer text-center">
          Next
        </button>
      </div>
    </div>
  `;
  return container;
}

// Global Window Bindings
if (typeof window !== 'undefined') {
  window.initOnboardingCheck = initOnboardingCheck;
  window.startOnboardingTour = startOnboardingTour;
  window.nextOnboardingStep = nextOnboardingStep;
  window.prevOnboardingStep = prevOnboardingStep;
  window.completeOnboarding = completeOnboarding;
}
