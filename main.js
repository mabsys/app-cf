// ./main.js (1812_R448) - CertiFly Application Shell & Orchestrator
// Developed by: Capt. Mohd Sallehuddin Zaidy
// CertiFly PWA - Flight Crew Compliance & Validity Calculator Suite

import { initPdfViewerModal, openPdfViewerModal, closePdfViewerModal } from './js/modals/pdfViewerModal.js';
import { showToast, setTopBanner, renderNoticeCard, showAlertModal, showConfirmDialog } from './js/notifications.js';
import { animateOverviewDashboard, animateOverviewEntrance, animateBottomBanner } from './js/animations.js';
import { initToolsModule } from './js/tools.js';
import { PROXY_URL, APP_VERSION } from './js/config.js';
import { parseLicenseDOM } from './js/caamParser.js';
import { parseAttestationText, validateAttestationContent, parseQualificationSlipText, validateQualificationSlipContent } from './js/parser.js';
import { saveToHistory, renderHistoryList, getScanHistory, getProfileData, saveProfileData, clearProfileData, clearHistory, getThresholdDays, setThresholdDays, getHistoryLimit, setHistoryLimit, getFreshnessLimit, setFreshnessLimit, hasProfileData, getAttestationPdf, setAttestationPdf, removeAttestationPdf, getAttestationData, setAttestationData, clearAttestationData, getQualificationSlipPdf, setQualificationSlipPdf, removeQualificationSlipPdf, getQualificationSlipData, setQualificationSlipData, clearQualificationSlipData, getThemeMode, setThemeMode, getTextSize, setTextSize, clearAllAppData, exportEncryptedCfbBackup, readAndValidateCfbFile, decryptCfbEnvelope, summarizeBackupPayload, applyFullBackupPayload } from './js/storage.js';
import { startScanner, stopScanner, switchScanHubTab, renderRecentPilotsList, cycleCameraLens, toggleTorch, handleClipboardPaste, scanPhotoWithFallback, ensureDecodableImageFile } from './js/scanner.js';
import { updateNetworkStatus, showScannerView, showLoading, showError, showView, initNavigationBars, closeMenu, applyThemeMode, applyTextSize, updateThresholdPills, updateHistoryLimitPills, updateFreshnessLimitPills, switchResultTab, openProfileMenu, openMenu, initToolsViewUI, dispatchActiveToolCalculation, switchActiveTool, toggleProfileAccordionSection, checkAttestationFreshnessGlobal } from './js/ui.js';
import { initFestiveEngine, setFestiveEnabled } from './js/festiveEngine.js';
import { renderResults, setupResultViewScrollBanner, setLastScannedUrl, getLastScannedUrl } from './js/views/results.js';
import { initProfileUI, resetProfileQrMode, updateSaveProfileButtonLabel, renderMyQrPass, handleProfileQrScanned, processAndCacheProfileData, getSelectedAttestationFile, getSelectedAttestationText, extractTextFromPdfFile, isValidCaamUrl, applyUrlInputValidationStyle } from './js/views/profile.js';
import { renderDashboardView, renderDashboardResults, saveDashboardTemplates, startWelcomeTextAnimation } from './js/views/dashboard.js';
import { updateHistoryCounts, updateHistoryPillUI, updateBulkActionBarUI, initHistoryManageModeControls, setupHistorySwipeListeners, customRenderHistoryList, setupReverifyOnlineButton, setupPinCardButton, initHistorySearchAndFilters, toggleHistoryLimitQuickPicker } from './js/views/history.js';
import { initToolsUI, initToolsUIController, restoreToolsLocalStorage, setupToolsCardSwipeGestures } from './js/views/toolsUI.js';
import { initOnboardingCheck } from './js/components/onboardingDriver.js';


let lastScannedUrl = "";

// Configure PDF.js worker, optional ?debug=1 Eruda console, and PWA Service Worker
function initShellRuntime() {
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js';
  }

  if (/[?&]debug=1/.test(window.location.search) && !window.eruda) {
    const debugScript = document.createElement('script');
    debugScript.src = 'https://cdn.jsdelivr.net/npm/eruda';
    debugScript.onload = () => {
      if (window.eruda) window.eruda.init();
    };
    document.head.appendChild(debugScript);
  }

  if ('serviceWorker' in navigator) {
    const registerSw = () => {
      navigator.serviceWorker.register('sw.js')
        .then((reg) => console.log('CertiFly Service Worker registered successfully:', reg.scope))
        .catch((err) => console.error('Service Worker registration failed:', err));
    };
    if (document.readyState === 'complete') {
      registerSw();
    } else {
      window.addEventListener('load', registerSw);
    }
  }
}

initShellRuntime();

document.addEventListener("DOMContentLoaded", () => {
  initToolsUI();
  initToolsModule();
  initApp();
  initScanHubUI();
  initNavigationBars();
  initPdfViewerModal();
  initProfileUI();
  initSettingsUI();
  initStorageUI();
  if (typeof window.initFestiveEngine === "function") {
    window.initFestiveEngine();
  }
  renderDashboardView();
  initOnboardingCheck();
});

// ----------------------------------------------------------------------------
// 3-TAB PILOT SCAN HUB EVENT BINDINGS
// ----------------------------------------------------------------------------

function initScanHubUI() {
  setupTab3ManualLayout();

  const tabCameraBtn = document.getElementById("tab-camera-btn");
  const tabQrPassBtn = document.getElementById("tab-qrpass-btn");
  const tabManualBtn = document.getElementById("tab-manual-btn");

  if (tabQrPassBtn) {
    const span = tabQrPassBtn.querySelector("span");
    if (span) span.innerText = "My QR";
    else tabQrPassBtn.innerText = "My QR";
  }

  if (tabCameraBtn) tabCameraBtn.addEventListener("click", () => {
    if (!navigator.onLine) {
      showToast("Camera scanning requires an active internet connection.", "warning");
      switchScanHubTab("manual");
      return;
    }
    switchScanHubTab("camera");
  });
  if (tabQrPassBtn) tabQrPassBtn.addEventListener("click", () => {
    switchScanHubTab("qrpass");
    renderMyQrPass();
  });
  if (tabManualBtn) tabManualBtn.addEventListener("click", () => {
    if (!navigator.onLine) {
      showToast("Manual URL entry requires an active internet connection.", "warning");
      if (typeof window.switchScanHubTab === "function") window.switchScanHubTab("qrpass");
      return;
    }
    switchScanHubTab("manual");
    setupTab3ManualLayout();
  });

  const cycleLensBtn = document.getElementById("camera-cycle-btn");
  if (cycleLensBtn) cycleLensBtn.addEventListener("click", cycleCameraLens);

  const torchBtn = document.getElementById("torch-toggle-btn");
  if (torchBtn) torchBtn.addEventListener("click", toggleTorch);

  const uploadQrBtn = document.getElementById("upload-qr-btn");
  const qrFileInput = document.getElementById("qr-file-input");

  if (uploadQrBtn && qrFileInput) {
    uploadQrBtn.addEventListener("click", () => {
      qrFileInput.click();
    });
    qrFileInput.addEventListener("change", async (e) => {
      let file = e.target.files && e.target.files[0];
      if (!file) return;

      try {
        showLoading("Processing QR code image...");
        if (typeof ensureDecodableImageFile === "function") {
          file = await ensureDecodableImageFile(file);
        } else if (window.ensureDecodableImageFile) {
          file = await window.ensureDecodableImageFile(file);
        }
        let decodedText = "";
        if (typeof scanPhotoWithFallback === "function") {
          decodedText = await scanPhotoWithFallback(file);
        } else if (window.scanPhotoWithFallback) {
          decodedText = await window.scanPhotoWithFallback(file);
        } else if (window.QrScanner) {
          const result = await window.QrScanner.scanImage(file, { returnDetailedScanResult: true });
          decodedText = (typeof result === 'object' ? result.data : result) || "";
        }

        if (decodedText && decodedText.trim()) {
          await processLicenseUrl(decodedText.trim());
        } else {
          showScannerView();
          showError("No valid QR code found in selected photo. Please ensure image is clear.");
        }
      } catch (err) {
        showScannerView();
        showError("Could not decode QR code from image. Please ensure image is clear.");
      } finally {
        qrFileInput.value = "";
      }
    });
  }



  const pausedOverlay = document.getElementById("scanner-paused-overlay");
  if (pausedOverlay) {
    pausedOverlay.addEventListener("click", () => {
      startScanner(processLicenseUrl, showError);
    });
  }
}

function updateManualUrlBadge(urlStr) {
  const urlInput = document.getElementById("manual-url-input");
  const urlBadge = document.getElementById("manual-url-badge");
  if (urlBadge) urlBadge.classList.add("hidden");
  const cleanUrl = urlStr ? urlStr.trim() : "";
  applyUrlInputValidationStyle(urlInput, cleanUrl);
}

function initSettingsUI() {
  document.getElementById("theme-pill-light")?.addEventListener("click", () => applyThemeMode("light"));
  document.getElementById("theme-pill-dark")?.addEventListener("click", () => applyThemeMode("dark"));
  document.getElementById("theme-pill-system")?.addEventListener("click", () => applyThemeMode("system"));

  document.getElementById("text-pill-std")?.addEventListener("click", () => applyTextSize("std"));
  document.getElementById("text-pill-lg")?.addEventListener("click", () => applyTextSize("lg"));
  document.getElementById("text-pill-xl")?.addEventListener("click", () => applyTextSize("xl"));

  document.getElementById("threshold-pill-30")?.addEventListener("click", () => {
    setThresholdDays(30);
    updateThresholdPills(30);
  });
  document.getElementById("threshold-pill-60")?.addEventListener("click", () => {
    setThresholdDays(60);
    updateThresholdPills(60);
  });
  document.getElementById("threshold-pill-90")?.addEventListener("click", () => {
    setThresholdDays(90);
    updateThresholdPills(90);
  });

  document.getElementById("festive-pill-enable")?.addEventListener("click", () => {
    if (typeof window.setFestiveEnabled === "function") window.setFestiveEnabled(true);
  });
  document.getElementById("festive-pill-disable")?.addEventListener("click", () => {
    if (typeof window.setFestiveEnabled === "function") window.setFestiveEnabled(false);
  });
}

function initStorageUI() {
  document.getElementById("history-limit-10")?.addEventListener("click", () => {
    setHistoryLimit(10);
    updateHistoryLimitPills(10);
  });
  document.getElementById("history-limit-20")?.addEventListener("click", () => {
    setHistoryLimit(20);
    updateHistoryLimitPills(20);
  });
  document.getElementById("history-limit-30")?.addEventListener("click", () => {
    setHistoryLimit(30);
    updateHistoryLimitPills(30);
  });

  document.getElementById("freshness-limit-14")?.addEventListener("click", () => {
    setFreshnessLimit(14);
    updateFreshnessLimitPills(14);
    checkAttestationFreshnessGlobal();
  });
  document.getElementById("freshness-limit-30")?.addEventListener("click", () => {
    setFreshnessLimit(30);
    updateFreshnessLimitPills(30);
    checkAttestationFreshnessGlobal();
  });

  document.getElementById("storage-export-cfb-btn")?.addEventListener("click", async () => {
    const passphrase = await openCfbPassphraseModal({ mode: "export" });
    if (!passphrase) return;

    try {
      const res = await exportEncryptedCfbBackup(passphrase);
      if (res && res.cancelled) return;
      showToast(`Encrypted backup saved: ${res.filename}`, "success");
    } catch (err) {
      console.error("CFB export failed:", err);
      showAlertModal("Backup Export Failed", err?.message || "Unable to export encrypted backup.", "error");
    }
  });

  const restoreInput = document.getElementById("storage-restore-cfb-input");
  document.getElementById("storage-restore-cfb-btn")?.addEventListener("click", () => {
    if (restoreInput) {
      restoreInput.value = "";
      restoreInput.click();
    }
  });

  restoreInput?.addEventListener("change", async (e) => {
    const file = e.target?.files?.[0];
    if (e.target) e.target.value = "";
    if (!file) return;

    let envelope;
    try {
      envelope = await readAndValidateCfbFile(file);
    } catch (err) {
      showAlertModal("Invalid Backup File", err?.message || "This file is not a valid CertiFly (.cfb) backup.", "error");
      return;
    }

    let passphrase = null;
    if (envelope.encrypted === true) {
      passphrase = await openCfbPassphraseModal({ mode: "restore", filename: file.name });
      if (!passphrase) return;
    }

    let payload;
    try {
      payload = await decryptCfbEnvelope(envelope, passphrase);
    } catch (err) {
      showAlertModal("Decryption Failed", err?.message || "Incorrect passphrase or corrupted backup file.", "error");
      return;
    }

    const summary = summarizeBackupPayload(payload);
    const details = [
      summary.hasProfile ? "Credentials" : null,
      summary.hasAttestationPdf ? "Attestation PDF" : null,
      summary.hasQsPdf ? "QS PDF" : null,
      `${summary.historyCount} scan record(s)`
    ].filter(Boolean).join(", ");

    const confirmed = await showConfirmDialog({
      title: "Restore Backup (.cfb)",
      message: `Restore ${details} from "${file.name}"? This will replace your current app data and settings.`,
      confirmText: "Restore & Reload",
      cancelText: "Cancel",
      type: "danger"
    });
    if (!confirmed) return;

    try {
      await applyFullBackupPayload(payload);
      showToast("Backup restored. Reloading CertiFly...", "success");
      setTimeout(() => location.reload(), 650);
    } catch (err) {
      console.error("CFB restore failed:", err);
      showAlertModal("Restore Failed", err?.message || "Unable to restore backup data.", "error");
    }
  });

  document.getElementById("storage-clear-history-btn")?.addEventListener("click", clearHistory);
  document.getElementById("storage-reset-all-btn")?.addEventListener("click", async () => {
    const confirmed = await showConfirmDialog({ title: "Reset Application Data", message: "Are you sure you want to reset all CertiFly local storage data? This action cannot be undone.", confirmText: "Reset All Data", cancelText: "Cancel", type: "danger" });
    if (confirmed) {
      await clearAllAppData();
      location.reload();
    }
  });
}

function openCfbPassphraseModal({ mode = "export", filename = "" } = {}) {
  return new Promise((resolve) => {
    const modal = document.getElementById("cfb-passphrase-modal");
    const titleEl = document.getElementById("cfb-modal-title");
    const subtitleEl = document.getElementById("cfb-modal-subtitle");
    const passInput = document.getElementById("cfb-passphrase-input");
    const confirmWrap = document.getElementById("cfb-passphrase-confirm-wrap");
    const confirmInput = document.getElementById("cfb-passphrase-confirm-input");
    const toggleBtn = document.getElementById("cfb-passphrase-toggle-btn");
    const errorEl = document.getElementById("cfb-modal-error");
    const submitBtn = document.getElementById("cfb-modal-submit-btn");
    const cancelBtn = document.getElementById("cfb-modal-cancel-btn");
    const closeBtn = document.getElementById("cfb-modal-close-btn");

    if (!modal || !passInput || !submitBtn) {
      resolve(null);
      return;
    }

    const isExport = mode === "export";
    if (titleEl) titleEl.innerText = isExport ? "Encrypt Full Backup (.cfb)" : "Unlock Backup (.cfb)";
    if (subtitleEl) {
      subtitleEl.innerText = isExport
        ? "Create a passphrase to encrypt your credentials, PDFs, history & settings."
        : `Enter the passphrase used to encrypt ${filename || "this backup file"}.`;
    }
    if (submitBtn) submitBtn.innerText = isExport ? "Export .cfb" : "Decrypt";
    if (confirmWrap) confirmWrap.classList.toggle("hidden", !isExport);

    passInput.value = "";
    passInput.type = "password";
    if (confirmInput) {
      confirmInput.value = "";
      confirmInput.type = "password";
    }
    if (toggleBtn) toggleBtn.innerText = "Show";
    if (errorEl) {
      errorEl.innerText = "";
      errorEl.classList.add("hidden");
    }

    const cleanup = (result) => {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
      submitBtn.onclick = null;
      if (cancelBtn) cancelBtn.onclick = null;
      if (closeBtn) closeBtn.onclick = null;
      if (toggleBtn) toggleBtn.onclick = null;
      passInput.onkeydown = null;
      if (confirmInput) confirmInput.onkeydown = null;
      resolve(result);
    };

    const showErr = (msg) => {
      if (!errorEl) return;
      errorEl.innerText = msg;
      errorEl.classList.remove("hidden");
    };

    const handleSubmit = () => {
      const p1 = passInput.value || "";
      if (p1.length < 4) {
        showErr("Passphrase must be at least 4 characters.");
        passInput.focus();
        return;
      }
      if (isExport && confirmInput && p1 !== confirmInput.value) {
        showErr("Passphrases do not match.");
        confirmInput.focus();
        return;
      }
      cleanup(p1);
    };

    if (toggleBtn) {
      toggleBtn.onclick = () => {
        const nextType = passInput.type === "password" ? "text" : "password";
        passInput.type = nextType;
        if (confirmInput) confirmInput.type = nextType;
        toggleBtn.innerText = nextType === "password" ? "Show" : "Hide";
      };
    }

    submitBtn.onclick = handleSubmit;
    if (cancelBtn) cancelBtn.onclick = () => cleanup(null);
    if (closeBtn) closeBtn.onclick = () => cleanup(null);

    passInput.onkeydown = (ev) => {
      if (ev.key === "Enter") {
        if (isExport && confirmInput) confirmInput.focus();
        else handleSubmit();
      } else if (ev.key === "Escape") {
        cleanup(null);
      }
    };
    if (confirmInput) {
      confirmInput.onkeydown = (ev) => {
        if (ev.key === "Enter") handleSubmit();
        else if (ev.key === "Escape") cleanup(null);
      };
    }

    modal.classList.remove("hidden");
    modal.classList.add("flex");
    setTimeout(() => passInput.focus(), 50);
  });
}

function initApp() {
  window.processLicenseUrl = processLicenseUrl;
  window.resetProfileQrMode = resetProfileQrMode;
  window.showError = showError;
  window.startScanner = startScanner;
  window.showScannerView = showScannerView;
  window.renderMyQrPass = renderMyQrPass;
  window.openOriginalLicense = openOriginalLicense;

  saveDashboardTemplates();

  const startScanBtn = document.getElementById("start-scan-btn");
  const stopScanBtn = document.getElementById("stop-scan-btn");
  const submitUrlBtn = document.getElementById("submit-url-btn");
  const scanNewBtn = document.getElementById("scan-new-btn");
  const openOriginalBtn = document.getElementById("open-original-btn");

  if (startScanBtn) startScanBtn.addEventListener("click", () => startScanner(processLicenseUrl, showError));
  if (stopScanBtn) stopScanBtn.addEventListener("click", stopScanner);
  if (submitUrlBtn) submitUrlBtn.addEventListener("click", handleManualUrl);
  if (scanNewBtn) scanNewBtn.addEventListener("click", showScannerView);
  if (openOriginalBtn) openOriginalBtn.onclick = openOriginalLicense;

  window.addEventListener("online", updateNetworkStatus);
  window.addEventListener("offline", updateNetworkStatus);
  updateNetworkStatus();

  document.addEventListener("click", (event) => {
    const historyDetails = document.getElementById("history-details");
    const historyWrapper = document.getElementById("history-card-wrapper");
    if (historyDetails && historyDetails.hasAttribute("open")) {
      if (historyWrapper && !historyWrapper.contains(event.target)) {
        historyDetails.removeAttribute("open");
      }
    }
  });

  renderHistoryList();
  initHistorySearchAndFilters();
  customRenderHistoryList();

  const toolsBtn = document.getElementById("dock-tools-btn");
  if (toolsBtn) {
    toolsBtn.addEventListener("click", () => {
      stopScanner();
      showView("tools-view");
    });
  }

  checkAttestationFreshnessGlobal();
}

function handleManualUrl() {
  if (!navigator.onLine) {
    showToast("Licence verification requires an active internet connection.", "warning");
    return;
  }
  const urlInput = document.getElementById("manual-url-input");
  const urlVal = urlInput ? urlInput.value.trim() : "";
  if (!urlVal || !isValidCaamUrl(urlVal)) {
    updateManualUrlBadge(urlVal);
    showError("Please enter a valid CAAM eCLIPSE URL");
    return;
  }
  updateManualUrlBadge("");
  if (typeof stopScanner === 'function') stopScanner();
  processLicenseUrl(urlVal);
}

async function openOriginalLicense() {
  if (!navigator.onLine) {
    showToast("Viewing live licence page requires an active internet connection.", "warning");
    return;
  }
  const profile = typeof getProfileData === 'function' ? getProfileData() : {};
  let targetUrl = lastScannedUrl;
  if (!targetUrl && profile) {
    if (profile.url) {
      targetUrl = profile.url;
    } else if (profile.cachedCaamResults && profile.cachedCaamResults.qrImageUrl) {
      targetUrl = profile.cachedCaamResults.qrImageUrl;
    } else if (profile.qrImageUrl) {
      targetUrl = profile.qrImageUrl;
    }
  }

  if (targetUrl) {
    let cleanUrl = targetUrl.trim();
    if (!cleanUrl.startsWith("http://") && !cleanUrl.startsWith("https://")) {
      cleanUrl = "https://" + cleanUrl;
    }
    window.open(cleanUrl, "_blank");
  } else {
    if (typeof alert === 'function') {
      await showAlertModal("Licence URL Missing", "No stored licence URL. Please configure credentials in My Credentials.", "warning");
    }
  }
}

async function processLicenseUrl(url) {
  if (!url) {
    showError("Invalid or non-eCLIPSE QR");
    return;
  }
  const cleanUrl = url.trim();

  if (!isValidCaamUrl(cleanUrl)) {
    showScannerView();
    await stopScanner();
    await showAlertModal("Invalid QR Code", "Please scan an official CAAM eCLIPSE licence QR code.", "warning");
    startScanner(processLicenseUrl, showError);
    return;
  }

  lastScannedUrl = cleanUrl;
  setLastScannedUrl(cleanUrl);
  await stopScanner();
  showLoading("Fetching digital licence...");

  const scanTime = new Date().toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).replace(',', ', ');

  const threshold = getThresholdDays();
  const freshnessLimit = getFreshnessLimit();
  const profile = getProfileData();

  const isProfileUrlMatch = profile && profile.url && (
    profile.url.trim() === cleanUrl ||
    cleanUrl.includes(profile.url.trim()) ||
    profile.url.trim().includes(cleanUrl)
  );

  let caamResults = null;
  let fetchFailed = false;
  let fetchStatus = 0;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  try {
    const fetchUrl = `${PROXY_URL}?url=${encodeURIComponent(cleanUrl)}`;
    const response = await fetch(fetchUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (response.ok) {
      const htmlText = await response.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlText, "text/html");
      const profileMab = (isProfileUrlMatch && profile && profile.cachedMabResults) ? profile.cachedMabResults : null;
      const activeFleetCtx = (profileMab && profileMab.lineCheck) ? profileMab.lineCheck.fleet : null;
      caamResults = parseLicenseDOM(doc, threshold, activeFleetCtx);
      if (caamResults) {
        caamResults.scanTime = scanTime;
      }
    } else {
      fetchFailed = true;
      fetchStatus = response.status;
    }
  } catch (error) {
    clearTimeout(timeoutId);
    fetchFailed = true;
  }

  if (fetchFailed || !caamResults) {
    if (isProfileUrlMatch && profile.cachedCaamResults) {
      caamResults = profile.cachedCaamResults;
      caamResults.scanTime = scanTime + " (Cached)";
      showToast("CAAM server offline/error. Displaying stored licence data.", "warning");
    } else {
      let errMsg = "The official CAAM eCLIPSE server is currently unreachable or down. Please try again later.";
      if (fetchStatus === 500) {
        errMsg = "CAAM Portal Server Error (Status 500): The official CAAM eCLIPSE server (eclipse.caam.gov.my) or proxy service is temporarily unresponsive. Please try again shortly or verify manually.";
      } else if (fetchStatus === 404) {
        errMsg = "Licence Page Not Found (Status 404): The scanned CAAM eCLIPSE URL is invalid or no longer exists.";
      } else if (fetchStatus > 0) {
        errMsg = `CAAM Server Error (Status ${fetchStatus}): Failed to fetch digital licence page. Please try again later.`;
      }
      showScannerView();
      await showAlertModal("CAAM Portal Unresponsive", errMsg, "warning");
      startScanner(processLicenseUrl, showError);
      return;
    }
  }

  let mabResults = null;
  if (isProfileUrlMatch) {
    let mabTextToParse = (typeof getSelectedAttestationText === "function") ? getSelectedAttestationText() : "";
    const selAttFile = (typeof getSelectedAttestationFile === "function") ? getSelectedAttestationFile() : null;
    if (!mabTextToParse && selAttFile) {
      try {
        mabTextToParse = await extractTextFromPdfFile(selAttFile);
      } catch (e) {}
    }

    let mabTextToUse = mabTextToParse;
    if (mabTextToUse) {
      mabResults = parseAttestationText(mabTextToUse, freshnessLimit, threshold);
    } else if (profile && profile.cachedMabResults) {
      mabResults = profile.cachedMabResults;
    } else {
      mabResults = null;
    }
  }

  try {
    saveToHistory(caamResults, cleanUrl);
  } catch (e) {
    console.warn("Could not save to history:", e);
  }

  renderResults(caamResults, mabResults);
  checkAttestationFreshnessGlobal();
}



function setupTab3ManualLayout() {
  try {
    const manualTab = document.getElementById("tab-manual-content") || document.getElementById("manual-entry-tab");

    const recentCard = document.getElementById("recent-verified-crew-card");
    if (recentCard) {
      recentCard.style.display = "none";
      recentCard.classList.add("hidden");
    }

    if (manualTab) {
      const headings = manualTab.querySelectorAll("h3, h4, div");
      headings.forEach(el => {
        if (el.innerText && el.innerText.trim().toLowerCase().includes("recently verified crew")) {
          let parent = el;
          while (parent && parent !== manualTab && parent.parentNode !== manualTab) {
            parent = parent.parentNode;
          }
          if (parent && parent !== manualTab) {
            parent.style.display = "none";
            parent.classList.add("hidden");
          }
        }
      });
    }

    const urlInput = document.getElementById("manual-url-input");
    let submitBtn = document.getElementById("submit-url-btn");
    const pasteBtn = document.getElementById("paste-url-btn");

    if (pasteBtn && pasteBtn.parentNode) {
      pasteBtn.parentNode.removeChild(pasteBtn);
    }

    if (!urlInput) return;

    if (urlInput) {
      urlInput.oninput = () => updateManualUrlBadge(urlInput.value);
      urlInput.onchange = () => updateManualUrlBadge(urlInput.value);
      urlInput.onkeyup = () => updateManualUrlBadge(urlInput.value);
      urlInput.onpaste = () => setTimeout(() => updateManualUrlBadge(urlInput.value), 50);
      urlInput.onfocus = () => updateManualUrlBadge(urlInput.value);
      urlInput.onblur = () => updateManualUrlBadge(urlInput.value);
      updateManualUrlBadge(urlInput.value);
    }

    urlInput.className = "w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none transition-all shadow-xs";

    let btnRow = document.getElementById("manual-action-btn-row");
    if (!btnRow) {
      btnRow = document.createElement("div");
      btnRow.id = "manual-action-btn-row";
      btnRow.className = "grid grid-cols-2 gap-2.5 my-3 w-full";

      const resetBtn = document.createElement("button");
      resetBtn.id = "reset-url-btn";
      resetBtn.type = "button";
      resetBtn.className = "h-11 px-3 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs active:scale-95 cursor-pointer whitespace-nowrap overflow-hidden";
      resetBtn.innerHTML = `
<svg class="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
</svg>
<span>Reset</span>
`;
      resetBtn.onclick = (e) => {
        e.preventDefault();
        urlInput.value = "";
        urlInput.focus();
        updateManualUrlBadge("");
      };

      if (!submitBtn) {
        submitBtn = document.createElement("button");
        submitBtn.id = "submit-url-btn";
        submitBtn.type = "button";
        submitBtn.onclick = () => {
          if (typeof handleManualUrl === 'function') handleManualUrl();
        };
      }

      submitBtn.className = "h-11 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-md active:scale-95 cursor-pointer whitespace-nowrap overflow-hidden";
      submitBtn.innerHTML = `
<svg class="w-4 h-4 text-white shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
</svg>
<span>Verify</span>
`;

      btnRow.appendChild(resetBtn);
      if (submitBtn.parentNode && submitBtn.parentNode !== btnRow) {
        submitBtn.parentNode.insertBefore(btnRow, submitBtn);
      } else if (urlInput.parentNode) {
        urlInput.parentNode.insertBefore(btnRow, urlInput.nextSibling);
      }
      btnRow.appendChild(submitBtn);
    } else {
      if (submitBtn) {
        submitBtn.className = "h-11 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-md active:scale-95 cursor-pointer whitespace-nowrap overflow-hidden";
        submitBtn.innerHTML = `
<svg class="w-4 h-4 text-white shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
</svg>
<span>Verify</span>
`;
      }
    }
  } catch (e) {
    console.warn("setupTab3ManualLayout error:", e);
  }
}
