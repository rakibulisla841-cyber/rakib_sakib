import { toBanglaDigits } from '../utils/formatters';

export interface PrayerCity {
  id: string;
  label: string;
  lat: number;
  lon: number;
}

export const BANGLADESH_PRAYER_CITIES: PrayerCity[] = [
  { id: 'paikgachha', label: 'পাইকগাছা, খুলনা', lat: 22.5892, lon: 89.3364 },
  { id: 'khulna', label: 'খুলনা সদর', lat: 22.8456, lon: 89.5403 },
  { id: 'satkhira', label: 'সাতক্ষীরা', lat: 22.7185, lon: 89.0705 },
  { id: 'jashore', label: 'যশোর', lat: 23.1634, lon: 89.2182 },
  { id: 'dhaka', label: 'ঢাকা', lat: 23.8103, lon: 90.4125 },
  { id: 'chattogram', label: 'চট্টগ্রাম', lat: 22.3569, lon: 91.7832 },
  { id: 'rajshahi', label: 'রাজশাহী', lat: 24.3745, lon: 88.6042 },
  { id: 'sylhet', label: 'সিলেট', lat: 24.8949, lon: 91.8687 },
  { id: 'barishal', label: 'বরিশাল', lat: 22.701, lon: 90.3535 },
  { id: 'rangpur', label: 'রংপুর', lat: 25.7439, lon: 89.2752 },
  { id: 'mymensingh', label: 'ময়মনসিংহ', lat: 24.7471, lon: 90.4203 },
];

export type PrayerSchool = 1 | 0; // 1 = Hanafi (Bangladesh standard), 0 = Shafi

export interface PrayerTimingsData {
  locationLabel: string;
  school: PrayerSchool;
  dateKey: string;
  gregorianLabel: string;
  hijriLabel: string;
  timings: {
    Imsak: string;
    Fajr: string;
    Sunrise: string;
    Dhuhr: string;
    Asr: string;
    Maghrib: string;
    Isha: string;
    Midnight: string;
  };
  fetchedAt: number;
}

const HIJRI_MONTHS_BN: Record<string, string> = {
  Muḥarram: 'মহররম',
  Muharram: 'মহররম',
  Ṣafar: 'সফর',
  Safar: 'সফর',
  'Rabīʿ al-awwal': 'রবিউল আউয়াল',
  'Rabi al-awwal': 'রবিউল আউয়াল',
  'Rabīʿ al-thānī': 'রবিউস সানি',
  'Rabi al-thani': 'রবিউস সানি',
  'Jumādá al-ūlá': 'জমাদিউল আউয়াল',
  'Jumada al-ula': 'জমাদিউল আউয়াল',
  'Jumādá al-ākhirah': 'জমাদিউস সানি',
  'Jumada al-akhirah': 'জমাদিউস সানি',
  Rajab: 'রজব',
  'Shaʿbān': 'শাবান',
  Shaban: 'শাবান',
  Ramaḍān: 'রমজান',
  Ramadan: 'রমজান',
  Shawwāl: 'শাওয়াল',
  Shawwal: 'শাওয়াল',
  'Dhū al-Qaʿdah': 'জিলকদ',
  'Dhu al-Qadah': 'জিলকদ',
  'Dhū al-Ḥijjah': 'জিলহজ',
  'Dhu al-Hijjah': 'জিলহজ',
};

const GREG_MONTHS_BN = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const WEEKDAYS_BN = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

function stripTimezone(raw: string): string {
  return String(raw || '00:00').split(' ')[0].trim();
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatGregorianBn(date = new Date()): string {
  return `${WEEKDAYS_BN[date.getDay()]}, ${toBanglaDigits(date.getDate())} ${GREG_MONTHS_BN[date.getMonth()]} ${toBanglaDigits(date.getFullYear())}`;
}

export function formatTimeBn(hhmm: string): string {
  const clean = stripTimezone(hhmm);
  const [hStr, mStr] = clean.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return toBanglaDigits(clean);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const period =
    h < 4
      ? 'রাত'
      : h < 6
      ? 'ভোর'
      : h < 12
      ? 'সকাল'
      : h < 15
      ? 'দুপুর'
      : h < 18
      ? 'বিকাল'
      : h < 20
      ? 'সন্ধ্যা'
      : 'রাত';
  const mm = String(m).padStart(2, '0');
  return `${period} ${toBanglaDigits(h12)}:${toBanglaDigits(mm)}`;
}

export function formatShort12hBn(hhmm: string): string {
  const clean = stripTimezone(hhmm);
  const [hStr, mStr] = clean.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return toBanglaDigits(clean);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const mm = String(m).padStart(2, '0');
  return `${toBanglaDigits(h12)}:${toBanglaDigits(mm)}`;
}

export type WaqtKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export const WAQT_LABELS_BN: Record<WaqtKey, string> = {
  Fajr: 'ফজর',
  Dhuhr: 'যোহর',
  Asr: 'আসর',
  Maghrib: 'মাগরিব',
  Isha: 'ইশা',
};

export interface NextPrayerInfo {
  key: WaqtKey;
  label: string;
  timeRaw: string;
  timeBn: string;
  remainingText: string;
  remainingSeconds: number;
}

function toSecondsOfDay(hhmm: string): number {
  const clean = stripTimezone(hhmm);
  const [hStr, mStr] = clean.split(':');
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  return h * 3600 + m * 60;
}

export function getNextPrayer(data: PrayerTimingsData, now = new Date()): NextPrayerInfo {
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const order: WaqtKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

  for (const key of order) {
    const raw = data.timings[key];
    const targetSec = toSecondsOfDay(raw);
    if (targetSec > nowSec) {
      const diff = targetSec - nowSec;
      return {
        key,
        label: WAQT_LABELS_BN[key],
        timeRaw: raw,
        timeBn: formatTimeBn(raw),
        remainingSeconds: diff,
        remainingText: formatCountdownBn(diff),
      };
    }
  }

  // After Isha -> next is Fajr tomorrow
  const fajrRaw = data.timings.Fajr;
  const diff = 24 * 3600 - nowSec + toSecondsOfDay(fajrRaw);
  return {
    key: 'Fajr',
    label: 'ফজর (আগামীকাল)',
    timeRaw: fajrRaw,
    timeBn: formatTimeBn(fajrRaw),
    remainingSeconds: diff,
    remainingText: formatCountdownBn(diff),
  };
}

function formatCountdownBn(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${toBanglaDigits(String(hrs).padStart(2, '0'))}:${toBanglaDigits(
    String(mins).padStart(2, '0')
  )}:${toBanglaDigits(String(secs).padStart(2, '0'))}`;
}

export function readCachedPrayerTimes(cacheKey: string): PrayerTimingsData | null {
  try {
    const raw = localStorage.getItem(cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PrayerTimingsData;
    if (parsed && parsed.dateKey === getTodayKey() && parsed.timings?.Fajr) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function getPrayerCacheKey(lat: number, lon: number, school: PrayerSchool): string {
  return `al_ittihad_prayer_${lat.toFixed(2)}_${lon.toFixed(2)}_${school}_${getTodayKey()}`;
}

export async function fetchOnlinePrayerTimes(params: {
  lat: number;
  lon: number;
  locationLabel: string;
  school: PrayerSchool;
  forceRefresh?: boolean;
}): Promise<PrayerTimingsData> {
  const cacheKey = getPrayerCacheKey(params.lat, params.lon, params.school);
  if (!params.forceRefresh) {
    const cached = readCachedPrayerTimes(cacheKey);
    if (cached && Date.now() - cached.fetchedAt < 3 * 60 * 60 * 1000) {
      return { ...cached, locationLabel: params.locationLabel };
    }
  }

  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();

  const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${encodeURIComponent(
    params.lat
  )}&longitude=${encodeURIComponent(params.lon)}&method=1&school=${params.school}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('অনলাইন থেকে নামাজের সময়সূচী আনা যায়নি।');
  }
  const json = await res.json();
  const timings = json?.data?.timings;
  const hijri = json?.data?.date?.hijri;

  if (!timings?.Fajr) {
    throw new Error('সঠিক সময়সূচী পাওয়া যায়নি।');
  }

  const monthEn = String(hijri?.month?.en || '');
  const monthBn = HIJRI_MONTHS_BN[monthEn] || monthEn;
  const hijriLabel = hijri?.day
    ? `${toBanglaDigits(hijri.day)} ${monthBn} ${toBanglaDigits(hijri.year)} হিজরি`
    : '';

  const payload: PrayerTimingsData = {
    locationLabel: params.locationLabel,
    school: params.school,
    dateKey: getTodayKey(),
    gregorianLabel: formatGregorianBn(now),
    hijriLabel,
    timings: {
      Imsak: stripTimezone(timings.Imsak),
      Fajr: stripTimezone(timings.Fajr),
      Sunrise: stripTimezone(timings.Sunrise),
      Dhuhr: stripTimezone(timings.Dhuhr),
      Asr: stripTimezone(timings.Asr),
      Maghrib: stripTimezone(timings.Maghrib),
      Isha: stripTimezone(timings.Isha),
      Midnight: stripTimezone(timings.Midnight),
    },
    fetchedAt: Date.now(),
  };

  try {
    localStorage.setItem(cacheKey, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }

  return payload;
}
