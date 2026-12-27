import type { HouseGroup, MergeSuggestion, Voter } from '../types/voter';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const EN_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function toBn(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function toEn(input: string | number): string {
  return String(input).replace(/[০-৯]/g, (d) => {
    const idx = BN_DIGITS.indexOf(d);
    return idx >= 0 ? EN_DIGITS[idx] : d;
  });
}

export function parseNumericSerial(serial: string): number {
  const cleaned = toEn(serial).replace(/[^0-9]/g, '');
  return cleaned ? Number(cleaned) : Number.MAX_SAFE_INTEGER;
}

const BN_MONTHS = [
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

export function getTodayBangla(): string {
  const d = new Date();
  return `${toBn(d.getDate())} ${BN_MONTHS[d.getMonth()]} ${toBn(d.getFullYear())}`;
}

export function makeId(prefix = 'v'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export const SAMPLE_VOTER_FOR_PREVIEW: Voter = {
  id: 'preview-sample',
  serial: '১২৪',
  name: 'মোঃ করিম উদ্দিন',
  fatherOrHusband: 'মৃত আব্দুল হক',
  mother: 'মোছাঃ রাবেয়া খাতুন',
  voterNo: '১৯১৪২৮৫৬৩৯১০',
  dob: '১২/০৫/১৯৮২',
  occupation: 'কৃষক',
  address: 'মোল্লা বাড়ি, চাঁনপুর',
  area: 'চাঁনপুর পূর্বপাড়া',
  ward: '৯',
  center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
  gender: 'পুরুষ',
};

export const DEMO_VOTER_LIST: Voter[] = [
  {
    id: 'demo-1',
    serial: '১',
    name: 'মোঃ করিম উদ্দিন',
    fatherOrHusband: 'মৃত আব্দুল হক',
    mother: 'রাবেয়া খাতুন',
    voterNo: '১৯৮২১৯১৫৪০০০১',
    dob: '১২/০৫/১৯৮২',
    occupation: 'কৃষক',
    address: 'মোল্লা বাড়ি, চাঁনপুর',
    area: 'চাঁনপুর পূর্বপাড়া',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'পুরুষ',
  },
  {
    id: 'demo-2',
    serial: '২',
    name: 'মোছাঃ সালমা বেগম',
    fatherOrHusband: 'মোঃ করিম উদ্দিন',
    mother: 'আমেনা বেগম',
    voterNo: '১৯৮৭১৯১৫৪০০০২',
    dob: '০৮/০৩/১৯৮৭',
    occupation: 'গৃহিণী',
    address: 'মোল্লা বাড়ি, চাঁনপুর',
    area: 'চাঁনপুর পূর্বপাড়া',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'নারী',
  },
  {
    id: 'demo-3',
    serial: '৩',
    name: 'মোঃ রফিকুল ইসলাম',
    fatherOrHusband: 'মৃত আব্দুল হক',
    mother: 'রাবেয়া খাতুন',
    voterNo: '১৯৮৫১৯১৫৪০০০৩',
    dob: '১৫/০৭/১৯৮৫',
    occupation: 'ব্যবসায়ী',
    address: 'মোল্যা বাড়ি, চাঁনপুর',
    area: 'চাঁনপুর পূর্বপাড়া',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'পুরুষ',
  },
  {
    id: 'demo-4',
    serial: '৪',
    name: 'নাসরিন আক্তার',
    fatherOrHusband: 'মোঃ রফিকুল ইসলাম',
    mother: 'মরিয়ম বেগম',
    voterNo: '১৯৯০১৯১৫৪০০০৪',
    dob: '২১/১১/১৯৯০',
    occupation: 'গৃহিণী',
    address: 'মোল্যা বাড়ি, চাঁনপুর',
    area: 'চাঁনপুর পূর্বপাড়া',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'নারী',
  },
  {
    id: 'demo-5',
    serial: '৫',
    name: 'মোঃ জসিম উদ্দিন',
    fatherOrHusband: 'আব্দুল জব্বার',
    mother: 'ফাতেমা খাতুন',
    voterNo: '১৯৭৮১৯১৫৪০০০৫',
    dob: '০৪/০১/১৯৭৮',
    occupation: 'শিক্ষক',
    address: 'সরকার বাড়ি, চাঁনপুর',
    area: 'চাঁনপুর পূর্বপাড়া',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'পুরুষ',
  },
  {
    id: 'demo-6',
    serial: '৬',
    name: 'মোছাঃ পারভীন আক্তার',
    fatherOrHusband: 'মোঃ জসিম উদ্দিন',
    mother: 'হালিমা খাতুন',
    voterNo: '১৯৮৪১৯১৫৪০০০৬',
    dob: '১৯/০৯/১৯৮৪',
    occupation: 'গৃহিণী',
    address: 'সরকার বাড়ি, চাঁনপুর',
    area: 'চাঁনপুর পূর্বপাড়া',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'নারী',
  },
  {
    id: 'demo-7',
    serial: '৭',
    name: 'মোঃ তানভীর হোসেন',
    fatherOrHusband: 'মোঃ জসিম উদ্দিন',
    mother: 'মোছাঃ পারভীন আক্তার',
    voterNo: '২০০৩১৯১৫৪০০০৭',
    dob: '০২/০২/২০০৩',
    occupation: 'ছাত্র',
    address: 'সরকার বাড়ি, চাঁনপুর',
    area: 'চাঁনপুর পূর্বপাড়া',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'পুরুষ',
  },
  {
    id: 'demo-8',
    serial: '৮',
    name: 'আব্দুল মতিন মিয়া',
    fatherOrHusband: 'মৃত ছমির উদ্দিন',
    mother: 'কুলসুম বিবি',
    voterNo: '১৯৬৮১৯১৫৪০০০৮',
    dob: '২৭/০৬/১৯৬৮',
    occupation: 'ব্যবসায়ী',
    address: 'মিয়া বাড়ি, উত্তরপাড়া',
    area: 'চাঁনপুর উত্তরপাড়া',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'পুরুষ',
  },
  {
    id: 'demo-9',
    serial: '৯',
    name: 'মনোয়ারা বেগম',
    fatherOrHusband: 'আব্দুল মতিন মিয়া',
    mother: 'রহিমুন নেছা',
    voterNo: '১৯৭৪১৯১৫৪০০০৯',
    dob: '১১/০৮/১৯৭৪',
    occupation: 'গৃহিণী',
    address: 'মিয়া বাড়ি, উত্তরপাড়া',
    area: 'চাঁনপুর উত্তরপাড়া',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'নারী',
  },
  {
    id: 'demo-10',
    serial: '১০',
    name: 'মোঃ সাইফুল ইসলাম',
    fatherOrHusband: 'মৃত আবুল কাশেম',
    mother: 'জাহানারা বেগম',
    voterNo: '১৯৯২১৯১৫৪০০১০',
    dob: '০৫/১০/১৯৯২',
    occupation: 'প্রবাসী',
    address: 'চৌধুরী বাড়ি, উত্তরপাড়া',
    area: 'চাঁনপুর উত্তরপাড়া',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'পুরুষ',
  },
  {
    id: 'demo-11',
    serial: '১১',
    name: 'তানিয়া সুলতানা',
    fatherOrHusband: 'মোঃ সাইফুল ইসলাম',
    mother: 'রেহানা বেগম',
    voterNo: '১৯৯৭১৯১৫৪০০১১',
    dob: '১৪/০৪/১৯৯৭',
    occupation: 'গৃহিণী',
    address: 'চৌধুরী বাড়ি, উত্তরপাড়া',
    area: 'চাঁনপুর উত্তরপাড়া',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'নারী',
  },
  {
    id: 'demo-12',
    serial: '১২',
    name: 'মোঃ আনোয়ার হোসেন',
    fatherOrHusband: 'মৃত রহিম বক্স',
    mother: 'শামসুন্নাহার',
    voterNo: '১৯৭৫১৯১৫৪০০১২',
    dob: '৩০/১২/১৯৭৫',
    occupation: 'দোকানদার',
    address: 'বেপারী বাড়ি, বাজার রোড',
    area: 'চাঁনপুর বাজার',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'পুরুষ',
  },
  {
    id: 'demo-13',
    serial: '১৩',
    name: 'মোছাঃ রিনা বেগম',
    fatherOrHusband: 'মোঃ আনোয়ার হোসেন',
    mother: 'সখিনা বিবি',
    voterNo: '১৯৮১১১৯৫৪০০১৩',
    dob: '১৬/০৩/১৯৮১',
    occupation: 'গৃহিণী',
    address: 'বেপারী বাড়ি, বাজার রোড',
    area: 'চাঁনপুর বাজার',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'নারী',
  },
  {
    id: 'demo-14',
    serial: '১৪',
    name: 'মোঃ শফিকুল ইসলাম',
    fatherOrHusband: 'মৃত ফজলুল হক',
    mother: 'মাজেদা খাতুন',
    voterNo: '১৯৯৪১৯১৫৪০০১৪',
    dob: '০৯/০৬/১৯৯৪',
    occupation: 'ড্রাইভার',
    address: 'ব্যাপারী বাড়ি, বাজার রোড',
    area: 'চাঁনপুর বাজার',
    ward: '৯',
    center: 'চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়',
    gender: 'পুরুষ',
  },
];

// Normalize Bangla house name for grouping and fuzzy detection
export function extractHouseName(address: string): string {
  if (!address || !address.trim()) return 'ঠিকানা নেই';
  const cleaned = address.trim().replace(/\s+/g, ' ');
  const firstPart = cleaned.split(/[,।;]/)[0]?.trim() || cleaned;
  return firstPart;
}

function normalizeBanglaSpelling(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[্য]/g, 'ল')
    .replace(/ী/g, 'ি')
    .replace(/ূ/g, 'ু')
    .replace(/ণ/g, 'ন')
    .replace(/শ|ষ/g, 'স')
    .replace(/ব্যাপারী/g, 'বেপারী')
    .replace(/মোল্যা/g, 'মোল্লা')
    .replace(/বাড়ী|বাড়ী|বাড়ি/g, 'বাড়ি')
    .replace(/[,।.\-_'"]/g, '');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function buildMergeSuggestions(voters: Voter[]): MergeSuggestion[] {
  const map = new Map<string, Voter[]>();
  voters.forEach((v) => {
    const h = extractHouseName(v.address);
    if (!map.has(h)) map.set(h, []);
    map.get(h)!.push(v);
  });

  const keys = Array.from(map.keys()).filter((k) => k !== 'ঠিকানা নেই');
  const suggestions: MergeSuggestion[] = [];

  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      const nameA = keys[i];
      const nameB = keys[j];
      const listA = map.get(nameA)!;
      const listB = map.get(nameB)!;
      const normA = normalizeBanglaSpelling(nameA);
      const normB = normalizeBanglaSpelling(nameB);
      const dist = levenshtein(normA, normB);
      const maxLen = Math.max(normA.length, normB.length);
      const similarity = maxLen > 0 ? 1 - dist / maxLen : 0;

      // Check shared father/family token
      const fathersA = new Set(
        listA.map((v) => v.fatherOrHusband.trim()).filter((f) => f.length > 3),
      );
      const sharedFamily = listB.some((v) => fathersA.has(v.fatherOrHusband.trim()));

      if (similarity >= 0.65 || (similarity >= 0.48 && sharedFamily)) {
        const pairId = [nameA, nameB].sort().join('|||');
        const defaultChecked = similarity >= 0.8 || (similarity >= 0.6 && sharedFamily);
        suggestions.push({
          id: pairId,
          keyA: nameA,
          keyB: nameB,
          nameA,
          nameB,
          countA: listA.length,
          countB: listB.length,
          reason: sharedFamily
            ? 'বানান ও পিতা/স্বামীর নাম মিলেছে'
            : 'বানান কাছাকাছি',
          defaultChecked,
        });
      }
    }
  }

  return suggestions;
}

export function groupVotersByHouse(
  voters: Voter[],
  mergedPairs: Record<string, boolean>,
  suggestions: MergeSuggestion[],
): HouseGroup[] {
  // Union-find for merged house names
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    if (!parent.has(x)) parent.set(x, x);
    if (parent.get(x) !== x) parent.set(x, find(parent.get(x)!));
    return parent.get(x)!;
  };
  const union = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(rb, ra);
  };

  suggestions.forEach((s) => {
    const active = s.id in mergedPairs ? mergedPairs[s.id] : s.defaultChecked;
    if (active) union(s.keyA, s.keyB);
  });

  const groups = new Map<string, HouseGroup>();
  voters.forEach((v) => {
    const rawHouse = extractHouseName(v.address);
    const root = find(rawHouse);
    if (!groups.has(root)) {
      groups.set(root, {
        key: root,
        displayName: root,
        voters: [],
      });
    }
    groups.get(root)!.voters.push(v);
  });

  return Array.from(groups.values()).map((g) => ({
    ...g,
    voters: [...g.voters].sort(
      (a, b) => parseNumericSerial(a.serial) - parseNumericSerial(b.serial),
    ),
  }));
}

export function compressImageFile(file: File, maxSize = 420, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
