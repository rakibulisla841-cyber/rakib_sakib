import React from 'react';
import { ChevronDown, Handshake, Share2, Volume2 } from 'lucide-react';
import type {
  CandidateInfo,
  PressInfo,
  SealMode,
  ShowField,
  SlipOptions,
  SlipSize,
  Voter,
} from '../types/voter';
import { DESIGN_LIST } from '../utils/symbols';
import { VoterSlipCard } from './VoterSlipCard';

interface Step4DesignProps {
  previewVoter: Voter;
  candidate: CandidateInfo;
  press: PressInfo;
  options: SlipOptions;
  qrDataUrl: string;
  onChange: (patch: Partial<SlipOptions>) => void;
  onSpeak: (text: string) => void;
}

const SHOW_FIELD_ITEMS: { key: ShowField; label: string }[] = [
  { key: 'f', label: 'পিতা/স্বামী' },
  { key: 'm', label: 'মাতা' },
  { key: 'v', label: 'ভোটার নং' },
  { key: 'd', label: 'জন্ম তারিখ' },
  { key: 'o', label: 'পেশা' },
  { key: 'a', label: 'ঠিকানা' },
  { key: 'ar', label: 'ভোটার এলাকা' },
];

export const Step4Design: React.FC<Step4DesignProps> = ({
  previewVoter,
  candidate,
  press,
  options,
  qrDataUrl,
  onChange,
  onSpeak,
}) => {
  const activeDesignMeta = DESIGN_LIST.find((d) => d.id === options.design);
  const miniUnsupported = options.size === 'mn' && activeDesignMeta && !activeDesignMeta.supportsMini;

  const toggleField = (field: ShowField) => {
    const exists = options.showFields.includes(field);
    onChange({
      showFields: exists
        ? options.showFields.filter((f) => f !== field)
        : [...options.showFields, field],
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-full bg-civic text-white font-bold text-sm inline-flex items-center justify-center shrink-0">
            ৪
          </span>
          <div>
            <h2 className="text-xl font-bold text-ink leading-tight">নকশা বেছে নিন</h2>
            <p className="text-sm text-ink-muted mt-0.5">
              যেটা ভালো লাগে, চাপুন — ডানপাশে (বা নিচে) সাথে সাথে বদলে যাবে।
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            onSpeak(
              'ধাপ চার। নকশা বেছে নিন। ছয়টি পরিষ্কার নকশা থেকে যেকোনো একটি পছন্দ করুন। চাইলে স্লিপের মাপ, সিলের ছাপ এবং কিউআর কোড পরিবর্তন করতে পারেন।',
            )
          }
          className="inline-flex items-center gap-1.5 text-sm font-medium text-civic bg-civic-soft hover:bg-civic-soft/80 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          শুনুন
        </button>
      </div>

      {/* Inline Mobile Preview */}
      <div className="lg:hidden bg-surface-subtle border border-border-hair rounded-xl p-4">
        <p className="text-xs font-semibold text-ink-muted mb-2.5">আপনার স্লিপ এমন হবে:</p>
        <div className="max-w-[380px] mx-auto">
          <VoterSlipCard
            voter={previewVoter}
            candidate={candidate}
            press={press}
            options={options}
            qrDataUrl={qrDataUrl}
          />
        </div>
      </div>

      {/* Design Selector Grid */}
      <fieldset className="space-y-2.5">
        <legend className="text-sm font-semibold text-ink mb-2">যেটা ভালো লাগে, চাপুন</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DESIGN_LIST.map((d) => {
            const active = options.design === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => onChange({ design: d.id })}
                className={`text-left rounded-xl border p-3 transition-colors cursor-pointer space-y-2 ${
                  active
                    ? 'border-civic bg-civic-soft/50 ring-1 ring-civic'
                    : 'border-border-hair bg-surface hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-ink truncate">{d.name}</div>
                    <div className="text-xs text-ink-soft truncate">{d.subtitle}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-black/15"
                      style={{ backgroundColor: d.swatchPrimary }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-black/15"
                      style={{ backgroundColor: d.swatchAccent }}
                    />
                  </div>
                </div>
                <div className="pointer-events-none">
                  <VoterSlipCard
                    voter={previewVoter}
                    candidate={candidate}
                    press={press}
                    options={{ ...options, size: 'sm' }}
                    designOverride={d.id}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Optional Customization Panel */}
      <details className="vp-details border border-border-hair rounded-xl bg-surface overflow-hidden">
        <summary className="px-4 py-3 text-sm font-semibold text-ink flex items-center justify-between gap-2 hover:bg-surface-subtle transition-colors">
          <span>আরও (ইচ্ছা হলে): মাপ, সিলের ছাপ, QR কোড</span>
          <ChevronDown className="w-4 h-4 text-ink-soft shrink-0" />
        </summary>
        <div className="px-4 pb-5 pt-4 border-t border-border-hair/60 space-y-5">
          {/* Seal option */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-ink">
              মার্কায় সিলের ছাপ{' '}
              <span className="font-normal text-ink-soft">(ইচ্ছা হলে — ভোটার মনে রাখবেন কোথায় সিল দিতে হবে)</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: '', label: 'না' },
                  { value: 'seal', label: 'মার্কার ওপর সিলের ছাপ' },
                  { value: 'box', label: 'ব্যালটে যেভাবে — “এখানে সিল দিন” ঘর' },
                ] as { value: SealMode; label: string }[]
              ).map((item) => (
                <button
                  key={item.value || 'none'}
                  type="button"
                  onClick={() => onChange({ seal: item.value })}
                  className={`px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                    options.seal === item.value
                      ? 'bg-civic text-white border-civic'
                      : 'bg-surface text-ink border-border-strong hover:bg-surface-subtle'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-ink-soft">
              এটি আমাদের নিজের আঁকা ছাপ — নির্বাচন কমিশনের আসল সিলের নকল নয়।
            </p>
          </fieldset>

          {/* Ward & Center fallback overrides */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-sm font-semibold text-ink">
              ওয়ার্ড নং <span className="font-normal text-ink-soft">(তালিকায় না থাকলে)</span>
              <input
                type="text"
                value={options.overrideWard}
                onChange={(e) => onChange({ overrideWard: e.target.value })}
                placeholder="যেমন: ৯"
                className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
              />
            </label>
            <label className="block text-sm font-semibold text-ink">
              ভোটকেন্দ্র <span className="font-normal text-ink-soft">(তালিকায় না থাকলে)</span>
              <input
                type="text"
                value={options.overrideCenter}
                onChange={(e) => onChange({ overrideCenter: e.target.value })}
                placeholder="যেমন: চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়"
                className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
              />
            </label>
          </div>

          {/* Slip size */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-ink">স্লিপের মাপ</legend>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: 'sm', label: '৩.৫×২.১ ইঞ্চি — এক পাতায় ১০টি' },
                  { value: 'lg', label: '৩.৭৫×২.৬ ইঞ্চি — এক পাতায় ৮টি' },
                  { value: 'mn', label: 'ছোট ৩.৬×১.৫ ইঞ্চি — এক পাতায় ১৪টি, কম খরচ' },
                ] as { value: SlipSize; label: string }[]
              ).map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => onChange({ size: s.value })}
                  className={`px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                    options.size === s.value
                      ? 'bg-civic text-white border-civic'
                      : 'bg-surface text-ink border-border-strong hover:bg-surface-subtle'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            {miniUnsupported && (
              <p className="text-xs font-medium text-amber-warn bg-amber-soft px-3 py-2 rounded-lg">
                এই নকশা ছোট মাপে আঁটে না — ৩.৫×২.১ ইঞ্চিতে ছাপা হবে (এক পাতায় ১০টি)।
              </p>
            )}
          </fieldset>

          {/* Visible Fields */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-ink">স্লিপে যা থাকবে</legend>
            <div className="flex flex-wrap gap-2">
              {SHOW_FIELD_ITEMS.map((item) => {
                const active = options.showFields.includes(item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleField(item.key)}
                    className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-civic-soft text-civic border-civic font-semibold'
                        : 'bg-surface text-ink-muted border-border-hair hover:bg-surface-subtle'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {item.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* QR Code */}
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-semibold text-ink">
              QR কোড{' '}
              <span className="font-normal text-ink-soft">(ভোটার স্ক্যান করে আপনার প্রতিশ্রুতি দেখবেন)</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onChange({ qrMode: 'commit' })}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                  options.qrMode === 'commit'
                    ? 'bg-civic text-white border-civic'
                    : 'bg-surface text-ink border-border-strong hover:bg-surface-subtle'
                }`}
              >
                <Handshake className="w-4 h-4" />
                আমার প্রতিশ্রুতি পাতা
              </button>
              <button
                type="button"
                onClick={() => onChange({ qrMode: 'link' })}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                  options.qrMode === 'link'
                    ? 'bg-civic text-white border-civic'
                    : 'bg-surface text-ink border-border-strong hover:bg-surface-subtle'
                }`}
              >
                <Share2 className="w-4 h-4" />
                ফেসবুক / ভিডিও লিংক
              </button>
              <button
                type="button"
                onClick={() => onChange({ qrMode: 'none' })}
                className={`px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                  options.qrMode === 'none'
                    ? 'bg-civic text-white border-civic'
                    : 'bg-surface text-ink border-border-strong hover:bg-surface-subtle'
                }`}
              >
                QR চাই না
              </button>
            </div>

            {options.qrMode === 'commit' && (
              <div className="space-y-2">
                <p className="text-xs text-ink-soft">
                  স্ক্যান করলে আপনার নির্বাচনী প্রতিশ্রুতি ও পরিচিতি পাতা খুলবে।
                </p>
                <a
                  href="https://voteprochar.com/tools.html#commit"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-civic border border-civic/30 bg-civic-soft hover:bg-civic-soft/80 px-3.5 py-2 rounded-lg transition-colors"
                >
                  <Handshake className="w-4 h-4" />
                  প্রতিশ্রুতি পাতা বানান / বদলান
                </a>
              </div>
            )}

            {options.qrMode === 'link' && (
              <label className="block text-sm font-medium text-ink">
                লিংক
                <input
                  type="url"
                  value={options.qrLink}
                  onChange={(e) => onChange({ qrLink: e.target.value })}
                  placeholder="https://facebook.com/..."
                  className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
                />
              </label>
            )}
          </fieldset>
        </div>
      </details>
    </div>
  );
};
