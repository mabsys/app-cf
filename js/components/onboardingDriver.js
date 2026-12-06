// js/components/onboardingDriver.js (0512_R110)
// Developed by: Capt. Mohd Sallehuddin Zaidy
// CertiFly PWA - Flight Crew Compliance & Validity Calculator Suite (Driver.js Engine)

const ONBOARDING_STORAGE_KEY = 'certifly_onboarding_completed_v1';
let driverInstance = null;
let isTourPausedForSetup = false;
let isProgrammaticPause = false;

/**
 * Resolves the Driver.js constructor from ESM import or global IIFE window bindings
 */
function getDriverConstructor() {
  if (typeof driver === 'function') return driver;
  if (typeof window !== 'undefined') {
    if (window.driver && typeof window.driver.driver === 'function') return window.driver.driver;
    if (window.driver && typeof window.driver === 'function') return window.driver;
    if (window.driver && window.driver.js && typeof window.driver.js.driver === 'function') {
      return window.driver.js.driver;
    }
  }
  return null;
}

/**
 * Injects responsive CSS overrides to ensure Driver.js popover & arrow alignment on mobile devices
 */
function injectDriverMobileStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('certifly-driver-mobile-styles')) return;

  const style = document.createElement('style');
  style.id = 'certifly-driver-mobile-styles';
  style.textContent = `
    .certifly-driver-step-2 .driver-popover-next-btn {
      display: none !important;
    }
    @media (max-width: 640px) {
      .certifly-driver-popover {
        max-width: calc(100vw - 32px) !important;
        margin-left: auto !important;
        margin-right: auto !important;
      }
      .driver-popover-arrow {
        display: block !important;
      }
      .driver-popover-arrow-side-bottom {
        top: -6px !important;
      }
      .driver-popover-arrow-side-top {
        bottom: -6px !important;
      }
      .driver-popover-arrow-side-left {
        right: -6px !important;
      }
      .driver-popover-arrow-side-right {
        left: -6px !important;
      }
    }
  `;
  document.head.appendChild(style);
}

/**
 * Initializes onboarding check on app startup (triggers after 600ms delay if first run)
 */
export function initOnboardingCheck() {
  const isDone = localStorage.getItem(ONBOARDING_STORAGE_KEY);
  if (!isDone) {
    setTimeout(() => startAppTour(0), 600);
  }
}

/**
 * Explicitly skips and exits the onboarding tour
 */
export function skipAppTour() {
  if (driverInstance && typeof driverInstance.destroy === 'function') {
    driverInstance.destroy();
  }
}

/**
 * Helper to render popover header HTML with an explicit 'Skip Tour' button
 */
function makePopoverHeader(title, description, showSkip = true) {
  const skipBtnHtml = showSkip ? `
    <button type="button" onclick="window.skipAppTour()" class="text-[11px] font-bold text-slate-400 hover:text-rose-400 transition-colors px-2 py-0.5 rounded-md hover:bg-slate-800/50 cursor-pointer">
      Skip Tour [X]
    </button>
  ` : '';

  return `
    <div class="space-y-2">
      <div class="flex items-center justify-between gap-2 border-b border-slate-700/50 pb-2">
        <h4 class="text-sm font-extrabold text-blue-400 tracking-wide">${title}</h4>
        ${skipBtnHtml}
      </div>
      <div class="text-xs text-slate-200 leading-relaxed">${description}</div>
    </div>
  `;
}

/**
 * Main 11-step interactive app walkthrough powered by Driver.js
 * @param {number} startIndex Optional starting step index (0-based)
 */
export function startAppTour(startIndex = 0) {
  const driverFn = getDriverConstructor();

  if (!driverFn) {
    console.warn('[CertiFly Onboarding] Driver.js library not detected on window or import.');
    return;
  }

  // Ensure mobile popover arrow alignment styles are loaded
  injectDriverMobileStyles();

  driverInstance = driverFn({
    showProgress: true,
    animate: true,
    allowClose: false, // DISABLE overlay/backdrop click dismiss! User MUST click Skip or Finish.
    popoverOffset: 12,
    stagePadding: 6,
    stageRadius: 10,
    doneBtnText: 'Finish Tour',
    nextBtnText: 'Next',
    prevBtnText: 'Back',
    popoverClass: 'certifly-driver-popover shadow-2xl rounded-2xl border-2 border-blue-500/50 bg-slate-900 text-white p-4',
    steps: [
      // Step 1: Welcome & Setup Readiness (Index 0)
      {
        element: null,
        popover: {
          title: 'Welcome to CertiFly',
          description: makePopoverHeader(
            'Welcome to CertiFly',
            'Please get ready with your licence QR code and attestation PDF. We will set up your credentials in the next step to get the app running.',
            true
          ),
          side: 'center'
        }
      },

      // Step 2: Action-Gated Credentials Setup Handoff (Index 1)
      // Highlight Menu Dock Button without opening Credentials menu pane until user taps Set Up My Credentials
      {
        element: '#dock-menu-btn',
        popover: {
          title: 'Step 1: Save Your Credentials',
          popoverClass: 'certifly-driver-popover certifly-driver-step-2 shadow-2xl rounded-2xl border-2 border-blue-500/50 bg-slate-900 text-white p-4',
          description: `
            <div class="space-y-2.5">
              <div class="flex items-center justify-between border-b border-slate-700/50 pb-2">
                <h4 class="text-sm font-extrabold text-blue-400 tracking-wide">Step 1: Save Your Credentials</h4>
                <button type="button" onclick="window.skipAppTour()" class="text-[11px] font-bold text-slate-400 hover:text-rose-400 transition-colors px-2 py-0.5 rounded-md hover:bg-slate-800/50 cursor-pointer">
                  Skip Tour [X]
                </button>
              </div>
              <p class="text-xs text-slate-200 leading-relaxed">Tap <strong>Set Up My Credentials</strong> below to enter your licence & attestation details and activate your live Dashboard.</p>
              <div class="pt-1">
                <button type="button" onclick="window.pauseTourForCredentials()" class="w-full py-2.5 px-3 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5">
                  <span>Set Up My Credentials</span>
                  <span>-&gt;</span>
                </button>
              </div>
            </div>
          `,
          side: 'top',
          align: 'center'
        },
        onHighlightStarted: () => {
          setTimeout(() => {
            const nextBtn = document.querySelector('.driver-popover-next-btn');
            if (nextBtn) nextBtn.style.display = 'none';
          }, 30);
        }
      },

      // Step 3: Dashboard Overview Radar & Bento Cards (Index 2)
      {
        element: '#res-tab-btn-overview',
        popover: {
          title: 'Overview Radar',
          description: makePopoverHeader(
            'Overview Radar',
            'Where all your credentials, validities, and status rings are visually represented in Bento grid cards for quick review.',
            true
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          const nextBtn = document.querySelector('.driver-popover-next-btn');
          if (nextBtn) nextBtn.style.display = '';
          navigateToTab('dashboard');
          setTimeout(() => {
            const btn = document.getElementById('res-tab-btn-overview');
            if (btn && typeof btn.click === 'function') btn.click();
          }, 150);
        }
      },

      // Step 4: CAAM Digital Licence Pill (Index 3)
      {
        element: '#res-tab-btn-caam',
        popover: {
          title: 'CAAM Digital Licence',
          description: makePopoverHeader(
            'CAAM Digital Licence',
            'This is where all your stored digital licence details, ratings, medical windows, and validities are safely stored offline.',
            true
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('dashboard');
          setTimeout(() => {
            const btn = document.getElementById('res-tab-btn-caam');
            if (btn && typeof btn.click === 'function') btn.click();
          }, 150);
        }
      },

      // Step 5: MAB E-Attestation Pill (Index 4)
      {
        element: '#res-tab-btn-mab',
        popover: {
          title: 'MAB E-Attestation',
          description: makePopoverHeader(
            'MAB E-Attestation',
            'This is where all your stored e-attestation recency, line checks, and training validities are monitored.',
            true
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('dashboard');
          setTimeout(() => {
            const btn = document.getElementById('res-tab-btn-mab');
            if (btn && typeof btn.click === 'function') btn.click();
          }, 150);
        }
      },

      // Step 6: Scan Hub - Camera Scanner (Halt Video Stream) (Index 5)
      {
        element: '#tab-camera-btn',
        popover: {
          title: 'Camera QR Scanner',
          description: makePopoverHeader(
            'Camera QR Scanner',
            'Point your camera at any crew member\'s digital licence QR code for instant validation. Live video stream is paused during this guide.',
            true
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('scanner');
          setTimeout(() => {
            const tabCamera = document.getElementById('camera-scan-tab');
            if (tabCamera) tabCamera.classList.remove('hidden');

            const btn = document.getElementById('tab-camera-btn');
            if (btn) {
              const subTabs = document.querySelectorAll('.scanner-tab-btn');
              subTabs.forEach(t => t.classList.remove('bg-blue-600', 'text-white'));
              btn.classList.add('bg-blue-600', 'text-white');
            }
            if (typeof window.stopScanner === 'function') window.stopScanner();
          }, 100);
        }
      },

      // Step 7: Scan Photo Album Button (Index 6)
      {
        element: '#upload-qr-btn',
        popover: {
          title: 'Scan Photo Album',
          description: makePopoverHeader(
            'Scan Photo Album',
            'You can also import and decode a digital licence QR code directly from your photo album if physical cards are hard to scan.',
            true
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('scanner');
          const tabCamera = document.getElementById('camera-scan-tab');
          if (tabCamera) tabCamera.classList.remove('hidden');
          if (typeof window.stopScanner === 'function') window.stopScanner();
        }
      },

      // Step 8: My Backup QR Pill (Index 7)
      {
        element: '#tab-qrpass-btn',
        popover: {
          title: 'My Backup QR',
          description: makePopoverHeader(
            'My Backup QR',
            'Generates an in-app offline backup QR code of your digital licence in case your physical card QR becomes unreadable.',
            true
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('scanner');
          setTimeout(() => {
            if (typeof window.switchScanHubTab === 'function') {
              window.switchScanHubTab('qrpass');
            } else {
              const btn = document.getElementById('tab-qrpass-btn');
              if (btn && typeof btn.click === 'function') btn.click();
            }
            if (typeof window.stopScanner === 'function') window.stopScanner();
          }, 150);
        }
      },

      // Step 9: Tools Dock Button (Index 8)
      {
        element: '#dock-tools-btn',
        popover: {
          title: 'Compliance & Duty Tools',
          description: makePopoverHeader(
            'Compliance & Duty Tools',
            'A collection of relevant flight crew calculators based on CAAM CADs and OM-A regulations for quick cockpit assistance.',
            true
          ),
          side: 'top',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('tools');
        }
      },

      // Step 10: Date-Centric Calculators Pill (Category A) (Index 9)
      {
        element: '#cat-tab-qualifications',
        popover: {
          title: 'Date-Centric Calculators',
          description: makePopoverHeader(
            'Date-Centric Calculators',
            'Houses essential validity and recency calculators (Medical Class 1, PPC rating, Recurrent CRM, and Landing Recency).',
            true
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('tools');
          setTimeout(() => {
            const btn = document.getElementById('cat-tab-qualifications');
            if (btn && typeof btn.click === 'function') btn.click();
          }, 150);
        }
      },

      // Step 10b: Time-Centric Calculators Pill (Category B) (Index 10)
      {
        element: '#cat-tab-dutyrest',
        popover: {
          title: 'Time-Centric Calculators',
          description: makePopoverHeader(
            'Time-Centric Calculators',
            'Houses essential time-centric compliance calculators (Max FDP, Standby Call-Out, Pre-Flight Rest, and Cumulative Duty).',
            true
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('tools');
          setTimeout(() => {
            const btn = document.getElementById('cat-tab-dutyrest');
            if (btn && typeof btn.click === 'function') btn.click();
          }, 150);
        }
      },

      // Step 11: Finish & Thank You (Index 11)
      {
        element: null,
        popover: {
          title: 'Tour Complete!',
          description: makePopoverHeader(
            'Tour Complete!',
            'Thank you for setting up CertiFly. You can revisit this interactive tour anytime from the About / Profile menu pane.',
            false
          ),
          side: 'center'
        }
      }
    ],

    onDestroyed: () => {
      if (isProgrammaticPause) {
        isProgrammaticPause = false;
        return;
      }
      localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
      isTourPausedForSetup = false;
    }
  });

  if (typeof driverInstance.drive === 'function') {
    driverInstance.drive(startIndex);
  }
}

/**
 * Pauses the Driver.js tour in Step 2 so the pilot has a clean, un-obscured form to enter credentials.
 */
export function pauseTourForCredentials() {
  isTourPausedForSetup = true;
  isProgrammaticPause = true;

  if (driverInstance && typeof driverInstance.destroy === 'function') {
    driverInstance.destroy();
  }

  // 1. Switch to Menu -> My Credentials view smoothly
  navigateToTab('menu');
  setTimeout(() => {
    const navProfile = document.querySelector('[data-target="pane-profile"]');
    if (navProfile && typeof navProfile.click === 'function') navProfile.click();
  }, 100);

  // 2. Display clean non-blocking feedback toast
  if (typeof window.showToast === 'function') {
    window.showToast('Tour paused. Enter and save your credentials below to resume.', 'info');
  }
}

/**
 * Resumes tour at Step 3 (Overview Radar on Dashboard) ONLY AFTER the dashboard view & tabs are fully rendered.
 * Call this function from your dashboard render pipeline.
 */
export function resumeTourAfterDashboardRendered() {
  if (!isTourPausedForSetup) return;
  isTourPausedForSetup = false;

  // 1. Switch tab to Dashboard
  navigateToTab('dashboard');

  // 2. Poll briefly to ensure Dashboard DOM elements & tabs are fully rendered and visible in DOM
  let attempts = 0;
  const maxAttempts = 15; // 1.5 seconds max polling window

  const checkAndLaunch = () => {
    attempts++;
    const overviewTabBtn = document.getElementById('res-tab-btn-overview');
    const dashboardView = document.getElementById('dashboard-view');

    const isReady = overviewTabBtn && dashboardView && !dashboardView.classList.contains('hidden');

    if (isReady || attempts >= maxAttempts) {
      setTimeout(() => {
        startAppTour(2); // Launch Step 3 (Overview Radar) on rendered Dashboard
      }, 200);
    } else {
      setTimeout(checkAndLaunch, 100);
    }
  };

  setTimeout(checkAndLaunch, 150);
}

/**
 * Legacy alias for credentials save triggers. Hands off to resumeTourAfterDashboardRendered().
 */
export function resumeTourAfterCredentialsSaved() {
  if (typeof window.renderDashboardView === 'function') {
    window.renderDashboardView();
  }
  resumeTourAfterDashboardRendered();
}

/**
 * Navigation helper to switch views cleanly using dock button clicks or core engines.
 * NOTE: For scanner view, we show the view directly and stop live camera stream without
 * clicking dock-scan-btn (which triggers showScannerView -> switchScanHubTab('camera') -> startScanner -> getUserMedia).
 */
function navigateToTab(tabName) {
  if (!tabName) return;

  if (tabName === 'dashboard') {
    const btn = document.getElementById('dock-dashboard-btn');
    if (btn) btn.click();
    else if (typeof window.showView === 'function') window.showView('dashboard-view');
  } else if (tabName === 'scanner') {
    if (typeof window.showView === 'function') {
      window.showView('scanner-view');
    } else {
      const v = document.getElementById('scanner-view');
      if (v) {
        document.querySelectorAll('.app-view').forEach(el => el.classList.add('hidden'));
        v.classList.remove('hidden');
      }
    }
    if (typeof window.stopScanner === 'function') {
      window.stopScanner();
    }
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

// Global window bindings for inline triggers, save-callbacks & DevTools testing
if (typeof window !== 'undefined') {
  window.initOnboardingCheck = initOnboardingCheck;
  window.startAppTour = startAppTour;
  window.startOnboardingTour = startAppTour;
  window.skipAppTour = skipAppTour;
  window.pauseTourForCredentials = pauseTourForCredentials;
  window.resumeTourAfterCredentialsSaved = resumeTourAfterCredentialsSaved;
  window.resumeTourAfterDashboardRendered = resumeTourAfterDashboardRendered;
}
