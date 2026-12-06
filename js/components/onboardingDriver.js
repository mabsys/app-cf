// js/components/onboardingDriver.js (0512_R101)
// Developed by: Capt. Mohd Sallehuddin Zaidy
// CertiFly PWA - Flight Crew Compliance & Validity Calculator Suite (Driver.js Engine)

const ONBOARDING_STORAGE_KEY = 'certifly_onboarding_completed_v1';
let driverInstance = null;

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
 * Initializes onboarding check on app startup (triggers after 600ms delay if first run)
 */
export function initOnboardingCheck() {
  const isDone = localStorage.getItem(ONBOARDING_STORAGE_KEY);
  if (!isDone) {
    setTimeout(() => startAppTour(), 600);
  }
}

/**
 * Main 11-step interactive app walkthrough powered by Driver.js
 */
export function startAppTour() {
  const driverFn = getDriverConstructor();

  if (!driverFn) {
    console.warn('[CertiFly Onboarding] Driver.js library not detected on window or import.');
    return;
  }

  driverInstance = driverFn({
    showProgress: true,
    animate: true,
    allowClose: true,
    doneBtnText: 'Finish Tour',
    nextBtnText: 'Next',
    prevBtnText: 'Back',
    popoverClass: 'certifly-driver-popover shadow-2xl rounded-2xl border-2 border-blue-500/50',
    steps: [
      // Step 1: Welcome & Setup Readiness
      {
        element: null,
        popover: {
          title: 'Welcome to CertiFly',
          description: 'Please get ready with your licence QR code and attestation PDF. We will set up your credentials in the next step to get the app running.',
          side: 'center'
        }
      },

      // Step 2: Action-Gated Credentials Setup Handoff
      {
        element: '#btn-menu-credentials',
        popover: {
          title: 'Step 1: Save Your Credentials',
          description: 'We have opened My Credentials for you. Please scan or upload your licence and attestation to populate your live Dashboard.',
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('menu');
          setTimeout(() => {
            const navProfile = document.querySelector('[data-target="pane-profile"]');
            if (navProfile && typeof navProfile.click === 'function') navProfile.click();
          }, 150);
        }
      },

      // Step 3: Dashboard Overview Radar & Bento Cards
      {
        element: '#res-tab-btn-overview',
        popover: {
          title: 'Overview Radar',
          description: 'Where all your credentials, validities, and status rings are visually represented in Bento grid cards for quick review.',
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('dashboard');
          setTimeout(() => {
            const btn = document.getElementById('res-tab-btn-overview');
            if (btn && typeof btn.click === 'function') btn.click();
          }, 150);
        }
      },

      // Step 4: CAAM Digital Licence Pill
      {
        element: '#res-tab-btn-caam',
        popover: {
          title: 'CAAM Digital Licence',
          description: 'This is where all your stored digital licence details, ratings, medical windows, and validities are safely stored offline.',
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

      // Step 5: MAB E-Attestation Pill
      {
        element: '#res-tab-btn-mab',
        popover: {
          title: 'MAB E-Attestation',
          description: 'This is where all your stored e-attestation recency, line checks, and training validities are monitored.',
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

      // Step 6: Scan Hub - Camera Scanner (Halt Video Stream)
      {
        element: '#tab-camera-btn',
        popover: {
          title: 'Camera QR Scanner',
          description: 'Point your camera at any crew member\'s digital licence QR code for instant validation. Live video stream is paused during this guide.',
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('scanner');
          if (typeof window.stopScanner === 'function') window.stopScanner();
          setTimeout(() => {
            const btn = document.getElementById('tab-camera-btn');
            if (btn && typeof btn.click === 'function') btn.click();
          }, 150);
        }
      },

      // Step 7: Scan Photo Album Button
      {
        element: '#upload-qr-btn',
        popover: {
          title: 'Scan Photo Album',
          description: 'You can also import and decode a digital licence QR code directly from your photo album if physical cards are hard to scan.',
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('scanner');
          if (typeof window.stopScanner === 'function') window.stopScanner();
        }
      },

      // Step 8: My Backup QR Pill
      {
        element: '#tab-qrpass-btn',
        popover: {
          title: 'My Backup QR',
          description: 'Generates an in-app offline backup QR code of your digital licence in case your physical card QR becomes unreadable.',
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('scanner');
          setTimeout(() => {
            const btn = document.getElementById('tab-qrpass-btn');
            if (btn && typeof btn.click === 'function') btn.click();
          }, 150);
        }
      },

      // Step 9: Tools Dock Button
      {
        element: '#dock-tools-btn',
        popover: {
          title: 'Compliance & Duty Tools',
          description: 'A collection of relevant flight crew calculators based on CAAM CADs and OM-A regulations for quick cockpit assistance.',
          side: 'top',
          align: 'center'
        },
        onHighlightStarted: () => {
          navigateToTab('tools');
        }
      },

      // Step 10: Date-Centric Calculators Pill (Category A)
      {
        element: '#cat-tab-qualifications',
        popover: {
          title: 'Date-Centric Calculators',
          description: 'Houses essential validity and recency calculators (Medical Class 1, PPC rating, Recurrent CRM, and Landing Recency).',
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

      // Step 10b: Time-Centric Calculators Pill (Category B)
      {
        element: '#cat-tab-dutyrest',
        popover: {
          title: 'Time-Centric Calculators',
          description: 'Houses essential time-centric compliance calculators (Max FDP, Standby Call-Out, Pre-Flight Rest, and Cumulative Duty).',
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

      // Step 11: Finish & Thank You
      {
        element: null,
        popover: {
          title: 'Tour Complete!',
          description: 'Thank you for setting up CertiFly. You can revisit this interactive tour anytime from the About / Profile menu pane.',
          side: 'center'
        }
      }
    ],

    onDestroyed: () => {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    }
  });

  driverInstance.drive();
}

/**
 * Navigation helper to switch views cleanly using dock button clicks or core engines
 */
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

/**
 * External hook to resume tour after pilot saves credentials in Step 2
 */
export function resumeTourAfterCredentialsSaved() {
  if (driverInstance && typeof driverInstance.moveNext === 'function') {
    driverInstance.moveNext();
  }
}

// Global window bindings for inline triggers and DevTools testing
if (typeof window !== 'undefined') {
  window.initOnboardingCheck = initOnboardingCheck;
  window.startAppTour = startAppTour;
  window.startOnboardingTour = startAppTour; // Legacy alias compatibility
  window.resumeTourAfterCredentialsSaved = resumeTourAfterCredentialsSaved;
}
