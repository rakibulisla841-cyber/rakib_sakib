import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type {
  CandidateInfo,
  DesignId,
  PressInfo,
  SlipOptions,
  Voter,
} from '../types/voter';
import { getSymbolById, SealStampSvg, SymbolIcon } from '../utils/symbols';

export function useQrDataUrl(text: string): string {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!text) {
      setUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(text, {
      margin: 0,
      width: 120,
      color: { dark: '#111111', light: '#ffffff' },
    })
      .then((res) => {
        if (!cancelled) setUrl(res);
      })
      .catch(() => {
        if (!cancelled) setUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [text]);
  return url;
}

interface VoterSlipCardProps {
  voter: Voter;
  candidate: CandidateInfo;
  press: PressInfo;
  options: SlipOptions;
  qrDataUrl?: string;
  designOverride?: DesignId;
  forPrint?: boolean;
}

const DESIGN_STYLES: Record<
  DesignId,
  {
    outerBorder: string;
    headerBg: string;
    headerText: string;
    accentColor: string;
    symbolBoxBorder: string;
    symbolBoxBg: string;
    footerBg: string;
    footerText: string;
  }
> = {
  'classic-bw': {
    outerBorder: 'border-neutral-900',
    headerBg: 'bg-white border-b-2 border-neutral-900',
    headerText: 'text-neutral-900',
    accentColor: '#171717',
    symbolBoxBorder: 'border-neutral-900',
    symbolBoxBg: 'bg-white',
    footerBg: 'bg-neutral-100 border-t border-neutral-900',
    footerText: 'text-neutral-800',
  },
  'civic-green': {
    outerBorder: 'border-[#0e5a3e]',
    headerBg: 'bg-[#0e5a3e]',
    headerText: 'text-white',
    accentColor: '#0e5a3e',
    symbolBoxBorder: 'border-[#0e5a3e]',
    symbolBoxBg: 'bg-[#f4faf7]',
    footerBg: 'bg-[#ebf4f0] border-t border-[#0e5a3e]/40',
    footerText: 'text-[#0b3d2a]',
  },
  'national-red-green': {
    outerBorder: 'border-[#0b5e3c]',
    headerBg: 'bg-[#0b5e3c]',
    headerText: 'text-white',
    accentColor: '#c2272d',
    symbolBoxBorder: 'border-[#c2272d]',
    symbolBoxBg: 'bg-[#fff7f7]',
    footerBg: 'bg-[#c2272d]',
    footerText: 'text-white',
  },
  'royal-blue': {
    outerBorder: 'border-[#173f73]',
    headerBg: 'bg-[#173f73]',
    headerText: 'text-white',
    accentColor: '#173f73',
    symbolBoxBorder: 'border-[#173f73]',
    symbolBoxBg: 'bg-[#f0f6ff]',
    footerBg: 'bg-[#eaf1fb] border-t border-[#173f73]/30',
    footerText: 'text-[#13325b]',
  },
  'warm-amber': {
    outerBorder: 'border-[#9a3412]',
    headerBg: 'bg-[#9a3412]',
    headerText: 'text-[#fff7ed]',
    accentColor: '#9a3412',
    symbolBoxBorder: 'border-[#b45309]',
    symbolBoxBg: 'bg-[#fffbeb]',
    footerBg: 'bg-[#fef3c7] border-t border-[#d97706]',
    footerText: 'text-[#78350f]',
  },
  'compact-mono': {
    outerBorder: 'border-neutral-800',
    headerBg: 'bg-neutral-900',
    headerText: 'text-white',
    accentColor: '#1f2937',
    symbolBoxBorder: 'border-neutral-700',
    symbolBoxBg: 'bg-white',
    footerBg: 'bg-neutral-100 border-t border-neutral-400',
    footerText: 'text-neutral-800',
  },
};

export const VoterSlipCard: React.FC<VoterSlipCardProps> = ({
  voter,
  candidate,
  press,
  options,
  qrDataUrl,
  designOverride,
  forPrint = false,
}) => {
  const design = designOverride || options.design;
  const theme = DESIGN_STYLES[design];
  const isMini =
    options.size === 'mn' &&
    (design === 'classic-bw' || design === 'civic-green' || design === 'compact-mono');
  const isLarge = options.size === 'lg' && !isMini;

  const symbolMeta = getSymbolById(candidate.symbolId);
  const symbolLabel = candidate.customSymbolName || symbolMeta?.name || 'মার্কা';

  const effectiveWard = voter.ward || options.overrideWard;
  const effectiveCenter = voter.center || options.overrideCenter;

  const hasField = (f: SlipOptions['showFields'][number]) => options.showFields.includes(f);

  const pressLineParts = [
    press.name ? `ছাপাখানা: ${press.name}` : '',
    press.address,
    press.mobile ? `মোবা: ${press.mobile}` : '',
    press.printDate ? `তারিখ: ${press.printDate}` : '',
  ].filter(Boolean);

  const physicalDimensions: React.CSSProperties = forPrint
    ? isMini
      ? { width: '3.6in', height: '1.5in' }
      : isLarge
        ? { width: '3.75in', height: '2.6in' }
        : { width: '3.5in', height: '2.1in' }
    : { width: '100%', aspectRatio: isMini ? '3.6 / 1.5' : isLarge ? '3.75 / 2.6' : '3.5 / 2.1' };

  return (
    <div
      style={physicalDimensions}
      className={`bg-white border-[1.5px] ${theme.outerBorder} overflow-hidden flex flex-col justify-between text-[#111] select-none box-border ${
        forPrint ? 'rounded-none' : 'rounded-[3px] shadow-xs'
      }`}
    >
      {/* Top Header Strip */}
      <div
        className={`${theme.headerBg} ${theme.headerText} px-2 ${
          isMini ? 'py-[3px]' : 'py-[4px]'
        } flex items-center justify-between gap-1.5 leading-tight`}
      >
        <div className="min-w-0 flex-1">
          {candidate.topText && !isMini && (
            <div className="text-[7px] opacity-90 text-center leading-none mb-[1px] truncate">
              {candidate.topText}
            </div>
          )}
          <div className="flex items-baseline justify-between gap-1">
            <span className={`${isMini ? 'text-[8.5px]' : 'text-[10px]'} font-bold truncate`}>
              {candidate.union || 'ইউনিয়ন পরিষদ নির্বাচন'}
            </span>
            <span className={`${isMini ? 'text-[7.5px]' : 'text-[8.5px]'} font-semibold shrink-0 tabular-nums`}>
              {effectiveWard ? `ওয়ার্ড নং ${effectiveWard}` : 'ভোটার স্লিপ'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Body */}
      <div className={`flex-1 flex items-stretch gap-1.5 px-2 ${isMini ? 'py-1' : 'py-1.5'} min-h-0`}>
        {/* Left: Voter Details */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div className="space-y-[1.5px]">
            <div className="flex items-baseline gap-1 leading-tight">
              <span
                style={{ backgroundColor: theme.accentColor }}
                className="text-white text-[8px] font-bold px-1 py-[0.5px] rounded-[2px] shrink-0 tabular-nums"
              >
                ক্রমিক: {voter.serial || '—'}
              </span>
              <span
                className={`font-bold ${
                  isMini ? 'text-[9.5px]' : isLarge ? 'text-[12px]' : 'text-[10.5px]'
                } truncate`}
              >
                {voter.name || 'ভোটারের নাম'}
              </span>
            </div>

            <div
              className={`${
                isMini ? 'text-[6.8px] leading-[1.22]' : isLarge ? 'text-[8.2px] leading-[1.26]' : 'text-[7.2px] leading-[1.2]'
              } text-neutral-800 space-y-[0.5px]`}
            >
              {hasField('f') && voter.fatherOrHusband && (
                <div className="truncate">
                  <span className="font-semibold">পিতা/স্বামী:</span> {voter.fatherOrHusband}
                </div>
              )}
              {hasField('m') && voter.mother && (
                <div className="truncate">
                  <span className="font-semibold">মাতা:</span> {voter.mother}
                </div>
              )}
              {(hasField('v') && voter.voterNo) || (hasField('d') && voter.dob) ? (
                <div className="truncate tabular-nums">
                  {hasField('v') && voter.voterNo && (
                    <span>
                      <span className="font-semibold">ভোটার নং:</span> {voter.voterNo}
                    </span>
                  )}
                  {hasField('v') && voter.voterNo && hasField('d') && voter.dob && ' · '}
                  {hasField('d') && voter.dob && (
                    <span>
                      <span className="font-semibold">জন্ম:</span> {voter.dob}
                    </span>
                  )}
                </div>
              ) : null}
              {((hasField('o') && voter.occupation && !isMini) || (hasField('ar') && voter.area && !isMini)) && (
                <div className="truncate">
                  {hasField('o') && voter.occupation && (
                    <span>
                      <span className="font-semibold">পেশা:</span> {voter.occupation}
                    </span>
                  )}
                  {hasField('o') && voter.occupation && hasField('ar') && voter.area && ' · '}
                  {hasField('ar') && voter.area && (
                    <span>
                      <span className="font-semibold">এলাকা:</span> {voter.area}
                    </span>
                  )}
                </div>
              )}
              {hasField('a') && voter.address && (
                <div className={isMini ? 'truncate' : 'line-clamp-2'}>
                  <span className="font-semibold">ঠিকানা:</span> {voter.address}
                </div>
              )}
              {effectiveCenter && (
                <div className="truncate font-semibold text-neutral-900">
                  কেন্দ্র: {effectiveCenter}
                </div>
              )}
            </div>
          </div>

          {/* Candidate appeal strip */}
          <div className="border-t border-dashed border-neutral-300 pt-[2px] mt-[2px] flex items-center gap-1.5 min-w-0">
            {candidate.photo && !isMini && (
              <img
                src={candidate.photo}
                alt={candidate.name || 'প্রার্থী'}
                className={`${
                  isLarge ? 'w-7 h-7' : 'w-6 h-6'
                } object-cover rounded-[2px] border border-neutral-400 shrink-0`}
              />
            )}
            <div className="min-w-0 leading-tight">
              <div className={`${isMini ? 'text-[7px]' : 'text-[8px]'} font-bold truncate`}>
                {candidate.name || 'প্রার্থীর নাম'}{' '}
                <span className="font-normal text-neutral-600">
                  ({(candidate.post || 'পদপ্রার্থী').replace(' পদপ্রার্থী', '')})
                </span>
              </div>
              {!isMini && (
                <div className="text-[6.8px] text-neutral-600 truncate">
                  {candidate.slogan || 'আপনার মূল্যবান ভোট দিয়ে সেবা করার সুযোগ দিন'}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Symbol Box + Optional Seal + Optional QR */}
        <div
          className="flex flex-col items-center justify-between gap-1 shrink-0"
          style={{ width: isMini ? '54px' : isLarge ? '74px' : '64px' }}
        >
          <div
            className={`w-full border ${theme.symbolBoxBorder} ${theme.symbolBoxBg} rounded-[2px] p-1 flex flex-col items-center justify-center relative flex-1 min-h-0`}
          >
            {options.seal === 'box' && (
              <div className="text-[6px] font-bold text-[#b91c1c] leading-none mb-[1px]">
                এখানে সিল দিন
              </div>
            )}
            <div className="relative flex items-center justify-center">
              {candidate.customSymbolImage ? (
                <img
                  src={candidate.customSymbolImage}
                  alt={symbolLabel}
                  className={`${isMini ? 'w-7 h-7' : isLarge ? 'w-10 h-10' : 'w-8 h-8'} object-contain`}
                />
              ) : (
                <span style={{ color: theme.accentColor }}>
                  <SymbolIcon
                    id={candidate.symbolId || 'football'}
                    className={isMini ? 'w-7 h-7' : isLarge ? 'w-10 h-10' : 'w-8 h-8'}
                  />
                </span>
              )}
              {options.seal === 'seal' && (
                <div className="absolute inset-0 flex items-center justify-center opacity-75 rotate-[-14deg] pointer-events-none">
                  <SealStampSvg className={isMini ? 'w-7 h-7' : 'w-9 h-9'} />
                </div>
              )}
            </div>
            <div
              className={`${isMini ? 'text-[7px]' : 'text-[8px]'} font-bold text-center leading-tight mt-[1px] truncate max-w-full`}
              style={{ color: theme.accentColor }}
            >
              {symbolLabel}
            </div>
          </div>

          {!isMini && options.qrMode !== 'none' && qrDataUrl && (
            <div className="flex items-center gap-1 w-full justify-center bg-white border border-neutral-300 rounded-[2px] p-[2px]">
              <img
                src={qrDataUrl}
                alt="QR"
                className={`${isLarge ? 'w-7 h-7' : 'w-6 h-6'} shrink-0`}
              />
              <span className="text-[5.5px] leading-tight text-neutral-700 font-medium">
                {options.qrMode === 'commit' ? 'প্রতিশ্রুতি দেখুন' : 'ভিডিও দেখুন'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Legal Press Footer */}
      <div
        className={`${theme.footerBg} ${theme.footerText} px-2 py-[2px] flex items-center justify-between gap-1.5 text-[6px] leading-tight`}
      >
        <span className="truncate">
          {pressLineParts.length > 0
            ? pressLineParts.join(' · ')
            : 'ছাপাখানার নাম, ঠিকানা ও নম্বর ধাপ ৩-এ দিন'}
        </span>
        {candidate.electionDate && (
          <span className="font-semibold shrink-0 tabular-nums">
            ভোট: {candidate.electionDate}
          </span>
        )}
      </div>
    </div>
  );
};
