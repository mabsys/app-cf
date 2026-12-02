// ./js/scanner.js (0112_R489) - 3-Tab Pilot Scan Hub Hardware & UI Controller
// Developed by: Capt. Mohd Sallehuddin Zaidy
// CertiFly PWA - Flight Crew Compliance & Validity Calculator Suite

import { showToast } from './notifications.js';
import { getProfileData, getScanHistory } from './storage.js';
import { animateTabBounce, animateTabContentEntrance } from './animations.js';
import { startLiveZxingScanner, stopLiveZxingScanner } from './vendor/liveZxingEngine.js';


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

          // Launch interleaved background ZXing-WASM live frame harvester (~6.6 FPS)
          startLiveZxingScanner(videoElem, (zxingCleanedUrl) => {
            if (currentSession !== scannerSessionId) return;
            handleQrSuccess(zxingCleanedUrl);
          });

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

  // Stop background live ZXing-WASM frame harvester & free canvas memory
  stopLiveZxingScanner();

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

/**
 * Dynamic Loader Helper for ZXing-WASM Engine
 */

export function cleanScannedUrl(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';
  let cleaned = rawText.trim();
  cleaned = cleaned.replace(/&amp;/gi, '&');
  cleaned = cleaned.replace(/[\u0000-\u001F\u007F-\u009F\uFEFF\u200B-\u200D]/g, '');
  return cleaned.trim().replace(/^["'\s]+|["'\s]+$/g, '');
}

function disposeCanvas(canvas) {
  if (!canvas) return;
  try {
    canvas.width = 0;
    canvas.height = 0;
  } catch (e) {}
}

export function isCandidateValidCaamUrl(urlStr) {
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

    const isPersonIdValid = Boolean(personId && /^\d{10,}$/.test(personId.trim()));
    const isKeyValid = Boolean(key && /^[a-fA-F0-9]{16,32}$/.test(key.trim()));

    return isPersonIdValid && isKeyValid;
  } catch (e) {
    return false;
  }
}

export function isValidCaamUrl(urlStr) {
  return isCandidateValidCaamUrl(urlStr);
}


/**
 * Dynamic WASM Resolver & Overrides Configurator for ZXing-WASM Engine
 */
function getWasmBinaryAbsoluteUrl() {
  if (typeof window === 'undefined') return 'js/vendor/zxing_reader.wasm';
  try {
    const loc = window.location;
    const basePath = loc.pathname.substring(0, loc.pathname.lastIndexOf('/') + 1);
    return new URL(basePath + 'js/vendor/zxing_reader.wasm', loc.origin).href;
  } catch (e) {
    return 'js/vendor/zxing_reader.wasm';
  }
}

function configureZXingWasmOverrides() {
  if (typeof window === 'undefined') return;
  const z = window.ZXingWASM || window.ZXingWasm || window.ZXing;
  if (z && typeof z.setZXingModuleOverrides === 'function') {
    try {
      const wasmUrl = getWasmBinaryAbsoluteUrl();
      z.setZXingModuleOverrides({
        locateFile: (filename) => {
          if (filename && filename.endsWith('.wasm')) return wasmUrl;
          return wasmUrl;
        }
      });
    } catch (e) {
      console.warn('[PhotoScan] setZXingModuleOverrides warning:', e);
    }
  }
}

async function ensureZXingWasmLoaded() {
  if (typeof window === 'undefined') return false;
  const existingGlobal = window.ZXingWASM || window.ZXingWasm || window.ZXing;
  if (existingGlobal) {
    configureZXingWasmOverrides();
    return true;
  }

  return new Promise((resolve) => {
    // If an existing script tag failed or is stuck, clean it up first
    const existingScript = document.querySelector('script[src*="zxing-wasm"]');
    if (existingScript && !existingGlobal) {
      console.warn('[PhotoScan] Cleaning up uninitialized zxing-wasm script tag...');
      try { existingScript.remove(); } catch(e) {}
    }

    console.log('[PhotoScan] Loading ZXing-WASM library from local vendor path...');
    const script = document.createElement('script');
    script.src = 'js/vendor/zxing-wasm.js';
    script.onload = () => {
      console.log('[PhotoScan] Local js/vendor/zxing-wasm.js script loaded successfully.');
      configureZXingWasmOverrides();
      resolve(Boolean(window.ZXingWASM || window.ZXingWasm || window.ZXing));
    };
    script.onerror = () => {
      console.warn('[PhotoScan] Local js/vendor/zxing-wasm.js failed to load. Injecting CDN fallback...');
      const cdnScript = document.createElement('script');
      cdnScript.src = 'https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.8/dist/iife/reader/index.js';
      cdnScript.onload = () => {
        console.log('[PhotoScan] CDN zxing-wasm script loaded successfully.');
        configureZXingWasmOverrides();
        resolve(Boolean(window.ZXingWASM || window.ZXingWasm || window.ZXing));
      };
      cdnScript.onerror = (cdnErr) => {
        console.error('[PhotoScan] All ZXing-WASM script loaders failed:', cdnErr);
        resolve(false);
      };
      document.head.appendChild(cdnScript);
    };
    document.head.appendChild(script);
  });
}

/**
 * ZXing-WASM Primary C++ WebAssembly Decoder Wrapper
 */
async function scanWithZXingWasm(source) {
  if (typeof window === 'undefined') return '';
  let zxing = window.ZXingWASM || window.ZXingWasm || window.ZXing;
  
  if (!zxing) {
    console.warn('[PhotoScan] ZXing-WASM global object missing from window scope. Attempting re-load...');
    await ensureZXingWasmLoaded();
    zxing = window.ZXingWASM || window.ZXingWasm || window.ZXing;
  }

  if (!zxing) {
    console.error('[PhotoScan] ZXing-WASM engine unavailable. Skipping WASM pass.');
    return '';
  }

  configureZXingWasmOverrides();

  const options = {
    formats: ['QRCode'],
    tryHarder: true,
    maxNumberOfSymbols: 1
  };

  try {
    let results = null;
    if (source instanceof File || source instanceof Blob) {
      console.log('[PhotoScan] Running ZXing-WASM directly on File/Blob container...');
      if (typeof zxing.readBarcodesFromImageFile === 'function') {
        results = await zxing.readBarcodesFromImageFile(source, options);
      } else if (typeof zxing.readBarcodes === 'function') {
        results = await zxing.readBarcodes(source, options);
      }
    } else if (source instanceof HTMLCanvasElement) {
      if (source.width > 0 && source.height > 0) {
        const ctx = source.getContext('2d', { willReadFrequently: true });
        const imgData = ctx.getImageData(0, 0, source.width, source.height);
        if (typeof zxing.readBarcodesFromImageData === 'function') {
          results = await zxing.readBarcodesFromImageData(imgData, options);
        } else if (typeof zxing.readBarcodes === 'function') {
          results = await zxing.readBarcodes(imgData, options);
        }
      }
    } else if (source instanceof HTMLImageElement) {
      const w = source.naturalWidth || source.width;
      const h = source.naturalHeight || source.height;
      if (w > 0 && h > 0) {
        const tmpCanvas = document.createElement('canvas');
        tmpCanvas.width = w;
        tmpCanvas.height = h;
        const tmpCtx = tmpCanvas.getContext('2d', { willReadFrequently: true });
        tmpCtx.drawImage(source, 0, 0);
        const imgData = tmpCtx.getImageData(0, 0, w, h);
        if (typeof zxing.readBarcodesFromImageData === 'function') {
          results = await zxing.readBarcodesFromImageData(imgData, options);
        } else if (typeof zxing.readBarcodes === 'function') {
          results = await zxing.readBarcodes(imgData, options);
        }
        tmpCanvas.width = 0;
        tmpCanvas.height = 0;
      }
    } else if (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap) {
      if (typeof zxing.readBarcodes === 'function') {
        results = await zxing.readBarcodes(source, options);
      }
    }

    if (results && results.length > 0) {
      let rawText = results[0].text || results[0].rawValue || results[0].data || '';
      if (!rawText && results[0].bytes && results[0].bytes.length > 0) {
        try {
          rawText = new TextDecoder().decode(new Uint8Array(results[0].bytes));
        } catch (e) {}
      }
      console.log('[PhotoScan] ZXing-WASM extracted raw barcode text:', rawText);
      const cleaned = cleanScannedUrl(rawText);
      if (cleaned && isCandidateValidCaamUrl(cleaned)) {
        console.log('[PhotoScan] SUCCESS: Valid CAAM eCLIPSE URL decoded via ZXing-WASM:', cleaned);
        return cleaned;
      } else {
        console.warn('[PhotoScan] ZXing-WASM raw text failed CAAM URL validation:', rawText);
      }
    } else {
      console.log('[PhotoScan] ZXing-WASM returned 0 barcode results for source.');
    }
  } catch (err) {
    console.warn('[PhotoScan] ZXing-WASM decode attempt exception:', err.message || err);
  }
  return '';
}

async function scanSourceWithTripleEngine(source, passName) {
  if (!source) return '';

  console.log('[PhotoScan] Running ' + passName + '...');

  // Engine 1: Primary ZXing-WASM WebAssembly Engine
  const zxingResult = await scanWithZXingWasm(source);
  if (zxingResult && isCandidateValidCaamUrl(zxingResult)) {
    console.log('[PhotoScan] SUCCESS via ZXing-WASM on ' + passName + ':', zxingResult);
    return zxingResult;
  }

  // Engine 2: Native BarcodeDetector API (Strictly Gated via isValidCaamUrl)
  if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
    try {
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const barcodes = await detector.detect(source);
      if (barcodes && barcodes.length > 0) {
        const rawText = barcodes[0].rawValue || barcodes[0].data || '';
        const cleaned = cleanScannedUrl(rawText);
        if (cleaned && isCandidateValidCaamUrl(cleaned)) {
          console.log('[PhotoScan] SUCCESS via Native BarcodeDetector on ' + passName + ':', cleaned);
          return cleaned;
        }
      }
    } catch (nativeErr) {}
  }

  // Engine 3: QrScanner Web Worker Engine
  if (typeof window !== 'undefined' && window.QrScanner) {
    try {
      const scanRunner = window.QrScanner._originalScanImage || window.QrScanner.scanImage;
      const res = await scanRunner.call(window.QrScanner, source, {
        returnDetailedScanResult: true,
        alsoTryWithoutScanRegion: true,
        disallowCanvasResizing: true
      });
      const rawText = (typeof res === 'object' ? (res.data || res.text) : res) || '';
      const cleaned = cleanScannedUrl(rawText);
      if (cleaned && isCandidateValidCaamUrl(cleaned)) {
        console.log('[PhotoScan] SUCCESS via QrScanner Worker on ' + passName + ':', cleaned);
        return cleaned;
      }
    } catch (workerErr) {}
  }

  return '';
}

/**
 * Multi-Pass Hybrid ZXing-WASM + R445 Fallback Photo Scanner Engine (R477)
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


export async function scanPhotoWithFallback(inputFile) {
  if (!inputFile) {
    console.warn('[PhotoScan] Aborted: No input file provided.');
    return '';
  }

  console.log('[PhotoScan] --- STARTING MULTI-PASS PHOTO SCAN (R487) ---');

  // STEP 1: Ensure ZXing-WASM Engine is Loaded
  await ensureZXingWasmLoaded();

  // STEP 2: HEIC Pre-conversion
  let file = inputFile;
  if (typeof ensureDecodableImageFile === 'function') {
    try {
      file = await ensureDecodableImageFile(inputFile);
    } catch (e) {}
  }

  // STEP 3: PASS 1 - Direct Raw Full-Res Native Image Element Scan (0 Canvas Scaling Overhead)
  try {
    const rawImg = await new Promise((resolve, reject) => {
      const tempImg = new Image();
      let objectUrl = null;
      tempImg.onload = () => {
        if (objectUrl) try { URL.revokeObjectURL(objectUrl); } catch (e) {}
        resolve(tempImg);
      };
      tempImg.onerror = (err) => {
        if (objectUrl) try { URL.revokeObjectURL(objectUrl); } catch (e) {}
        reject(err);
      };
      try {
        objectUrl = URL.createObjectURL(file);
        tempImg.src = objectUrl;
      } catch (e) {
        reject(e);
      }
    });

    if (rawImg && (rawImg.naturalWidth || rawImg.width) > 0) {
      console.log('[PhotoScan] Loaded Full Native Resolution Image:', (rawImg.naturalWidth || rawImg.width) + 'x' + (rawImg.naturalHeight || rawImg.height));
      const p1Text = await scanSourceWithTripleEngine(rawImg, 'Pass 1 (Raw Full-Res Native Image)');
      if (p1Text && isCandidateValidCaamUrl(p1Text)) {
        return p1Text;
      }
    }
  } catch (rawImgErr) {
    console.warn('[PhotoScan] Pass 1 Raw Image Load warning:', rawImgErr);
  }

  // STEP 4: Base Canvas Preparation (1280px max dimension with +15% white margin padding)
  let baseInfo = null;
  try {
    baseInfo = await loadPhotoToCanvas(file, 1280);
  } catch (loadErr) {
    console.warn('[PhotoScan] Failed to load input photo to canvas:', loadErr);
    return '';
  }

  if (!baseInfo || !baseInfo.canvas) {
    console.warn('[PhotoScan] Aborted: Base canvas initialization failed.');
    return '';
  }

  const { canvas: baseCanvas, img, origW, origH, targetW, targetH, paddedW, paddedH, pad } = baseInfo;

  // PASS 2: Base Padded 1280px Canvas Scan
  const text2 = await scanSourceWithTripleEngine(baseCanvas, 'Pass 2 (Base Padded Canvas)');
  if (text2) {
    disposeCanvas(baseCanvas);
    return text2;
  }

  // PASS 3: Blue Channel Isolation Pass
  try {
    const blueCanvas = document.createElement('canvas');
    blueCanvas.width = paddedW;
    blueCanvas.height = paddedH;
    const blueCtx = blueCanvas.getContext('2d', { willReadFrequently: true });
    blueCtx.fillStyle = '#FFFFFF';
    blueCtx.fillRect(0, 0, paddedW, paddedH);
    blueCtx.drawImage(img, pad, pad, targetW, targetH);

    const imgData = blueCtx.getImageData(0, 0, paddedW, paddedH);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const bVal = data[i + 2]; // Blue channel
      data[i]     = bVal;
      data[i + 1] = bVal;
      data[i + 2] = bVal;
    }
    blueCtx.putImageData(imgData, 0, 0);

    const textBlue = await scanSourceWithTripleEngine(blueCanvas, 'Pass 3 (Blue Channel Isolation)');
    disposeCanvas(blueCanvas);
    if (textBlue) {
      disposeCanvas(baseCanvas);
      return textBlue;
    }
  } catch (errBlue) {}

  // PASS 4: Adaptive Otsu Binarized Blue Channel Pass (Pilot Card Contrast Optimization)
  try {
    const otsuCanvas = document.createElement('canvas');
    otsuCanvas.width = paddedW;
    otsuCanvas.height = paddedH;
    const otsuCtx = otsuCanvas.getContext('2d', { willReadFrequently: true });
    otsuCtx.fillStyle = '#FFFFFF';
    otsuCtx.fillRect(0, 0, paddedW, paddedH);
    otsuCtx.drawImage(img, pad, pad, targetW, targetH);

    const imgData = otsuCtx.getImageData(0, 0, paddedW, paddedH);
    applyOtsuBinarization(imgData);
    otsuCtx.putImageData(imgData, 0, 0);

    const textOtsu = await scanSourceWithTripleEngine(otsuCanvas, 'Pass 4 (Otsu Blue Binarization)');
    if (textOtsu) {
      disposeCanvas(otsuCanvas);
      disposeCanvas(baseCanvas);
      return textOtsu;
    }

    // PASS 5: Quiet Zone White Margin Border Pass (+25% Extra Padding)
    try {
      const extraPad = Math.round(Math.max(targetW, targetH) * 0.25);
      const p5W = targetW + extraPad * 2;
      const p5H = targetH + extraPad * 2;
      const canvas5 = document.createElement('canvas');
      canvas5.width = p5W;
      canvas5.height = p5H;
      const ctx5 = canvas5.getContext('2d', { willReadFrequently: true });
      ctx5.fillStyle = '#FFFFFF';
      ctx5.fillRect(0, 0, p5W, p5H);
      ctx5.drawImage(otsuCanvas, extraPad, extraPad, targetW, targetH);

      const text5 = await scanSourceWithTripleEngine(canvas5, 'Pass 5 (Quiet Zone Padding)');
      disposeCanvas(canvas5);
      if (text5) {
        disposeCanvas(otsuCanvas);
        disposeCanvas(baseCanvas);
        return text5;
      }
    } catch (err5) {}

    // PASS 6: Canvas Rotation Passes (90, 180, 270 deg)
    const angles = [90, 180, 270];
    for (const angle of angles) {
      try {
        const rotCanvas = document.createElement('canvas');
        const rad = (angle * Math.PI) / 180;
        const is90or270 = angle === 90 || angle === 270;

        rotCanvas.width = is90or270 ? paddedH : paddedW;
        rotCanvas.height = is90or270 ? paddedW : paddedH;

        const rotCtx = rotCanvas.getContext('2d', { willReadFrequently: true });
        rotCtx.fillStyle = '#FFFFFF';
        rotCtx.fillRect(0, 0, rotCanvas.width, rotCanvas.height);
        rotCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
        rotCtx.rotate(rad);
        rotCtx.drawImage(otsuCanvas, -paddedW / 2, -paddedH / 2);

        const textRot = await scanSourceWithTripleEngine(rotCanvas, 'Pass 6 (Rotation ' + angle + ' deg)');
        disposeCanvas(rotCanvas);
        if (textRot) {
          disposeCanvas(otsuCanvas);
          disposeCanvas(baseCanvas);
          return textRot;
        }
      } catch (errRot) {}
    }

    disposeCanvas(otsuCanvas);
  } catch (errOtsu) {}

  disposeCanvas(baseCanvas);
  console.warn('[PhotoScan] Multi-pass photo scan completed. No valid QR code detected across all passes.');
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
        if (fallbackText && fallbackText.trim()) {
          return { data: fallbackText.trim() };
        }
      }
      throw err;
    }
  };
}
