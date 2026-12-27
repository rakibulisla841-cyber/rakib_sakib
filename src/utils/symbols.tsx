import React from 'react';
import type { CandidatePost, DesignMeta, SymbolItem } from '../types/voter';

export const DESIGN_LIST: DesignMeta[] = [
  {
    id: 'classic-bw',
    name: 'সাদামাটা কালো-সাদা',
    subtitle: 'সবচেয়ে কম খরচে ফটোকপি বা অফসেট ছাপা',
    supportsMini: true,
    swatchPrimary: '#1a1a1a',
    swatchAccent: '#525252',
  },
  {
    id: 'civic-green',
    name: 'সবুজ সরকারি ছাপ',
    subtitle: 'পরিষ্কার বর্ডার ও গম্ভীর সবুজ শিরোনাম',
    supportsMini: true,
    swatchPrimary: '#0e5a3e',
    swatchAccent: '#d9ede4',
  },
  {
    id: 'national-red-green',
    name: 'লাল-সবুজ জাতীয়',
    subtitle: 'সবুজ ভিত্তি ও লাল নির্বাচনী ফিতা',
    supportsMini: false,
    swatchPrimary: '#0b5e3c',
    swatchAccent: '#c2272d',
  },
  {
    id: 'royal-blue',
    name: 'নীল পরিষ্কার',
    subtitle: 'স্পষ্ট নাম ও ভোটকেন্দ্রসহ আধুনিক নকশা',
    supportsMini: false,
    swatchPrimary: '#173f73',
    swatchAccent: '#dbeafe',
  },
  {
    id: 'warm-amber',
    name: 'হলুদ-লাল প্রচার',
    subtitle: 'দূর থেকে চোখে পড়ার মতো মার্কা ঘর',
    supportsMini: false,
    swatchPrimary: '#9a3412',
    swatchAccent: '#fef3c7',
  },
  {
    id: 'compact-mono',
    name: 'ছোট ও সাশ্রয়ী',
    subtitle: 'এক পাতায় ১৪টি স্লিপ — কম কাগজ ও খরচ',
    supportsMini: true,
    swatchPrimary: '#1f2937',
    swatchAccent: '#e5e7eb',
  },
];

export const SYMBOL_CATALOG: SymbolItem[] = [
  { id: 'football', name: 'ফুটবল', posts: ['মেম্বার পদপ্রার্থী', 'চেয়ারম্যান পদপ্রার্থী'] },
  { id: 'rooster', name: 'মোরগ', posts: ['মেম্বার পদপ্রার্থী'] },
  { id: 'tubewell', name: 'টিউবওয়েল', posts: ['মেম্বার পদপ্রার্থী'] },
  { id: 'fan', name: 'বৈদ্যুতিক পাখা', posts: ['মেম্বার পদপ্রার্থী', 'চেয়ারম্যান পদপ্রার্থী'] },
  { id: 'lock', name: 'তালা', posts: ['মেম্বার পদপ্রার্থী'] },
  { id: 'apple', name: 'আপেল', posts: ['মেম্বার পদপ্রার্থী'] },
  { id: 'spectacles', name: 'চশমা', posts: ['মেম্বার পদপ্রার্থী', 'চেয়ারম্যান পদপ্রার্থী'] },
  { id: 'kite', name: 'ঘুড়ি', posts: ['মেম্বার পদপ্রার্থী'] },
  { id: 'pineapple', name: 'আনারস', posts: ['চেয়ারম্যান পদপ্রার্থী'] },
  { id: 'horse', name: 'ঘোড়া', posts: ['চেয়ারম্যান পদপ্রার্থী'] },
  { id: 'umbrella', name: 'ছাতা', posts: ['চেয়ারম্যান পদপ্রার্থী', 'মেম্বার পদপ্রার্থী'] },
  { id: 'clock', name: 'ঘড়ি', posts: ['চেয়ারম্যান পদপ্রার্থী', 'মেম্বার পদপ্রার্থী'] },
  { id: 'mike', name: 'মাইক', posts: ['সংরক্ষিত নারী সদস্য পদপ্রার্থী'] },
  { id: 'book', name: 'বই', posts: ['সংরক্ষিত নারী সদস্য পদপ্রার্থী', 'চেয়ারম্যান পদপ্রার্থী'] },
  { id: 'sunflower', name: 'সূর্যমুখী ফুল', posts: ['সংরক্ষিত নারী সদস্য পদপ্রার্থী'] },
  { id: 'pen', name: 'কলম', posts: ['সংরক্ষিত নারী সদস্য পদপ্রার্থী', 'মেম্বার পদপ্রার্থী'] },
  { id: 'camera', name: 'ক্যামেরা', posts: ['সংরক্ষিত নারী সদস্য পদপ্রার্থী'] },
  { id: 'butterfly', name: 'প্রজাপতি', posts: ['সংরক্ষিত নারী সদস্য পদপ্রার্থী'] },
  { id: 'fish', name: 'মাছ', posts: ['চেয়ারম্যান পদপ্রার্থী', 'মেম্বার পদপ্রার্থী'] },
  { id: 'bucket', name: 'বালতি', posts: ['চেয়ারম্যান পদপ্রার্থী', 'মেম্বার পদপ্রার্থী'] },
];

export function getSymbolsForPost(post: CandidatePost): SymbolItem[] {
  if (!post) return SYMBOL_CATALOG.slice(0, 12);
  return SYMBOL_CATALOG.filter((s) => s.posts.includes(post));
}

export function getSymbolById(id: string): SymbolItem | undefined {
  return SYMBOL_CATALOG.find((s) => s.id === id);
}

interface SymbolSvgProps {
  id: string;
  className?: string;
}

export const SymbolIcon: React.FC<SymbolSvgProps> = ({ id, className = 'w-10 h-10' }) => {
  const stroke = 'currentColor';
  switch (id) {
    case 'football':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="25" stroke={stroke} strokeWidth="3" fill="#fff" />
          <polygon points="32,19 42,26 38,38 26,38 22,26" fill={stroke} />
          <path d="M32 19V7M42 26l12-4M38 38l8 12M26 38l-8 12M22 26l-12-4" stroke={stroke} strokeWidth="2.6" />
          <path d="M22 10l10-3 10 3M53 20l4 10-3 9M46 50l-14 7-14-7M11 20l-4 10 3 9" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'rooster':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M24 14c2-4 7-4 8 0 3-3 7 0 6 4" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" fill={stroke} />
          <path d="M38 18l8 3-8 4" fill={stroke} />
          <path d="M20 26c0-7 6-11 12-11s9 4 9 10c0 4-2 7-2 10 0 6 6 9 11 7 2 5 0 11-7 13-11 2-20-3-22-12-3-2-6-6-6-11 0-4 3-7 5-6Z" fill="#fff" stroke={stroke} strokeWidth="3" strokeLinejoin="round" />
          <path d="M18 34c-6-5-10-4-11 1 3-1 6 1 7 5-4-1-6 2-5 6 4-1 7 0 10 2" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="33" cy="22" r="2" fill={stroke} />
          <path d="M30 52v7M25 59h9M39 51v8M35 59h9" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'tubewell':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="24" y="18" width="12" height="36" rx="2" fill="#fff" stroke={stroke} strokeWidth="3" />
          <path d="M18 54h24M20 18h20" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M36 28h12v5H36" stroke={stroke} strokeWidth="3" strokeLinejoin="round" fill="#fff" />
          <path d="M46 37c2 3 3 5 3 7a3 3 0 1 1-6 0c0-2 1-4 3-7Z" fill={stroke} />
          <path d="M26 24l-14-9" stroke={stroke} strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="30" cy="14" r="4" fill={stroke} />
        </svg>
      );
    case 'fan':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="26" r="18" stroke={stroke} strokeWidth="2.4" strokeDasharray="3 3" />
          <path d="M32 26c-2-10 4-16 8-12 3 3 0 10-8 12ZM32 26c10-2 16 4 12 8-3 3-10 0-12-8ZM32 26c2 10-4 16-8 12-3-3 0-10 8-12ZM32 26c-10 2-16-4-12-8 3-3 10 0 12 8Z" fill={stroke} />
          <circle cx="32" cy="26" r="4" fill="#fff" stroke={stroke} strokeWidth="2.4" />
          <path d="M32 44v11M20 56h24" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'lock':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M20 28v-8a12 12 0 1 1 24 0v8" stroke={stroke} strokeWidth="4" strokeLinecap="round" />
          <rect x="13" y="28" width="38" height="27" rx="5" fill="#fff" stroke={stroke} strokeWidth="3.4" />
          <circle cx="32" cy="40" r="4.2" fill={stroke} />
          <path d="M32 44v6" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
    case 'apple':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M32 18c-1-6 2-10 6-12" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
          <path d="M34 14c5-5 12-4 14 0-5 5-11 4-14 0Z" fill={stroke} />
          <path d="M32 20c-7-5-19 0-19 14 0 13 9 23 16 23 2 0 3-1 3-1s1 1 3 1c7 0 16-10 16-23 0-14-12-19-19-14Z" fill="#fff" stroke={stroke} strokeWidth="3.2" />
          <path d="M22 28c-2 4-2 8 0 12" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'spectacles':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="18" cy="36" r="11" fill="#fff" stroke={stroke} strokeWidth="3.4" />
          <circle cx="46" cy="36" r="11" fill="#fff" stroke={stroke} strokeWidth="3.4" />
          <path d="M29 34c2-3 4-3 6 0" stroke={stroke} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M7 33l8-15M57 33l-8-15" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'kite':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <polygon points="32,7 52,27 32,46 12,27" fill="#fff" stroke={stroke} strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M32 7v39M13 27c10-6 28-6 38 0" stroke={stroke} strokeWidth="2.4" />
          <path d="M32 46l-6 11h12l-6-11Z" fill={stroke} />
          <path d="M32 57c5 2 11 1 16-3" stroke={stroke} strokeWidth="2" strokeDasharray="3 2" />
        </svg>
      );
    case 'pineapple':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M32 6l-5 14M32 6l5 14M20 11l8 10M44 11l-8 10" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="32" cy="39" rx="14" ry="18" fill="#fff" stroke={stroke} strokeWidth="3.2" />
          <path d="M22 29l20 20M42 29L22 49M19 39l13 13M45 39L32 52M24 23l16 16M40 23L24 39" stroke={stroke} strokeWidth="1.8" />
        </svg>
      );
    case 'horse':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M18 54l3-19-7-3c-2-1-2-4 0-6l12-10-1-7 7 5c5 0 11 3 14 9l5 11v20" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="#fff" />
          <path d="M32 14c-1 8-2 15-8 21M36 22c6 3 11 8 13 15" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="23" r="2" fill={stroke} />
          <path d="M16 54h38" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'umbrella':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M32 8v5M10 34a22 20 0 0 1 44 0c-5-4-10-4-15 0-5-4-9-4-14 0-5-4-10-4-15 0Z" fill="#fff" stroke={stroke} strokeWidth="3" strokeLinejoin="round" />
          <path d="M32 14c-5 6-7 13-7 20M32 14c5 6 7 13 7 20" stroke={stroke} strokeWidth="2" />
          <path d="M32 34v16a5 5 0 0 1-10 0" stroke={stroke} strokeWidth="3.4" strokeLinecap="round" />
        </svg>
      );
    case 'clock':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="21" fill="#fff" stroke={stroke} strokeWidth="3.4" />
          <path d="M32 34V22M32 34l9 6" stroke={stroke} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M18 11l-7 6M46 11l7 6M32 13V8" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
    case 'mike':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M12 29l28-14v30L12 31v-2Z" fill="#fff" stroke={stroke} strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M40 15c7 4 7 26 0 30" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
          <path d="M18 33l4 18h6l-3-16" stroke={stroke} strokeWidth="3" strokeLinejoin="round" fill={stroke} />
          <path d="M48 24l6-4M50 30h7M48 36l6 4" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M8 18c8-3 16-3 24 2v30c-8-4-16-4-24-1V18Z" fill="#fff" stroke={stroke} strokeWidth="3" strokeLinejoin="round" />
          <path d="M56 18c-8-3-16-3-24 2v30c8-4 16-4 24-1V18Z" fill="#fff" stroke={stroke} strokeWidth="3" strokeLinejoin="round" />
          <path d="M14 27h12M14 34h12M38 27h12M38 34h12" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'sunflower':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M32 39v19" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M32 50c-6-1-9-4-10-8 5 0 8 2 10 8ZM32 48c6-1 9-4 10-8-5 0-8 2-10 8Z" fill={stroke} />
          <circle cx="32" cy="24" r="16" stroke={stroke} strokeWidth="6" strokeDasharray="4 4.4" />
          <circle cx="32" cy="24" r="9" fill="#fff" stroke={stroke} strokeWidth="3" />
          <circle cx="32" cy="24" r="4" fill={stroke} />
        </svg>
      );
    case 'pen':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M14 50l4-14L44 10l10 10L28 46l-14 4Z" fill="#fff" stroke={stroke} strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M39 15l10 10M18 36l10 10M14 50l-4 4" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'camera':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="8" y="19" width="48" height="32" rx="5" fill="#fff" stroke={stroke} strokeWidth="3.2" />
          <path d="M22 19l4-7h12l4 7" stroke={stroke} strokeWidth="3" strokeLinejoin="round" fill="#fff" />
          <circle cx="32" cy="35" r="10" stroke={stroke} strokeWidth="3.2" />
          <circle cx="32" cy="35" r="4" fill={stroke} />
          <circle cx="47" cy="27" r="2.2" fill={stroke} />
        </svg>
      );
    case 'butterfly':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M32 22c-6-13-22-14-22-1 0 9 9 13 22 12M32 22c6-13 22-14 22-1 0 9-9 13-22 12" fill="#fff" stroke={stroke} strokeWidth="2.8" />
          <path d="M32 33c-10 0-17 7-15 15 2 6 12 4 15-6M32 33c10 0 17 7 15 15-2 6-12 4-15-6" fill="#fff" stroke={stroke} strokeWidth="2.8" />
          <path d="M32 16v32M32 16l-5-7M32 16l5-7" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'fish':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M12 32c9-15 27-15 39 0-12 15-30 15-39 0Z" fill="#fff" stroke={stroke} strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M50 32l9-10v20l-9-10Z" fill={stroke} />
          <circle cx="22" cy="29" r="2.4" fill={stroke} />
          <path d="M29 22v20M35 24v16" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'bucket':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M15 22l4 32h26l4-32H15Z" fill="#fff" stroke={stroke} strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M13 22h38" stroke={stroke} strokeWidth="3.6" strokeLinecap="round" />
          <path d="M18 22a14 14 0 0 1 28 0" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M20 34h24" stroke={stroke} strokeWidth="2" strokeDasharray="3 2" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="22" stroke={stroke} strokeWidth="3" strokeDasharray="5 4" />
          <path d="M32 20l3.5 7.5L44 29l-6 6 1.5 8.5L32 39l-7.5 4.5L26 35l-6-6 8.5-1.5L32 20Z" fill={stroke} />
        </svg>
      );
  }
};

// Our own drawn decorative vote-seal mark (not a copy of the official EC seal)
export const SealStampSvg: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <circle cx="32" cy="32" r="26" stroke="#b91c1c" strokeWidth="3.2" strokeDasharray="4 2" />
    <circle cx="32" cy="32" r="19" stroke="#b91c1c" strokeWidth="2" />
    <path d="M20 32l8 8 16-16" stroke="#b91c1c" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
