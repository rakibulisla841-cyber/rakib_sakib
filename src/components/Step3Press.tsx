import React from 'react';
import { ChevronDown, Volume2 } from 'lucide-react';
import type { PressInfo } from '../types/voter';

interface Step3PressProps {
  press: PressInfo;
  onChange: (patch: Partial<PressInfo>) => void;
  onSpeak: (text: string) => void;
}

export const Step3Press: React.FC<Step3PressProps> = ({ press, onChange, onSpeak }) => {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-full bg-civic text-white font-bold text-sm inline-flex items-center justify-center shrink-0">
            ৩
          </span>
          <div>
            <h2 className="text-xl font-bold text-ink leading-tight">কোথায় ছাপাবেন?</h2>
            <p className="text-sm text-ink-muted mt-0.5">
              ছাপাখানার (দোকানের) নাম ও নম্বর স্লিপে থাকা নিয়মে বাধ্যতামূলক।
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            onSpeak(
              'ধাপ তিন। কোথায় ছাপাবেন। আচরণবিধি অনুযায়ী ভোটার স্লিপে ছাপাখানার নাম, ঠিকানা, মোবাইল নম্বর ও ছাপার তারিখ থাকা বাধ্যতামূলক।',
            )
          }
          className="inline-flex items-center gap-1.5 text-sm font-medium text-civic bg-civic-soft hover:bg-civic-soft/80 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          শুনুন
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block text-sm font-semibold text-ink">
          ছাপাখানার নাম <span className="text-crimson">*</span>
          <input
            type="text"
            value={press.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="যেমন: মা প্রিন্টার্স"
            className="mt-1.5 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2.5 text-sm font-normal text-ink focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
          />
        </label>

        <label className="block text-sm font-semibold text-ink">
          ঠিকানা <span className="text-crimson">*</span>
          <input
            type="text"
            value={press.address}
            onChange={(e) => onChange({ address: e.target.value })}
            placeholder="যেমন: বাজার রোড, চান্দিনা"
            className="mt-1.5 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2.5 text-sm font-normal text-ink focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
          />
        </label>

        <label className="block text-sm font-semibold text-ink">
          মোবাইল নম্বর <span className="text-crimson">*</span>
          <input
            type="tel"
            inputMode="tel"
            value={press.mobile}
            onChange={(e) => onChange({ mobile: e.target.value })}
            placeholder="যেমন: ০১৭০০-০০০০০০"
            className="mt-1.5 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2.5 text-sm font-normal tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
          />
        </label>

        <label className="block text-sm font-semibold text-ink">
          ছাপার তারিখ
          <input
            type="text"
            value={press.printDate}
            onChange={(e) => onChange({ printDate: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2.5 text-sm font-normal tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
          />
        </label>
      </div>

      <details className="vp-details border border-border-hair rounded-xl bg-surface-subtle/50 overflow-hidden">
        <summary className="px-4 py-3 text-sm font-semibold text-ink flex items-center justify-between gap-2 hover:bg-surface-subtle transition-colors">
          <span>স্লিপের নিয়ম জেনে নিন</span>
          <ChevronDown className="w-4 h-4 text-ink-soft shrink-0" />
        </summary>
        <div className="px-4 pb-4 pt-2 border-t border-border-hair/60 text-sm text-ink-muted leading-relaxed">
          আচরণবিধি অনুযায়ী ভোটার স্লিপে ছাপাখানার নাম, ঠিকানা, নম্বর ও ছাপার তারিখ থাকতে হয়। স্লিপ সর্বোচ্চ <b>৫×৩ ইঞ্চি</b>, আর ভোটকেন্দ্রের <b>৪০০ গজের মধ্যে</b> বিতরণ করা যাবে না।
        </div>
      </details>
    </div>
  );
};
