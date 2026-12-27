import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Printer, X } from 'lucide-react';
import type {
  CandidateInfo,
  HouseGroup,
  PressInfo,
  PrintPreviewMode,
  SlipOptions,
  Voter,
} from '../types/voter';
import { toBn } from '../utils/bangla';
import { VoterSlipCard } from './VoterSlipCard';

interface PrintSheetOverlayProps {
  mode: PrintPreviewMode;
  onClose: () => void;
  voters: Voter[];
  houseGroups: HouseGroup[];
  candidate: CandidateInfo;
  press: PressInfo;
  options: SlipOptions;
  qrDataUrl: string;
}

export function getSlipsPerPage(options: SlipOptions): number {
  const supportsMini =
    options.design === 'classic-bw' ||
    options.design === 'civic-green' ||
    options.design === 'compact-mono';
  if (options.size === 'mn' && supportsMini) return 14;
  if (options.size === 'lg') return 8;
  return 10;
}

export const PrintSheetOverlay: React.FC<PrintSheetOverlayProps> = ({
  mode,
  onClose,
  voters,
  houseGroups,
  candidate,
  press,
  options,
  qrDataUrl,
}) => {
  const perPage = getSlipsPerPage(options);
  const [previewPage, setPreviewPage] = useState(0);

  useEffect(() => {
    setPreviewPage(0);
  }, [mode, voters.length]);

  const slipPages = useMemo(() => {
    const pages: Voter[][] = [];
    for (let i = 0; i < voters.length; i += perPage) {
      pages.push(voters.slice(i, i + perPage));
    }
    return pages;
  }, [voters, perPage]);

  if (!mode) return null;

  const totalPages = mode === 'slips' ? slipPages.length : 1;
  const safePageIdx = Math.min(previewPage, Math.max(0, slipPages.length - 1));

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* Screen Modal Preview */}
      <div className="no-print fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex flex-col">
        <div className="bg-surface border-b border-border-hair px-4 md:px-6 py-3 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base md:text-lg font-bold text-ink truncate">
              {mode === 'slips'
                ? `A4 প্রিন্ট প্রিভিউ — মোট ${toBn(voters.length)}টি স্লিপ (${toBn(totalPages)} পাতা)`
                : `বাড়িভিত্তিক বিতরণ তালিকা — মোট ${toBn(houseGroups.length)}টি বাড়ি`}
            </h2>
            <p className="text-xs text-ink-soft truncate">
              {mode === 'slips'
                ? `প্রতি পাতায় ${toBn(perPage)}টি স্লিপ · কাটার দাগসহ · প্রিন্ট ডায়ালগে “Save as PDF” দিলে PDF সেভ হবে`
                : 'প্রতিটি বাড়ির পাশে স্লিপ দেওয়ার পর টিক দেওয়ার ঘর রাখা হয়েছে'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 bg-crimson hover:bg-crimson-hover text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              প্রিন্ট / PDF সেভ করুন
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border-hair text-ink-muted hover:bg-surface-subtle transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 flex flex-col items-center gap-4">
          {mode === 'slips' && slipPages.length > 1 && (
            <div className="flex items-center gap-3 bg-surface border border-border-hair px-3 py-1.5 rounded-lg text-sm">
              <button
                type="button"
                disabled={safePageIdx === 0}
                onClick={() => setPreviewPage((p) => Math.max(0, p - 1))}
                className="p-1 rounded hover:bg-surface-subtle disabled:opacity-35 cursor-pointer"
                aria-label="আগের পাতা"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="tabular-nums font-medium text-ink">
                পাতা {toBn(safePageIdx + 1)} / {toBn(slipPages.length)}
              </span>
              <button
                type="button"
                disabled={safePageIdx >= slipPages.length - 1}
                onClick={() => setPreviewPage((p) => Math.min(slipPages.length - 1, p + 1))}
                className="p-1 rounded hover:bg-surface-subtle disabled:opacity-35 cursor-pointer"
                aria-label="পরের পাতা"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {mode === 'slips' ? (
            <div className="bg-white shadow-lg border border-border-hair p-5 md:p-6 w-full max-w-[820px]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(slipPages[safePageIdx] || []).map((voter) => (
                  <div
                    key={voter.id}
                    className="border border-dashed border-neutral-400 p-[3px] flex items-center justify-center"
                  >
                    <VoterSlipCard
                      voter={voter}
                      candidate={candidate}
                      press={press}
                      options={options}
                      qrDataUrl={qrDataUrl}
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white shadow-lg border border-border-hair p-6 md:p-8 w-full max-w-[820px]">
              <HouseListPrintableContent
                houseGroups={houseGroups}
                candidate={candidate}
                options={options}
              />
            </div>
          )}
        </div>
      </div>

      {/* Actual Native Print Output Container (All Pages!) */}
      <div className="print-only">
        {mode === 'slips' ? (
          slipPages.map((pageVoters, pageIdx) => (
            <div key={pageIdx} className="print-sheet-page">
              <div className="grid grid-cols-2 gap-[2.5mm] justify-items-center content-start pt-[1mm]">
                {pageVoters.map((voter) => (
                  <div
                    key={voter.id}
                    className="print-slip-cell border border-dashed border-neutral-400 p-[1.5mm]"
                  >
                    <VoterSlipCard
                      voter={voter}
                      candidate={candidate}
                      press={press}
                      options={options}
                      qrDataUrl={qrDataUrl}
                      forPrint
                    />
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="print-sheet-page p-2">
            <HouseListPrintableContent
              houseGroups={houseGroups}
              candidate={candidate}
              options={options}
            />
          </div>
        )}
      </div>
    </>
  );
};

interface HouseListPrintableProps {
  houseGroups: HouseGroup[];
  candidate: CandidateInfo;
  options: SlipOptions;
}

const HouseListPrintableContent: React.FC<HouseListPrintableProps> = ({
  houseGroups,
  candidate,
  options,
}) => {
  const totalVoters = houseGroups.reduce((sum, g) => sum + g.voters.length, 0);
  return (
    <div className="text-neutral-900">
      <div className="border-b-2 border-neutral-900 pb-3 mb-4 flex items-end justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold leading-tight">বাড়িভিত্তিক ভোটার স্লিপ বিতরণ তালিকা</h3>
          <p className="text-xs text-neutral-700 mt-1">
            {candidate.union || 'ইউনিয়ন পরিষদ নির্বাচন'}
            {options.overrideWard ? ` · ওয়ার্ড নং ${options.overrideWard}` : ''}
            {candidate.name ? ` · প্রার্থী: ${candidate.name}` : ''}
          </p>
        </div>
        <div className="text-right text-xs tabular-nums">
          <div>
            মোট বাড়ি: <b>{toBn(houseGroups.length)}টি</b>
          </div>
          <div>
            মোট ভোটার: <b>{toBn(totalVoters)} জন</b>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {houseGroups.map((group, idx) => (
          <div
            key={group.key}
            className="house-print-group border border-neutral-400 rounded-[2px] overflow-hidden"
          >
            <div className="bg-neutral-100 border-b border-neutral-400 px-3 py-1.5 flex items-center justify-between text-xs font-bold">
              <span>
                {toBn(idx + 1)}. {group.displayName} ({toBn(group.voters.length)} জন)
              </span>
              <span className="font-normal text-neutral-700">☐ সব স্লিপ দেওয়া হয়েছে</span>
            </div>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-300 text-neutral-600 text-left">
                  <th className="py-1 px-2 w-14">ক্রমিক</th>
                  <th className="py-1 px-2">ভোটারের নাম</th>
                  <th className="py-1 px-2">পিতা / স্বামী</th>
                  <th className="py-1 px-2 w-24 text-center">স্লিপ দেওয়া</th>
                </tr>
              </thead>
              <tbody>
                {group.voters.map((v) => (
                  <tr key={v.id} className="border-b border-neutral-200 last:border-b-0">
                    <td className="py-1 px-2 tabular-nums font-medium">{v.serial}</td>
                    <td className="py-1 px-2 font-medium">{v.name}</td>
                    <td className="py-1 px-2 text-neutral-700">{v.fatherOrHusband || '—'}</td>
                    <td className="py-1 px-2 text-center">
                      <span className="inline-block w-3.5 h-3.5 border border-neutral-700 rounded-[2px]" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
};
