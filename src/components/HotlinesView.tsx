import React, { useMemo, useState } from 'react';
import {
  Ambulance,
  Check,
  Copy,
  Flame,
  HeartPulse,
  Info,
  Phone,
  PhoneCall,
  Search,
  Shield,
  ShieldAlert,
  Users,
  Zap,
} from 'lucide-react';
import { HADIYA_SEND_MONEY_NUMBER, ORG_NAME } from '../types/org';
import { toBanglaDigits } from '../utils/formatters';

type HotlineCategory = 'all' | 'local' | 'emergency' | 'health' | 'public' | 'org';

interface HotlineItem {
  id: string;
  number: string;
  title: string;
  description: string;
  category: Exclude<HotlineCategory, 'all'>;
  tollFree?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}

const HOTLINES: HotlineItem[] = [
  {
    id: 'paikgachha-oc',
    number: '01320-140311',
    title: 'পাইকগাছা থানা — ওসি',
    description: 'অফিসার ইনচার্জ (ওসি), পাইকগাছা থানা, খুলনা — সরাসরি জরুরি যোগাযোগ।',
    category: 'local',
    icon: Shield,
    accent: 'bg-forest text-gold-bright',
  },
  {
    id: '999',
    number: '999',
    title: 'জাতীয় জরুরি সেবা',
    description: 'পুলিশ, ফায়ার সার্ভিস ও অ্যাম্বুলেন্স — যেকোনো জরুরি পরিস্থিতিতে ২৪ ঘণ্টা।',
    category: 'emergency',
    tollFree: true,
    icon: ShieldAlert,
    accent: 'bg-due-soft text-due',
  },
  {
    id: '102',
    number: '102',
    title: 'ফায়ার সার্ভিস (সরাসরি)',
    description: 'অগ্নিকাণ্ড, দুর্ঘটনা ও জরুরি উদ্ধার কাজে সরাসরি যোগাযোগ করুন।',
    category: 'emergency',
    icon: Flame,
    accent: 'bg-orange-50 text-orange-700',
  },
  {
    id: '16163',
    number: '16163',
    title: 'ফায়ার সার্ভিস ও সিভিল ডিফেন্স',
    description: 'বিকল্প জরুরি ফায়ার সার্ভিস হটলাইন ও সিভিল ডিফেন্স তথ্য।',
    category: 'emergency',
    icon: Ambulance,
    accent: 'bg-orange-50 text-orange-700',
  },
  {
    id: '1090',
    number: '1090',
    title: 'দুর্যোগের আগাম বার্তা',
    description: 'ঘূর্ণিঝড়, বন্যা, জলোচ্ছ্বাস ও আবহাওয়ার সর্বশেষ সতর্কতা।',
    category: 'emergency',
    icon: ShieldAlert,
    accent: 'bg-gold-soft text-amber-800',
  },
  {
    id: '16263',
    number: '16263',
    title: 'স্বাস্থ্য বাতায়ন',
    description: '২৪ ঘণ্টা রেজিস্টার্ড চিকিৎসকের পরামর্শ ও জরুরি স্বাস্থ্য তথ্য।',
    category: 'health',
    icon: HeartPulse,
    accent: 'bg-forest-soft text-forest',
  },
  {
    id: '109',
    number: '109',
    title: 'নারী ও শিশু নির্যাতন প্রতিরোধ',
    description: 'নির্যাতন, সহিংসতা বা বাল্যবিবাহ প্রতিরোধে ২৪ ঘণ্টা সহায়তা।',
    category: 'health',
    tollFree: true,
    icon: ShieldAlert,
    accent: 'bg-purple-50 text-purple-700',
  },
  {
    id: '1098',
    number: '1098',
    title: 'চাইল্ড হেল্পলাইন',
    description: 'ঝুঁকিপূর্ণ বা বিপদগ্রস্ত শিশুদের সুরক্ষা ও তাৎক্ষণিক সহায়তা।',
    category: 'health',
    tollFree: true,
    icon: Users,
    accent: 'bg-lavender text-forest',
  },
  {
    id: '333',
    number: '333',
    title: 'জাতীয় তথ্য ও সেবা',
    description: 'সরকারি সেবার তথ্য, জেলা প্রশাসন ও সামাজিক সমস্যা জানানোর নম্বর।',
    category: 'public',
    icon: Info,
    accent: 'bg-sky-50 text-sky-700',
  },
  {
    id: '16999',
    number: '16999',
    title: 'কেন্দ্রীয় বিদ্যুৎ অভিযোগ হেল্পলাইন',
    description: 'বিদ্যুৎ বিভ্রাট, ট্রান্সফরমার বা লাইনের জরুরি অভিযোগ জানান।',
    category: 'public',
    icon: Zap,
    accent: 'bg-gold-soft text-amber-900',
  },
  {
    id: '16123',
    number: '16123',
    title: 'কৃষি কল সেন্টার',
    description: 'কৃষি, মৎস্য, প্রাণিসম্পদ ও ফসল বিষয়ক পরামর্শ।',
    category: 'public',
    icon: Info,
    accent: 'bg-forest-tint text-forest',
  },
  {
    id: '106',
    number: '106',
    title: 'দুদক হটলাইন',
    description: 'দুর্নীতি দমন কমিশনে অভিযোগ বা তথ্য জানানোর সরাসরি নম্বর।',
    category: 'public',
    tollFree: true,
    icon: ShieldAlert,
    accent: 'bg-slate-100 text-slate-700',
  },
  {
    id: 'org-helpline',
    number: HADIYA_SEND_MONEY_NUMBER,
    title: 'সংগঠন সহায়তা ও হাদিয়া নম্বর',
    description: `${ORG_NAME}-এর জরুরি যোগাযোগ ও হাদিয়া সংক্রান্ত নম্বর।`,
    category: 'org',
    icon: PhoneCall,
    accent: 'bg-forest text-gold-bright',
  },
];

const CATEGORIES: { id: HotlineCategory; label: string }[] = [
  { id: 'all', label: 'সবগুলো' },
  { id: 'local', label: 'পাইকগাছা থানা' },
  { id: 'emergency', label: 'জরুরি' },
  { id: 'health', label: 'স্বাস্থ্য ও সুরক্ষা' },
  { id: 'public', label: 'তথ্য ও সেবা' },
  { id: 'org', label: 'সংগঠন' },
];

export const HotlinesView: React.FC = () => {
  const [category, setCategory] = useState<HotlineCategory>('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HOTLINES.filter((h) => {
      if (category !== 'all' && h.category !== category) return false;
      if (!q) return true;
      const rawNum = h.number.replace(/-/g, '');
      const cleanQ = q.replace(/-/g, '');
      return (
        h.title.toLowerCase().includes(q) ||
        h.description.toLowerCase().includes(q) ||
        h.number.includes(q) ||
        rawNum.includes(cleanQ) ||
        toBanglaDigits(h.number).includes(q)
      );
    });
  }, [category, search]);

  const handleCopy = async (id: string, num: string) => {
    try {
      await navigator.clipboard.writeText(num);
    } catch {
      // fallback ignore
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-5">
      {/* Quick 999 Hero Banner */}
      <section className="bg-due text-white rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 soft-card">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-white/85">বাংলাদেশ জাতীয় জরুরি সেবা (২৪/৭ টোল-ফ্রি)</p>
          <h1 className="text-2xl sm:text-3xl font-bold">জরুরি হটলাইন</h1>
          <p className="text-sm text-white/90">
            পুলিশ, ফায়ার সার্ভিস বা অ্যাম্বুলেন্সের জন্য সাথে সাথে কল করুন।
          </p>
        </div>
        <a
          href="tel:999"
          className="min-h-[54px] px-7 rounded-2xl bg-white text-due font-bold text-lg inline-flex items-center justify-center gap-2.5 hover:bg-red-50 active:scale-[0.985] transition-all shrink-0 tabular-nums shadow-sm"
        >
          <Phone className="w-5 h-5" />
          <span>কল করুন · ৯৯৯</span>
        </a>
      </section>

      {/* Dedicated Separate Card: Paikgachha Thana OC */}
      <section className="bg-forest text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 soft-card">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white/15 text-gold-bright flex items-center justify-center shrink-0">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gold-bright">স্থানীয় পুলিশ প্রশাসন</p>
            <h2 className="text-lg sm:text-xl font-bold mt-0.5">পাইকগাছা থানা — ওসি</h2>
            <p className="text-sm text-white/85 tabular-nums mt-0.5">০১৩২০-১৪০৩১১</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="tel:01320140311"
            className="flex-1 sm:flex-none min-h-[46px] px-5 rounded-xl bg-white text-forest font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-forest-tint transition-colors tabular-nums"
          >
            <Phone className="w-4 h-4" />
            <span>কল করুন</span>
          </a>
          <button
            type="button"
            onClick={() => void handleCopy('oc-banner', '01320140311')}
            aria-label="নম্বর কপি করুন"
            className="min-h-[46px] min-w-[46px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
          >
            {copiedId === 'oc-banner' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </section>

      {/* Search & Category Filters */}
      <section className="bg-white rounded-2xl border border-border-hair p-4 space-y-3">
        <div className="relative">
          <Search className="w-5 h-5 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="সেবার নাম বা নম্বর লিখে খুঁজুন..."
            className="w-full min-h-[46px] pl-11 pr-4 rounded-xl bg-canvas border border-border-hair focus:border-forest focus:outline-none text-[15px]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`min-h-[38px] px-3.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                category === c.id
                  ? 'bg-forest text-white'
                  : 'bg-forest-tint text-forest hover:bg-forest-soft'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </section>

      {/* Hotline Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border-hair p-10 text-center space-y-2">
          <PhoneCall className="w-10 h-10 text-ink-soft mx-auto" />
          <p className="font-semibold text-ink">কোনো হটলাইন পাওয়া যায়নি</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const Icon = item.icon;
            const copied = copiedId === item.id;
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-border-hair p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${item.accent}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-bold text-[15.5px] text-ink leading-snug">
                        {item.title}
                      </h2>
                      {item.tollFree && (
                        <span className="px-2 py-0.5 rounded bg-forest-soft text-forest text-[10.5px] font-bold">
                          টোল-ফ্রি
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted leading-relaxed mt-1">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <a
                    href={`tel:${item.number.replace(/-/g, '')}`}
                    className="flex-1 min-h-[44px] px-3 rounded-xl bg-forest hover:bg-forest-mid text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors tabular-nums"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>{toBanglaDigits(item.number)}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopy(item.id, item.number)}
                    aria-label="নম্বর কপি করুন"
                    className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-forest-tint hover:bg-forest-soft text-forest font-semibold text-xs inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
