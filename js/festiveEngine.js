// ./js/festiveEngine.js (0812_R123) - CertiFly Hybrid Festive & Seasonal Overlay Engine
// Developed by: Capt. Mohd Sallehuddin Zaidy
// CertiFly PWA - Flight Crew Compliance & Validity Calculator Suite

export const DEFAULT_FESTIVE_CONFIG = {
  version: "2026.3",
  updatedAt: "2026-11-12",
  remoteConfigUrl: "./assets/festive-config.json",
  remoteAssetBaseUrl: "./assets/festive/",
  events: [
    {
      id: "pilots_day",
      name: "World Pilots' Day",
      tier: 3,
      officialStartDate: "2026-04-26",
      officialEndDate: "2026-04-26",
      startDate: "2026-04-26",
      endDate: "2026-04-27",
      themeColor: "#f59e0b",
      badgeText: "Happy World Pilots' Day!",
      icon: "pilots-wings",
      stickerUrl: "./assets/festive/pilots.png"
    },
    {
      id: "merdeka_day",
      name: "National Day (Merdeka)",
      tier: 2,
      officialStartDate: "2026-08-31",
      officialEndDate: "2026-08-31",
      startDate: "2026-08-28",
      endDate: "2026-09-01",
      themeColor: "#3b82f6",
      badgeText: "Selamat Hari Merdeka!",
      icon: "flag-star",
      stickerUrl: "./assets/festive/merdeka.png"
    },
    {
      id: "hari_malaysia",
      name: "Hari Malaysia",
      tier: 2,
      officialStartDate: "2026-09-16",
      officialEndDate: "2026-09-16",
      startDate: "2026-09-13",
      endDate: "2026-09-17",
      themeColor: "#f59e0b",
      badgeText: "Selamat Hari Malaysia!",
      icon: "flag-star",
      stickerUrl: "./assets/festive/malaysia.png"
    },
    {
      id: "christmas_2026",
      name: "Christmas Day",
      tier: 1,
      officialStartDate: "2026-12-25",
      officialEndDate: "2026-12-25",
      startDate: "2026-12-18",
      endDate: "2026-12-28",
      themeColor: "#38bdf8",
      badgeText: "Merry Christmas!",
      icon: "snow-sparkle",
      stickerUrl: "./assets/festive/xmas.png"
    }
  ]
};

const STORAGE_KEY_ENABLED = 'certifly_festive_enabled';
const STORAGE_KEY_CONFIG = 'certifly_festive_config';
let cardObserver = null;
let isHeroCardFlipped = false;

export function isFestiveEnabled() {
  const val = localStorage.getItem(STORAGE_KEY_ENABLED);
  return val === null ? true : val === 'true';
}

export function setFestiveEnabled(enabled) {
  localStorage.setItem(STORAGE_KEY_ENABLED, enabled ? 'true' : 'false');
  updateFestivePills();
  if (enabled) {
    mountFestiveOverlay();
  } else {
    unmountFestiveOverlay();
  }
}

export function getFestiveConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.events)) return parsed;
    }
  } catch (err) {
    console.warn('festiveEngine: Failed parsing stored festive config:', err);
  }
  return DEFAULT_FESTIVE_CONFIG;
}

export async function syncFestiveConfigRemote() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return getFestiveConfig();
  }

  const currentConfig = getFestiveConfig();
  const url = currentConfig.remoteConfigUrl || DEFAULT_FESTIVE_CONFIG.remoteConfigUrl;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(url, {
      cache: 'no-cache',
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const remoteData = await res.json();
      if (remoteData && Array.isArray(remoteData.events)) {
        localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(remoteData));
        if (isFestiveEnabled()) {
          mountFestiveOverlay();
        }
        return remoteData;
      }
    }
  } catch (err) {
    console.warn('festiveEngine: Remote sync skipped or failed:', err.message || err);
  }

  return getFestiveConfig();
}

/**
 * Returns current date in Malaysia Time (Asia/Kuala_Lumpur, UTC+8) as YYYY-MM-DD.
 * Prevents UTC offset shifts when using toISOString().
 */
function getMalaysiaDateStr(overrideDateStr = null) {
  if (overrideDateStr && /^\d{4}-\d{2}-\d{2}$/.test(String(overrideDateStr).trim())) {
    return String(overrideDateStr).trim();
  }

  const target = overrideDateStr ? new Date(overrideDateStr) : new Date();
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kuala_Lumpur',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(target);
  } catch (err) {
    const year = target.getFullYear();
    const month = String(target.getMonth() + 1).padStart(2, '0');
    const day = String(target.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}

function addDaysISO(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function diffDaysISO(dateA, dateB) {
  const [y1, m1, d1] = dateA.split('-').map(Number);
  const [y2, m2, d2] = dateB.split('-').map(Number);
  const ms1 = Date.UTC(y1, m1 - 1, d1);
  const ms2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((ms2 - ms1) / 86400000);
}

/**
 * Shortens padding days on closely-dated events so no event's padding overlaps
 * another event's official date(s), and any remaining padded gap overlap is split fairly.
 */
function normalizeEventWindows(events) {
  const sorted = events
    .filter(e => e && e.startDate && e.endDate)
    .map(e => ({ ...e }))
    .sort((a, b) => {
      const offA = a.officialStartDate || a.startDate;
      const offB = b.officialStartDate || b.startDate;
      if (offA !== offB) return offA.localeCompare(offB);
      const tierA = typeof a.tier === 'number' ? a.tier : 99;
      const tierB = typeof b.tier === 'number' ? b.tier : 99;
      return tierA - tierB;
    });

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    const prevOffEnd = prev.officialEndDate || prev.endDate;
    const currOffStart = curr.officialStartDate || curr.startDate;

    if (prev.endDate < curr.startDate) continue;

    if (currOffStart > prevOffEnd) {
      const maxPrevEnd = addDaysISO(currOffStart, -1);
      const minCurrStart = addDaysISO(prevOffEnd, 1);

      if (prev.endDate > maxPrevEnd) prev.endDate = maxPrevEnd;
      if (curr.startDate < minCurrStart) curr.startDate = minCurrStart;

      if (prev.endDate >= curr.startDate) {
        const gapDays = diffDaysISO(prevOffEnd, currOffStart) - 1;
        const prevPostShare = Math.floor(gapDays / 2);
        const splitPrevEnd = addDaysISO(prevOffEnd, prevPostShare);
        if (prev.endDate > splitPrevEnd) prev.endDate = splitPrevEnd;
        const nextCurrStart = addDaysISO(prev.endDate, 1);
        if (curr.startDate < nextCurrStart) curr.startDate = nextCurrStart;
      }
    } else {
      // Adjacent or identical official dates: trim padding strictly to official spans
      if (prev.endDate > prevOffEnd) prev.endDate = prevOffEnd;
      if (curr.startDate < currOffStart) curr.startDate = currOffStart;
    }
  }

  return sorted;
}

/**
 * Computes distance in days from todayStr to the event's official holiday span.
 * Returns 0 if todayStr falls directly on an official holiday date.
 */
function getDistanceToOfficialHoliday(evt, todayStr) {
  const offStart = evt.officialStartDate || evt.startDate;
  const offEnd = evt.officialEndDate || evt.endDate;
  if (todayStr >= offStart && todayStr <= offEnd) return 0;
  if (todayStr < offStart) return Math.abs(diffDaysISO(todayStr, offStart));
  return Math.abs(diffDaysISO(offEnd, todayStr));
}

export function getActiveFestiveEvent(overrideDateStr = null) {
  const config = getFestiveConfig();
  if (!config || !Array.isArray(config.events)) return null;

  const todayStr = getMalaysiaDateStr(overrideDateStr);
  const normalizedEvents = normalizeEventWindows(config.events);

  const matches = normalizedEvents.filter(evt => {
    return todayStr >= evt.startDate && todayStr <= evt.endDate;
  });

  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];

  // Fallback Overlap Priority Rule (only reached if two events share an exact official date):
  // 1. Currently active official holiday (distance === 0) wins over padded-only window
  // 2. Closer to its official holiday date (smallest distance) wins
  // 3. Higher tier (lower tier number: 1 > 2 > 3) wins as tie-breaker
  matches.sort((a, b) => {
    const distA = getDistanceToOfficialHoliday(a, todayStr);
    const distB = getDistanceToOfficialHoliday(b, todayStr);
    if (distA !== distB) return distA - distB;

    const tierA = typeof a.tier === 'number' ? a.tier : 99;
    const tierB = typeof b.tier === 'number' ? b.tier : 99;
    return tierA - tierB;
  });

  return matches[0];
}

function getFestiveStickerSvg(iconType, color) {
  switch (iconType) {
    case 'pilots-wings':
    case 'aviator-wings':
      return `
        <svg viewBox="0 0 48 48" class="w-full h-full text-amber-500 overflow-visible" fill="none" stroke="currentColor">
          <circle cx="24" cy="24" r="20" fill="#0f172a" fill-opacity="0.9" stroke="${color}" stroke-width="2"/>
          <path d="M 10 24 Q 18 16 24 22 Q 30 16 38 24 Q 24 30 10 24 Z" fill="${color}" fill-opacity="0.3" stroke="${color}" stroke-width="1.5"/>
          <path d="M 24 14 L 24 34" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
    case 'crescent-star':
      return `
        <svg viewBox="0 0 48 48" class="w-full h-full overflow-visible" fill="none">
          <circle cx="24" cy="24" r="20" fill="#0f172a" fill-opacity="0.9" stroke="${color}" stroke-width="2"/>
          <path d="M 26 14 A 10 10 0 1 0 34 30 A 8 8 0 1 1 26 14 Z" fill="${color}"/>
          <circle cx="31" cy="18" r="2" fill="${color}"/>
        </svg>`;
    case 'lantern':
      return `
        <svg viewBox="0 0 48 48" class="w-full h-full overflow-visible" fill="none">
          <circle cx="24" cy="24" r="20" fill="#0f172a" fill-opacity="0.9" stroke="${color}" stroke-width="2"/>
          <ellipse cx="24" cy="24" rx="8" ry="10" fill="${color}" fill-opacity="0.3" stroke="${color}" stroke-width="2"/>
          <path d="M 20 14 H 28 M 20 34 H 28 M 24 10 V 14 M 24 34 V 38" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
    case 'flag-star':
      return `
        <svg viewBox="0 0 48 48" class="w-full h-full overflow-visible" fill="none">
          <circle cx="24" cy="24" r="20" fill="#0f172a" fill-opacity="0.9" stroke="${color}" stroke-width="2"/>
          <path d="M 16 14 V 34 M 16 15 H 34 L 30 20 L 34 25 H 16" fill="${color}" fill-opacity="0.3" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>
        </svg>`;
    case 'snow-sparkle':
    default:
      return `
        <svg viewBox="0 0 48 48" class="w-full h-full overflow-visible" fill="none">
          <circle cx="24" cy="24" r="20" fill="#0f172a" fill-opacity="0.9" stroke="${color}" stroke-width="2"/>
          <path d="M 24 12 L 24 36 M 12 24 L 36 24 M 16 16 L 32 32 M 16 32 L 32 16" stroke="#e0f2fe" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
  }
}

function setupHeroCardObserver(overrideDateStr) {
  if (cardObserver) return;
  const targetContainer = document.getElementById('tab-overview-content') || document.body;

  cardObserver = new MutationObserver(() => {
    const heroCard = document.getElementById('overview-hero-card');
    if (heroCard) {
      if (cardObserver) {
        cardObserver.disconnect();
        cardObserver = null;
      }
      mountFestiveOverlay(overrideDateStr);
    }
  });

  cardObserver.observe(targetContainer, { childList: true, subtree: true });
}

function bindHeroFlipVisibilityListener() {
  const containerEl = document.getElementById('overview-hero-container');
  if (!containerEl || containerEl.dataset.festiveFlipBound === 'true') return;
  containerEl.dataset.festiveFlipBound = 'true';

  containerEl.addEventListener('click', () => {
    isHeroCardFlipped = !isHeroCardFlipped;
    const sticker = document.getElementById('hero-festive-sticker');
    if (!sticker) return;

    if (isHeroCardFlipped) {
      sticker.style.opacity = '0';
      sticker.style.visibility = 'hidden';
      sticker.style.pointerEvents = 'none';
    } else {
      setTimeout(() => {
        const curSticker = document.getElementById('hero-festive-sticker');
        if (curSticker && !isHeroCardFlipped) {
          curSticker.style.visibility = 'visible';
          curSticker.style.opacity = '1';
        }
      }, 150);
    }
  });
}

export function mountFestiveOverlay(overrideDateStr = null) {
  unmountFestiveOverlay();
  if (!isFestiveEnabled()) return;

  const activeEvent = getActiveFestiveEvent(overrideDateStr);
  if (!activeEvent) return;

  const heroCard = document.getElementById('overview-hero-card');
  if (!heroCard) {
    setupHeroCardObserver(overrideDateStr);
    return;
  }

  if (cardObserver) {
    cardObserver.disconnect();
    cardObserver = null;
  }

  const frontFace = heroCard.querySelector('#overview-hero-front') || heroCard.firstElementChild;
  if (!frontFace) return;

  const sticker = document.createElement('div');
  sticker.id = 'hero-festive-sticker';
  sticker.className = 'absolute -top-3.5 -left-3.5 z-30 pointer-events-none select-none overflow-visible transition-opacity duration-200 hover:scale-105';
  sticker.style.backfaceVisibility = 'hidden';
  sticker.style.webkitBackfaceVisibility = 'hidden';
  if (isHeroCardFlipped) {
    sticker.style.opacity = '0';
    sticker.style.visibility = 'hidden';
  } else {
    sticker.style.opacity = '1';
    sticker.style.visibility = 'visible';
  }

  const color = activeEvent.themeColor || '#10b981';
  sticker.innerHTML = `
    <div class="relative w-14 h-14 overflow-visible flex items-center justify-center drop-shadow-lg">
      ${
        activeEvent.stickerUrl
          ? `<img src="${activeEvent.stickerUrl}" alt="${activeEvent.name}" class="w-full h-full object-contain overflow-visible drop-shadow-md pointer-events-none" />`
          : getFestiveStickerSvg(activeEvent.icon, color)
      }
    </div>
  `;

  frontFace.appendChild(sticker);
  bindHeroFlipVisibilityListener();
}

export function unmountFestiveOverlay() {
  if (cardObserver) {
    cardObserver.disconnect();
    cardObserver = null;
  }
  const sticker = document.getElementById('hero-festive-sticker');
  if (sticker) {
    sticker.remove();
  }
}

export function updateFestivePills() {
  const enableBtn = document.getElementById('festive-pill-enable');
  const disableBtn = document.getElementById('festive-pill-disable');
  if (!enableBtn || !disableBtn) return;

  const enabled = isFestiveEnabled();
  const activeClass = "festive-pill-btn py-2 px-2 text-xs font-bold rounded-lg transition-all bg-blue-600 text-white shadow-xs cursor-pointer";
  const inactiveClass = "festive-pill-btn py-2 px-2 text-xs font-bold rounded-lg transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer";

  if (enabled) {
    enableBtn.className = activeClass;
    disableBtn.className = inactiveClass;
  } else {
    enableBtn.className = inactiveClass;
    disableBtn.className = activeClass;
  }
}

export function testFestiveEvent(target) {
  if (!target) {
    unmountFestiveOverlay();
    console.log('[FestiveEngine] Cleared festive overlay.');
    return;
  }

  const config = getFestiveConfig();
  if (config && Array.isArray(config.events)) {
    const found = config.events.find(e => e.id === target || e.id.includes(target));
    if (found && (found.officialStartDate || found.startDate)) {
      const triggerDate = found.officialStartDate || found.startDate;
      console.log('[FestiveEngine] Triggering test event: ' + found.name + ' (' + found.id + ') on date ' + triggerDate);
      mountFestiveOverlay(triggerDate);
      return found;
    }
  }

  console.log('[FestiveEngine] Triggering date override: ' + target);
  mountFestiveOverlay(target);
}

export async function initFestiveEngine() {
  updateFestivePills();
  if (isFestiveEnabled()) {
    await syncFestiveConfigRemote();
    mountFestiveOverlay();
  }
}

if (typeof window !== 'undefined') {
  window.isFestiveEnabled = isFestiveEnabled;
  window.setFestiveEnabled = setFestiveEnabled;
  window.initFestiveEngine = initFestiveEngine;
  window.mountFestiveOverlay = mountFestiveOverlay;
  window.unmountFestiveOverlay = unmountFestiveOverlay;
  window.updateFestivePills = updateFestivePills;
  window.testFestiveEvent = testFestiveEvent;
}
