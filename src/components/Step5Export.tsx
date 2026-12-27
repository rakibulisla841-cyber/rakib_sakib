import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Download, Printer, Volume2 } from 'lucide-react';
import type {
  CandidateInfo,
  HouseGroup,
  MergeSuggestion,
  PressInfo,
  SlipOptions,
  Voter,
} from '../types/voter';
import { toBn } from '../utils/bangla';
import { exportVotersToExcel } from '../utils/parsers';
import { getSlipsPerPage } from './PrintSheetOverlay';
import { VoterSlipCard } from './VoterSlipCard';

interface Step5ExportProps {
  allVoters: Voter[];
  filteredVoters: Voter[];
  houseGroups: HouseGroup[];
  mergeSuggestions: MergeSuggestion[];
  mergedPairs: Record<string, boolean>;
  candidate: CandidateInfo;
  press: PressInfo;
  options: SlipOptions;
  qrDataUrl: string;
  onChangeOptions: (patch: Partial<SlipOptions>) => void;
  onToggleMergePair: (id: string, checked: boolean) => void;
  onOpenPrintSlips: () => void;
  onOpenHouseList: () => void;
  validationError: string;
  onSpeak: (text: string) => void;
}

export const Step5Export: React.FC<Step5ExportProps> = ({
  allVoters,
  filteredVoters,
  houseGroups,
  mergeSuggestions,
  mergedPairs,
  candidate,
  press,
  options,
  qrDataUrl,
  onChangeOptions,
  onToggleMergePair,
  onOpenPrintSlips,
  onOpenHouseList,
  validationError,
  onSpeak,
}) => {
  const [slipIdx, setSlipIdx] = useState(0);
  useEffect(() => {
    setSlipIdx(0);
  }, [filteredVoters.length, options.sortOrder]);

  const safeIdx = Math.min(slipIdx, Math.max(0, filteredVoters.length - 1));
  const activeSlipVoter = filteredVoters[safeIdx];
  const perPage = getSlipsPerPage(options);
  const totalPages = Math.ceil(filteredVoters.length / perPage);

  const uniqueAreas = useMemo(() => {
    const set = new Set<string>();
    allVoters.forEach((v) => {
      if (v.area && v.area.trim()) set.add(v.area.trim());
    });
    return Array.from(set);
  }, [allVoters]);

  const activeMergeCount = mergeSuggestions.filter((s) =>
    s.id in mergedPairs ? mergedPairs[s.id] : s.defaultChecked,
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-full bg-civic text-white font-bold text-sm inline-flex items-center justify-center shrink-0">
            ৫
          </span>
          <div>
            <h2 className="text-xl font-bold text-ink leading-tight">স্লিপের ফাইল নিন</h2>
            <p className="text-sm text-ink-muted mt-0.5">
              সম্পূর্ণ ফ্রি — কোনো পেমেন্ট বা সীমা নেই। সরাসরি প্রিন্ট বা PDF সেভ করুন।
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            onSpeak(
              'ধাপ পাঁচ। স্লিপের ফাইল নিন। এটি সম্পূর্ণ ফ্রি, কোনো পেমেন্ট নেই। চাইলে বাড়ি ধরে সাজাতে পারেন এবং বাড়ির বিতরণ তালিকা আলাদা প্রিন্ট করতে পারেন।',
            )
          }
          className="inline-flex items-center gap-1.5 text-sm font-medium text-civic bg-civic-soft hover:bg-civic-soft/80 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          শুনুন
        </button>
      </div>

      {/* Print Summary Strip (Zero-payment free plan!) */}
      <div className="grid grid-cols-3 gap-3 bg-surface-subtle border border-border-hair rounded-xl p-4 text-center">
        <div>
          <div className="text-xs text-ink-soft">মোট স্লিপ</div>
          <div className="text-xl font-bold text-ink tabular-nums mt-0.5">
            {toBn(filteredVoters.length)}
          </div>
        </div>
        <div className="border-x border-border-hair">
          <div className="text-xs text-ink-soft">A4 পাতা</div>
          <div className="text-xl font-bold text-ink tabular-nums mt-0.5">
            {toBn(totalPages)}
          </div>
        </div>
        <div>
          <div className="text-xs text-ink-soft">প্রতি পাতায়</div>
          <div className="text-xl font-bold text-ink tabular-nums mt-0.5">
            {toBn(perPage)}টি
          </div>
        </div>
      </div>

      {/* Live Serial Slip Preview (verifies real voter fields auto-populate in order) */}
      {activeSlipVoter && (
        <div className="border border-civic/25 bg-civic-soft/35 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink">
                সিরিয়াল অনুযায়ী আসল স্লিপ যাচাই করুন
              </h3>
              <p className="text-xs text-ink-muted tabular-nums">
                স্লিপ {toBn(safeIdx + 1)} / {toBn(filteredVoters.length)} · ক্রমিক নং{' '}
                {activeSlipVoter.serial}
              </p>
            </div>
            {filteredVoters.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeIdx === 0}
                  onClick={() => setSlipIdx((i) => Math.max(0, i - 1))}
                  aria-label="আগের স্লিপ"
                  className="inline-flex items-center gap-1 bg-surface border border-border-strong hover:bg-surface-subtle text-ink text-xs font-semibold px-2.5 py-1.5 rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  আগেরটি
                </button>
                <button
                  type="button"
                  disabled={safeIdx >= filteredVoters.length - 1}
                  onClick={() => setSlipIdx((i) => Math.min(filteredVoters.length - 1, i + 1))}
                  aria-label="পরের স্লিপ"
                  className="inline-flex items-center gap-1 bg-surface border border-border-strong hover:bg-surface-subtle text-ink text-xs font-semibold px-2.5 py-1.5 rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  পরেরটি
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
          <div className="max-w-[400px] mx-auto">
            <VoterSlipCard
              voter={activeSlipVoter}
              candidate={candidate}
              press={press}
              options={options}
              qrDataUrl={qrDataUrl}
            />
          </div>
        </div>
      )}

      {/* Sort Order: Serial vs House */}
      <fieldset className="space-y-3 border border-border-hair rounded-xl p-4 bg-surface">
        <legend className="text-sm font-bold text-ink px-1">স্লিপ কীভাবে সাজাবেন?</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label
            className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
              options.sortOrder === 'sl'
                ? 'border-civic bg-civic-soft/60'
                : 'border-border-hair hover:bg-surface-subtle'
            }`}
          >
            <input
              type="radio"
              name="ord"
              value="sl"
              checked={options.sortOrder === 'sl'}
              onChange={() => onChangeOptions({ sortOrder: 'sl' })}
              className="mt-1 accent-civic"
            />
            <span className="text-sm">
              <b className="block text-ink">ক্রমিক নম্বর ধরে</b>
              <span className="text-xs text-ink-soft">ভোটার তালিকা যেভাবে আছে</span>
            </span>
          </label>

          <label
            className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
              options.sortOrder === 'hs'
                ? 'border-civic bg-civic-soft/60'
                : 'border-border-hair hover:bg-surface-subtle'
            }`}
          >
            <input
              type="radio"
              name="ord"
              value="hs"
              checked={options.sortOrder === 'hs'}
              onChange={() => onChangeOptions({ sortOrder: 'hs' })}
              className="mt-1 accent-civic"
            />
            <span className="text-sm">
              <b className="block text-ink">বাড়ি ধরে</b>
              <span className="text-xs text-ink-soft">এক বাড়ির সবার স্লিপ একসাথে</span>
            </span>
          </label>
        </div>

        {options.sortOrder === 'hs' && (
          <div className="pt-2 space-y-3 border-t border-border-hair/60">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <p className="text-sm text-ink-muted">
                মোট <b className="text-ink tabular-nums">{toBn(houseGroups.length)}টি</b> আলাদা বাড়ি শনাক্ত হয়েছে।
              </p>
              <button
                type="button"
                onClick={onOpenHouseList}
                disabled={filteredVoters.length === 0}
                className="inline-flex items-center justify-center gap-2 bg-civic hover:bg-civic-hover text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Printer className="w-4 h-4" />
                বাড়ির তালিকা আলাদা প্রিন্ট করুন
              </button>
            </div>
            <p className="text-xs text-ink-soft">
              কোন বাড়িতে কে কে, আর স্লিপ দেওয়া হলে টিক দেওয়ার ঘর। এতে স্লিপ থাকে না — ছবি, মার্কা সহ স্লিপের জন্য নিচের লাল বোতাম।
            </p>

            {/* Fuzzy House Merge Suggestions */}
            {mergeSuggestions.length > 0 && (
              <details className="vp-details border border-border-hair rounded-lg bg-surface-subtle/50 overflow-hidden">
                <summary className="px-3.5 py-2.5 text-sm font-semibold text-ink flex items-center justify-between gap-2 hover:bg-surface-subtle">
                  <span>
                    একই বাড়ির বানান আলাদা? ({toBn(mergeSuggestions.length)}টি মিল · {toBn(activeMergeCount)}টি যুক্ত)
                  </span>
                  <ChevronDown className="w-4 h-4 text-ink-soft shrink-0" />
                </summary>
                <div className="px-3.5 pb-3 pt-2 border-t border-border-hair/60 space-y-2.5">
                  <p className="text-xs text-ink-muted leading-relaxed">
                    টিক দেওয়া থাকলে দুটিকে <b>একই বাড়ি</b> ধরা হবে। বানান আর পরিবার দুটোই মিললে আগে থেকে টিক দেওয়া আছে — ভুল হলে তুলে দিন। বাকিগুলোতে শুধু নিশ্চিত হলে টিক দিন (যেমন “রনির বাড়ি” আর “রানীর বাড়ি” আলাদা বাড়ি হতে পারে)।
                  </p>
                  <div className="space-y-2">
                    {mergeSuggestions.map((s) => {
                      const checked = s.id in mergedPairs ? mergedPairs[s.id] : s.defaultChecked;
                      return (
                        <label
                          key={s.id}
                          className="flex items-start gap-2.5 text-sm bg-surface border border-border-hair rounded-lg p-2.5 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => onToggleMergePair(s.id, e.target.checked)}
                            className="mt-1 accent-civic"
                          />
                          <div className="min-w-0">
                            <span className="font-semibold text-ink">
                              “{s.nameA}” ({toBn(s.countA)}) ও “{s.nameB}” ({toBn(s.countB)})
                            </span>
                            <span className="block text-xs text-ink-soft">{s.reason}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </details>
            )}
          </div>
        )}
      </fieldset>

      {validationError && (
        <p
          role="alert"
          className="text-sm font-semibold text-crimson bg-crimson-soft border border-crimson/25 rounded-xl px-4 py-3"
        >
          {validationError}
        </p>
      )}

      {/* Primary Action CTA — 100% Free, Zero Payment Gate */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={onOpenPrintSlips}
          className="flex-1 min-h-[52px] inline-flex items-center justify-center gap-2 bg-crimson hover:bg-crimson-hover text-white font-bold text-base px-6 py-3 rounded-xl transition-colors cursor-pointer"
        >
          <Printer className="w-5 h-5" />
          স্লিপের ফাইল তৈরি ও প্রিন্ট করুন (ফ্রি)
        </button>
        <button
          type="button"
          onClick={() => exportVotersToExcel(filteredVoters)}
          disabled={filteredVoters.length === 0}
          className="min-h-[52px] inline-flex items-center justify-center gap-2 bg-surface border border-border-strong hover:bg-surface-subtle text-ink font-semibold text-sm px-4 py-3 rounded-xl transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          Excel সংরক্ষণ
        </button>
      </div>

      {/* Checklist reminder if press or candidate name missing */}
      {(!candidate.name || !press.name || !press.mobile) && (
        <p className="text-xs text-amber-warn bg-amber-soft border border-amber-warn/20 rounded-lg px-3.5 py-2.5">
          টিপস: প্রিন্টের আগে প্রার্থীর নাম ({candidate.name ? 'সম্পন্ন' : 'বাকি'}), ছাপাখানার নাম ({press.name ? 'সম্পন্ন' : 'বাকি'}) এবং মোবাইল নম্বর ({press.mobile ? 'সম্পন্ন' : 'বাকি'}) পূরণ করা আছে কি না মিলিয়ে নিন।
        </p>
      )}

      {/* Partial Filters */}
      <details className="vp-details border border-border-hair rounded-xl bg-surface overflow-hidden">
        <summary className="px-4 py-3 text-sm font-semibold text-ink flex items-center justify-between gap-2 hover:bg-surface-subtle transition-colors">
          <span>সব না, কিছু স্লিপ চাই (এলাকা, নারী/পুরুষ)</span>
          <ChevronDown className="w-4 h-4 text-ink-soft shrink-0" />
        </summary>
        <div className="px-4 pb-4 pt-3 border-t border-border-hair/60 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm font-medium text-ink">
            ভোটার এলাকা
            <select
              value={options.filterArea}
              onChange={(e) => onChangeOptions({ filterArea: e.target.value })}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
            >
              <option value="">সব এলাকা</option>
              {uniqueAreas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium text-ink">
            নারী / পুরুষ
            <select
              value={options.filterGender}
              onChange={(e) =>
                onChangeOptions({ filterGender: e.target.value as '' | 'পুরুষ' | 'নারী' })
              }
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
            >
              <option value="">সবাই</option>
              <option value="পুরুষ">পুরুষ</option>
              <option value="নারী">নারী</option>
            </select>
          </label>

          <label className="block text-sm font-medium text-ink">
            কোন নম্বর থেকে
            <input
              type="text"
              inputMode="numeric"
              value={options.rangeFrom}
              onChange={(e) => onChangeOptions({ rangeFrom: e.target.value })}
              placeholder="প্রথম থেকে"
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
            />
          </label>

          <label className="block text-sm font-medium text-ink">
            কোন নম্বর পর্যন্ত
            <input
              type="text"
              inputMode="numeric"
              value={options.rangeTo}
              onChange={(e) => onChangeOptions({ rangeTo: e.target.value })}
              placeholder="শেষ পর্যন্ত"
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
            />
          </label>
        </div>
      </details>
    </div>
  );
};
