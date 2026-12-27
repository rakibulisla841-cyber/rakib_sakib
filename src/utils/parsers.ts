import * as XLSX from 'xlsx';
import type { Voter } from '../types/voter';
import { DEMO_VOTER_LIST, makeId, toBn, toEn } from './bangla';
import { fixBrokenBanglaText, hasEcPdfGlitches } from './banglaPdfFix';

type VoterTextKey = Exclude<keyof Voter, 'id' | 'sourceFileId' | 'sourcePage' | 'bbox'>;

const HEADER_MATCHERS: Record<VoterTextKey, RegExp> = {
  serial: /ক্রমিক|ক্রম|sl|serial|no\.?$|নং$/i,
  name: /^(ভোটারের\s*)?নাম$|^name$|ভোটার\s*নাম/i,
  fatherOrHusband: /পিতা|স্বামী|father|husband|guardian/i,
  mother: /মাতা|মা|mother/i,
  voterNo: /ভোটার\s*(নং|নম্বর|id)|nid|voter\s*(no|id|num)/i,
  dob: /জন্ম|dob|birth/i,
  occupation: /পেশা|occupation|job/i,
  address: /ঠিকানা|গ্রাম|বাড়ি|বাড়ি|address|village|holding/i,
  area: /এলাকা|মহল্লা|পাড়া|পাড়া|area/i,
  ward: /ওয়ার্ড|ওয়ার্ড|ward/i,
  center: /কেন্দ্র|ভোটকেন্দ্র|center|centre/i,
  gender: /লিঙ্গ|নারী|পুরুষ|gender|sex/i,
};

const EC_HEADER_SKIP_REGEX =
  /^(?:বাংলাদেশ\s*নির্বাচন|ছবি\s*ছাড়া|ছবি\s*ছাড়া|চূড়ান্ত\s*ভোটার|চূড়ান্ত\s*ভোটার|ভোটার\s*এলাকার\s*(?:নাম|নম্বর|নং)|ওয়ার্ড\s*(?:নম্বর|নং)|ওয়ার্ড\s*(?:নম্বর|নং)|ডাকঘর|পোস্টকোড|উপজেলা|জেলা|সিটি\s*কর্পোরেশন|পৌরসভা|ইউনিয়ন\s*পরিষদ|ইউনিয়ন\s*পরিষদ|পৃষ্ঠা\s*[:：]|সর্বমোট\s*ভোটার|মোট\s*ভোটার|মুদ্রণের\s*তারিখ|প্রকাশের\s*তারিখ)/;

const EC_BAD_NAME_REGEX =
  /^(?:ওয়ার্ড|ওয়ার্ড|ভোটার\s*এলাকার|ডাকঘর|পোস্টকোড|উপজেলা|জেলা|ইউনিয়ন|ইউনিয়ন|পৃষ্ঠা|প্রকাশের|ছবি\s*ছাড়া|ছবি\s*ছাড়া|চূড়ান্ত|চূড়ান্ত|সর্বমোট|বাংলাদেশ\s*নির্বাচন)/;

const EC_SERIAL_NAME_REGEX = /^([০-৯0-9\\]{1,6})[\.\)।,\-\\:\s]*নাম\s*[:：\-]?\s*(.+)$/;
const EC_NAME_ONLY_REGEX = /^নাম\s*[:：]\s*(.+)$/;

type EcFieldKind =
  | 'name'
  | 'father'
  | 'mother'
  | 'voterNo'
  | 'dob'
  | 'occupation'
  | 'address'
  | 'area'
  | 'ward'
  | 'center'
  | 'gender';

/**
 * Matches EVERY labeled Election Commission field on a line so lines like:
 *   "পিতা: আব্দুল হক মাতা: রহিমা বেগম"
 *   "ভোটার নং: ১২৩৪৫৬৭৮৯০১২ জন্ম তারিখ: ০১/০১/১৯৮৫"
 *   "পেশা: কৃষক, ঠিকানা: চাঁনপুর, পাইকগাছা"
 * extract EVERY single field instead of losing the second one!
 */
const EC_INLINE_LABEL_REGEX =
  /(ভোটার\s*এলাকা|ভোটকেন্দ্র|ভোটার\s*নং|ভোটার\s*নম্বর|জন্ম\s*তারিখ|জন্মতারিখ|পিতা\/স্বামী|পিতা|স্বামী|মাতা|পেশা|ঠিকানা|ও[য়যয়]া[রড়ড়ড]*্ড(?:\s*নং|\s*নম্বর)?|লিঙ্গ|নাম)\s*[:：]\s*/g;

function mapLabelToKind(label: string): EcFieldKind | null {
  const norm = label.replace(/\s+/g, '');
  if (norm === 'নাম') return 'name';
  if (norm.includes('পিতা') || norm.includes('স্বামী')) return 'father';
  if (norm === 'মাতা') return 'mother';
  if (norm.includes('ভোটারনং') || norm.includes('ভোটারনম্বর')) return 'voterNo';
  if (norm.includes('জন্ম')) return 'dob';
  if (norm === 'পেশা') return 'occupation';
  if (norm === 'ঠিকানা') return 'address';
  if (norm.includes('ভোটারএলাকা')) return 'area';
  if (norm.includes('ভোটকেন্দ্র')) return 'center';
  if (norm.includes('ওয়ার্ড') || norm.includes('ওয়ার্ড') || norm.includes('ওয়াড')) return 'ward';
  if (norm === 'লিঙ্গ') return 'gender';
  return null;
}

function extractLabeledFieldsFromLine(line: string): { kind: EcFieldKind; value: string }[] {
  const matches: { kind: EcFieldKind; start: number; valStart: number }[] = [];
  EC_INLINE_LABEL_REGEX.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = EC_INLINE_LABEL_REGEX.exec(line)) !== null) {
    const kind = mapLabelToKind(m[1]);
    if (kind) {
      matches.push({ kind, start: m.index, valStart: EC_INLINE_LABEL_REGEX.lastIndex });
    }
  }
  const out: { kind: EcFieldKind; value: string }[] = [];
  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const end = i + 1 < matches.length ? matches[i + 1].start : line.length;
    const value = line
      .slice(cur.valStart, end)
      .replace(/[,;|]+$/, '')
      .trim();
    if (value) out.push({ kind: cur.kind, value });
  }
  return out;
}

function cleanSerialString(raw: string): string {
  const fixed = raw.replace(/\\/g, '১').replace(/[^০-৯0-9]/g, '');
  return fixed ? toBn(fixed) : '';
}

function detectColumnMap(row: string[]): Partial<Record<VoterTextKey, number>> {
  const map: Partial<Record<VoterTextKey, number>> = {};
  row.forEach((raw, idx) => {
    const cell = String(raw || '').trim();
    if (!cell) return;
    (Object.keys(HEADER_MATCHERS) as VoterTextKey[]).forEach((key) => {
      if (map[key] === undefined && HEADER_MATCHERS[key].test(cell)) {
        map[key] = idx;
      }
    });
  });
  return map;
}

function normalizeGender(raw: string): 'পুরুষ' | 'নারী' | '' {
  const s = raw.trim().toLowerCase();
  if (!s) return '';
  if (/নারী|মহিলা|female|^f$/.test(s)) return 'নারী';
  if (/পুরুষ|male|^m$/.test(s)) return 'পুরুষ';
  return '';
}

function rowsToVoters(rows: string[][]): Voter[] {
  const cleanedRows = rows
    .map((r) => r.map((c) => fixBrokenBanglaText(String(c ?? '').trim())))
    .filter((r) => r.some((c) => c.length > 0));

  if (cleanedRows.length === 0) return [];

  // Scan the first 10 rows to find the real header row (handles Excel files with title banners!)
  let colMap: Partial<Record<VoterTextKey, number>> = {};
  let headerRowIdx = -1;
  let bestScore = 0;

  const scanLimit = Math.min(cleanedRows.length, 10);
  for (let i = 0; i < scanLimit; i++) {
    const candidate = detectColumnMap(cleanedRows[i]);
    const score = Object.keys(candidate).length;
    if (score >= 2 && score > bestScore) {
      bestScore = score;
      colMap = candidate;
      headerRowIdx = i;
    }
  }

  let startIdx = 0;
  if (headerRowIdx >= 0) {
    startIdx = headerRowIdx + 1;
  } else {
    // Check if the rows are actually EC-formatted lines pasted inside a single Excel column
    const flatText = cleanedRows
      .map((r) => r.filter(Boolean).join(' '))
      .join('\n');
    if (/(?:^|\s|[\d০-৯.\)\\]+)নাম\s*[:：]|পিতা\s*[:：]|মাতা\s*[:：]|ভোটার\s*নং\s*[:：]/m.test(flatText)) {
      return parsePastedText(flatText);
    }
    colMap = {
      serial: 0,
      name: 1,
      fatherOrHusband: 2,
      mother: 3,
      voterNo: 4,
      dob: 5,
      address: 6,
      center: 7,
    };
  }

  const out: Voter[] = [];
  for (let i = startIdx; i < cleanedRows.length; i++) {
    const r = cleanedRows[i];
    const get = (k: VoterTextKey) =>
      colMap[k] !== undefined ? r[colMap[k]!] || '' : '';

    const name = get('name');
    const rawSerial = get('serial');
    if (!name && !rawSerial) continue;
    if (name && EC_BAD_NAME_REGEX.test(name) && !get('voterNo') && !get('fatherOrHusband')) continue;

    out.push({
      id: makeId('v'),
      serial: rawSerial ? toBn(rawSerial) : toBn(out.length + 1),
      name: name || 'নাম অজানা',
      fatherOrHusband: get('fatherOrHusband'),
      mother: get('mother'),
      voterNo: get('voterNo'),
      dob: get('dob'),
      occupation: get('occupation'),
      address: get('address'),
      area: get('area'),
      ward: get('ward') ? toBn(get('ward')) : '',
      center: get('center'),
      gender: normalizeGender(get('gender')),
    });
  }
  return out;
}

interface PositionedLine {
  text: string;
  x: number;
  y: number; // top-left viewport Y at scale=1
  w: number;
  h: number;
}

interface HeaderContext {
  ward: string;
  area: string;
  center: string;
  gender: 'পুরুষ' | 'নারী' | '';
}

function extractHeaderContext(lines: string[]): HeaderContext {
  const ctx: HeaderContext = { ward: '', area: '', center: '', gender: '' };
  for (const line of lines.slice(0, 28)) {
    const wMatch = line.match(/ও[য়যয়][া]?[রড়ড়ড]*্ড\s*(?:নম্বর|নং)\s*[:：]?\s*([০-৯0-9]+)/);
    if (wMatch && !ctx.ward) ctx.ward = toBn(wMatch[1]);
    const aMatch = line.match(/ভোটার\s*এলাকার\s*নাম\s*[:：]\s*(.+)$/);
    if (aMatch && !ctx.area) ctx.area = aMatch[1].replace(/\s*ভোটার\s*এলাকার.*$/, '').trim();
    const cMatch = line.match(/ভোটকেন্দ্র\s*[:：]\s*(.+)$/);
    if (cMatch && !ctx.center) ctx.center = cMatch[1].trim();
    if (/মহিলা|নারী/.test(line) && /তালিকা/.test(line)) ctx.gender = 'নারী';
    else if (/পুরুষ/.test(line) && /তালিকা/.test(line)) ctx.gender = 'পুরুষ';
  }
  return ctx;
}

function parsePositionedEcLines(
  lines: PositionedLine[],
  ctx: HeaderContext,
  pageWidth: number,
  pageHeight: number,
  sourceFileId?: string,
  sourcePage?: number,
): Voter[] {
  const voters: Voter[] = [];

  interface DraftBlock {
    voter: Partial<Voter>;
    lastField: EcFieldKind | null;
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    hasBbox: boolean;
  }

  let current: DraftBlock | null = null;

  const expandBbox = (d: DraftBlock, ln: PositionedLine) => {
    if (ln.w <= 0 || ln.h <= 0) return;
    if (!d.hasBbox) {
      d.minX = ln.x;
      d.minY = ln.y;
      d.maxX = ln.x + ln.w;
      d.maxY = ln.y + ln.h;
      d.hasBbox = true;
    } else {
      d.minX = Math.min(d.minX, ln.x);
      d.minY = Math.min(d.minY, ln.y);
      d.maxX = Math.max(d.maxX, ln.x + ln.w);
      d.maxY = Math.max(d.maxY, ln.y + ln.h);
    }
  };

  const pushCurrent = () => {
    if (current && current.voter.name) {
      const cleanName = current.voter.name
        .replace(/^[:：\s\-.,]+/, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleanName && cleanName !== 'নাম অজানা' && !EC_BAD_NAME_REGEX.test(cleanName)) {
        const serialClean = current.voter.serial
          ? cleanSerialString(current.voter.serial)
          : '';
        let bbox: Voter['bbox'] = undefined;
        if (current.hasBbox && pageWidth > 0 && pageHeight > 0) {
          const padX = 5;
          const padTop = 3;
          const padBottom = 5;
          const bx = Math.max(0, current.minX - padX);
          const by = Math.max(0, current.minY - padTop);
          const bw = Math.min(pageWidth - bx, current.maxX - current.minX + padX * 2);
          const bh = Math.min(pageHeight - by, current.maxY - current.minY + padTop + padBottom);
          if (bw > 8 && bh > 8) {
            bbox = {
              x: Math.round(bx * 10) / 10,
              y: Math.round(by * 10) / 10,
              w: Math.round(bw * 10) / 10,
              h: Math.round(bh * 10) / 10,
            };
          }
        }
        voters.push({
          id: makeId('pdf'),
          serial: serialClean || toBn(voters.length + 1),
          name: cleanName,
          fatherOrHusband: (current.voter.fatherOrHusband || '').trim(),
          mother: (current.voter.mother || '').trim(),
          voterNo: (current.voter.voterNo || '').trim(),
          dob: (current.voter.dob || '').trim(),
          occupation: (current.voter.occupation || '').trim(),
          address: (current.voter.address || '').trim(),
          area: (current.voter.area || ctx.area || '').trim(),
          ward: (current.voter.ward || ctx.ward || '').trim(),
          center: (current.voter.center || ctx.center || '').trim(),
          gender: current.voter.gender || ctx.gender || '',
          ...(sourceFileId ? { sourceFileId } : {}),
          ...(sourcePage ? { sourcePage } : {}),
          ...(bbox ? { bbox } : {}),
        });
      }
    }
    current = null;
  };

  for (const ln of lines) {
    const line = ln.text.trim();
    if (!line) continue;

    if (EC_HEADER_SKIP_REGEX.test(line)) {
      continue;
    }

    const serialNameMatch = line.match(EC_SERIAL_NAME_REGEX);
    const nameOnlyMatch = !serialNameMatch ? line.match(EC_NAME_ONLY_REGEX) : null;

    if (serialNameMatch) {
      pushCurrent();
      // The name line itself may occasionally carry inline fields after "নাম: ..."
      const tailFields = extractLabeledFieldsFromLine(serialNameMatch[2]);
      const rawNamePart =
        tailFields.length > 0
          ? serialNameMatch[2].slice(0, serialNameMatch[2].search(EC_INLINE_LABEL_REGEX)).trim()
          : serialNameMatch[2].trim();
      current = {
        voter: { serial: serialNameMatch[1], name: rawNamePart || serialNameMatch[2] },
        lastField: 'name',
        minX: 0,
        minY: 0,
        maxX: 0,
        maxY: 0,
        hasBbox: false,
      };
      for (const tf of tailFields) {
        if (tf.kind === 'father') current.voter.fatherOrHusband = tf.value;
        else if (tf.kind === 'mother') current.voter.mother = tf.value;
        else if (tf.kind === 'voterNo') current.voter.voterNo = tf.value.replace(/\\/g, '১').trim();
        else if (tf.kind === 'dob') current.voter.dob = tf.value;
        else if (tf.kind === 'occupation') current.voter.occupation = tf.value;
        else if (tf.kind === 'address') current.voter.address = tf.value;
        else if (tf.kind === 'area') current.voter.area = tf.value;
        else if (tf.kind === 'center') current.voter.center = tf.value;
        else if (tf.kind === 'ward') current.voter.ward = toBn(tf.value);
        else if (tf.kind === 'gender') current.voter.gender = normalizeGender(tf.value);
        current.lastField = tf.kind;
      }
      expandBbox(current, ln);
      continue;
    }

    if (nameOnlyMatch) {
      pushCurrent();
      current = {
        voter: { name: nameOnlyMatch[1] },
        lastField: 'name',
        minX: 0,
        minY: 0,
        maxX: 0,
        maxY: 0,
        hasBbox: false,
      };
      expandBbox(current, ln);
      continue;
    }

    if (!current) continue;

    // Extract ALL labeled fields on this line (handles multi-field lines cleanly!)
    const fields = extractLabeledFieldsFromLine(line);
    if (fields.length > 0) {
      for (const f of fields) {
        if (f.kind === 'father') current.voter.fatherOrHusband = f.value;
        else if (f.kind === 'mother') current.voter.mother = f.value;
        else if (f.kind === 'voterNo') {
          current.voter.voterNo = f.value.replace(/\\/g, '১').replace(/[^০-৯0-9\s-]/g, '').trim();
        } else if (f.kind === 'dob') {
          current.voter.dob = f.value.replace(/\s+/g, '').trim();
        } else if (f.kind === 'occupation') current.voter.occupation = f.value;
        else if (f.kind === 'address') current.voter.address = f.value;
        else if (f.kind === 'area') current.voter.area = f.value;
        else if (f.kind === 'center') current.voter.center = f.value;
        else if (f.kind === 'ward') current.voter.ward = toBn(f.value.replace(/[^০-৯0-9]/g, ''));
        else if (f.kind === 'gender') current.voter.gender = normalizeGender(f.value);
        current.lastField = f.kind;
      }
      expandBbox(current, ln);
      continue;
    }

    // Fallback gender detection on unlabeled line
    if (/মহিলা|নারী/.test(line) && !current.voter.gender && line.length <= 12) {
      current.voter.gender = 'নারী';
      expandBbox(current, ln);
      continue;
    }
    if (/পুরুষ/.test(line) && !current.voter.gender && line.length <= 12) {
      current.voter.gender = 'পুরুষ';
      expandBbox(current, ln);
      continue;
    }

    // Append wrapped continuation line (most commonly multi-line address / center / father / mother)
    const isCloseBelow = !current.hasBbox || (ln.y - current.maxY < 16 && ln.x >= current.minX - 18);
    if (isCloseBelow && current.lastField && !/^\d{1,3}[.\)]/.test(line)) {
      if (current.lastField === 'address') {
        current.voter.address = `${current.voter.address || ''} ${line}`.trim();
      } else if (current.lastField === 'center') {
        current.voter.center = `${current.voter.center || ''} ${line}`.trim();
      } else if (current.lastField === 'father' && (current.voter.fatherOrHusband || '').length < 36) {
        current.voter.fatherOrHusband = `${current.voter.fatherOrHusband || ''} ${line}`.trim();
      } else if (current.lastField === 'mother' && (current.voter.mother || '').length < 36) {
        current.voter.mother = `${current.voter.mother || ''} ${line}`.trim();
      } else if (current.lastField === 'area') {
        current.voter.area = `${current.voter.area || ''} ${line}`.trim();
      }
      expandBbox(current, ln);
    }
  }

  pushCurrent();
  return voters;
}

export function parsePastedText(text: string): Voter[] {
  const raw = text.trim();
  if (!raw) return [];

  const lines = raw
    .split(/\r?\n/)
    .map((l) => fixBrokenBanglaText(l.trim()))
    .filter(Boolean);

  const joined = lines.join('\n');
  const isEcBlockFormat =
    /(?:^|\s|[\d০-৯.\)\\]+)নাম\s*[:：]|পিতা\s*[:：]|স্বামী\s*[:：]|মাতা\s*[:：]|ভোটার\s*নং\s*[:：]|জন্ম\s*তারিখ\s*[:：]|ঠিকানা\s*[:：]/m.test(
      joined,
    );

  // Only use tabular TSV / pipe / CSV parsing if the content is NOT Election Commission block format
  if (!isEcBlockFormat) {
    if (lines.some((l) => l.includes('\t'))) {
      return rowsToVoters(lines.map((l) => l.split('\t')));
    }
    if (lines.some((l) => l.includes('|'))) {
      return rowsToVoters(lines.map((l) => l.split('|')));
    }
    if (lines.some((l) => (l.match(/,/g) || []).length >= 2)) {
      return rowsToVoters(lines.map((l) => l.split(',')));
    }
  }

  const ctx = extractHeaderContext(lines);
  const positioned: PositionedLine[] = lines.map((t) => ({ text: t, x: 0, y: 0, w: 0, h: 0 }));
  const voters = parsePositionedEcLines(positioned, ctx, 0, 0);

  if (voters.length === 0 && !isEcBlockFormat) {
    return lines.map((line, i) => {
      const m = line.match(/^([০-৯0-9]+)[.\s)\-]+(.+)$/);
      return {
        id: makeId('ln'),
        serial: m ? toBn(m[1]) : toBn(i + 1),
        name: (m ? m[2] : line).trim(),
        fatherOrHusband: '',
        address: '',
        gender: '',
      };
    });
  }

  return voters;
}

export async function parseExcelFile(file: File): Promise<Voter[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const allVoters: Voter[] = [];

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    if (!ws) continue;
    const rows = XLSX.utils.sheet_to_json<string[]>(ws, { header: 1, defval: '' });
    if (rows.length === 0) continue;
    const parsed = rowsToVoters(rows);
    if (parsed.length > 0) allVoters.push(...parsed);
  }

  return allVoters;
}

interface PdfTextChunk {
  str: string;
  x: number;
  y: number; // PDF bottom-left baseline Y
  width: number;
  fontSize: number;
  fontName: string;
}

export interface ParsedPdfResult {
  voters: Voter[];
  rawTextLength: number;
  pageCount: number;
}

/**
 * Splits a single visual row of PDF text chunks into separate segments whenever
 * there is a clear horizontal gutter (typical of 2- or 3-column Bangladesh EC
 * voter list tables).
 */
function splitLineIntoSegments(chunks: PdfTextChunk[]): PdfTextChunk[][] {
  if (chunks.length === 0) return [];
  const sorted = [...chunks].sort((a, b) => a.x - b.x);
  const segments: PdfTextChunk[][] = [[sorted[0]]];

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    const prevEnd = prev.x + (prev.width > 0 ? prev.width : prev.str.length * prev.fontSize * 0.48);
    const gap = curr.x - prevEnd;
    if (gap > Math.max(prev.fontSize, curr.fontSize) * 2.1) {
      segments.push([curr]);
    } else {
      segments[segments.length - 1].push(curr);
    }
  }
  return segments;
}

function joinChunksToBenglaText(chunks: PdfTextChunk[], forceVisual = false): string {
  let lineText = '';
  let prevEndX: number | null = null;
  let lineFont = '';

  for (const ch of chunks) {
    if (!lineFont && ch.fontName) lineFont = ch.fontName;
    if (prevEndX !== null) {
      const gap = ch.x - prevEndX;
      const needsSpace = gap > ch.fontSize * 0.28;
      const endsWithSpace = /\s$/.test(lineText);
      const startsWithSpace = /^\s/.test(ch.str);
      const startsWithCombining = /^[\u0981-\u0983\u09BC\u09BE-\u09CD\u09D7]/.test(ch.str);
      const endsWithPreMatra = /[\u09BF\u09C7\u09C8\u09CD\u00EF]$/.test(lineText);
      if (needsSpace && !endsWithSpace && !startsWithSpace && !startsWithCombining && !endsWithPreMatra) {
        lineText += ' ';
      }
    }
    lineText += ch.str;
    const estWidth = ch.width > 0 ? ch.width : ch.str.length * ch.fontSize * 0.48;
    prevEndX = Math.max(prevEndX ?? 0, ch.x + estWidth);
  }

  return fixBrokenBanglaText(lineText, lineFont, forceVisual);
}

function buildPositionedLine(
  chunks: PdfTextChunk[],
  pageHeight: number,
  forceVisual: boolean,
): PositionedLine {
  const text = joinChunksToBenglaText(chunks, forceVisual);
  let minX = Infinity;
  let maxX = -Infinity;
  let minTopY = Infinity;
  let maxBottomY = -Infinity;

  for (const ch of chunks) {
    const estW = ch.width > 0 ? ch.width : ch.str.length * ch.fontSize * 0.48;
    const topY = pageHeight - ch.y - ch.fontSize * 0.95;
    const bottomY = pageHeight - ch.y + ch.fontSize * 0.35;
    minX = Math.min(minX, ch.x);
    maxX = Math.max(maxX, ch.x + estW);
    minTopY = Math.min(minTopY, topY);
    maxBottomY = Math.max(maxBottomY, bottomY);
  }

  return {
    text,
    x: Number.isFinite(minX) ? minX : 0,
    y: Number.isFinite(minTopY) ? minTopY : 0,
    w: Number.isFinite(maxX - minX) ? Math.max(0, maxX - minX) : 0,
    h: Number.isFinite(maxBottomY - minTopY) ? Math.max(0, maxBottomY - minTopY) : 0,
  };
}

export async function parsePdfFile(
  file: File,
  sourceFileId: string,
  onProgress?: (currentPage: number, totalPages: number) => void,
): Promise<ParsedPdfResult> {
  const pdfjsLib = await import('pdfjs-dist');
  const workerUrl = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl.toString();

  const rawBuf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({
    data: new Uint8Array(rawBuf),
    useSystemFonts: true,
    disableFontFace: false,
  }).promise;

  const allVoters: Voter[] = [];
  let rawTextLength = 0;

  try {
    let lastHeaderCtx: HeaderContext = { ward: '', area: '', center: '', gender: '' };

    for (let p = 1; p <= pdf.numPages; p++) {
      if (onProgress && (p === 1 || p % 2 === 0 || p === pdf.numPages)) {
        onProgress(p, pdf.numPages);
      }
      if (p > 1 && p % 4 === 0) {
        await new Promise<void>((r) => setTimeout(r, 0));
      }

      let page: Awaited<ReturnType<typeof pdf.getPage>> | null = null;
      try {
        page = await pdf.getPage(p);
        const viewport = page.getViewport({ scale: 1 });
        const content = await page.getTextContent({ includeMarkedContent: false });
        const styles = (content.styles || {}) as Record<string, { fontFamily?: string }>;

        const chunks: PdfTextChunk[] = [];
        for (const item of content.items) {
          if (!('str' in item) || !item.str) continue;
          const tr = Array.isArray(item.transform) ? item.transform : [10, 0, 0, 10, 0, 0];
          const fontSize = Math.max(Math.abs(tr[0] || 0), Math.abs(tr[3] || 0), 8);
          const rawFont = (item.fontName && styles[item.fontName]?.fontFamily) || item.fontName || '';
          chunks.push({
            str: item.str,
            x: tr[4] || 0,
            y: tr[5] || 0,
            width: typeof item.width === 'number' ? item.width : 0,
            fontSize,
            fontName: rawFont,
          });
        }

        if (chunks.length === 0) {
          page.cleanup();
          continue;
        }

        chunks.sort((a, b) => {
          if (Math.abs(b.y - a.y) > Math.max(a.fontSize, b.fontSize) * 0.45) {
            return b.y - a.y;
          }
          return a.x - b.x;
        });

        const visualRows: PdfTextChunk[][] = [];
        for (const ch of chunks) {
          const last = visualRows[visualRows.length - 1];
          if (!last) {
            visualRows.push([ch]);
            continue;
          }
          const ref = last[0];
          if (Math.abs(ch.y - ref.y) <= Math.max(ref.fontSize, ch.fontSize) * 0.45) {
            last.push(ch);
          } else {
            visualRows.push([ch]);
          }
        }

        const rawPageSample = chunks.map((c) => c.str).join('');
        const pageIsVisual = hasEcPdfGlitches(rawPageSample);

        const rowSegments = visualRows.map(splitLineIntoSegments);
        const multiColRows = rowSegments.filter((segs) => segs.length >= 2).length;
        const isMultiColumn = visualRows.length >= 4 && multiColRows / visualRows.length >= 0.3;

        const fullHeaderLines = rowSegments
          .slice(0, 14)
          .map((segs) =>
            segs
              .map((s) => joinChunksToBenglaText(s, pageIsVisual))
              .filter(Boolean)
              .join(' '),
          )
          .filter(Boolean);
        const pageCtx = extractHeaderContext(fullHeaderLines);
        const ctx: HeaderContext = {
          ward: pageCtx.ward || lastHeaderCtx.ward,
          area: pageCtx.area || lastHeaderCtx.area,
          center: pageCtx.center || lastHeaderCtx.center,
          gender: pageCtx.gender || lastHeaderCtx.gender,
        };
        lastHeaderCtx = ctx;

        if (isMultiColumn) {
          const rowsWith3 = rowSegments.filter((s) => s.length >= 3).length;
          const colCount = rowsWith3 >= 2 ? 3 : 2;

          // Compute column boundaries from actual content X span instead of assuming zero margins
          const allX = rowSegments.flatMap((segs) => segs.map((s) => s[0].x));
          const minContentX = Math.min(...allX);
          const maxContentX = Math.max(
            ...rowSegments.flatMap((segs) =>
              segs.map((s) => {
                const last = s[s.length - 1];
                return last.x + (last.width > 0 ? last.width : last.str.length * last.fontSize * 0.48);
              }),
            ),
          );
          const contentSpan = Math.max(viewport.width * 0.6, maxContentX - minContentX);
          const colWidth = contentSpan / colCount;
          const colLines: PositionedLine[][] = Array.from({ length: colCount }, () => []);

          for (const segs of rowSegments) {
            for (const seg of segs) {
              const pl = buildPositionedLine(seg, viewport.height, pageIsVisual);
              if (!pl.text) continue;
              rawTextLength += pl.text.length;
              const colIdx = Math.min(
                colCount - 1,
                Math.max(0, Math.floor((pl.x - minContentX) / colWidth)),
              );
              colLines[colIdx].push(pl);
            }
          }

          for (let c = 0; c < colCount; c++) {
            const colVoters = parsePositionedEcLines(
              colLines[c],
              ctx,
              viewport.width,
              viewport.height,
              sourceFileId,
              p,
            );
            const colMaxX = minContentX + (c + 1) * colWidth + 10;
            for (const v of colVoters) {
              if (v.bbox && v.bbox.x + v.bbox.w > colMaxX) {
                v.bbox = {
                  ...v.bbox,
                  w: Math.max(20, Math.round((colMaxX - v.bbox.x) * 10) / 10),
                };
              }
            }
            allVoters.push(...colVoters);
          }
        } else {
          const singleLines: PositionedLine[] = [];
          for (const segs of rowSegments) {
            const flatChunks = segs.flat();
            const pl = buildPositionedLine(flatChunks, viewport.height, pageIsVisual);
            if (!pl.text) continue;
            rawTextLength += pl.text.length;
            singleLines.push(pl);
          }
          const pageVoters = parsePositionedEcLines(
            singleLines,
            ctx,
            viewport.width,
            viewport.height,
            sourceFileId,
            p,
          );
          allVoters.push(...pageVoters);
        }

        page.cleanup();
      } catch {
        try {
          page?.cleanup();
        } catch {
          // ignore
        }
      }
    }
  } finally {
    try {
      const destroyable = pdf as unknown as { destroy?: () => Promise<void> | void };
      await destroyable.destroy?.();
    } catch {
      // ignore destroy errors
    }
  }

  return {
    voters: allVoters,
    rawTextLength,
    pageCount: pdf.numPages,
  };
}

export function downloadSampleExcel(): void {
  const headers = [
    'ক্রমিক',
    'নাম',
    'পিতা/স্বামী',
    'মাতা',
    'ভোটার নং',
    'জন্ম তারিখ',
    'পেশা',
    'ঠিকানা',
    'ভোটার এলাকা',
    'ওয়ার্ড নং',
    'ভোটকেন্দ্র',
    'লিঙ্গ',
  ];
  const rows = DEMO_VOTER_LIST.map((v) => [
    v.serial,
    v.name,
    v.fatherOrHusband,
    v.mother || '',
    v.voterNo || '',
    v.dob || '',
    v.occupation || '',
    v.address,
    v.area || '',
    v.ward || '',
    v.center || '',
    v.gender || '',
  ]);
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'ভোটার তালিকা');
  XLSX.writeFile(wb, 'sample-voter-list-bangla.xlsx');
}

export function exportVotersToExcel(voters: Voter[], fileName = 'voter-list-export.xlsx'): void {
  const headers = [
    'ক্রমিক',
    'নাম',
    'পিতা/স্বামী',
    'মাতা',
    'ভোটার নং',
    'জন্ম তারিখ',
    'পেশা',
    'ঠিকানা',
    'ভোটার এলাকা',
    'ওয়ার্ড নং',
    'ভোটকেন্দ্র',
    'লিঙ্গ',
  ];
  const rows = voters.map((v) => [
    v.serial,
    v.name,
    v.fatherOrHusband,
    v.mother || '',
    v.voterNo || '',
    v.dob || '',
    v.occupation || '',
    v.address,
    v.area || '',
    v.ward || '',
    v.center || '',
    v.gender || '',
  ]);
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'ভোটার তালিকা');
  XLSX.writeFile(wb, fileName);
}

export function filterVoters(
  voters: Voter[],
  filterArea: string,
  filterGender: '' | 'পুরুষ' | 'নারী',
  rangeFrom: string,
  rangeTo: string,
): Voter[] {
  const fromNum = rangeFrom.trim() ? Number(toEn(rangeFrom).replace(/[^0-9]/g, '')) : null;
  const toNum = rangeTo.trim() ? Number(toEn(rangeTo).replace(/[^0-9]/g, '')) : null;

  return voters.filter((v) => {
    if (filterArea && (v.area || '').trim() !== filterArea) return false;
    if (filterGender && v.gender !== filterGender) return false;
    if (fromNum !== null || toNum !== null) {
      const sNum = Number(toEn(v.serial).replace(/[^0-9]/g, ''));
      if (!Number.isNaN(sNum)) {
        if (fromNum !== null && sNum < fromNum) return false;
        if (toNum !== null && sNum > toNum) return false;
      }
    }
    return true;
  });
}
