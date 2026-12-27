import React, { useRef, useState } from 'react';
import { ChevronDown, Image as ImageIcon, Volume2, X } from 'lucide-react';
import type { CandidateInfo, CandidatePost } from '../types/voter';
import { compressImageFile } from '../utils/bangla';
import { getSymbolsForPost, SymbolIcon } from '../utils/symbols';

interface Step2CandidateProps {
  candidate: CandidateInfo;
  onChange: (patch: Partial<CandidateInfo>) => void;
  onResetCandidate: () => void;
  onSpeak: (text: string) => void;
}

const POST_OPTIONS: { value: Exclude<CandidatePost, ''>; label: string }[] = [
  { value: 'চেয়ারম্যান পদপ্রার্থী', label: 'চেয়ারম্যান' },
  { value: 'মেম্বার পদপ্রার্থী', label: 'সাধারণ সদস্য (মেম্বার)' },
  { value: 'সংরক্ষিত নারী সদস্য পদপ্রার্থী', label: 'সংরক্ষিত নারী সদস্য' },
];

export const Step2Candidate: React.FC<Step2CandidateProps> = ({
  candidate,
  onChange,
  onResetCandidate,
  onSpeak,
}) => {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const customSymbolInputRef = useRef<HTMLInputElement>(null);
  const [customNameDraft, setCustomNameDraft] = useState(candidate.customSymbolName || '');
  const [customImgDraft, setCustomImgDraft] = useState(candidate.customSymbolImage || '');
  const [customNotice, setCustomNotice] = useState('');

  const availableSymbols = getSymbolsForPost(candidate.post);
  const hasCandidateData = Boolean(
    candidate.name || candidate.photo || candidate.symbolId || candidate.customSymbolName,
  );

  const handlePhotoUpload = async (file: File) => {
    try {
      const dataUrl = await compressImageFile(file, 320, 0.84);
      onChange({ photo: dataUrl });
    } catch {
      // ignore invalid image
    }
  };

  const handleCustomSymbolUpload = async (file: File) => {
    try {
      const dataUrl = await compressImageFile(file, 300, 0.88);
      setCustomImgDraft(dataUrl);
      setCustomNotice(file.name);
    } catch {
      setCustomNotice('ছবিটি পড়া যায়নি');
    }
  };

  const applyCustomSymbol = () => {
    if (!customNameDraft.trim() && !customImgDraft) {
      setCustomNotice('মার্কার নাম লিখুন অথবা ছবি দিন।');
      return;
    }
    onChange({
      symbolId: 'custom',
      customSymbolName: customNameDraft.trim() || 'আমার মার্কা',
      customSymbolImage: customImgDraft,
    });
    setCustomNotice('এই মার্কা স্লিপে যুক্ত হয়েছে।');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-full bg-civic text-white font-bold text-sm inline-flex items-center justify-center shrink-0">
            ২
          </span>
          <div>
            <h2 className="text-xl font-bold text-ink leading-tight">প্রার্থীর তথ্য</h2>
            <p className="text-sm text-ink-muted mt-0.5">
              নাম, পদ এবং আপনার নির্বাচনী মার্কা বেছে নিন।
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            onSpeak(
              'ধাপ দুই। প্রার্থীর তথ্য। প্রার্থীর নাম লিখুন, কোন পদে দাঁড়াচ্ছেন বেছে নিন এবং নিচের ছবিতে চাপ দিয়ে আপনার মার্কা নির্বাচন করুন।',
            )
          }
          className="inline-flex items-center gap-1.5 text-sm font-medium text-civic bg-civic-soft hover:bg-civic-soft/80 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          শুনুন
        </button>
      </div>

      {hasCandidateData && (
        <button
          type="button"
          onClick={onResetCandidate}
          className="text-sm font-semibold text-crimson hover:text-crimson-hover underline underline-offset-4 cursor-pointer"
        >
          অন্য প্রার্থী? আগের নাম, ছবি ও মার্কা মুছুন
        </button>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block text-sm font-semibold text-ink">
          প্রার্থীর নাম <span className="text-crimson">*</span>
          <input
            type="text"
            value={candidate.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="যেমন: মোঃ রহিম উদ্দিন"
            className="mt-1.5 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2.5 text-sm font-normal text-ink focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
          />
        </label>

        <div className="block text-sm font-semibold text-ink">
          কোন পদে? <span className="text-crimson">*</span>
          <select
            value={candidate.post}
            onChange={(e) => onChange({ post: e.target.value as CandidatePost })}
            className="mt-1.5 w-full rounded-lg border border-border-strong bg-surface px-3 py-2.5 text-sm font-normal text-ink focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
          >
            <option value="">— পদ বেছে নিন —</option>
            {POST_OPTIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {/* Visual Post Selector */}
        <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-2" role="group" aria-label="পদ">
          {POST_OPTIONS.map((p) => {
            const active = candidate.post === p.value;
            return (
              <button
                key={p.value}
                type="button"
                onClick={() => onChange({ post: p.value })}
                className={`py-2.5 px-3 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-civic text-white border-civic'
                    : 'bg-surface text-ink border-border-strong hover:bg-surface-subtle'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Symbol Picker */}
        <div className="sm:col-span-2 space-y-2.5 pt-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-ink">
              মার্কা (প্রতীক) <span className="text-crimson">*</span>
            </span>
            <span className="text-xs text-ink-soft">নিচের ছবিতে চাপ দিন</span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2" role="group" aria-label="মার্কা">
            {availableSymbols.map((sym) => {
              const active = candidate.symbolId === sym.id && !candidate.customSymbolImage;
              return (
                <button
                  key={sym.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      symbolId: sym.id,
                      customSymbolName: '',
                      customSymbolImage: '',
                    })
                  }
                  className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'border-civic bg-civic-soft text-civic ring-1 ring-civic'
                      : 'border-border-hair bg-surface text-ink hover:border-border-strong hover:bg-surface-subtle'
                  }`}
                >
                  <SymbolIcon id={sym.id} className="w-8 h-8" />
                  <span className="text-xs font-semibold leading-tight text-center">{sym.name}</span>
                </button>
              );
            })}
          </div>

          <details className="vp-details border border-border-hair rounded-xl bg-surface-subtle/40 overflow-hidden">
            <summary className="px-4 py-2.5 text-sm font-semibold text-ink flex items-center justify-between gap-2 hover:bg-surface-subtle transition-colors">
              <span>আমার মার্কা এখানে নেই</span>
              <ChevronDown className="w-4 h-4 text-ink-soft shrink-0" />
            </summary>
            <div className="px-4 pb-4 pt-3 border-t border-border-hair/60 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-sm font-medium text-ink">
                  মার্কার নাম লিখুন
                  <input
                    type="text"
                    value={customNameDraft}
                    onChange={(e) => setCustomNameDraft(e.target.value)}
                    placeholder="যেমন: আনারস"
                    className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
                  />
                </label>
                <div className="block text-sm font-medium text-ink">
                  মার্কার ছবি দিন
                  <input
                    ref={customSymbolInputRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleCustomSymbolUpload(f);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => customSymbolInputRef.current?.click()}
                    className="mt-1 w-full inline-flex items-center justify-center gap-2 border border-border-strong bg-surface hover:bg-surface-subtle text-ink text-sm font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4" />
                    ছবি বেছে নিন
                  </button>
                </div>
              </div>
              {customNotice && <p className="text-xs font-medium text-civic">{customNotice}</p>}
              <button
                type="button"
                onClick={applyCustomSymbol}
                className="w-full min-h-[46px] bg-civic hover:bg-civic-hover text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer"
              >
                এই মার্কা নিন
              </button>
            </div>
          </details>
        </div>

        {/* Candidate Photo Upload */}
        <div className="space-y-1.5">
          <span className="block text-sm font-semibold text-ink">
            প্রার্থীর ছবি <span className="font-normal text-ink-soft">(ইচ্ছা হলে)</span>
          </span>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handlePhotoUpload(f);
              e.target.value = '';
            }}
          />
          <div className="flex items-center gap-3">
            {candidate.photo && (
              <img
                src={candidate.photo}
                alt="প্রার্থীর ছবি"
                className="w-11 h-11 rounded-lg object-cover border border-border-strong shrink-0"
              />
            )}
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="inline-flex items-center gap-2 border border-border-strong bg-surface hover:bg-surface-subtle text-ink text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              <ImageIcon className="w-4 h-4" />
              ছবি বেছে নিন
            </button>
            {candidate.photo && (
              <button
                type="button"
                onClick={() => onChange({ photo: '' })}
                className="inline-flex items-center gap-1 text-sm font-semibold text-crimson hover:text-crimson-hover cursor-pointer"
              >
                <X className="w-4 h-4" />
                ছবি বাদ দিন
              </button>
            )}
          </div>
        </div>

        <label className="block text-sm font-semibold text-ink">
          ইউনিয়ন <span className="font-normal text-ink-soft">(ইচ্ছা হলে)</span>
          <input
            type="text"
            value={candidate.union}
            onChange={(e) => onChange({ union: e.target.value })}
            placeholder="যেমন: ৫ নং পাঁচথুবী ইউনিয়ন"
            className="mt-1.5 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2.5 text-sm font-normal text-ink focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
          />
        </label>
      </div>

      {/* Optional Extras */}
      <details className="vp-details border border-border-hair rounded-xl bg-surface overflow-hidden">
        <summary className="px-4 py-3 text-sm font-semibold text-ink flex items-center justify-between gap-2 hover:bg-surface-subtle transition-colors">
          <span>আরও (ইচ্ছা হলে): ভোটের তারিখ, স্লোগান</span>
          <ChevronDown className="w-4 h-4 text-ink-soft shrink-0" />
        </summary>
        <div className="px-4 pb-4 pt-3 border-t border-border-hair/60 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm font-medium text-ink">
            ভোটের তারিখ
            <input
              type="text"
              value={candidate.electionDate}
              onChange={(e) => onChange({ electionDate: e.target.value })}
              placeholder="যেমন: ২১ জানুয়ারি ২০২৭"
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
            />
          </label>
          <label className="block text-sm font-medium text-ink">
            উপরের ছোট লেখা
            <input
              type="text"
              value={candidate.topText}
              onChange={(e) => onChange({ topText: e.target.value })}
              placeholder="যেমন: বিসমিল্লাহির রাহমানির রাহিম"
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
            />
          </label>
          <label className="block text-sm font-medium text-ink sm:col-span-2">
            স্লোগান
            <input
              type="text"
              value={candidate.slogan}
              onChange={(e) => onChange({ slogan: e.target.value })}
              placeholder="আপনার মূল্যবান ভোট দিয়ে সেবা করার সুযোগ দিন"
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
            />
          </label>
        </div>
      </details>
    </div>
  );
};
