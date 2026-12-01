/**
 * ./js/vendor/liveZxingEngine.js (0112_R101)
 * CertiFly PWA - Live Stream ZXing-WASM Interleaved Frame Harvester
 * Developed by: Capt. Mohd Sallehuddin Zaidy
 * 
 * Provides non-blocking, low-overhead WebAssembly QR decoding directly on 
 * active video stream frames to assist Native BarcodeDetector & QrScanner.
 */

import { cleanScannedUrl, isCandidateValidCaamUrl } from '../scanner.js';

let liveZxingInterval = null;
let liveCanvas = null;
let liveCtx = null;
let isProcessingFrame = false;

/**
 * Starts background ZXing-WASM live frame harvesting loop.
 * @param {HTMLVideoElement} videoElem - The active camera feed <video> element
 * @param {Function} onSuccessCallback - Function called when valid CAAM URL is decoded
 * @param {number} intervalMs - Frame sampling rate (Default: 150ms ~6.6 FPS)
 */
export function startLiveZxingScanner(videoElem, onSuccessCallback, intervalMs = 150) {
  stopLiveZxingScanner();

  if (!videoElem || typeof window === 'undefined') return;

  // Offscreen processing canvas (max dimension 960px for WASM speed/accuracy balance)
  liveCanvas = document.createElement('canvas');
  liveCtx = liveCanvas.getContext('2d', { willReadFrequently: true });

  liveZxingInterval = setInterval(async () => {
    // Skip cycle if video isn't ready or previous frame processing is still active
    if (isProcessingFrame || !videoElem || videoElem.paused || videoElem.ended || videoElem.readyState < 2) {
      return;
    }

    const vW = videoElem.videoWidth;
    const vH = videoElem.videoHeight;
    if (!vW || !vH) return;

    isProcessingFrame = true;

    try {
      // Scale frame down to max 960px to optimize WASM execution speed
      const maxDim = Math.max(vW, vH);
      const scale = maxDim > 960 ? 960 / maxDim : 1.0;
      const targetW = Math.round(vW * scale);
      const targetH = Math.round(vH * scale);

      if (liveCanvas.width !== targetW || liveCanvas.height !== targetH) {
        liveCanvas.width = targetW;
        liveCanvas.height = targetH;
      }

      // Draw active frame to offscreen canvas
      liveCtx.drawImage(videoElem, 0, 0, targetW, targetH);

      // Execute ZXing-WASM frame decode
      const decodedUrl = await scanLiveCanvasWithZxing(liveCanvas);
      if (decodedUrl) {
        stopLiveZxingScanner();
        onSuccessCallback(decodedUrl);
      }
    } catch (err) {
      // Silent catch for frame dropouts
    } finally {
      isProcessingFrame = false;
    }
  }, intervalMs);
}

/**
 * Evaluates live canvas frame using ZXing-WASM
 */
async function scanLiveCanvasWithZxing(canvas) {
  if (typeof window === 'undefined') return '';
  const zxing = window.ZXingWASM || window.ZXingWasm || window.ZXing;
  if (!zxing || !canvas || !liveCtx) return '';

  const options = {
    formats: ['QRCode'],
    tryHarder: false, // Keep false during live stream to maintain sub-40ms frame execution
    maxNumberOfSymbols: 1
  };

  try {
    const imgData = liveCtx.getImageData(0, 0, canvas.width, canvas.height);
    let results = null;

    if (typeof zxing.readBarcodesFromImageData === 'function') {
      results = await zxing.readBarcodesFromImageData(imgData, options);
    } else if (typeof zxing.readBarcodes === 'function') {
      results = await zxing.readBarcodes(imgData, options);
    }

    if (results && results.length > 0) {
      let rawText = results[0].text || results[0].rawValue || results[0].data || '';
      if (!rawText && results[0].bytes && results[0].bytes.length > 0) {
        try {
          rawText = new TextDecoder().decode(new Uint8Array(results[0].bytes));
        } catch (e) {}
      }

      const cleaned = cleanScannedUrl(rawText);
      if (cleaned && isCandidateValidCaamUrl(cleaned)) {
        console.log('[LiveScanner] SUCCESS: CAAM eCLIPSE URL decoded via Live ZXing-WASM Harvester:', cleaned);
        return cleaned;
      }
    }
  } catch (err) {
    // Engine frame execution warning
  }
  return '';
}

/**
 * Stops live ZXing background harvester and cleans up offscreen memory
 */
export function stopLiveZxingScanner() {
  if (liveZxingInterval) {
    clearInterval(liveZxingInterval);
    liveZxingInterval = null;
  }
  if (liveCanvas) {
    liveCanvas.width = 0;
    liveCanvas.height = 0;
    liveCanvas = null;
    liveCtx = null;
  }
  isProcessingFrame = false;
}
