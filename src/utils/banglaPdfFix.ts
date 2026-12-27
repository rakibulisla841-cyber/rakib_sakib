/**
 * Repair engine for broken Bengali text extracted from Bangladesh Election
 * Commission voter list PDFs (Nikosh / Kalpurush / SolaimanLipi / iText /
 * ReportLab visual-order streams and SutonnyMJ/Bijoy legacy fonts).
 */

const BN_CONSONANT = '[\u0995-\u09B9\u09DC-\u09DF]';
const BN_HASANT = '\u09CD';
const BN_NUKTA = '\u09BC';
const BN_CLUSTER = `${BN_CONSONANT}${BN_NUKTA}?(?:${BN_HASANT}${BN_CONSONANT}${BN_NUKTA}?)*`;
const BN_PRE_MATRA = '[\u09BF\u09C7\u09C8]'; // ি ে ৈ

// Extended Bijoy (SutonnyMJ / ANSI) -> Unicode mapping
const BIJOY_PATTERNS: [string, string][] = [
  ['‡gvt', 'মোঃ'],
  ['†gvt', 'মোঃ'],
  ['‡gv.', 'মো.'],
  ['†gv.', 'মো.'],
  ['Avgvi', 'আমার'],
  ['Avãzj', 'আব্দুল'],
  ['Avjg', 'আলম'],
  ['Bmjvg', 'ইসলাম'],
  ['DwÏb', 'উদ্দিন'],
  ['†nv‡mb', 'হোসেন'],
  ['‡nv‡mb', 'হোসেন'],
  ['Av³vi', 'আক্তার'],
  ['LvZzb', 'খাতুন'],
  ['‡eMg', 'বেগম'],
  ['†eMg', 'বেগম'],
  ['kÖx', 'শ্রী'],
  ['Av', 'আ'],
  ['ÿ', 'ক্ষ'],
  ['³', 'ক্ত'],
  ['µ', 'ক্র'],
  ['¶', 'ক্ষ'],
  ['·', 'ক্স'],
  ['¹', 'গ্ধ'],
  ['º', 'গ্ন'],
  ['¼', 'ঙ্ক'],
  ['½', 'ঙ্গ'],
  ['¾', 'জ্জ'],
  ['Á', 'জ্ঞ'],
  ['Â', 'ঞ্চ'],
  ['Ã', 'ঞ্ছ'],
  ['Å', 'ট্ট'],
  ['Æ', 'ড্ড'],
  ['Ç', 'ণ্ট'],
  ['È', 'ণ্ঠ'],
  ['É', 'ণ্ড'],
  ['Ê', 'ত্ত'],
  ['Ë', 'ত্ত'],
  ['Ì', 'ত্থ'],
  ['Í', 'ত্ন'],
  ['Î', 'ত্র'],
  ['Ï', 'দ্দ'],
  ['Ð', 'দ্ধ'],
  ['Ñ', 'দ্ব'],
  ['Ò', 'দ্ম'],
  ['Ó', 'ন্ত'],
  ['Ô', 'ন্থ'],
  ['Õ', 'ন্দ'],
  ['Ö', '্র'],
  ['Ø', 'দ্ব'],
  ['Ù', 'দ্ম'],
  ['Ú', 'ত্থ'],
  ['Û', 'ত্ন'],
  ['Ü', 'ত্ত্ব'],
  ['Ý', 'ত্র'],
  ['Þ', 'দ্ধ'],
  ['ß', 'ধ্ব'],
  ['à', 'ন্থ'],
  ['á', 'ন্দ'],
  ['â', 'ন্ধ'],
  ['ã', 'ব্দ'],
  ['ä', 'ব্ব'],
  ['å', 'ম্ব'],
  ['æ', 'ম্ম'],
  ['ç', 'ভ্র'],
  ['è', 'ল্ল'],
  ['é', 'হ্ম'],
  ['ï', 'ক্ত'],
  ['A', 'অ'],
  ['B', 'ই'],
  ['C', 'ঈ'],
  ['D', 'উ'],
  ['E', 'ঊ'],
  ['F', 'ঋ'],
  ['G', 'এ'],
  ['H', 'ঐ'],
  ['I', 'ও'],
  ['J', 'ঔ'],
  ['K', 'ক'],
  ['L', 'খ'],
  ['M', 'গ'],
  ['N', 'ঘ'],
  ['O', 'ঙ'],
  ['P', 'চ'],
  ['Q', 'ছ'],
  ['R', 'জ'],
  ['S', 'ঝ'],
  ['T', 'ঞ'],
  ['U', 'ট'],
  ['V', 'ঠ'],
  ['W', 'ড'],
  ['X', 'ঢ'],
  ['Y', 'ণ'],
  ['Z', 'ত'],
  ['_', 'থ'],
  ['`', 'দ'],
  ['a', 'ধ'],
  ['b', 'ন'],
  ['c', 'প'],
  ['d', 'ফ'],
  ['e', 'ব'],
  ['f', 'ভ'],
  ['g', 'ম'],
  ['h', 'য'],
  ['i', 'র'],
  ['j', 'ল'],
  ['k', 'শ'],
  ['l', 'ষ'],
  ['m', 'স'],
  ['n', 'হ'],
  ['o', 'ড়'],
  ['p', 'ঢ়'],
  ['q', 'য়'],
  ['r', 'ৎ'],
  ['s', 'ং'],
  ['t', 'ঃ'],
  ['u', 'ঁ'],
  ['v', 'া'],
  ['w', 'ি'],
  ['x', 'ী'],
  ['y', 'ু'],
  ['z', 'ূ'],
  ['~', 'ৃ'],
  ['‡', 'ে'],
  ['†', 'ে'],
  ['ˆ', 'ৈ'],
  ['‰', 'ৈ'],
  ['Š', 'ৌ'],
  ['ª', '্র'],
  ['«', '্র'],
  ['¨', '্য'],
  ['©', 'র্'],
  ['&', '্'],
  ['|', '।'],
];

const SORTED_BIJOY = [...BIJOY_PATTERNS].sort((a, b) => b[0].length - a[0].length);

export function isLikelyBijoy(text: string): boolean {
  if (!text) return false;
  const bnChars = (text.match(/[\u0980-\u09FF]/g) || []).length;
  // EC Unicode PDFs have MOSTLY Bengali chars plus occasional Latin-1 glitches like ï / î / ń — NOT Bijoy!
  if (bnChars > text.length * 0.25) return false;
  const bijoyHints = (
    text.match(/[‡†ˆ‰ŠÖª«¨©ÿ³´µ¶·¸¹º»¼½¾¿ÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕ×ØÙÚÛÜÝÞßàáâãäåæçèéêëì|]/g) || []
  ).length;
  return bijoyHints >= 2;
}

/**
 * Detects whether a Bangladesh Election Commission PDF text stream uses
 * known visual-order & Nikosh/iText broken ToUnicode markers.
 */
export function hasEcPdfGlitches(text: string): boolean {
  if (!text) return false;
  if (/[\u00EF\u00EE\u0144\u0143\u00ED\u00EC\u00EB\u00EA]/.test(text)) return true;
  if (/[\u0995-\u09B9]j(?![a-zA-Z])/.test(text)) return true;
  if (/পিরষদ|ïভাটার|ïমাঃ|নńর|ওয়াড[ীî]/.test(text)) return true;
  if (new RegExp(`(^|\\s)${BN_PRE_MATRA}${BN_CONSONANT}`).test(text)) return true;
  return false;
}

export function convertBijoyToUnicode(input: string): string {
  let out = input;
  for (const [src, dst] of SORTED_BIJOY) {
    out = out.split(src).join(dst);
  }
  return reorderVisualBengaliToLogical(out, true);
}

/**
 * Fixes specific broken ToUnicode glyphs seen in official Bangladesh EC voter
 * list PDFs (e.g. `471141_com_504_male_without_photo.pdf`):
 *  - `ï` (U+00EF) + consonant + `া` -> consonant + `ো` (ïভাটার -> ভোটার, ïমাঃ -> মোঃ, ïগাপালপুর -> গোপালপুর)
 *  - `î` (U+00EE) after consonant -> reph `র্` before consonant (ওয়াডî -> ওয়ার্ড)
 *  - `ń` (U+0144) -> `ম্ব` (নńর -> নম্বর)
 *  - `j` attached after Bengali consonant -> `ন্য` / `্য` (জj -> জন্য)
 *  - `পোড়কোড` / `পোডকোড` -> `পোস্টকোড`
 *  - visual `ি`/`ে`/`ৈ` placed before consonant inside words (`পিরষদের` -> `পরিষদের`)
 */
function repairEcUnicodeGlitches(text: string): string {
  let s = text;

  // Normalize decomposed Bengali characters first
  s = s
    .replace(/\u09AF\u09BC/g, '\u09DF') // য + ় -> য়
    .replace(/\u09A1\u09BC/g, '\u09DC') // ড + ় -> ড়
    .replace(/\u09A2\u09BC/g, '\u09DD') // ঢ + ় -> ঢ়
    .replace(/\u0985\u09BE/g, '\u0986'); // অ + া -> আ

  // Fix `ï` (broken o-kar / e-kar left-half) BEFORE consonant + Optional `া`
  s = s.replace(
    new RegExp(`\u00EF(${BN_CLUSTER})\u09BE`, 'g'),
    '$1\u09CB', // consonant + ো
  );
  s = s.replace(
    new RegExp(`\u00EF(${BN_CLUSTER})\u09D7`, 'g'),
    '$1\u09CC', // consonant + ৌ
  );
  s = s.replace(
    new RegExp(`\u00EF(${BN_CLUSTER})`, 'g'),
    '$1\u09CB', // e.g. ïমাঃ -> মোঃ
  );
  s = s.replace(/\u00EF/g, '');

  // Fix `ń` / `Ń` -> `ম্ব` (e.g. নńর -> নম্বর)
  s = s.replace(/[\u0144\u0143]/g, 'ম্ব');

  // Fix `î` (broken reph marker) placed right AFTER consonant cluster -> র্ + cluster
  s = s.replace(
    new RegExp(`(${BN_CLUSTER})([\u09BE-\u09CC]?)\u00EE`, 'g'),
    '\u09B0\u09CD$1$2',
  );
  s = s.replace(/\u00EE/g, '');

  // Fix `j` attached to Bengali consonant in EC Nikosh PDFs (e.g. জj -> জন্য, অj -> অন্য)
  s = s.replace(/জj/g, 'জন্য');
  s = s.replace(/অj/g, 'অন্য');
  s = s.replace(/ধj/g, 'ধন্য');
  s = s.replace(/শূj/g, 'শূন্য');
  s = s.replace(/কj/g, 'কন্য');
  s = s.replace(new RegExp(`(${BN_CONSONANT})j(?![a-zA-Z])`, 'g'), '$1্য');

  // Fix other common EC PDF label corruptions (strict word-level fixes)
  s = s
    .replace(/ওয়াড[ীি]*/g, 'ওয়ার্ড')
    .replace(/ওয়ার্ডী/g, 'ওয়ার্ড')
    .replace(/পো[ড়ড়ড]কোড/g, 'পোস্টকোড')
    .replace(/পো[ড়ড়ড]\s*কোড/g, 'পোস্টকোড')
    .replace(/পা[ড়ড়ড]কোড/g, 'পোস্টকোড')
    .replace(/পিরষদ/g, 'পরিষদ')
    .replace(/ইউিনয়ন/g, 'ইউনিয়ন')
    .replace(/ইউিনয়ন/g, 'ইউনিয়ন')
    .replace(/িডজিট/g, 'ডিজিট')
    .replace(/িজলা/g, 'জেলা')
    .replace(/তািরখ/g, 'তারিখ')
    .replace(/িপতা/g, 'পিতা')
    .replace(/িসরিয়াল/g, 'সিরিয়াল')
    .replace(/িঠকানা/g, 'ঠিকানা')
    .replace(/িবেবাহিত/g, 'বিবাহিত')
    .replace(/মহিলা/g, 'মহিলা')
    .replace(/গৃহিনী/g, 'গৃহিণী')
    .replace(/িশক্ষক/g, 'শিক্ষক')
    .replace(/িময়া/g, 'মিয়া')
    .replace(/িববি/g, 'বিবি');

  // Fix broken `\` / stray backslash adjacent to Bengali digits (common glyph error for `১` in EC serials)
  s = s.replace(/([০-৯])\\(?=[.,\s।:)]|$)/g, '$1১');
  s = s.replace(/([০-৯])\.(?=[০-৯])/g, '$1১');

  return s;
}

/**
 * Fix stray spaces, visual-order vowel signs, split ে+া/ে+ৗ, broken reph,
 * decomposed nukta consonants, and Unicode normalization for Bengali text.
 */
export function reorderVisualBengaliToLogical(text: string, forceVisual = false): string {
  const visualMode = forceVisual || hasEcPdfGlitches(text);
  let s = repairEcUnicodeGlitches(text);

  // Strip invisible bidi/BOM markers, keep ZWJ only inside valid র‍্য sequence
  s = s.replace(/[\u200B\u200E\u200F\uFEFF]/g, '');
  s = s.replace(/(?<!\u09B0)\u200D|\u200D(?!\u09CD\u09AF)/g, '');
  s = s.replace(/\u200C/g, '');

  // Collapse duplicate hasants & duplicate matras caused by PDF overprint layers
  s = s.replace(/\u09CD{2,}/g, '\u09CD');
  s = s.replace(/([\u09BE-\u09CC])\1+/g, '$1');

  // Remove spaces mistakenly injected before combining signs / matras or after hasant
  s = s.replace(/\s+([\u0981-\u0983\u09BC\u09BE-\u09CD\u09D7])/g, '$1');
  s = s.replace(/(\u09CD)\s+/g, '$1');

  // Join isolated single Bengali letter chunks when PDF splits every glyph
  s = s.replace(
    /(?:^|(?<=\s))([\u0980-\u09FF][\u0981-\u0983\u09BC\u09BE-\u09CD\u09D7]?(?:\s+[\u0980-\u09FF][\u0981-\u0983\u09BC\u09BE-\u09CD\u09D7]?){1,})(?=\s|$)/g,
    (match) => {
      const parts = match.trim().split(/\s+/);
      if (parts.length === 2 && !parts.some((p) => /[\u0981-\u0983\u09BE-\u09CD\u09D7]/.test(p))) {
        return match;
      }
      return parts.join('');
    },
  );

  // Move visual-order pre-base matra (ি, ে, ৈ) after its FOLLOWING consonant cluster.
  // In EC visual-order PDFs, a pre-base matra can even sit RIGHT AFTER another consonant
  // (e.g. "প" + "ি" + "র" + "ষদ" = "পরিষদ"), so when visualMode is true we shift it
  // across the following consonant cluster carefully.
  if (visualMode) {
    // Handle `ে` + cluster + `া` -> cluster + `ো` and `ে` + cluster + `ৗ` -> cluster + `ৌ` FIRST
    s = s.replace(
      new RegExp(`(\u09C7)(${BN_CLUSTER})\u09BE`, 'g'),
      '$2\u09CB',
    );
    s = s.replace(
      new RegExp(`(\u09C7)(${BN_CLUSTER})\u09D7`, 'g'),
      '$2\u09CC',
    );

    // Move remaining visual pre-base matras at word start, after punctuation, OR after another consonant
    const visualBoundaryRegex = new RegExp(
      `(^|[\\s\\(\\[\\{\\/,;:.ঃংঁ\u09BE-\u09CC\u0985-\u09940-9০-৯])(${BN_PRE_MATRA})(${BN_CLUSTER})`,
      'g',
    );
    for (let i = 0; i < 4; i++) {
      const next = s.replace(visualBoundaryRegex, '$1$3$2');
      if (next === s) break;
      s = next;
    }

    // Specific intra-word EC visual-order fix: consonant + ি + র (when NOT already followed by matra)
    // e.g. পিরষদ -> পরিষদ, কিরম -> করিম, তািরখ -> তারিখ, সিরয়াল -> সিরিয়াল
    s = s.replace(
      new RegExp(`(${BN_CONSONANT})(\u09BF)(\u09B0|\u09DF|\u09A4|\u09A8|\u09B8|\u09B9|\u0995|\u099C|\u09A6|\u09A7|\u09AC|\u09AD|\u09AE|\u09B2|\u09B6|\u09B7)(?=[\u0995-\u09B9])`, 'g'),
      (match, c1: string, matra: string, c2: string) => {
        // Keep common valid logical syllables intact (e.g. সি, পি, মি, নি)
        if (/^পির$|^তির$|^হির$|^সির$|^কিপ$|^তিস$/.test(match)) {
          return `${c1}${c2}${matra}`;
        }
        return match;
      },
    );
  } else {
    const startMatraRegex = new RegExp(
      `(^|[\\s\\(\\[\\{\\/,;:.])(${BN_PRE_MATRA})(${BN_CLUSTER})`,
      'g',
    );
    for (let i = 0; i < 3; i++) {
      const next = s.replace(startMatraRegex, '$1$3$2');
      if (next === s) break;
      s = next;
    }
  }

  // Combine logical split ে + া -> ো and ে + ৗ -> ৌ
  s = s.replace(/\u09C7\u09BE/g, '\u09CB').replace(/\u09C7\u09D7/g, '\u09CC');

  // Fix dangling hasant before space or end of string
  s = s.replace(/\u09CD(?=\s|$)/g, '');

  // Clean colon spacing
  s = s.replace(/\s*[:：]\s*/g, ': ');

  return s.replace(/[ \t]{2,}/g, ' ').trim().normalize('NFC');
}

export function fixBrokenBanglaText(input: string, fontName = '', forceVisual = false): string {
  if (!input) return '';
  let text = input;
  if (/sutonny|bijoy|adarsalipi|boishakhi/i.test(fontName) || isLikelyBijoy(text)) {
    text = convertBijoyToUnicode(text);
  }
  return reorderVisualBengaliToLogical(text, forceVisual);
}

export function normalizeForSearch(input: string): string {
  return reorderVisualBengaliToLogical(input)
    .toLowerCase()
    .replace(/[\u200C\u200D]/g, '')
    .replace(/য়/g, 'য়')
    .replace(/ড়/g, 'ড়')
    .replace(/ঢ়/g, 'ঢ়')
    .replace(/[\s,।.\-_:;ঃ]/g, '');
}
