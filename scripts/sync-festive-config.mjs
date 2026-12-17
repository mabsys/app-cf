// ./scripts/sync-festive-config.mjs (1512_R106) - Automated Malaysian Holiday Sync for CertiFly
// Fetches JPM BKPP / JAKIM gazette holiday data (Primary: Malaysia Calendar API, Fallback: Malaysia Holiday API)
// and updates ./assets/festive-config.json with Tier 1-3 padding windows and overlap normalization.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const CONFIG_PATH = resolve(process.cwd(), 'assets/festive-config.json');

const PRIMARY_BASE = 'https://mycal-api.huijun00100101.workers.dev/v1';
const FALLBACK_BASE = 'https://malaysia-holiday.dydxsoft.my/api/v1';

const PRIMARY_SNAPSHOT_URL = (year) => `${PRIMARY_BASE}/data/holidays/${year}`;
const PRIMARY_QUERY_URL = (year) => `${PRIMARY_BASE}/holidays?year=${year}`;
const FALLBACK_URL = (year) => `${FALLBACK_BASE}/holidays?year=${year}`;

const TIER_PADDING = {
  1: { before: 7, after: 3 },
  2: { before: 3, after: 1 },
  3: { before: 0, after: 1 }
};

const HOLIDAY_PRESETS = [
  {
    key: 'hari_raya_aidilfitri',
    name: 'Hari Raya Aidilfitri',
    tier: 1,
    themeColor: '#10b981',
    badgeText: 'Selamat Hari Raya Aidilfitri!',
    icon: 'crescent-star',
    stickerUrl: './assets/festive/raya.png',
    doodle: { mode: 'backdrop-right' },
    match: (t) => t.includes('hari raya aidilfitri') || t.includes('eid al-fitr') || t.includes('hari raya puasa')
  },
  {
    key: 'hari_raya_aidiladha',
    name: 'Hari Raya Aidiladha',
    tier: 1,
    themeColor: '#10b981',
    badgeText: 'Selamat Hari Raya Aidiladha!',
    icon: 'crescent-star',
    stickerUrl: './assets/festive/aidiladha.png',
    doodle: { mode: 'backdrop-right' },
    match: (t) => t.includes('aidiladha') || t.includes('hari raya haji') || t.includes('hari raya qurban') || t.includes('eid al-adha')
  },
  {
    key: 'cny',
    name: 'Chinese New Year',
    tier: 1,
    themeColor: '#ef4444',
    badgeText: 'Gong Xi Fa Cai!',
    icon: 'lantern',
    stickerUrl: './assets/festive/cny.png',
    doodle: { mode: 'backdrop-right' },
    match: (t) => t.includes('chinese new year') || t.includes('tahun baru cina')
  },
  {
    key: 'deepavali',
    name: 'Deepavali',
    tier: 1,
    themeColor: '#f59e0b',
    badgeText: 'Happy Deepavali!',
    icon: 'crescent-star',
    stickerUrl: './assets/festive/deepavali.png',
    doodle: { mode: 'backdrop-right' },
    match: (t) => t.includes('deepavali') || t.includes('diwali')
  },
  {
    key: 'christmas',
    name: 'Christmas Day',
    tier: 1,
    themeColor: '#38bdf8',
    badgeText: 'Merry Christmas!',
    icon: 'snow-sparkle',
    stickerUrl: './assets/festive/xmas.png',
    doodle: { mode: 'backdrop-right' },
    match: (t) => (t.includes('christmas') || t.includes('hari krismas') || t.includes('hari natal')) && !t.includes('eve')
  },
  {
    key: 'merdeka',
    name: 'National Day (Merdeka)',
    tier: 2,
    themeColor: '#3b82f6',
    badgeText: 'Selamat Hari Merdeka!',
    icon: 'flag-star',
    stickerUrl: './assets/festive/merdeka.png',
    doodle: { mode: 'backdrop-right' },
    match: (t) =>
      (t.includes('hari kebangsaan') || t.includes('national day') || /\bmerdeka\b/.test(t)) &&
      !t.includes('sarawak') &&
      !t.includes('pengisytiharan')
  },
  {
    key: 'hari_malaysia',
    name: 'Hari Malaysia',
    tier: 2,
    themeColor: '#f59e0b',
    badgeText: 'Selamat Hari Malaysia!',
    icon: 'flag-star',
    stickerUrl: './assets/festive/malaysia.png',
    doodle: { mode: 'backdrop-right' },
    match: (t) => t.includes('hari malaysia') || t.includes('malaysia day')
  },
  {
    key: 'kaamatan',
    name: 'Pesta Kaamatan',
    tier: 2,
    themeColor: '#10b981',
    badgeText: 'Kotobian Tadau Tagazo Do Kaamatan!',
    icon: 'flag-star',
    stickerUrl: './assets/festive/kaamatan.png',
    doodle: { mode: 'backdrop-right' },
    match: (t) => t.includes('kaamatan') || t.includes('harvest festival')
  },
  {
    key: 'gawai',
    name: 'Hari Gawai',
    tier: 2,
    themeColor: '#f59e0b',
    badgeText: 'Selamat Hari Gawai!',
    icon: 'flag-star',
    stickerUrl: './assets/festive/gawai.png',
    doodle: { mode: 'backdrop-right' },
    match: (t) => t.includes('gawai')
  },
  {
    key: 'awal_ramadan',
    name: 'Awal Ramadan',
    tier: 3,
    themeColor: '#10b981',
    badgeText: 'Salam Ramadan Al-Mubarak!',
    icon: 'crescent-star',
    stickerUrl: './assets/festive/ramadan.png',
    doodle: { mode: 'backdrop-right' },
    match: (t) => t.includes('awal ramadan') || t.includes('awal ramadhan') || t.includes('first day of ramadan')
  },
  {
    key: 'thaipusam',
    name: 'Thaipusam',
    tier: 3,
    themeColor: '#f59e0b',
    badgeText: 'Happy Thaipusam!',
    icon: 'crescent-star',
    stickerUrl: './assets/festive/thaipusam.png',
    doodle: { mode: 'backdrop-right' },
    match: (t) => t.includes('thaipusam')
  },
  {
    key: 'wesak',
    name: 'Wesak Day',
    tier: 3,
    themeColor: '#f59e0b',
    badgeText: 'Happy Wesak Day!',
    icon: 'lantern',
    stickerUrl: './assets/festive/wesak.png',
    doodle: { mode: 'backdrop-right' },
    match: (t) => t.includes('wesak') || t.includes('vesak')
  },
  {
    key: 'new_year',
    name: "New Year's Day",
    tier: 3,
    themeColor: '#38bdf8',
    badgeText: 'Happy New Year!',
    icon: 'snow-sparkle',
    stickerUrl: './assets/festive/newyear.png',
    doodle: { mode: 'backdrop-right' },
    match: (t) =>
      (t.includes("new year's day") || t.includes('tahun baru')) &&
      !t.includes('chinese') && !t.includes('cina') &&
      !t.includes('maal hijrah') && !t.includes('awal muharram') && !t.includes('eve')
  }
];

function buildStaticEvents(year) {
  return [{
    key: 'pilots_day',
    name: "World Pilots' Day",
    tier: 3,
    officialDates: [`${year}-04-26`],
    themeColor: '#f59e0b',
    badgeText: "Happy World Pilots' Day!",
    icon: 'pilots-wings',
    stickerUrl: './assets/festive/pilots.png',
    doodle: { mode: 'backdrop-right' }
  }];
}

function getMalaysiaTodayStr() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kuala_Lumpur',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

function addDaysISO(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function diffDaysISO(dateA, dateB) {
  const [y1, m1, d1] = dateA.split('-').map(Number);
  const [y2, m2, d2] = dateB.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

async function fetchJsonWithTimeout(url, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function normalizePrimaryRecords(payload) {
  const list = Array.isArray(payload) ? payload : (Array.isArray(payload?.data) ? payload.data : (Array.isArray(payload?.holidays) ? payload.holidays : []));
  return list.map((item) => {
    const date = String(item.date || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const ms = typeof item.name === 'object' ? item.name.ms || '' : String(item.name || '');
    const en = typeof item.name === 'object' ? item.name.en || '' : '';
    const idText = String(item.id || '').replace(/[-_]/g, ' ');
    return { date, searchText: `${ms} ${en} ${idText}`.toLowerCase() };
  }).filter(Boolean);
}

function normalizeFallbackRecords(payload) {
  const list = Array.isArray(payload) ? payload : (Array.isArray(payload?.data) ? payload.data : []);
  return list.map((item) => {
    const date = String(item.date || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    return { date, searchText: String(item.name || '').toLowerCase() };
  }).filter(Boolean);
}

async function fetchHolidaysForYear(year) {
  for (const url of [PRIMARY_SNAPSHOT_URL(year), PRIMARY_QUERY_URL(year)]) {
    try {
      const normalized = normalizePrimaryRecords(await fetchJsonWithTimeout(url));
      if (normalized.length > 0) {
        console.log(`[Primary API] Loaded ${normalized.length} holidays for ${year} from ${url}`);
        return normalized;
      }
    } catch (err) {
      console.warn(`[Primary API] Failed for ${year} (${url}): ${err.message}`);
    }
  }
  try {
    const normalized = normalizeFallbackRecords(await fetchJsonWithTimeout(FALLBACK_URL(year)));
    if (normalized.length > 0) {
      console.log(`[Fallback API] Loaded ${normalized.length} holidays for ${year}`);
      return normalized;
    }
  } catch (err) {
    console.warn(`[Fallback API] Failed for ${year}: ${err.message}`);
  }
  throw new Error(`Both primary and fallback holiday APIs failed for year ${year}.`);
}

function buildEventsForYear(year, records) {
  const groupedDates = new Map();
  for (const rec of records) {
    if (rec.searchText.includes('replacement') || rec.searchText.includes('cuti ganti')) continue;
    for (const preset of HOLIDAY_PRESETS) {
      if (preset.match(rec.searchText)) {
        if (!groupedDates.has(preset.key)) groupedDates.set(preset.key, new Set());
        groupedDates.get(preset.key).add(rec.date);
        break;
      }
    }
  }

  const events = [];
  for (const preset of HOLIDAY_PRESETS) {
    const dateSet = groupedDates.get(preset.key);
    if (!dateSet || dateSet.size === 0) continue;

    const sortedDates = Array.from(dateSet).sort();
    const spans = [];
    for (const d of sortedDates) {
      const last = spans[spans.length - 1];
      if (last && diffDaysISO(last.officialEndDate, d) <= 1) last.officialEndDate = d;
      else spans.push({ officialStartDate: d, officialEndDate: d });
    }

    const pad = TIER_PADDING[preset.tier];
    spans.forEach((span, idx) => {
      events.push({
        id: `${preset.key}_${year}${spans.length > 1 ? `_${idx + 1}` : ''}`,
        name: preset.name,
        tier: preset.tier,
        officialStartDate: span.officialStartDate,
        officialEndDate: span.officialEndDate,
        startDate: addDaysISO(span.officialStartDate, -pad.before),
        endDate: addDaysISO(span.officialEndDate, pad.after),
        themeColor: preset.themeColor,
        badgeText: preset.badgeText,
        icon: preset.icon,
        stickerUrl: preset.stickerUrl,
        doodle: preset.doodle
      });
    });
  }

  for (const staticEvt of buildStaticEvents(year)) {
    const sorted = [...staticEvt.officialDates].sort();
    const pad = TIER_PADDING[staticEvt.tier];
    events.push({
      id: `${staticEvt.key}_${year}`,
      name: staticEvt.name,
      tier: staticEvt.tier,
      officialStartDate: sorted[0],
      officialEndDate: sorted[sorted.length - 1],
      startDate: addDaysISO(sorted[0], -pad.before),
      endDate: addDaysISO(sorted[sorted.length - 1], pad.after),
      themeColor: staticEvt.themeColor,
      badgeText: staticEvt.badgeText,
      icon: staticEvt.icon,
      stickerUrl: staticEvt.stickerUrl,
      doodle: staticEvt.doodle
    });
  }
  return events;
}

function normalizeEventWindows(events) {
  const sorted = events
    .map((e) => ({ ...e }))
    .sort((a, b) =>
      a.officialStartDate !== b.officialStartDate
        ? a.officialStartDate.localeCompare(b.officialStartDate)
        : a.tier - b.tier
    );

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];

    if (prev.endDate < curr.startDate) continue;

    if (curr.officialStartDate > prev.officialEndDate) {
      const maxPrevEnd = addDaysISO(curr.officialStartDate, -1);
      const minCurrStart = addDaysISO(prev.officialEndDate, 1);

      if (prev.endDate > maxPrevEnd) prev.endDate = maxPrevEnd;
      if (curr.startDate < minCurrStart) curr.startDate = minCurrStart;

      if (prev.endDate >= curr.startDate) {
        const gapDays = diffDaysISO(prev.officialEndDate, curr.officialStartDate) - 1;
        const splitPrevEnd = addDaysISO(prev.officialEndDate, Math.floor(gapDays / 2));
        if (prev.endDate > splitPrevEnd) prev.endDate = splitPrevEnd;
        const nextCurrStart = addDaysISO(prev.endDate, 1);
        if (curr.startDate < nextCurrStart) curr.startDate = nextCurrStart;
      }
    } else {
      if (prev.endDate > prev.officialEndDate) prev.endDate = prev.officialEndDate;
      if (curr.startDate < curr.officialStartDate) curr.startDate = curr.officialStartDate;
    }
  }

  return sorted;
}

function bumpVersion(prevVersion, currentYear) {
  const prefix = `${currentYear}.`;
  if (typeof prevVersion === 'string' && prevVersion.startsWith(prefix)) {
    const minor = parseInt(prevVersion.slice(prefix.length), 10);
    return `${currentYear}.${Number.isNaN(minor) ? 1 : minor + 1}`;
  }
  return `${currentYear}.1`;
}

async function main() {
  const todayMYT = getMalaysiaTodayStr();
  const [currentYearStr, currentMonthStr] = todayMYT.split('-');
  const currentYear = parseInt(currentYearStr, 10);
  const currentMonth = parseInt(currentMonthStr, 10);

  const yearsToFetch = currentMonth >= 11 ? [currentYear, currentYear + 1] : [currentYear];
  const allEvents = [];
  for (const yr of yearsToFetch) {
    try {
      allEvents.push(...buildEventsForYear(yr, await fetchHolidaysForYear(yr)));
    } catch (err) {
      if (yr === currentYear) throw err;
      console.warn(`[Sync] Skipping future year ${yr}: ${err.message}`);
    }
  }

  const normalizedEvents = normalizeEventWindows(allEvents);

  let existingConfig = {
    version: `${currentYear}.0`,
    updatedAt: todayMYT,
    remoteConfigUrl: './assets/festive-config.json',
    events: []
  };
  try {
    existingConfig = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  } catch {
    console.log('[Sync] No existing festive-config.json found; creating a new one.');
  }

  if (JSON.stringify(existingConfig.events || []) === JSON.stringify(normalizedEvents)) {
    console.log('[Sync] festive-config.json is already up to date.');
    return;
  }

  const nextConfig = {
    version: bumpVersion(existingConfig.version, currentYear),
    updatedAt: todayMYT,
    remoteConfigUrl: existingConfig.remoteConfigUrl || './assets/festive-config.json',
    events: normalizedEvents
  };

  await mkdir(dirname(CONFIG_PATH), { recursive: true });
  await writeFile(CONFIG_PATH, JSON.stringify(nextConfig, null, 2) + '\n', 'utf8');
  console.log(`[Sync] Updated festive-config.json to v${nextConfig.version} (${normalizedEvents.length} events).`);
}

main().catch((err) => {
  console.error('[Sync] Fatal error:', err);
  process.exitCode = 1;
});
