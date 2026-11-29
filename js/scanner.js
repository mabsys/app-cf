// ./js/scanner.js (2811_R459) - 3-Tab Pilot Scan Hub Hardware & UI Controller
// Developed by: Capt. Mohd Sallehuddin Zaidy
// CertiFly PWA - Flight Crew Compliance & Validity Calculator Suite

import { showToast } from './notifications.js';
import { getProfileData, getScanHistory } from './storage.js';
import { animateTabBounce, animateTabContentEntrance } from './animations.js';

// Global Canvas 2D Readback Optimization Patch
if (typeof HTMLCanvasElement !== 'undefined' && !HTMLCanvasElement.prototype._willReadFrequentlyPatched) {
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, attributes) {
    if (type === '2d') {
      attributes = Object.assign({ willReadFrequently: true }, attributes || {});
    }
    return origGetContext.call(this, type, attributes);
  };
  HTMLCanvasElement.prototype._willReadFrequentlyPatched = true;
}

let qrScanner = null;
let currentCameraDeviceId = null;
let availableCameraDevices = [];
let activeMediaStream = null;
let torchActive = false;
let idleTimer = null;
let adaptiveWeightTimer = null;
let adaptiveWeightTimerPhase2 = null;

let wakeLock = null;
let currentZoomLevel = 1.0;

// Session and Single-Decode Safeguards
let scannerSessionId = 0;

// IDLE TIMEOUT THRESHOLD: 60 Seconds
const IDLE_TIMEOUT_MS = 60000;

// Filter out front/selfie/user-facing cameras strictly
function filterRearCameras(cameras) {
  if (!Array.isArray(cameras)) return [];
  return cameras.filter(cam => {
    const label = (cam.label || '').toLowerCase();
    if (label.includes('front') || label.includes('user') || label.includes('selfie') || label.includes('facing front')) {
      return false;
    }
    return true;
  });
}

// Format camera device or macro/zoom level labels for clear user feedback
function formatCameraLabel(device, index, total) {
  if (!device) return 'Switch Lens';
  const label = (device.label || '').toLowerCase();
  if (label.includes('telephoto') || label.includes('zoom')) return 'Telephoto Lens';
  if (label.includes('ultra') || label.includes('wide')) return 'Ultra Wide Lens';
  if (label.includes('main') || label.includes('wide') || label.includes('back')) return 'Main Lens';
  return ;
}

export function updateCameraControlUI() {
  const cycleBtn = document.getElementById('camera-cycle-btn');
  const cycleLabel = document.getElementById('camera-cycle-label');
  const uploadBtn = document.getElementById('upload-qr-btn');
  const targetEl = cycleLabel || cycleBtn;

  if (!availableCameraDevices || availableCameraDevices.length === 0) {
    try {
      if (window.QrScanner) {
        window.QrScanner.listCameras(true).then(cameras => {
          availableCameraDevices = filterRearCameras(cameras || []);
          updateCameraControlUI();
        }).catch(() => {});
      }
    } catch (e) {}
  }

  const numRearCams = availableCameraDevices ? availableCameraDevices.length : 0;
  const track = activeMediaStream ? activeMediaStream.getVideoTracks()[0] : null;
  const caps = (track && track.getCapabilities) ? track.getCapabilities() : {};
  const hasZoom = Boolean(caps.zoom);
  const isIPad = /iPad/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (numRearCams > 1) {
    if (cycleBtn) {
      cycleBtn.classList.remove('hidden');
      cycleBtn.classList.add('flex');
    }
    if (uploadBtn) {
      uploadBtn.classList.remove('col-span-2');
      uploadBtn.classList.add('col-span-1');
    }
    if (targetEl) {
      const index = availableCameraDevices.findIndex(c => c.id === currentCameraDeviceId);
      const current = availableCameraDevices[index >= 0 ? index : 0];
      targetEl.innerText = formatCameraLabel(current, index >= 0 ? index : 0, numRearCams);
    }
  } else if (hasZoom && !isIPad) {
    if (cycleBtn) {
      cycleBtn.classList.remove('hidden');
      cycleBtn.classList.add('flex');
    }
    if (uploadBtn) {
      uploadBtn.classList.remove('col-span-2');
      uploadBtn.classList.add('col-span-1');
    }
    if (targetEl) {
      if (currentZoomLevel === 1.0) targetEl.innerText = 'Zoom 1.0x'; else if (currentZoomLevel === 1.8) targetEl.innerText = 'Macro 1.8x'; else targetEl.innerText = `Zoom ${currentZoomLevel.toFixed(1)}x`;
    }
  } else {
    if (cycleBtn) {
      cycleBtn.classList.add('hidden');
      cycleBtn.classList.remove('flex');
    }
    if (uploadBtn) {
      uploadBtn.classList.remove('col-span-1');
      uploadBtn.classList.add('col-span-2');
    }
  }
}

export function updateCameraCycleButtonLabel() {
  updateCameraControlUI();
}

// ============================================================================
// 2. TAB 1: LIVE CAMERA SCANNER & HARDWARE STREAM CONTROLLER
// ============================================================================

export function startScanner(onDecodeCallback, onErrorCallback, customVideoElemId = "qr-video") {
  if (!navigator.onLine) {
    if (typeof window.showToast === "function") {
      window.showToast("Camera scanning requires an active internet connection.", "warning");
    }
    stopScanner();
    if (onErrorCallback) onErrorCallback("Camera scanner unavailable offline.");
    return;
  }
  const errorMsg = document.getElementById("error-message");
  if (errorMsg) errorMsg.innerText = "";

  const videoElem = document.getElementById(customVideoElemId);
  if (!videoElem) {
    if (onErrorCallback) onErrorCallback("Camera feed element not found.");
    return;
  }

  // Hide paused overlay if visible
  const pausedOverlay = document.getElementById("scanner-paused-overlay");
  if (pausedOverlay) pausedOverlay.classList.add("hidden");

  // Maintain stream if scanner is already active and playing
  if (qrScanner && activeMediaStream && activeMediaStream.active && videoElem && videoElem.readyState >= 2 && !videoElem.paused) {
    resetIdleTimer(onDecodeCallback, onErrorCallback);
    return;
  }

  // Session Token and One-Shot Decode Guard
  const currentSession = ++scannerSessionId;
  let decodeHandled = false;

  // Reset idle timer
  resetIdleTimer(onDecodeCallback, onErrorCallback);

  if (qrScanner) {
    try {
      qrScanner.destroy();
    } catch (e) {}
    qrScanner = null;
  }

  if (adaptiveWeightTimer) clearTimeout(adaptiveWeightTimer);
  if (adaptiveWeightTimerPhase2) clearTimeout(adaptiveWeightTimerPhase2);

  const handleQrSuccess = (cleanScannedText) => {
    if (decodeHandled) return;
    if (currentSession !== scannerSessionId) return;
    decodeHandled = true;

    if (adaptiveWeightTimer) clearTimeout(adaptiveWeightTimer);
    if (adaptiveWeightTimerPhase2) clearTimeout(adaptiveWeightTimerPhase2);

    stopScanner();
    if (navigator.vibrate) {
      try { navigator.vibrate(100); } catch (e) {}
    }
    const callback = onDecodeCallback || window.processLicenseUrl;
    if (typeof callback === 'function') {
      callback(cleanScannedText);
    }
  };

  if (window.QrScanner) {
    qrScanner = new window.QrScanner(
      videoElem,
      (result) => {
        const decodedText = (typeof result === 'object' ? (result.data || result.text) : result) || "";
        const cleanScannedText = decodedText ? decodedText.trim() : "";
        if (cleanScannedText) {
          handleQrSuccess(cleanScannedText);
        }
      },
      {
        onDecodeError: () => {},
        highlightScanRegion: false,
        highlightCodeOutline: true,
        maxScansPerSecond: 22,
        alsoTryWithoutScanRegion: true,
        calculateScanRegion: (v) => {
          const w = v.videoWidth || 1280;
          const h = v.videoHeight || 720;
          const minDim = Math.min(w, h);
          const factor = 0.52;
          const size = Math.round(minDim * factor);
          return {
            x: Math.round((w - size) / 2),
            y: Math.round((h - size) / 2),
            width: size,
            height: size,
            downScaledWidth: 560,
            downScaledHeight: 560
          };
        },
        preferredCamera: currentCameraDeviceId || 'environment'
      }
    );

    // ADAPTIVE GRAYSCALE WEIGHTS PIPELINE FOR DIM / WARM / OFFSET LIGHTING:
    // Phase 1 (0.0s - 0.8s): Warm-Lighting Balanced Weights (Red 35%, Green 55%, Blue 10%)
    if (qrScanner && typeof qrScanner.setGrayscaleWeights === 'function') {
      qrScanner.setGrayscaleWeights(0.35, 0.55, 0.10, true);
    }

    if (adaptiveWeightTimer) clearTimeout(adaptiveWeightTimer);
    if (adaptiveWeightTimerPhase2) clearTimeout(adaptiveWeightTimerPhase2);

    // Phase 2 (0.8s Timeout): Equalized Edge-Enhancement Weights (Red 15%, Green 75%, Blue 10%)
    adaptiveWeightTimer = setTimeout(() => {
      if (qrScanner && typeof qrScanner.setGrayscaleWeights === 'function' && currentSession === scannerSessionId) {
        console.log('[Scanner] Phase 2: Switching to Equalized Edge-Enhancement weights (Red=0.15, Green=0.75, Blue=0.10)');
        qrScanner.setGrayscaleWeights(0.15, 0.75, 0.10, true);
      }
    }, 800);

    // Phase 3 (1.8s Timeout): Ghost-Cancellation Weights (Red 0%, Green 85%, Blue 15%)
    adaptiveWeightTimerPhase2 = setTimeout(() => {
      if (qrScanner && typeof qrScanner.setGrayscaleWeights === 'function' && currentSession === scannerSessionId) {
        console.log('[Scanner] Phase 3: Switching to Ghost-Cancellation weights (Red=0.0, Green=0.85, Blue=0.15)');
        qrScanner.setGrayscaleWeights(0.0, 0.85, 0.15, true);
      }
    }, 1800);

    qrScanner.start().then(() => {
      if (currentSession !== scannerSessionId) {
        if (qrScanner) {
          try { qrScanner.destroy(); } catch (e) {}
          qrScanner = null;
        }
        return;
      }

      try {
        const stream = videoElem.srcObject;
        if (stream) {
          activeMediaStream = stream;
          const track = stream.getVideoTracks()[0];
          const isIPad = /iPad/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
          currentZoomLevel = isIPad ? 1.8 : 1.0;

          const guidancePill = document.getElementById(customVideoElemId === "profile-qr-video" ? "profile-qr-guidance-pill" : "qr-guidance-pill");
          if (videoElem) {
            videoElem.style.transform = "none";
          }
          if (guidancePill) {
            guidancePill.innerHTML = '<span>Place QR code within scan area</span><span class="text-[9px] text-slate-300 font-medium normal-case tracking-normal">Avoid glare & shadows</span>';
          }

          if (track && typeof track.getCapabilities === 'function' && typeof track.applyConstraints === 'function') {
            const caps = track.getCapabilities();
            const advancedConstraints = [];
            if (caps.focusMode && caps.focusMode.includes('macro')) {
              advancedConstraints.push({ focusMode: 'macro' });
            } else if (caps.focusMode && caps.focusMode.includes('continuous')) {
              advancedConstraints.push({ focusMode: 'continuous' });
            }
            if (caps.exposureMode && caps.exposureMode.includes('continuous')) {
              advancedConstraints.push({ exposureMode: 'continuous' });
            }
            if (caps.whiteBalanceMode && caps.whiteBalanceMode.includes('continuous')) {
              advancedConstraints.push({ whiteBalanceMode: 'continuous' });
            }
            if (caps.zoom) {
              const targetZoom = Math.min(caps.zoom.max, Math.max(caps.zoom.min, currentZoomLevel));
              advancedConstraints.push({ zoom: targetZoom });
            }

            if (advancedConstraints.length > 0) {
              track.applyConstraints({ advanced: advancedConstraints }).catch(() => {});
            }

            if (typeof track.getSettings === 'function') {
              const settings = track.getSettings();
              console.log("[Scanner] Active Track Settings:", settings.width, "x", settings.height, "Focus:", settings.focusMode);
            }
          }

          const torchBtn = document.getElementById("torch-toggle-btn");
          if (torchBtn) {
            const caps = (track && typeof track.getCapabilities === 'function') ? track.getCapabilities() : null;
            if (caps && caps.torch) {
              torchBtn.classList.remove("hidden");
              torchBtn.classList.add("flex");
            } else {
              torchBtn.classList.add("hidden");
              torchBtn.classList.remove("flex");
            }
          }
        }
      } catch (e) {}

      window.QrScanner.listCameras(true).then((cameras) => {
        if (currentSession !== scannerSessionId) return;
        availableCameraDevices = filterRearCameras(cameras || []);
        updateCameraCycleButtonLabel();
      }).catch(() => {});
    }).catch((err) => {
      if (currentSession !== scannerSessionId) return;
      console.error("Camera start failed:", err);
      if (onErrorCallback) onErrorCallback("Unable to access camera. Please verify permissions.");
    });
  }
}

export function stopScanner() {
  scannerSessionId++;

  const videoElem = document.getElementById("qr-video");
  if (videoElem) {
    videoElem.style.transform = "none";
  }

  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
  if (adaptiveWeightTimer) {
    clearTimeout(adaptiveWeightTimer);
    adaptiveWeightTimer = null;
  }
  if (adaptiveWeightTimerPhase2) {
    clearTimeout(adaptiveWeightTimerPhase2);
    adaptiveWeightTimerPhase2 = null;
  }

  if (qrScanner) {
    try {
      qrScanner.stop();
      qrScanner.destroy();
    } catch (e) {}
    qrScanner = null;
  }

  if (activeMediaStream) {
    try {
      activeMediaStream.getTracks().forEach(track => track.stop());
    } catch (e) {}
    activeMediaStream = null;
  }

  torchActive = false;
  const torchBtn = document.getElementById("torch-toggle-btn");
  if (torchBtn) {
    torchBtn.classList.add("hidden");
    torchBtn.classList.remove("flex");
  }

  releaseWakeLock();
}

export function switchScanHubTab(tabName) {
  const tabCamera = document.getElementById('camera-scan-tab');
  const tabQrPass = document.getElementById('my-qr-pass-tab');
  const tabManual = document.getElementById('manual-entry-tab');

  const btnCamera = document.getElementById('tab-camera-btn');
  const btnQrPass = document.getElementById('tab-qrpass-btn');
  const btnManual = document.getElementById('tab-manual-btn');

  const activeBtnClass = 'py-2.5 px-1 rounded-xl text-xs font-bold transition-colors bg-blue-600 text-white shadow-xs flex items-center justify-center gap-1.5 cursor-pointer';
  const inactiveBtnClass = 'py-2.5 px-1 rounded-xl text-xs font-bold transition-colors text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer';

  if (tabCamera) tabCamera.classList.add('hidden');
  if (tabQrPass) tabQrPass.classList.add('hidden');
  if (tabManual) tabManual.classList.add('hidden');

  if (btnCamera) btnCamera.className = inactiveBtnClass;
  if (btnQrPass) btnQrPass.className = inactiveBtnClass;
  if (btnManual) btnManual.className = inactiveBtnClass;

  let activeBtn = btnCamera;

  if (tabName === 'camera' || tabName === 'manual') {
    if (!navigator.onLine) {
      if (typeof window.showToast === 'function') {
        const msg = tabName === 'camera'
          ? 'Camera scanning requires an active internet connection.'
          : 'Manual URL entry requires an active internet connection.';
        window.showToast(msg, 'warning');
      }
      stopScanner();
      switchScanHubTab('qrpass');
      return;
    }
  }

  if (tabName === 'camera') {
    if (!navigator.onLine) {
      if (typeof window.showToast === 'function') {
        window.showToast('Camera scanning requires an active internet connection.', 'warning');
      }
      stopScanner();
      switchScanHubTab('qrpass');
      return;
    }

    activeBtn = btnCamera;
    if (tabCamera) {
      const wasHidden = tabCamera.classList.contains('hidden');
      tabCamera.classList.remove('hidden');
      if (wasHidden && typeof animateTabContentEntrance === 'function') animateTabContentEntrance(tabCamera);
    }
    if (btnCamera) btnCamera.className = activeBtnClass;

    startScanner(
      (scannedUrl) => {
        if (typeof window.processLicenseUrl === 'function') {
          window.processLicenseUrl(scannedUrl);
        }
      },
      (err) => {
        const errorMsg = document.getElementById('error-message');
        if (errorMsg) errorMsg.innerText = err;
      }
    );

  } else if (tabName === 'qrpass') {
    activeBtn = btnQrPass;
    if (tabQrPass) {
      const wasHidden = tabQrPass.classList.contains('hidden');
      tabQrPass.classList.remove('hidden');
      if (wasHidden && typeof animateTabContentEntrance === 'function') animateTabContentEntrance(tabQrPass);
    }
    if (btnQrPass) btnQrPass.className = activeBtnClass;

    stopScanner();
    if (typeof window.renderMyQrPass === 'function') {
      window.renderMyQrPass();
    } else {
      renderMyQrPass();
    }

  } else if (tabName === 'manual') {
    activeBtn = btnManual;
    if (tabManual) {
      const wasHidden = tabManual.classList.contains('hidden');
      tabManual.classList.remove('hidden');
      if (wasHidden && typeof animateTabContentEntrance === 'function') animateTabContentEntrance(tabManual);
    }
    if (btnManual) btnManual.className = activeBtnClass;

    stopScanner();
    renderRecentPilotsList();
  }

  if (activeBtn && typeof animateTabBounce === 'function') {
    animateTabBounce(activeBtn);
  }
}

// ============================================================================
// 3. TAB 2: MY QR PASS GENERATOR & DISPLAY CONTROLLER
// ============================================================================

export function renderMyQrPass() {
  if (typeof window.renderMyQrPass === 'function' && window.renderMyQrPass !== renderMyQrPass) {
    window.renderMyQrPass();
  }
}

// ============================================================================
// 4. TAB 3: MANUAL URL ENTRY & RECENT PILOTS CONTROLLER
// ============================================================================

export function renderRecentPilotsList() {
  const container = document.getElementById('recent-pilots-list');
  const countTag = document.getElementById('recent-count-tag');
  if (!container) return;

  const history = getScanHistory();
  if (countTag) countTag.innerText = history.length;
}

// ============================================================================
// 5. HARDWARE TOOLBAR CONTROLLERS (LENS SWITCHER & FLASHLIGHT)
// ============================================================================


export async function handleClipboardPaste() {
  const input = document.getElementById('manual-url-input');
  if (!input) return;
  try {
    if (navigator.clipboard && navigator.clipboard.readText) {
      const text = await navigator.clipboard.readText();
      if (text) {
        input.value = text.trim();
      }
    }
  } catch (err) {
    console.warn('Clipboard permission denied:', err);
  }
}

export async function cycleCameraLens() {
  if (!navigator.onLine) {
    if (typeof window.showToast === 'function') {
      window.showToast('Camera functions require an active internet connection.', 'warning');
    }
    return;
  }

  const cycleBtn = document.getElementById('camera-cycle-btn');
  const cycleLabel = document.getElementById('camera-cycle-label');
  const targetEl = cycleLabel || cycleBtn;

  if (targetEl) targetEl.innerText = 'Switching...';

  if (!availableCameraDevices || availableCameraDevices.length === 0) {
    try {
      if (window.QrScanner) {
        const cameras = await window.QrScanner.listCameras(true);
        availableCameraDevices = filterRearCameras(cameras || []);
      }
    } catch (e) {}
  }

  if (availableCameraDevices && availableCameraDevices.length > 1) {
    const currentIndex = availableCameraDevices.findIndex(c => c.id === currentCameraDeviceId);
    const nextIndex = (currentIndex + 1) % availableCameraDevices.length;
    const nextCamera = availableCameraDevices[nextIndex];
    currentCameraDeviceId = nextCamera.id;

    try {
      if (qrScanner) {
        await qrScanner.setCamera(currentCameraDeviceId);
      } else {
        startScanner(
          (url) => { if (typeof window.processLicenseUrl === 'function') window.processLicenseUrl(url); },
          null
        );
      }
      updateCameraCycleButtonLabel();
      return;
    } catch (err) {
      console.warn('Lens switch failed, attempting zoom/macro mode fallback:', err);
    }
  }

  const isIPad = /iPad/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (isIPad) {
    currentZoomLevel = 1.8;
    return;
  }

  if (currentZoomLevel === 1.0) {
    currentZoomLevel = 1.8;
  } else if (currentZoomLevel === 1.8) {
    currentZoomLevel = 2.5;
  } else {
    currentZoomLevel = 1.0;
  }

  try {
    const videoElem = document.getElementById('qr-video');
    if (videoElem && videoElem.srcObject) {
      const track = videoElem.srcObject.getVideoTracks()[0];
      if (track && track.getCapabilities) {
        const capabilities = track.getCapabilities();
        const advanced = [];

        if (capabilities.focusMode && capabilities.focusMode.includes('macro')) {
          advanced.push({ focusMode: 'macro' });
        }
        if (capabilities.zoom) {
          const targetZoom = Math.min(capabilities.zoom.max, Math.max(capabilities.zoom.min, currentZoomLevel));
          advanced.push({ zoom: targetZoom });
        }

        if (advanced.length > 0) {
          await track.applyConstraints({ advanced });
        }
      }
    }
  } catch (e) {}

  updateCameraCycleButtonLabel();
}

export function toggleTorch() {
  if (!navigator.onLine) {
    if (typeof window.showToast === 'function') {
      window.showToast('Flashlight function requires an active internet connection.', 'warning');
    }
    return;
  }

  if (!qrScanner) return;

  torchActive = !torchActive;
  if (torchActive) {
    qrScanner.turnFlashOn().catch(() => { torchActive = false; });
  } else {
    qrScanner.turnFlashOff().catch(() => {});
  }
}

// ============================================================================
// 6. AUTO-TEARDOWN & POWER MANAGEMENT (60s IDLE TIMEOUT & WAKE LOCK)
// ============================================================================

function resetIdleTimer(onDecodeCallback, onErrorCallback) {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    stopScanner();
    const pausedOverlay = document.getElementById('scanner-paused-overlay');
    if (pausedOverlay) pausedOverlay.classList.remove('hidden');
  }, IDLE_TIMEOUT_MS);
}

async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
    }
  } catch (e) {}
}

function releaseWakeLock() {
  try {
    if (wakeLock) {
      wakeLock.release().catch(() => {});
      wakeLock = null;
    }
  } catch (e) {}
}



// MULTI-PASS FALLBACK CANVAS PHOTO SCANNER

// ============================================================================
// HEIC / HEIF IN-MEMORY AUTO-CONVERSION HELPER
// ============================================================================

export async function ensureDecodableImageFile(file) {
  if (!file) return file;
  const fileName = (file.name || '').toLowerCase();
  const fileType = (file.type || '').toLowerCase();
  const isHeic = fileName.endsWith('.heic') || fileName.endsWith('.heif') || fileType === 'image/heic' || fileType === 'image/heif';

  if (!isHeic) return file;

  // Step 1: Test if current browser engine can natively load this HEIC file
  const canNativeLoad = await new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    let resolved = false;
    img.onload = () => {
      if (!resolved) {
        resolved = true;
        URL.revokeObjectURL(url);
        resolve(true);
      }
    };
    img.onerror = () => {
      if (!resolved) {
        resolved = true;
        URL.revokeObjectURL(url);
        resolve(false);
      }
    };
    img.src = url;
  });

  if (canNativeLoad) return file;

  const loadScript = (src) => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });

  // Step 2: In-memory conversion using heic2any
  try {
    let converter = (typeof window !== 'undefined' && typeof window.heic2any === 'function') ? window.heic2any : null;

    if (!converter && typeof document !== 'undefined') {
      try {
        await loadScript('./js/vendor/heic2any.min.js');
      } catch (localErr) {
        try {
          await loadScript('https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js');
        } catch (cdnErr) {
          console.warn('[Scanner] Unable to load heic2any from local vendor or CDN.');
        }
      }
      if (typeof window !== 'undefined' && typeof window.heic2any === 'function') {
        converter = window.heic2any;
      }
    }

    if (typeof converter === 'function') {
      const convertedResult = await converter({
        blob: file,
        toType: 'image/jpeg',
        quality: 0.92
      });
      const blob = Array.isArray(convertedResult) ? convertedResult[0] : convertedResult;
      const targetName = file.name ? file.name.replace(/\.hei[cf]$/i, '.jpg') : 'converted_photo.jpg';
      return new File([blob], targetName, { type: 'image/jpeg' });
    }
  } catch (conversionErr) {
    console.warn('[Scanner] HEIC auto-conversion failed:', conversionErr);
  }

  return file;
}

export async function ensureMobileSafeImageFile(inputFile, maxDimension = 1280) {
  if (!inputFile) return inputFile;

  console.log(`[PhotoScan] Input file received: ${inputFile.name || 'unnamed'} (${inputFile.size || 0} bytes, type: ${inputFile.type || 'unknown'})`);

  let file = inputFile;
  try {
    file = await ensureDecodableImageFile(inputFile);
  } catch (heicErr) {
    console.warn('[PhotoScan] ensureDecodableImageFile warning:', heicErr);
  }
  if (!file) return inputFile;

  return new Promise((resolve) => {
    let resolved = false;

    const timeoutTimer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        console.warn('[PhotoScan] ensureMobileSafeImageFile timed out after 3.5s, proceeding with file as-is.');
        resolve(file);
      }
    }, 3500);

    const safeResolve = (resultFile) => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeoutTimer);
        resolve(resultFile);
      }
    };

    let url = null;
    try {
      url = URL.createObjectURL(file);
    } catch (urlErr) {
      console.warn('[PhotoScan] URL.createObjectURL failed:', urlErr);
      safeResolve(file);
      return;
    }

    const img = new Image();

    const cleanup = () => {
      if (url) {
        try { URL.revokeObjectURL(url); } catch (e) {}
      }
      img.onload = null;
      img.onerror = null;
    };

    img.onload = () => {
      const origW = img.naturalWidth || img.width || 0;
      const origH = img.naturalHeight || img.height || 0;
      const maxDim = Math.max(origW, origH);

      console.log(`[PhotoScan] Image loaded in memory: ${origW}x${origH} (maxDim=${maxDim})`);

      if (maxDim <= 0 || maxDim <= maxDimension) {
        cleanup();
        safeResolve(file);
        return;
      }

      const scale = maxDimension / maxDim;
      const targetW = Math.round(origW * scale);
      const targetH = Math.round(origH * scale);

      try {
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        canvas.toBlob((blob) => {
          cleanup();
          if (blob) {
            const fileName = (file.name || 'photo').replace(/\.[^/.]+$/, '') + '_safedownscale.jpg';
            const downscaledFile = new File([blob], fileName, { type: 'image/jpeg' });
            console.log(`[PhotoScan] Successfully downscaled image to ${targetW}x${targetH} (${blob.size} bytes)`);
            safeResolve(downscaledFile);
          } else {
            safeResolve(file);
          }
        }, 'image/jpeg', 0.92);
      } catch (err) {
        console.warn('[PhotoScan] Mobile downscaling canvas failed, using file:', err);
        cleanup();
        safeResolve(file);
      }
    };

    img.onerror = (err) => {
      console.warn('[PhotoScan] Image load failed during downscaling, using file:', err);
      cleanup();
      safeResolve(file);
    };

    img.src = url;
  });
}

// ============================================================================
// DUAL-ENGINE CANVAS DECODER & 7-PASS PHOTO SCAN PIPELINE
// ============================================================================

/**
 * Safely loads any photo/image file into memory as a 2D HTML5 Canvas.
 * Handles HEIC conversion, mobile safe downscaling (max 1280px), and +15% quiet zone padding.
 */
export async function loadPhotoToCanvas(inputFile, maxDimension = 1280) {
  if (!inputFile) return null;

  console.log(`[PhotoScan] Input file received: ${inputFile.name || 'unnamed'} (${inputFile.size || 0} bytes, type: ${inputFile.type || 'unknown'})`);

  let file = inputFile;
  try {
    if (typeof ensureDecodableImageFile === 'function') {
      file = await ensureDecodableImageFile(inputFile);
    }
  } catch (heicErr) {
    console.warn('[PhotoScan] ensureDecodableImageFile warning:', heicErr);
  }
  if (!file) return null;

  // Load image into an HTMLImageElement using ObjectURL or FileReader DataURL fallback
  const img = await new Promise((resolve, reject) => {
    let resolved = false;

    const timeoutId = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        reject(new Error('Image load timed out after 5.0s'));
      }
    }, 5000);

    const tempImg = new Image();
    let objectUrl = null;

    const cleanup = () => {
      clearTimeout(timeoutId);
      if (objectUrl) {
        try { URL.revokeObjectURL(objectUrl); } catch (e) {}
      }
      tempImg.onload = null;
      tempImg.onerror = null;
    };

    tempImg.onload = () => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeoutId);
        resolve(tempImg);
      }
    };

    tempImg.onerror = (err) => {
      cleanup();
      // Fallback to FileReader DataURL if ObjectURL fails
      if (!resolved && typeof FileReader !== 'undefined') {
        const reader = new FileReader();
        reader.onload = (e) => {
          const fallbackImg = new Image();
          fallbackImg.onload = () => {
            if (!resolved) {
              resolved = true;
              resolve(fallbackImg);
            }
          };
          fallbackImg.onerror = (readErr) => {
            if (!resolved) {
              resolved = true;
              reject(readErr);
            }
          };
          fallbackImg.src = e.target.result;
        };
        reader.onerror = (frErr) => {
          if (!resolved) {
            resolved = true;
            reject(frErr);
          }
        };
        reader.readAsDataURL(file);
      } else if (!resolved) {
        resolved = true;
        reject(err);
      }
    };

    try {
      objectUrl = URL.createObjectURL(file);
      tempImg.src = objectUrl;
    } catch (urlErr) {
      tempImg.onerror(urlErr);
    }
  });

  const origW = img.naturalWidth || img.width || 640;
  const origH = img.naturalHeight || img.height || 640;
  const maxDim = Math.max(origW, origH);

  let targetW = origW;
  let targetH = origH;
  if (maxDim > maxDimension) {
    const scale = maxDimension / maxDim;
    targetW = Math.round(origW * scale);
    targetH = Math.round(origH * scale);
  } else if (maxDim < 300 && maxDim > 0) {
    const scale = 600 / maxDim;
    targetW = Math.round(origW * scale);
    targetH = Math.round(origH * scale);
  }

  const pad = Math.round(Math.max(targetW, targetH) * 0.15);
  const paddedW = targetW + pad * 2;
  const paddedH = targetH + pad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = paddedW;
  canvas.height = paddedH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, paddedW, paddedH);
  ctx.drawImage(img, pad, pad, targetW, targetH);

  console.log(`[PhotoScan] Base Canvas prepared: ${paddedW}x${paddedH} (Image scaled to ${targetW}x${targetH}, pad=${pad})`);

  return {
    canvas,
    ctx,
    img,
    origW,
    origH,
    targetW,
    targetH,
    paddedW,
    paddedH,
    pad
  };
}

/**
 * Executes QR decoding on an HTMLCanvasElement using Native BarcodeDetector (Primary)
 * and QrScanner Web Worker (Fallback).
 */
// ============================================================================
// DUAL-ENGINE & MULTI-PASS PHOTO SCANNER (R459)
// ============================================================================

function cleanScannedUrl(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';
  let cleaned = rawText.trim();
  cleaned = cleaned.replace(/&amp;/gi, '&');
  cleaned = cleaned.replace(/[\uFEFF\u200B\u200C\u200D\u0000-\u001F\u7F-\u009F]/g, '');
  return cleaned.trim().replace(/^[\"\'\s]+|[\"\'\s]+$/g, '');
}

function disposeCanvas(canvas) {
  if (!canvas) return;
  try {
    canvas.width = 0;
    canvas.height = 0;
  } catch (e) {}
}

export function isValidCaamUrl(urlStr) {
  if (!urlStr || typeof urlStr !== 'string') return false;
  let trimmed = cleanScannedUrl(urlStr);
  if (!trimmed) return false;

  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    trimmed = "https://" + trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();

    const isValidProtocol = parsed.protocol === "http:" || parsed.protocol === "https:";
    const isCaamDomain = host.includes("caam.gov.my") || host.includes("eclipse.caam") || host === "eclipse.caam.gov.my";
    const isValidEndpoint = path.endsWith("/elicensing/userprofileqr.do") || path.endsWith("/digitallicence/info.do") || path.includes("info.do") || path.includes("userprofileqr.do");

    if (!isValidProtocol || !isCaamDomain || !isValidEndpoint) return false;

    const personId = parsed.searchParams.get("pid") || parsed.searchParams.get("personid") || parsed.searchParams.get("personId");
    const key = parsed.searchParams.get("key");
    const codekey = parsed.searchParams.get("codekey");

    const isPersonIdValid = Boolean(personId && /^\d{10,}$/.test(personId.trim()));
    const isKeyValid = Boolean(key && /^[a-fA-F0-9]{16,}$/.test(key.trim()));
    const isCodekeyValid = Boolean(codekey && /^\d{2}$/.test(codekey.trim()));

    return isPersonIdValid && isKeyValid && isCodekeyValid;
  } catch (e) {
    return false;
  }
}

async function scanSourceWithDualEngine(sourceCanvas, passName) {
  if (!sourceCanvas) return '';

  console.log('[PhotoScan] Running ' + passName + '...');

  // Method 1: QrScanner Web Worker Engine (Primary for Photo Canvas Passes)
  if (typeof window !== 'undefined' && window.QrScanner) {
    try {
      const scanRunner = window.QrScanner._originalScanImage || window.QrScanner.scanImage;
      const res = await scanRunner.call(window.QrScanner, sourceCanvas, {
        returnDetailedScanResult: true,
        alsoTryWithoutScanRegion: true
      });
      const rawText = (typeof res === 'object' ? (res.data || res.text) : res) || '';
      const cleaned = cleanScannedUrl(rawText);
      if (cleaned) {
        console.log('[PhotoScan] SUCCESS via QrScanner Worker on ' + passName + ':', cleaned);
        return cleaned;
      }
    } catch (workerErr) {
      const msg = (typeof workerErr === 'object' ? workerErr.message : workerErr) || 'No QR code found';
      console.log('[PhotoScan] QrScanner Worker attempt on ' + passName + ':', msg);
    }
  }

  // Method 2: Native BarcodeDetector API (Strictly Filtered to Prevent Mangled String Output)
  if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
    try {
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const barcodes = await detector.detect(sourceCanvas);
      if (barcodes && barcodes.length > 0) {
        const rawText = barcodes[0].rawValue || barcodes[0].data || '';
        const cleaned = cleanScannedUrl(rawText);
        if (cleaned) {
          if (isValidCaamUrl(cleaned)) {
            console.log('[PhotoScan] SUCCESS via Native BarcodeDetector on ' + passName + ':', cleaned);
            return cleaned;
          } else {
            console.warn('[PhotoScan] Native BarcodeDetector on ' + passName + ' returned mangled candidate: "' + cleaned + '". Rejecting mangled candidate...');
          }
        }
      }
    } catch (nativeErr) {
      console.warn('[PhotoScan] Native BarcodeDetector attempt on ' + passName + ':', nativeErr.message || nativeErr);
    }
  }

  return '';
}

/**
 * 8-Pass Robust Fallback Photo Scanner Engine (R459)
 */
export async function scanPhotoWithFallback(inputFile) {
  if (!inputFile) {
    console.warn('[PhotoScan] Aborted: No input file provided.');
    return '';
  }

  console.log('[PhotoScan] --- STARTING PHOTO SCAN (R459) ---');

  // STEP 1: Direct Primary Scan on Raw File / Blob / Element via QrScanner Web Worker
  if (typeof window !== 'undefined' && window.QrScanner) {
    try {
      const scanRunner = window.QrScanner._originalScanImage || window.QrScanner.scanImage;
      const res = await scanRunner.call(window.QrScanner, inputFile, {
        returnDetailedScanResult: true,
        alsoTryWithoutScanRegion: true
      });
      const rawText = (typeof res === 'object' ? (res.data || res.text) : res) || '';
      const cleaned = cleanScannedUrl(rawText);
      if (cleaned) {
        console.log('[PhotoScan] SUCCESS via Direct QrScanner Worker (Primary Raw File Scan):', cleaned);
        return cleaned;
      }
    } catch (primaryErr) {
      const pMsg = (typeof primaryErr === 'object' ? primaryErr.message : primaryErr) || 'No QR code found in raw file';
      console.log('[PhotoScan] Direct QrScanner Worker primary scan:', pMsg);
    }
  }

  // STEP 2: Multi-Pass Canvas Fallback Engine
  let baseInfo = null;
  try {
    baseInfo = await loadPhotoToCanvas(inputFile, 1280);
  } catch (loadErr) {
    console.warn('[PhotoScan] Failed to load input photo to canvas:', loadErr);
    return '';
  }

  if (!baseInfo || !baseInfo.canvas) {
    console.warn('[PhotoScan] Aborted: Base canvas initialization failed.');
    return '';
  }

  const { canvas: baseCanvas, img, origW, origH, targetW, targetH, paddedW, paddedH, pad } = baseInfo;

  // PASS 1: Base Padded Canvas Scan
  try {
    const text1 = await scanSourceWithDualEngine(baseCanvas, 'Pass 1 (Base Padded Canvas)');
    if (text1) { disposeCanvas(baseCanvas); return text1; }
  } catch (err1) {
    console.warn('[PhotoScan] Pass 1 error:', err1);
  }

  // PASS 2: Quiet Zone White Margin Border Pass (+25% Extra Padding)
  try {
    const extraPad = Math.round(Math.max(targetW, targetH) * 0.25);
    const p2W = targetW + extraPad * 2;
    const p2H = targetH + extraPad * 2;
    const canvas2 = document.createElement('canvas');
    canvas2.width = p2W;
    canvas2.height = p2H;
    const ctx2 = canvas2.getContext('2d', { willReadFrequently: true });
    ctx2.fillStyle = '#FFFFFF';
    ctx2.fillRect(0, 0, p2W, p2H);
    ctx2.drawImage(img, extraPad, extraPad, targetW, targetH);

    const text2 = await scanSourceWithDualEngine(canvas2, 'Pass 2 (Quiet Zone Padding)');
    disposeCanvas(canvas2);
    if (text2) { disposeCanvas(baseCanvas); return text2; }
  } catch (err2) {
    console.warn('[PhotoScan] Pass 2 error:', err2);
  }

  // PASS 3: Individual RGB Channel Isolation Pass (Blue, Red, Green)
  const channels = [
    { name: 'Blue Channel (Offset Printing Fix)', colIdx: 2 },
    { name: 'Red Channel (Plastic Glare & Blue Card Contrast)', colIdx: 0 },
    { name: 'Green Channel (Monochrome Balance)', colIdx: 1 }
  ];

  for (const ch of channels) {
    try {
      const chCanvas = document.createElement('canvas');
      chCanvas.width = paddedW;
      chCanvas.height = paddedH;
      const chCtx = chCanvas.getContext('2d', { willReadFrequently: true });
      chCtx.fillStyle = '#FFFFFF';
      chCtx.fillRect(0, 0, paddedW, paddedH);
      chCtx.drawImage(img, pad, pad, targetW, targetH);

      const imgData = chCtx.getImageData(0, 0, paddedW, paddedH);
      const data = imgData.data;

      for (let i = 0; i < data.length; i += 4) {
        const val = data[i + ch.colIdx];
        data[i]     = val;
        data[i + 1] = val;
        data[i + 2] = val;
      }

      chCtx.putImageData(imgData, 0, 0);

      const chText = await scanSourceWithDualEngine(chCanvas, 'Pass 3 (' + ch.name + ')');
      disposeCanvas(chCanvas);
      if (chText) { disposeCanvas(baseCanvas); return chText; }
    } catch (chErr) {
      console.warn('[PhotoScan] Pass 3 (' + ch.name + ') error:', chErr);
    }
  }

  // PASS 4: Camera Viewfinder Overlay & Yellow Bracket Suppression
  try {
    const canvas4 = document.createElement('canvas');
    canvas4.width = paddedW;
    canvas4.height = paddedH;
    const ctx4 = canvas4.getContext('2d', { willReadFrequently: true });
    ctx4.fillStyle = '#FFFFFF';
    ctx4.fillRect(0, 0, paddedW, paddedH);
    ctx4.drawImage(img, pad, pad, targetW, targetH);

    const imgData4 = ctx4.getImageData(0, 0, paddedW, paddedH);
    const data4 = imgData4.data;

    for (let i = 0; i < data4.length; i += 4) {
      const r = data4[i];
      const g = data4[i + 1];
      const b = data4[i + 2];

      if (r > 160 && g > 140 && b < 120) {
        data4[i]     = 255;
        data4[i + 1] = 255;
        data4[i + 2] = 255;
      }
    }

    ctx4.putImageData(imgData4, 0, 0);

    const text4 = await scanSourceWithDualEngine(canvas4, 'Pass 4 (Yellow Viewfinder Overlay Suppression)');
    disposeCanvas(canvas4);
    if (text4) { disposeCanvas(baseCanvas); return text4; }
  } catch (err4) {
    console.warn('[PhotoScan] Pass 4 error:', err4);
  }

  // PASS 5: Adaptive Local Thresholding Pass (32x32 Block Binarization)
  try {
    const canvas5 = document.createElement('canvas');
    canvas5.width = paddedW;
    canvas5.height = paddedH;
    const ctx5 = canvas5.getContext('2d', { willReadFrequently: true });
    ctx5.fillStyle = '#FFFFFF';
    ctx5.fillRect(0, 0, paddedW, paddedH);
    ctx5.drawImage(img, pad, pad, targetW, targetH);

    const imgData5 = ctx5.getImageData(0, 0, paddedW, paddedH);
    const data5 = imgData5.data;
    const width = paddedW;
    const height = paddedH;

    const grayArr = new Uint8Array(width * height);
    for (let i = 0; i < grayArr.length; i++) {
      const p = i * 4;
      grayArr[i] = Math.round(0.299 * data5[p] + 0.587 * data5[p + 1] + 0.114 * data5[p + 2]);
    }

    const blockSize = 32;
    for (let by = 0; by < height; by += blockSize) {
      for (let bx = 0; bx < width; bx += blockSize) {
        let sum = 0, count = 0;
        const maxY = Math.min(by + blockSize, height);
        const maxX = Math.min(bx + blockSize, width);

        for (let y = by; y < maxY; y++) {
          for (let x = bx; x < maxX; x++) {
            sum += grayArr[y * width + x];
            count++;
          }
        }

        const avg = count > 0 ? sum / count : 128;
        for (let y = by; y < maxY; y++) {
          for (let x = bx; x < maxX; x++) {
            const idx = y * width + x;
            const pIdx = idx * 4;
            const val = grayArr[idx] > (avg - 6) ? 255 : 0;
            data5[pIdx]     = val;
            data5[pIdx + 1] = val;
            data5[pIdx + 2] = val;
          }
        }
      }
    }

    ctx5.putImageData(imgData5, 0, 0);

    const text5 = await scanSourceWithDualEngine(canvas5, 'Pass 5 (32x32 Adaptive Local Thresholding)');
    disposeCanvas(canvas5);
    if (text5) { disposeCanvas(baseCanvas); return text5; }
  } catch (err5) {
    console.warn('[PhotoScan] Pass 5 error:', err5);
  }

  // PASS 6: Native High-DPI Sub-Region Auto-Crop Pass (1:1 Resolution Crop from FULL-RES img)
  try {
    const cropCanvas = document.createElement('canvas');
    const cropW = Math.round(origW * 0.45);
    const cropH = Math.round(origH * 0.45);
    const cropX = Math.round((origW - cropW) / 2);
    const cropY = Math.round((origH - cropH) / 2);

    cropCanvas.width = cropW + pad * 2;
    cropCanvas.height = cropH + pad * 2;
    const cropCtx = cropCanvas.getContext('2d', { willReadFrequently: true });

    cropCtx.fillStyle = '#FFFFFF';
    cropCtx.fillRect(0, 0, cropCanvas.width, cropCanvas.height);
    cropCtx.drawImage(img, cropX, cropY, cropW, cropH, pad, pad, cropW, cropH);

    const text6 = await scanSourceWithDualEngine(cropCanvas, 'Pass 6 (Native High-DPI Sub-Region Auto-Crop)');
    disposeCanvas(cropCanvas);
    if (text6) { disposeCanvas(baseCanvas); return text6; }
  } catch (err6) {
    console.warn('[PhotoScan] Pass 6 error:', err6);
  }

  // PASS 7: Multi-Angle Canvas Rotation Pass (90 deg, 180 deg, 270 deg)
  const angles = [90, 180, 270];
  for (const angle of angles) {
    try {
      const rotCanvas = document.createElement('canvas');
      const is90or270 = angle === 90 || angle === 270;
      const rotTargetW = is90or270 ? targetH : targetW;
      const rotTargetH = is90or270 ? targetW : targetH;
      const rotPaddedW = rotTargetW + pad * 2;
      const rotPaddedH = rotTargetH + pad * 2;

      rotCanvas.width = rotPaddedW;
      rotCanvas.height = rotPaddedH;
      const rotCtx = rotCanvas.getContext('2d', { willReadFrequently: true });

      rotCtx.fillStyle = '#FFFFFF';
      rotCtx.fillRect(0, 0, rotPaddedW, rotPaddedH);

      rotCtx.translate(rotPaddedW / 2, rotPaddedH / 2);
      rotCtx.rotate((angle * Math.PI) / 180);
      rotCtx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);

      const textRot = await scanSourceWithDualEngine(rotCanvas, 'Pass 7 (Rotation ' + angle + ' deg)');
      disposeCanvas(rotCanvas);
      if (textRot) { disposeCanvas(baseCanvas); return textRot; }
    } catch (errRot) {
      console.warn('[PhotoScan] Pass 7 (Rotation ' + angle + ' deg) error:', errRot);
    }
  }

  disposeCanvas(baseCanvas);
  console.warn('[PhotoScan] Multi-pass fallback scan completed. No valid QR code detected across all 7 passes.');
  return '';
}

// Monkey-patch window.QrScanner.scanImage to enable fallback passes automatically
if (typeof window !== 'undefined' && window.QrScanner && !window.QrScanner._originalScanImage) {
  window.QrScanner._originalScanImage = window.QrScanner.scanImage;
  window.QrScanner.scanImage = async function(a, b, c, d, f, h) {
    try {
      return await window.QrScanner._originalScanImage(a, b, c, d, f, h);
    } catch (err) {
      if (a && (a instanceof File || a instanceof Blob || a instanceof HTMLImageElement || a instanceof HTMLCanvasElement)) {
        const fallbackText = await scanPhotoWithFallback(a);
        if (fallbackText) {
          const isDetailed = (b && typeof b === 'object' && b.returnDetailedScanResult) || h;
          if (isDetailed) {
            return { data: fallbackText, cornerPoints: [] };
          }
          return fallbackText;
        }
      }
      throw err;
    }
  };
}

if (typeof window !== 'undefined') {
  window.startScanner = startScanner;
  window.stopScanner = stopScanner;
  window.switchScanHubTab = switchScanHubTab;
  window.cycleCameraLens = cycleCameraLens;
  window.toggleTorch = toggleTorch;
  window.updateCameraControlUI = updateCameraControlUI;
  window.scanPhotoWithFallback = scanPhotoWithFallback;
  window.ensureDecodableImageFile = ensureDecodableImageFile;
  window.loadPhotoToCanvas = loadPhotoToCanvas;
  window.handleClipboardPaste = handleClipboardPaste;
  
  // Global safety fallbacks for view switching & dashboard overview
  if (typeof window.showDashboardOverview !== 'function') {
    window.showDashboardOverview = function() {
      if (typeof window.showView === 'function') {
        window.showView('dashboard-view', 'overview');
      } else if (typeof window.renderDashboardView === 'function') {
        window.renderDashboardView();
        if (typeof window.switchResultTab === 'function') {
          window.switchResultTab('overview');
        }
      }
    };
  }
}
