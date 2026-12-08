// js/components/onboardingDriver.js (0812_R117)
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
 * Injects compact, responsive CSS overrides to ensure Driver.js popovers
 * and arrows remain perfectly aligned on both mobile and desktop screens.
 */
function injectDriverMobileStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('certifly-driver-mobile-styles')) return;

  const style = document.createElement('style');
  style.id = 'certifly-driver-mobile-styles';
  style.textContent = `
    /* Suppress Native Browser Focus Outlines & Mobile Tap Highlights */
    .certifly-driver-popover button:focus,
    .certifly-driver-popover button:focus-visible,
    .certifly-driver-popover button:active {
      outline: none !important;
      box-shadow: none !important;
      -webkit-tap-highlight-color: transparent !important;
    }

    /* Compact CertiFly Driver.js Popover Card (Light Mode Default) */
    .certifly-driver-popover {
      background-color: #ffffff !important;
      color: #0f172a !important;
      border: 1.5px solid #cbd5e1 !important;
      border-radius: 12px !important;
      box-shadow: 0 20px 25px -5px rgba(15, 23, 42, 0.15), 0 8px 10px -6px rgba(15, 23, 42, 0.1) !important;
      padding: 10px 12px !important;
      max-width: 290px !important;
      font-family: inherit !important;
      z-index: 1000000 !important;
    }

    /* Suppress duplicate Driver.js native title block since makePopoverHeader formats title */
    .certifly-driver-popover .driver-popover-title {
      display: none !important;
    }

    /* Description text styling (Light Mode Default) */
    .certifly-driver-popover .driver-popover-description {
      color: #334155 !important;
      font-size: 11.5px !important;
      line-height: 1.45 !important;
      margin-top: 0 !important;
      margin-bottom: 0 !important;
    }

    /* Footer & Navigation Controls (Light Mode Default) */
    .certifly-driver-popover .driver-popover-footer {
      margin-top: 8px !important;
      padding-top: 6px !important;
      border-top: 1px solid #e2e8f0 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 6px !important;
    }

    .certifly-driver-popover .driver-popover-progress-text {
      font-size: 10px !important;
      font-weight: 700 !important;
      color: #64748b !important;
    }

    .certifly-driver-popover .driver-popover-navigation-btns {
      display: flex !important;
      align-items: center !important;
      gap: 4px !important;
    }

    .certifly-driver-popover .driver-popover-prev-btn,
    .certifly-driver-popover .driver-popover-next-btn,
    .certifly-driver-popover .driver-popover-close-btn,
    .certifly-driver-popover .driver-popover-skip-btn {
      font-size: 10.5px !important;
      font-weight: 800 !important;
      padding: 3.5px 9px !important;
      border-radius: 6px !important;
      transition: all 0.15s ease !important;
      cursor: pointer !important;
    }

    .certifly-driver-popover .driver-popover-prev-btn,
    .certifly-driver-popover .driver-popover-skip-btn {
      background-color: #f1f5f9 !important;
      color: #475569 !important;
      border: 1px solid #cbd5e1 !important;
    }

    .certifly-driver-popover .driver-popover-skip-btn:hover {
      background-color: #fee2e2 !important;
      color: #e11d48 !important;
      border-color: #fda4af !important;
    }

    .certifly-driver-popover .driver-popover-prev-btn:hover {
      background-color: #e2e8f0 !important;
      color: #0f172a !important;
      border-color: #94a3b8 !important;
    }

    .certifly-driver-popover .driver-popover-next-btn,
    .certifly-driver-popover .driver-popover-close-btn {
      background-color: #2563eb !important;
      color: #ffffff !important;
      border: none !important;
    }

    .certifly-driver-popover .driver-popover-next-btn:hover,
    .certifly-driver-popover .driver-popover-close-btn:hover {
      background-color: #1d4ed8 !important;
    }

    /* Step 2 specific: Hide Next button */
    .certifly-driver-step-2 .driver-popover-next-btn {
      display: none !important;
    }

    /* Driver.js Arrow Styling (Light Mode Default) */
    .driver-popover-arrow {
      border-color: #ffffff !important;
    }

    /* Dark Mode Overrides (applies to Dark and System-Dark via html.dark) */
    html.dark .certifly-driver-popover {
      background-color: #0f172a !important;
      color: #f8fafc !important;
      border-color: rgba(59, 130, 246, 0.4) !important;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.6), 0 8px 10px -6px rgba(0, 0, 0, 0.5) !important;
    }

    html.dark .certifly-driver-popover .driver-popover-description {
      color: #cbd5e1 !important;
    }

    html.dark .certifly-driver-popover .driver-popover-footer {
      border-top-color: rgba(51, 65, 85, 0.6) !important;
    }

    html.dark .certifly-driver-popover .driver-popover-progress-text {
      color: #94a3b8 !important;
    }

    html.dark .certifly-driver-popover .driver-popover-prev-btn,
    html.dark .certifly-driver-popover .driver-popover-skip-btn {
      background-color: #1e293b !important;
      color: #94a3b8 !important;
      border-color: #334155 !important;
    }

    html.dark .certifly-driver-popover .driver-popover-skip-btn:hover {
      background-color: #334155 !important;
      color: #f43f5e !important;
      border-color: #475569 !important;
    }

    html.dark .certifly-driver-popover .driver-popover-prev-btn:hover {
      background-color: #334155 !important;
      color: #f8fafc !important;
      border-color: #475569 !important;
    }

    html.dark .driver-popover-arrow {
      border-color: #0f172a !important;
    }

    /* Mobile specific responsiveness (< 640px) */
    @media (max-width: 640px) {
      .certifly-driver-popover {
        max-width: 280px !important;
        padding: 8px 10px !important;
        border-radius: 10px !important;
      }
      .certifly-driver-popover .driver-popover-description {
        font-size: 11px !important;
        line-height: 1.4 !important;
      }
      .certifly-driver-popover .driver-popover-footer {
        margin-top: 6px !important;
        padding-top: 5px !important;
      }
      .certifly-driver-popover .driver-popover-prev-btn,
      .certifly-driver-popover .driver-popover-next-btn,
      .certifly-driver-popover .driver-popover-close-btn,
      .certifly-driver-popover .driver-popover-skip-btn {
        font-size: 10px !important;
        padding: 3px 7px !important;
      }
    }
  `;
  document.head.appendChild(style);
}

/**
 * Ensures a proper 'Skip Tour' button exists in the popover footer preceding the 'Back' button,
 * and suppresses the 'Skip Tour' button on the final 'Tour Complete' step.
 */
function updateSkipButtonInPopover() {
  const popover = document.querySelector('.certifly-driver-popover');
  if (!popover) return;

  const navBtns = popover.querySelector('.driver-popover-navigation-btns');
  if (!navBtns) return;

  // Determine if current step is the final step
  let isFinalStep = false;
  if (driverInstance) {
    if (typeof driverInstance.isLastStep === 'function') {
      isFinalStep = driverInstance.isLastStep();
    } else if (typeof driverInstance.getActiveIndex === 'function') {
      isFinalStep = driverInstance.getActiveIndex() === 11;
    }
  }

  if (!isFinalStep) {
    const nextBtn = navBtns.querySelector('.driver-popover-next-btn');
    const closeBtn = navBtns.querySelector('.driver-popover-close-btn');
    const btnText = ((nextBtn ? nextBtn.innerText : '') + ' ' + (closeBtn ? closeBtn.innerText : '')).toLowerCase();
    if (btnText.includes('finish') || btnText.includes('done') || btnText.includes('complete')) {
      isFinalStep = true;
    }
  }

  let skipBtn = navBtns.querySelector('.driver-popover-skip-btn');

  // On the final step ("Tour Complete"), remove Skip Tour button as "Finish Tour" handles completion
  if (isFinalStep) {
    if (skipBtn) {
      skipBtn.remove();
    }
    return;
  }

  if (!skipBtn) {
    skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'driver-popover-skip-btn';
    skipBtn.innerText = 'Skip Tour';
  }

  const handleSkip = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (typeof window.skipAppTour === 'function') {
      window.skipAppTour();
    } else if (typeof skipAppTour === 'function') {
      skipAppTour();
    }
  };

  skipBtn.onclick = handleSkip;
  skipBtn.ontouchend = handleSkip;
  skipBtn.setAttribute('onclick', 'if(typeof window.skipAppTour==="function")window.skipAppTour();');

  const prevBtn = navBtns.querySelector('.driver-popover-prev-btn');
  if (prevBtn) {
    if (skipBtn.nextElementSibling !== prevBtn) {
      navBtns.insertBefore(skipBtn, prevBtn);
    }
  } else {
    if (navBtns.firstElementChild !== skipBtn) {
      navBtns.prepend(skipBtn);
    }
  }
}

// Observe DOM mutations so whenever Driver.js re-renders navigation buttons, Skip Tour is updated automatically
if (typeof document !== 'undefined') {
  if (!window._certiflyDriverObserver) {
    window._certiflyDriverObserver = new MutationObserver(() => {
      updateSkipButtonInPopover();
    });
    window._certiflyDriverObserver.observe(document.body, { childList: true, subtree: true });
  }

  // Capturing click listener to guarantee Skip Tour execution and prevent setup overlay dismissal
  document.addEventListener('click', (e) => {
    const skipTarget = e.target && typeof e.target.closest === 'function' ? e.target.closest('.driver-popover-skip-btn') : null;
    if (skipTarget) {
      e.stopPropagation();
      e.preventDefault();
      if (typeof window.skipAppTour === 'function') {
        window.skipAppTour();
      }
      return;
    }

    if (isTourPausedForSetup) {
      const overlay = document.getElementById('bottom-sheet-overlay');
      if (overlay && (e.target === overlay || overlay.contains(e.target))) {
        e.stopPropagation();
        e.preventDefault();
        if (typeof window.showToast === 'function') {
          window.showToast('Please save your credentials to activate your dashboard and continue the tour.', 'warning');
        }
      }
    }
  }, true);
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
  isTourPausedForSetup = false;
  isProgrammaticPause = false;
  localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');

  if (driverInstance && typeof driverInstance.destroy === 'function') {
    try {
      driverInstance.destroy();
    } catch (err) {
      console.warn('[CertiFly Onboarding] Error destroying driver instance:', err);
    }
  }

  // Failsafe DOM cleanup to ensure all Driver.js popovers, overlays, and masks are removed
  document.querySelectorAll('.driver-popover, .driver-overlay, svg.driver-overlay, .driver-active-element').forEach(el => {
    try {
      el.remove();
    } catch (e) {}
  });
  document.body.classList.remove('driver-active', 'driver-fade');
}

/**
 * Helper to render popover header HTML
 */
function makePopoverHeader(title, description) {
  return `
    <div class="space-y-1.5">
      <div class="border-b border-slate-200 dark:border-slate-700/60 pb-1.5">
        <h4 class="text-xs font-extrabold text-blue-600 dark:text-blue-400 tracking-wide">${title}</h4>
      </div>
      <div class="text-[11px] text-slate-600 dark:text-slate-200 leading-relaxed">${description}</div>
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
    popoverOffset: 8,
    stagePadding: 4,
    stageRadius: 8,
    doneBtnText: 'Finish Tour',
    nextBtnText: 'Next',
    prevBtnText: 'Back',
    popoverClass: 'certifly-driver-popover shadow-xl rounded-xl border border-slate-200 dark:border-blue-500/40 bg-white dark:bg-slate-900 text-slate-900 dark:text-white',
    onPopoverRendered: () => {
      updateSkipButtonInPopover();
    },
    steps: [
      // Step 1: Welcome & Setup Readiness (Index 0)
      {
        element: null,
        popover: {
          description: makePopoverHeader(
            'Welcome to CertiFly',
            'Please get ready with your licence QR code and attestation PDF. We will set up your credentials in the next step to get the app running.'
          ),
          side: 'center'
        },
        onHighlightStarted: () => {
          updateSkipButtonInPopover();
        }
      },

      // Step 2: Action-Gated Credentials Setup Handoff (Index 1 - Centered Modal)
      {
        element: null,
        popover: {
          popoverClass: 'certifly-driver-popover certifly-driver-step-2 shadow-xl rounded-xl border border-slate-200 dark:border-blue-500/40 bg-white dark:bg-slate-900 text-slate-900 dark:text-white',
          description: `
            <div class="space-y-2">
              <div class="border-b border-slate-200 dark:border-slate-700/60 pb-1.5">
                <h4 class="text-xs font-extrabold text-blue-600 dark:text-blue-400 tracking-wide">Step 1: Save Your Credentials</h4>
              </div>
              <p class="text-[11px] text-slate-600 dark:text-slate-200 leading-relaxed">Tap <strong>Set Up My Credentials</strong> below to enter your licence and attestation details and activate your live Dashboard.</p>
              <div class="pt-0.5">
                <button type="button" onclick="window.pauseTourForCredentials()" class="w-full py-2 px-2.5 rounded-lg text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5">
                  <span>Set Up My Credentials</span>
                  <span>-&gt;</span>
                </button>
              </div>
            </div>
          `,
          side: 'center'
        },
        onHighlightStarted: () => {
          updateSkipButtonInPopover();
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
          description: makePopoverHeader(
            'Overview Radar',
            'Where all your credentials, validities, and status rings are visually represented in Bento grid cards for quick review.'
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          updateSkipButtonInPopover();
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
          description: makePopoverHeader(
            'CAAM Digital Licence',
            'This is where all your stored digital licence details, ratings, medical windows, and validities are safely stored offline.'
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          updateSkipButtonInPopover();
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
          description: makePopoverHeader(
            'MAB E-Attestation',
            'This is where all your stored e-attestation recency, line checks, and training validities are monitored.'
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          updateSkipButtonInPopover();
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
          description: makePopoverHeader(
            'Camera QR Scanner',
            `Point your camera at any crew member's digital licence QR code for instant validation. Live video stream is paused during this guide.`
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          updateSkipButtonInPopover();
          navigateToTab('scanner');
          setTimeout(() => {
            const tabCamera = document.getElementById('camera-scan-tab');
            const tabQrPass = document.getElementById('my-qr-pass-tab');
            const tabManual = document.getElementById('manual-entry-tab');

            if (tabQrPass) tabQrPass.classList.add('hidden');
            if (tabManual) tabManual.classList.add('hidden');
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
          description: makePopoverHeader(
            'Scan Photo Album',
            'You can also import and decode a digital licence QR code directly from your photo album if physical cards are hard to scan.'
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          updateSkipButtonInPopover();
          navigateToTab('scanner');

          const tabCamera = document.getElementById('camera-scan-tab');
          const tabQrPass = document.getElementById('my-qr-pass-tab');
          const tabManual = document.getElementById('manual-entry-tab');

          if (tabQrPass) tabQrPass.classList.add('hidden');
          if (tabManual) tabManual.classList.add('hidden');
          if (tabCamera) tabCamera.classList.remove('hidden');

          const btnCamera = document.getElementById('tab-camera-btn');
          const btnQrPass = document.getElementById('tab-qrpass-btn');
          const btnManual = document.getElementById('tab-manual-btn');

          const activeBtnClass = 'py-2.5 px-1 rounded-xl text-xs font-bold transition-colors bg-blue-600 text-white shadow-xs flex items-center justify-center gap-1.5 cursor-pointer';
          const inactiveBtnClass = 'py-2.5 px-1 rounded-xl text-xs font-bold transition-colors text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer';

          if (btnCamera) btnCamera.className = activeBtnClass;
          if (btnQrPass) btnQrPass.className = inactiveBtnClass;
          if (btnManual) btnManual.className = inactiveBtnClass;

          if (typeof window.stopScanner === 'function') window.stopScanner();
        }
      },

      // Step 8: My Backup QR Pill (Index 7)
      {
        element: '#tab-qrpass-btn',
        popover: {
          description: makePopoverHeader(
            'My Backup QR',
            'Generates an in-app offline backup QR code of your digital licence in case your physical card QR becomes unreadable.'
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          updateSkipButtonInPopover();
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
          description: makePopoverHeader(
            'Compliance & Duty Tools',
            'A collection of relevant flight crew calculators based on CAAM CADs and OM-A regulations for quick cockpit assistance.'
          ),
          side: 'top',
          align: 'center'
        },
        onHighlightStarted: () => {
          updateSkipButtonInPopover();
          navigateToTab('tools');
        }
      },

      // Step 10: Date-Centric Calculators Pill (Category A) (Index 9)
      {
        element: '#cat-tab-qualifications',
        popover: {
          description: makePopoverHeader(
            'Date-Centric Calculators',
            'Houses essential validity and recency calculators (Medical Class 1, PPC rating, Recurrent CRM, and Landing Recency).'
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          updateSkipButtonInPopover();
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
          description: makePopoverHeader(
            'Time-Centric Calculators',
            'Houses essential time-centric compliance calculators (Max FDP, Standby Call-Out, Pre-Flight Rest, and Cumulative Duty).'
          ),
          side: 'bottom',
          align: 'center'
        },
        onHighlightStarted: () => {
          updateSkipButtonInPopover();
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
          description: makePopoverHeader(
            'Tour Complete!',
            'Thank you for setting up CertiFly. You can revisit this interactive tour anytime from the About / Profile menu pane.'
          ),
          side: 'center'
        },
        onHighlightStarted: () => {
          updateSkipButtonInPopover();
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

  // 1. Switch to Menu -> My Credentials view & expand Digital Licence accordion straightaway
  if (typeof window.openProfileMenu === 'function') {
    window.openProfileMenu('licence');
  } else {
    navigateToTab('menu');
    setTimeout(() => {
      const navProfile = document.querySelector('[data-target="pane-profile"]');
      if (navProfile && typeof navProfile.click === 'function') navProfile.click();

      setTimeout(() => {
        const licenceContent = document.getElementById('section-content-licence');
        if (licenceContent && licenceContent.classList.contains('hidden')) {
          if (typeof window.toggleProfileAccordionSection === 'function') {
            window.toggleProfileAccordionSection('licence');
          } else {
            const btn = document.getElementById('accordion-btn-licence');
            if (btn && typeof btn.click === 'function') btn.click();
          }
        }
      }, 250);
    }, 100);
  }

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
