// js/storage.js (1712_R386) - CertiFly Storage Engine (LocalStorage & IndexedDB)

const DB_NAME = 'CertiFlyDB';
const DB_VERSION = 1;
const STORE_NAME = 'pdf_blobs';

let persistentStorageAttempted = false;

export async function requestPersistentStorage() {
  if (typeof navigator === 'undefined' || !navigator.storage || !navigator.storage.persisted) {
    return false;
  }
  try {
    const isPersisted = await navigator.storage.persisted();
    if (isPersisted) {
      return true;
    }
    if (persistentStorageAttempted || !navigator.storage.persist) {
      return false;
    }
    persistentStorageAttempted = true;
    const granted = await navigator.storage.persist();
    console.log(`Persisted storage granted: ${granted}`);
    return granted;
  } catch (e) {
    console.warn('Persistent storage check/request failed:', e);
    return false;
  }
}

// IndexedDB Helper Initialization

function openDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = (event) => resolve(event.target.result);
    request.onerror = (event) => reject(event.target.error);
  });
}

// Low-level Blob Storage Operations

export async function getIndexedDBBlob(key) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const val = req.result;
        if (!val) {
          resolve(null);
        } else if (val instanceof ArrayBuffer) {
          resolve(new Blob([val], { type: 'application/pdf' }));
        } else {
          resolve(val);
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.error('Error getting IndexedDB Blob:', e);
    return null;
  }
}

export async function setIndexedDBBlob(key, blob) {
  try {
    let dataToStore = blob;
    if (blob && typeof blob.arrayBuffer === 'function') {
      try {
        dataToStore = await blob.arrayBuffer();
      } catch (err) {
        console.warn('Failed to convert blob to ArrayBuffer, storing as-is:', err);
      }
    }

    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(dataToStore, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.error('Error saving IndexedDB Blob:', e);
    return false;
  }
}

export async function removeIndexedDBBlob(key) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.error('Error removing IndexedDB Blob:', e);
    return false;
  }
}

// MAB Attestation PDF & JSON Local Storage Helpers

export async function getAttestationPdf() {
  return await getIndexedDBBlob('attestation_pdf_blob');
}

export async function setAttestationPdf(blob) {
  return await setIndexedDBBlob('attestation_pdf_blob', blob);
}

export async function removeAttestationPdf() {
  return await removeIndexedDBBlob('attestation_pdf_blob');
}

export function getAttestationData() {
  try {
    const raw = localStorage.getItem('certifly_attestation_data');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function setAttestationData(data) {
  try {
    if (data) {
      localStorage.setItem('certifly_attestation_data', JSON.stringify(data));
    } else {
      localStorage.removeItem('certifly_attestation_data');
    }
  } catch (e) {}
}

export function clearAttestationData() {
  try {
    localStorage.removeItem('certifly_attestation_data');
  } catch (e) {}
}

// MAB Qualification Slip (QS) PDF & JSON Local Storage Helpers

export async function getQualificationSlipPdf() {
  return await getIndexedDBBlob('qualification_slip_pdf_blob');
}

export async function setQualificationSlipPdf(blob) {
  return await setIndexedDBBlob('qualification_slip_pdf_blob', blob);
}

export async function removeQualificationSlipPdf() {
  return await removeIndexedDBBlob('qualification_slip_pdf_blob');
}

export function getQualificationSlipData() {
  try {
    const raw = localStorage.getItem('certifly_qs_data');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function setQualificationSlipData(data) {
  try {
    if (data) {
      localStorage.setItem('certifly_qs_data', JSON.stringify(data));
    } else {
      localStorage.removeItem('certifly_qs_data');
    }
  } catch (e) {}
}

export function clearQualificationSlipData() {
  try {
    localStorage.removeItem('certifly_qs_data');
  } catch (e) {}
}

// Scan History & LocalStorage Constants

let scanHistory = [];
try {
  const raw = localStorage.getItem('scan_history');
  scanHistory = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(scanHistory)) scanHistory = [];
} catch (e) {
  scanHistory = [];
}

export const PROFILE_KEY = 'certifly_profile_data';
export const THRESHOLD_KEY = 'certifly_threshold_days';
export const HISTORY_LIMIT_KEY = 'certifly_history_limit';
export const FRESHNESS_LIMIT_KEY = 'certifly_freshness_limit';

let currentHistoryFilter = 'ALL';
let historyFilterInitialized = false;

export function getFreshnessLimit() {
  try {
    const val = localStorage.getItem(FRESHNESS_LIMIT_KEY);
    return val ? parseInt(val, 10) : 30;
  } catch (e) {
    return 30;
  }
}

export function setFreshnessLimit(days) {
  try {
    localStorage.setItem(FRESHNESS_LIMIT_KEY, days.toString());
  } catch (e) {
    console.error('Failed to save freshness limit:', e);
  }
}

export function getThresholdDays() {
  try {
    const val = localStorage.getItem(THRESHOLD_KEY);
    return val ? parseInt(val, 10) : 30;
  } catch (e) {
    return 30;
  }
}

export function setThresholdDays(days) {
  try {
    localStorage.setItem(THRESHOLD_KEY, days.toString());
  } catch (e) {
    console.error('Failed to save threshold days:', e);
  }
}

export function getHistoryLimit() {
  try {
    const val = localStorage.getItem(HISTORY_LIMIT_KEY);
    return val ? parseInt(val, 10) : 10;
  } catch (e) {
    return 10;
  }
}

export function setHistoryLimit(limit) {
  try {
    localStorage.setItem(HISTORY_LIMIT_KEY, limit.toString());
    enforceHistoryLimit();
    renderHistoryList();
  } catch (e) {
    console.error('Failed to save history limit:', e);
  }
}

export function getScanHistory() {
  return scanHistory;
}

function enforceHistoryLimit() {
  const limit = getHistoryLimit();
  if (scanHistory.length <= limit) return;

  const pinned = scanHistory.filter(item => item && item.isPinned);
  const unpinned = scanHistory.filter(item => item && !item.isPinned);

  const allowedUnpinnedCount = Math.max(0, limit - pinned.length);
  const trimmedUnpinned = unpinned.slice(0, allowedUnpinnedCount);

  scanHistory = [...pinned, ...trimmedUnpinned];
  try {
    localStorage.setItem('scan_history', JSON.stringify(scanHistory));
  } catch (e) {
    console.error('Failed to persist trimmed history:', e);
  }
}

export function togglePinRecord(recordId) {
  if (!recordId) return false;
  const targetStr = String(recordId);
  const item = scanHistory.find(rec => rec && String(rec.id) === targetStr);
  if (item) {
    item.isPinned = !item.isPinned;
    item.pinned = item.isPinned;
    try {
      localStorage.setItem('scan_history', JSON.stringify(scanHistory));
    } catch (e) {
      console.error('Failed to update pin state in localStorage:', e);
    }
    renderHistoryList();
    return item.isPinned;
  }
  return false;
}

export function deleteHistoryRecords(recordIds = []) {
  if (!Array.isArray(recordIds) || recordIds.length === 0) return [];
  const targetIds = new Set(recordIds.map(id => String(id)));
  scanHistory = scanHistory.filter(item => item && !targetIds.has(String(item.id)));
  try {
    localStorage.setItem('scan_history', JSON.stringify(scanHistory));
  } catch (e) {
    console.error('Failed to update scan_history after deletion:', e);
  }
  if (typeof window !== 'undefined' && typeof window.renderHistoryList === 'function') {
    window.renderHistoryList();
  }
  return scanHistory;
}

export function bulkPinHistoryRecords(recordIds = [], pinState = true) {
  if (!Array.isArray(recordIds) || recordIds.length === 0) return;
  const targetIds = new Set(recordIds.map(id => String(id)));
  scanHistory.forEach(item => {
    if (item && targetIds.has(String(item.id))) {
      item.isPinned = pinState;
      item.pinned = pinState;
    }
  });
  try {
    localStorage.setItem('scan_history', JSON.stringify(scanHistory));
  } catch (e) {
    console.error('Failed to update pin states in scan_history:', e);
  }
  if (typeof window !== 'undefined' && typeof window.renderHistoryList === 'function') {
    window.renderHistoryList();
  }
}

if (typeof window !== 'undefined') {
  window.togglePinRecord = togglePinRecord;
  window.deleteHistoryRecords = deleteHistoryRecords;
  window.bulkPinHistoryRecords = bulkPinHistoryRecords;
  window.requestPersistentStorage = requestPersistentStorage;
}

export function saveToHistory(results, originalUrl) {
  if (!results) return;

  const fullDateTime = results.scanTime
    ? results.scanTime
    : new Date().toLocaleString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: false
      }).replace(',', ', ');

  const licenseNo = (results.pilotDetails && results.pilotDetails.licenseNo) || '';
  const pilotName = (results.pilotDetails && results.pilotDetails.name && results.pilotDetails.name !== '-')
    ? results.pilotDetails.name
    : 'External Crew Member';
  const licenseType = (results.pilotDetails && results.pilotDetails.licenseType) || 'ATPL(A)';
  const id = String(licenseNo || (originalUrl ? originalUrl.trim() : Date.now()));

  const existingIndex = scanHistory.findIndex(item => item && (String(item.id) === id || (originalUrl && item.url === originalUrl)));
  let isPinned = false;
  if (existingIndex !== -1) {
    isPinned = Boolean(scanHistory[existingIndex].isPinned);
    scanHistory.splice(existingIndex, 1);
  }

  const record = {
    id: id,
    name: pilotName,
    licenseType: licenseType,
    licenseNo: licenseNo || '-',
    overallStatus: results.overallStatus || 'VALID',
    url: originalUrl || '',
    resultsData: results,
    timestamp: fullDateTime,
    isPinned: isPinned
  };

  scanHistory.unshift(record);
  enforceHistoryLimit();

  try {
    localStorage.setItem('scan_history', JSON.stringify(scanHistory));
  } catch (e) {
    console.error('Failed to save scan history:', e);
  }

  renderHistoryList();
  requestPersistentStorage();
}

export function clearHistory() {
  scanHistory = [];
  try {
    localStorage.removeItem('scan_history');
  } catch (e) {}
  renderHistoryList();
}

export function initHistoryListControls() {
  if (historyFilterInitialized) return;

  const searchInput = document.getElementById('history-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      renderHistoryList();
    });
  }

  const filterAllBtn = document.getElementById('filter-all-btn');
  const filterValidBtn = document.getElementById('filter-valid-btn');
  const filterExpiringBtn = document.getElementById('filter-expiring-btn');
  const filterExpiredBtn = document.getElementById('filter-expired-btn');

  const filterBtns = [
    { btn: filterAllBtn, type: 'ALL' },
    { btn: filterValidBtn, type: 'VALID' },
    { btn: filterExpiringBtn, type: 'EXPIRING' },
    { btn: filterExpiredBtn, type: 'EXPIRED' }
  ];

  filterBtns.forEach(({ btn, type }) => {
    if (btn) {
      btn.addEventListener('click', () => {
        currentHistoryFilter = type;
        updateFilterBtnStyles(filterBtns, type);
        renderHistoryList();
      });
    }
  });

  historyFilterInitialized = true;
}

function updateFilterBtnStyles(filterBtns, activeType) {
  filterBtns.forEach(({ btn, type }) => {
    if (!btn) return;
    if (type === activeType) {
      btn.className = 'py-1.5 px-1 rounded-lg bg-blue-600 text-white shadow-xs transition-all cursor-pointer font-bold';
    } else {
      btn.className = 'py-1.5 px-1 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer font-semibold';
    }
  });
}

export function renderHistoryList() {
  if (typeof window !== 'undefined' && typeof window.renderHistoryList === 'function' && window.renderHistoryList !== renderHistoryList) {
    window.renderHistoryList();
    return;
  }

  initHistoryListControls();

  const container = document.getElementById('recent-pilots-list') || document.getElementById('history-list');
  const countAllEl = document.getElementById('count-all');
  const countValidEl = document.getElementById('count-valid');
  const countExpiringEl = document.getElementById('count-expiring');
  const countExpiredEl = document.getElementById('count-expired');
  const retentionTag = document.getElementById('history-retention-tag');
  const cacheBadge = document.getElementById('history-cache-badge');

  const limit = getHistoryLimit();
  if (retentionTag) {
    retentionTag.innerText = `(recent ${limit} checks)`;
  }

  if (cacheBadge) {
    if (!navigator.onLine) {
      cacheBadge.classList.remove('hidden');
    } else {
      cacheBadge.classList.add('hidden');
    }
  }

  let validCount = 0;
  let expiringCount = 0;
  let expiredCount = 0;

  scanHistory.forEach(item => {
    if (!item) return;
    const status = item.overallStatus;
    if (status === 'EXPIRED') expiredCount++;
    else if (status === 'EXPIRING_SOON') expiringCount++;
    else validCount++;
  });

  if (countAllEl) countAllEl.innerText = scanHistory.length;
  if (countValidEl) countValidEl.innerText = validCount;
  if (countExpiringEl) countExpiringEl.innerText = expiringCount;
  if (countExpiredEl) countExpiredEl.innerText = expiredCount;

  if (!container) return;

  if (scanHistory.length === 0) {
    container.innerHTML = `<div class="text-[11px] text-slate-400 italic py-4 text-center">No recent verified crew yet.</div>`;
    return;
  }

  const searchInput = document.getElementById('history-search-input');
  const query = searchInput ? searchInput.value.trim().toLowerCase() : '';

  let filtered = scanHistory.filter(item => {
    if (!item) return false;
    if (currentHistoryFilter === 'VALID' && item.overallStatus !== 'VALID') return false;
    if (currentHistoryFilter === 'EXPIRING' && item.overallStatus !== 'EXPIRING_SOON') return false;
    if (currentHistoryFilter === 'EXPIRED' && item.overallStatus !== 'EXPIRED') return false;

    if (query) {
      const name = (item.name || '').toLowerCase();
      const licNo = (item.licenseNo || '').toLowerCase();
      const licType = (item.licenseType || '').toLowerCase();
      return name.includes(query) || licNo.includes(query) || licType.includes(query);
    }

    return true;
  });

  filtered.sort((a, b) => {
    const aPin = a.isPinned ? 1 : 0;
    const bPin = b.isPinned ? 1 : 0;
    if (aPin !== bPin) return bPin - aPin;
    return 0;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="text-[11px] text-slate-400 italic py-4 text-center">No crew records match your search filter.</div>`;
    return;
  }

  container.innerHTML = filtered.map(item => {
    if (!item) return '';
    const safeId = String(item.id || '').replace(/'/g, "\\'");
    let badgeClass = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60';
    let badgeText = 'Valid';

    if (item.overallStatus === 'EXPIRED') {
      badgeClass = 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60';
      badgeText = 'Expired';
    } else if (item.overallStatus === 'EXPIRING_SOON') {
      badgeClass = 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60';
      badgeText = 'Expiring';
    }

    const pinSvg = item.isPinned ? `
      <svg class="w-3.5 h-3.5 text-amber-500 shrink-0 ml-1.5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
      </svg>
    ` : '';

    return `
      <div onclick="loadHistoricalRecord('${safeId}')" class="py-2.5 px-2 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 last:border-b-0 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-xl transition-all active:scale-[0.99]">
        <div class="flex flex-col text-left pr-2 overflow-hidden">
          <div class="flex items-center gap-1">
            <span class="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">${item.name || 'External Crew Member'}</span>
            ${pinSvg}
          </div>
          <span class="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 tracking-tight truncate">
            ${item.licenseType || 'ATPL(A)'} • ${item.licenseNo || '-'}
          </span>
          <span class="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5 font-medium">
            Checked: ${item.timestamp || 'Just now'}
          </span>
        </div>
        <div class="shrink-0">
          <span class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${badgeClass}">
            ${badgeText}
          </span>
        </div>
      </div>
    `;
  }).join('');
}

export function getProfileData() {
  try {
    const data = localStorage.getItem(PROFILE_KEY);
    if (!data) return { url: '', attestationFileName: '', passportNo: '', passportExpiry: '', cachedCaamResults: null, cachedMabResults: null, qrImageUrl: '', cachedQrDataUrl: '' };
    const parsed = JSON.parse(data);
    return {
      url: (parsed.url || '').trim(),
      attestationFileName: (parsed.attestationFileName || '').trim(),
      passportNo: (parsed.passportNo || '').trim(),
      passportExpiry: (parsed.passportExpiry || '').trim(),
      cachedCaamResults: parsed.cachedCaamResults || null,
      cachedMabResults: parsed.cachedMabResults || null,
      qrImageUrl: parsed.qrImageUrl || '',
      cachedQrDataUrl: parsed.cachedQrDataUrl || ''
    };
  } catch (err) {
    console.error('Failed to read profile data from storage:', err);
    return { url: '', attestationFileName: '', passportNo: '', passportExpiry: '', cachedCaamResults: null, cachedMabResults: null, qrImageUrl: '', cachedQrDataUrl: '' };
  }
}

export function saveProfileData(profile = {}) {
  try {
    const existing = getProfileData();
    const sanitized = {
      url: profile.url !== undefined ? (profile.url || '').trim() : existing.url,
      attestationFileName: profile.attestationFileName !== undefined ? (profile.attestationFileName || '').trim() : existing.attestationFileName,
      passportNo: profile.passportNo !== undefined ? (profile.passportNo || '').trim() : existing.passportNo,
      passportExpiry: profile.passportExpiry !== undefined ? (profile.passportExpiry || '').trim() : existing.passportExpiry,
      cachedCaamResults: profile.cachedCaamResults !== undefined ? profile.cachedCaamResults : existing.cachedCaamResults,
      cachedMabResults: profile.cachedMabResults !== undefined ? profile.cachedMabResults : existing.cachedMabResults,
      qrImageUrl: profile.qrImageUrl !== undefined ? profile.qrImageUrl : existing.qrImageUrl,
      cachedQrDataUrl: profile.cachedQrDataUrl !== undefined ? profile.cachedQrDataUrl : existing.cachedQrDataUrl
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(sanitized));
  } catch (err) {
    console.error('Failed to save profile data to storage:', err);
  }
}

export function clearProfileData() {
  try {
    localStorage.removeItem(PROFILE_KEY);
  } catch (err) {
    console.error('Failed to clear profile data from storage:', err);
  }
}

export function hasProfileData() {
  const profile = getProfileData();
  return Boolean(profile && profile.url);
}

export function getThemeMode() {
  try {
    return localStorage.getItem('certifly_theme_mode') || 'system';
  } catch (e) {
    return 'system';
  }
}

export function setThemeMode(mode) {
  try {
    localStorage.setItem('certifly_theme_mode', mode);
  } catch (e) {}
}

export function getTextSize() {
  try {
    return localStorage.getItem('certifly_text_size') || 'normal';
  } catch (e) {
    return 'normal';
  }
}

export function setTextSize(size) {
  try {
    localStorage.setItem('certifly_text_size', size);
  } catch (e) {}
}

// Reset / Clear All App Storage

export async function clearAllAppData() {
  try {
    localStorage.clear();
    await removeAttestationPdf();
    await removeQualificationSlipPdf();
    return true;
  } catch (e) {
    console.error('Error clearing all app data:', e);
    return false;
  }
}

// ==================================================================
// ENCRYPTED .CFB FULL BACKUP & RESTORE ENGINE (PBKDF2 + AES-GCM)
// ==================================================================

export const CFB_SCHEMA_VERSION = 1;
const CFB_PBKDF2_ITERATIONS = 100000;
const CFB_MAX_FILE_BYTES = 25 * 1024 * 1024;

export const ALLOWED_BACKUP_LS_KEYS = [
  'certifly_profile_data',
  'certifly_attestation_data',
  'certifly_qs_data',
  'scan_history',
  'certifly_threshold_days',
  'certifly_history_limit',
  'certifly_freshness_limit',
  'certifly_theme_mode',
  'certifly_text_size',
  'certifly_festive_enabled'
];

const ALLOWED_BACKUP_LS_KEY_SET = new Set(ALLOWED_BACKUP_LS_KEYS);

function getLocalBackupDateTag() {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-');
}

function arrayBufferToBase64(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, chunk);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function blobToBase64(blob) {
  if (!blob || typeof blob.arrayBuffer !== 'function') return null;
  const buf = await blob.arrayBuffer();
  return arrayBufferToBase64(buf);
}

function base64ToPdfBlob(base64) {
  if (!base64 || typeof base64 !== 'string') return null;
  const buf = base64ToArrayBuffer(base64);
  return new Blob([buf], { type: 'application/pdf' });
}

async function deriveCfbAesKey(passphrase, saltBytes, iterations, usages) {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto API is unavailable. Ensure CertiFly is running over HTTPS.');
  }
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: iterations || CFB_PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    usages
  );
}

export async function collectFullBackupPayload() {
  const lsData = {};
  for (const key of ALLOWED_BACKUP_LS_KEYS) {
    try {
      const val = localStorage.getItem(key);
      if (val !== null) {
        lsData[key] = val;
      }
    } catch (e) {}
  }

  let attestationPdfBase64 = null;
  let qualificationSlipPdfBase64 = null;
  try {
    const attBlob = await getAttestationPdf();
    if (attBlob) attestationPdfBase64 = await blobToBase64(attBlob);
  } catch (e) {}
  try {
    const qsBlob = await getQualificationSlipPdf();
    if (qsBlob) qualificationSlipPdfBase64 = await blobToBase64(qsBlob);
  } catch (e) {}

  return {
    app: 'CertiFly',
    schemaVersion: CFB_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    localStorage: lsData,
    indexedDB: {
      attestationPdfBase64,
      qualificationSlipPdfBase64
    }
  };
}

export async function createEncryptedCfbBackup(passphrase) {
  if (!passphrase || typeof passphrase !== 'string' || passphrase.length < 4) {
    throw new Error('Please enter a passphrase of at least 4 characters.');
  }

  const payload = await collectFullBackupPayload();
  const plaintextBytes = new TextEncoder().encode(JSON.stringify(payload));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const aesKey = await deriveCfbAesKey(passphrase, salt, CFB_PBKDF2_ITERATIONS, ['encrypt']);
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    plaintextBytes
  );

  return {
    app: 'CertiFly',
    format: 'cfb',
    schemaVersion: CFB_SCHEMA_VERSION,
    encrypted: true,
    kdf: 'PBKDF2-SHA256',
    iterations: CFB_PBKDF2_ITERATIONS,
    cipher: 'AES-GCM-256',
    exportedAt: payload.exportedAt,
    salt: arrayBufferToBase64(salt),
    iv: arrayBufferToBase64(iv),
    ciphertext: arrayBufferToBase64(cipherBuffer)
  };
}

export async function exportEncryptedCfbBackup(passphrase) {
  const envelope = await createEncryptedCfbBackup(passphrase);
  const jsonString = JSON.stringify(envelope, null, 2);
  const filename = `cfbackup-${getLocalBackupDateTag()}.cfb`;
  const blob = new Blob([jsonString], { type: 'application/octet-stream' });

  if (typeof File !== 'undefined' && typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && typeof navigator.share === 'function') {
    const file = new File([blob], filename, { type: 'application/octet-stream' });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'CertiFly Encrypted Backup' });
        return { filename, shared: true };
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return { filename, shared: false, cancelled: true };
        }
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { filename, shared: false };
}

export function validateCfbEnvelopeSchema(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Corrupted backup format.');
  }
  if (data.app !== 'CertiFly' || data.format !== 'cfb') {
    throw new Error('This file is not a CertiFly (.cfb) backup.');
  }
  if (typeof data.schemaVersion !== 'number' || data.schemaVersion < 1 || data.schemaVersion > CFB_SCHEMA_VERSION) {
    throw new Error('Backup version is unsupported. Please update CertiFly.');
  }

  if (data.encrypted === true) {
    const validCrypto =
      typeof data.salt === 'string' && data.salt.length > 0 &&
      typeof data.iv === 'string' && data.iv.length > 0 &&
      typeof data.ciphertext === 'string' && data.ciphertext.length > 0;
    if (!validCrypto) {
      throw new Error('Encrypted backup is missing required security fields.');
    }
  } else if (!data.payload || typeof data.payload !== 'object') {
    throw new Error('Backup payload is missing.');
  }

  return data;
}

export async function readAndValidateCfbFile(file) {
  if (!file) {
    throw new Error('No backup file selected.');
  }
  if (file.size === 0 || file.size > CFB_MAX_FILE_BYTES) {
    throw new Error('Invalid backup file size.');
  }

  let rawText;
  try {
    rawText = await file.text();
  } catch (e) {
    throw new Error('Unable to read the selected file.');
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (e) {
    throw new Error('This file is not a valid CertiFly (.cfb) backup.');
  }

  return validateCfbEnvelopeSchema(parsed);
}

export function validateDecryptedBackupPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Decrypted backup data is invalid.');
  }
  if (payload.app && payload.app !== 'CertiFly') {
    throw new Error('Backup payload does not belong to CertiFly.');
  }

  const sanitizedLs = {};
  if (payload.localStorage && typeof payload.localStorage === 'object' && !Array.isArray(payload.localStorage)) {
    for (const key of Object.keys(payload.localStorage)) {
      if (ALLOWED_BACKUP_LS_KEY_SET.has(key) && typeof payload.localStorage[key] === 'string') {
        sanitizedLs[key] = payload.localStorage[key];
      }
    }
  }

  if (sanitizedLs.scan_history !== undefined) {
    let parsedHistory;
    try {
      parsedHistory = JSON.parse(sanitizedLs.scan_history);
    } catch (e) {
      throw new Error('Scan history in backup is malformed.');
    }
    if (!Array.isArray(parsedHistory)) {
      throw new Error('Scan history in backup is malformed.');
    }
  }

  const idb = (payload.indexedDB && typeof payload.indexedDB === 'object') ? payload.indexedDB : {};
  return {
    app: 'CertiFly',
    schemaVersion: payload.schemaVersion || 1,
    exportedAt: payload.exportedAt || null,
    localStorage: sanitizedLs,
    indexedDB: {
      attestationPdfBase64: typeof idb.attestationPdfBase64 === 'string' ? idb.attestationPdfBase64 : null,
      qualificationSlipPdfBase64: typeof idb.qualificationSlipPdfBase64 === 'string' ? idb.qualificationSlipPdfBase64 : null
    }
  };
}

export async function decryptCfbEnvelope(envelope, passphrase) {
  validateCfbEnvelopeSchema(envelope);

  if (envelope.encrypted !== true) {
    return validateDecryptedBackupPayload(envelope.payload);
  }

  if (!passphrase || typeof passphrase !== 'string') {
    throw new Error('Passphrase is required to decrypt this backup.');
  }

  const saltBytes = new Uint8Array(base64ToArrayBuffer(envelope.salt));
  const ivBytes = new Uint8Array(base64ToArrayBuffer(envelope.iv));
  const cipherBuffer = base64ToArrayBuffer(envelope.ciphertext);
  const iterations = typeof envelope.iterations === 'number' && envelope.iterations >= 10000
    ? envelope.iterations
    : CFB_PBKDF2_ITERATIONS;

  const aesKey = await deriveCfbAesKey(passphrase, saltBytes, iterations, ['decrypt']);

  let plainBuffer;
  try {
    plainBuffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: ivBytes },
      aesKey,
      cipherBuffer
    );
  } catch (err) {
    throw new Error('Incorrect passphrase or corrupted backup file.');
  }

  let parsedPayload;
  try {
    const jsonText = new TextDecoder().decode(plainBuffer);
    parsedPayload = JSON.parse(jsonText);
  } catch (err) {
    throw new Error('Decrypted backup payload is corrupted.');
  }

  return validateDecryptedBackupPayload(parsedPayload);
}

export function summarizeBackupPayload(payload) {
  const ls = payload.localStorage || {};
  let historyCount = 0;
  if (ls.scan_history) {
    try {
      const arr = JSON.parse(ls.scan_history);
      if (Array.isArray(arr)) historyCount = arr.length;
    } catch (e) {}
  }
  let hasProfile = false;
  if (ls.certifly_profile_data) {
    try {
      const p = JSON.parse(ls.certifly_profile_data);
      hasProfile = Boolean(p && (p.url || p.passportNo || p.attestationFileName));
    } catch (e) {}
  }
  const hasAttestationPdf = Boolean(payload.indexedDB && payload.indexedDB.attestationPdfBase64);
  const hasQsPdf = Boolean(payload.indexedDB && payload.indexedDB.qualificationSlipPdfBase64);
  return {
    exportedAt: payload.exportedAt,
    historyCount,
    hasProfile,
    hasAttestationPdf,
    hasQsPdf,
    lsKeyCount: Object.keys(ls).length
  };
}

export async function applyFullBackupPayload(payload) {
  const validated = validateDecryptedBackupPayload(payload);

  for (const key of ALLOWED_BACKUP_LS_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch (e) {}
  }

  for (const [key, value] of Object.entries(validated.localStorage)) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.error(`Failed restoring key ${key}:`, e);
    }
  }

  try {
    const rawHist = localStorage.getItem('scan_history');
    const parsedHist = rawHist ? JSON.parse(rawHist) : [];
    scanHistory = Array.isArray(parsedHist) ? parsedHist : [];
  } catch (e) {
    scanHistory = [];
  }
  enforceHistoryLimit();

  if (validated.indexedDB.attestationPdfBase64) {
    const attBlob = base64ToPdfBlob(validated.indexedDB.attestationPdfBase64);
    if (attBlob) await setAttestationPdf(attBlob);
  } else {
    await removeAttestationPdf();
  }

  if (validated.indexedDB.qualificationSlipPdfBase64) {
    const qsBlob = base64ToPdfBlob(validated.indexedDB.qualificationSlipPdfBase64);
    if (qsBlob) await setQualificationSlipPdf(qsBlob);
  } else {
    await removeQualificationSlipPdf();
  }

  requestPersistentStorage();
  return summarizeBackupPayload(validated);
}
