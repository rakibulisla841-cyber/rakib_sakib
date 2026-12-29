import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  HandCoins,
  PhoneCall,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { HADIYA_SEND_MONEY_NUMBER, HadiyaRecord } from '../types/org';
import { formatBanglaTaka } from '../utils/formatters';
import { submitHadiyaPayment } from '../services/orgService';

interface HadiyaViewProps {
  records: HadiyaRecord[];
  onRefresh: () => Promise<void>;
}

const STATUS_META = {
  due: { label: 'বকেয়া', cls: 'bg-due-soft text-due', icon: Clock },
  submitted: { label: 'যাচাই চলছে', cls: 'bg-gold-soft text-amber-800', icon: Clock },
  paid: { label: 'পরিশোধিত', cls: 'bg-forest-soft text-forest', icon: CheckCircle2 },
};

const METHOD_META: Record<
  'bKash' | 'Nagad' | 'Rocket' | 'Cash',
  {
    label: string;
    ussd: string;
    accentClass: string;
    activeClass: string;
    hint: string;
  }
> = {
  bKash: {
    label: 'বিকাশ',
    ussd: '*247#',
    accentClass: 'text-[#c2105f] bg-[#fdebf3]',
    activeClass: 'bg-[#e2136e] border-[#e2136e] text-white',
    hint: 'বিকাশ অ্যাপ অথবা *247# ডায়াল করে Send Money (সেন্ড মানি) করুন।',
  },
  Nagad: {
    label: 'নগদ',
    ussd: '*167#',
    accentClass: 'text-[#c96200] bg-[#fff3e6]',
    activeClass: 'bg-[#f6921e] border-[#f6921e] text-white',
    hint: 'নগদ অ্যাপ অথবা *167# ডায়াল করে Send Money (সেন্ড মানি) করুন।',
  },
  Rocket: {
    label: 'রকেট',
    ussd: '*322#',
    accentClass: 'text-[#6f2576] bg-[#f4ebf6]',
    activeClass: 'bg-[#8c3494] border-[#8c3494] text-white',
    hint: 'রকেট অ্যাপ অথবা *322# ডায়াল করে Send Money (সেন্ড মানি) করুন।',
  },
  Cash: {
    label: 'হাতে নগদ',
    ussd: '',
    accentClass: 'text-forest bg-forest-soft',
    activeClass: 'bg-forest border-forest text-white',
    hint: 'কোষাধ্যক্ষের কাছে নগদ জমা দিয়ে রশিদ নম্বর লিখুন।',
  },
};

export const HadiyaView: React.FC<HadiyaViewProps> = ({ records, onRefresh }) => {
  const [payingItem, setPayingItem] = useState<HadiyaRecord | null>(null);
  const [method, setMethod] = useState<'bKash' | 'Nagad' | 'Rocket' | 'Cash'>('bKash');
  const [txRef, setTxRef] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmedTx, setConfirmedTx] = useState<{
    month: string;
    amount: number;
    method: 'bKash' | 'Nagad' | 'Rocket' | 'Cash';
    txRef: string;
    senderPhone: string;
  } | null>(null);

  const totalDue = records
    .filter((r) => r.status === 'due')
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);

  const totalPaid = records
    .filter((r) => r.status === 'paid')
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);

  const copyText = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const openPaymentModal = (rec: HadiyaRecord) => {
    setPayingItem(rec);
    setConfirmedTx(null);
    setError('');
    setTxRef(rec.txRef || '');
    setMethod((rec.method as 'bKash' | 'Nagad' | 'Rocket' | 'Cash') || 'bKash');
    const match = (rec.note || '').match(/01\d{9}/);
    setSenderPhone(match ? match[0] : '');
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingItem) return;
    const cleanTx = txRef.trim().toUpperCase().replace(/\s+/g, '');
    if (method !== 'Cash') {
      if (cleanTx.length < 6 || !/^[A-Z0-9-]+$/.test(cleanTx)) {
        setError('সঠিক ট্রানজেকশন আইডি (কমপক্ষে ৬ অক্ষর/সংখ্যা) লিখুন।');
        return;
      }
    } else if (cleanTx.length < 3) {
      setError('রশিদ নম্বর বা সংক্ষিপ্ত রেফারেন্স লিখুন।');
      return;
    }

    const noteText =
      method === 'Cash'
        ? senderPhone.trim()
          ? `নগদ প্রদান (${senderPhone.trim()})`
          : 'নগদ প্রদান'
        : senderPhone.trim()
        ? `সেন্ড মানি: ${HADIYA_SEND_MONEY_NUMBER} | প্রেরক: ${senderPhone.trim()}`
        : `সেন্ড মানি: ${HADIYA_SEND_MONEY_NUMBER}`;

    setSubmitting(true);
    setError('');
    try {
      await submitHadiyaPayment({
        id: payingItem.id,
        method,
        txRef: cleanTx,
        note: noteText.slice(0, 240),
      });
      setConfirmedTx({
        month: payingItem.month,
        amount: payingItem.amount,
        method,
        txRef: cleanTx,
        senderPhone: senderPhone.trim(),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'তথ্য পাঠানো যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const activeMethod = METHOD_META[method];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-forest">হাদিয়া হিসাব</h1>
        <p className="text-sm text-ink-muted">আপনার মাসিক হাদিয়া ও সেন্ড মানি পরিশোধ</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-lavender border border-lavender-border rounded-2xl p-5">
          <p className="text-sm text-ink-muted font-medium">মোট বকেয়া</p>
          <p className="text-[26px] font-bold text-due mt-1 tabular-nums">
            {formatBanglaTaka(totalDue)}
          </p>
        </div>
        <div className="bg-forest-tint border border-forest-soft rounded-2xl p-5">
          <p className="text-sm text-ink-muted font-medium">মোট পরিশোধিত</p>
          <p className="text-[26px] font-bold text-forest mt-1 tabular-nums">
            {formatBanglaTaka(totalPaid)}
          </p>
        </div>
      </div>

      {/* Official Send Money Number Card */}
      <section className="bg-white rounded-2xl border border-forest/25 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-forest-soft text-forest flex items-center justify-center shrink-0">
            <Send className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-ink-muted">
              অফিসিয়াল সেন্ড মানি নম্বর (বিকাশ / নগদ / রকেট)
            </p>
            <p className="text-xl font-bold text-forest tracking-wide tabular-nums mt-0.5">
              {HADIYA_SEND_MONEY_NUMBER}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void copyText(HADIYA_SEND_MONEY_NUMBER, 'header-num')}
          className="min-h-[42px] px-4 rounded-xl bg-forest-soft hover:bg-[#d6ede9] text-forest font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          {copiedKey === 'header-num' ? (
            <>
              <Check className="w-4 h-4" />
              <span>কপি হয়েছে</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span>নম্বর কপি করুন</span>
            </>
          )}
        </button>
      </section>

      {records.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border-hair p-10 text-center space-y-2">
          <HandCoins className="w-10 h-10 text-ink-soft mx-auto" />
          <p className="font-semibold text-ink">কোনো হাদিয়া হিসাব এখনো যুক্ত হয়নি</p>
          <p className="text-sm text-ink-muted">
            অ্যাডমিন মাসিক হাদিয়া যুক্ত করলে এখানে তালিকা ও সেন্ড মানি পরিশোধের বাটন দেখা যাবে।
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {records.map((rec) => {
            const meta = STATUS_META[rec.status];
            const Icon = meta.icon;
            return (
              <div
                key={rec.id}
                className="bg-white rounded-2xl border border-border-hair p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-bold text-[16.5px] text-ink">{rec.month}</h2>
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${meta.cls}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-xl font-bold tabular-nums text-forest">
                    {formatBanglaTaka(rec.amount)}
                  </p>
                  {rec.txRef && (
                    <p className="text-xs text-ink-soft tabular-nums">
                      মাধ্যম: {rec.method === 'Cash' ? 'নগদ' : rec.method || '—'} · TrxID:{' '}
                      <strong className="text-ink">{rec.txRef}</strong>
                    </p>
                  )}
                  {rec.note && <p className="text-xs text-ink-muted">{rec.note}</p>}
                </div>

                {rec.status !== 'paid' && (
                  <button
                    type="button"
                    onClick={() => openPaymentModal(rec)}
                    className="min-h-[44px] px-5 rounded-xl bg-forest text-white font-semibold text-sm hover:bg-forest-mid cursor-pointer shrink-0"
                  >
                    {rec.status === 'submitted' ? 'TrxID আপডেট করুন' : 'পরিশোধ করুন'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Guided Send Money Checkout Modal */}
      {payingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-white rounded-3xl overflow-hidden soft-card my-auto">
            {/* Modal Header */}
            <div className="bg-forest px-5 py-4 text-white flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">হাদিয়া পেমেন্ট চেকআউট</h2>
                <p className="text-xs text-gold-bright tabular-nums mt-0.5">
                  {payingItem.month} · পরিশোধযোগ্য {formatBanglaTaka(payingItem.amount)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPayingItem(null);
                  setConfirmedTx(null);
                }}
                aria-label="বন্ধ করুন"
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {confirmedTx ? (
              /* Confirmation Receipt State */
              <div className="p-6 text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-forest-soft text-forest flex items-center justify-center">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-forest">পেমেন্ট তথ্য জমা হয়েছে!</h3>
                  <p className="text-sm text-ink-muted mt-1 leading-relaxed">
                    আপনার ট্রানজেকশন আইডি সংরক্ষিত হয়েছে। অ্যাডমিন{' '}
                    <span className="tabular-nums font-semibold">{HADIYA_SEND_MONEY_NUMBER}</span>{' '}
                    নম্বরে টাকা মিলিয়ে চূড়ান্তভাবে <strong>পরিশোধিত</strong> নিশ্চিত করবেন।
                  </p>
                </div>

                <div className="bg-canvas rounded-2xl border border-border-hair p-4 text-left text-sm space-y-2">
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">মাস</span>
                    <span className="font-semibold text-ink">{confirmedTx.month}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">পরিমাণ</span>
                    <span className="font-bold text-forest tabular-nums">
                      {formatBanglaTaka(confirmedTx.amount)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">মাধ্যম</span>
                    <span className="font-semibold text-ink">
                      {METHOD_META[confirmedTx.method].label}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">প্রাপক নম্বর</span>
                    <span className="font-semibold text-ink tabular-nums">
                      {HADIYA_SEND_MONEY_NUMBER}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">ট্রানজেকশন আইডি</span>
                    <span className="font-bold text-forest tabular-nums">{confirmedTx.txRef}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">অবস্থা</span>
                    <span className="px-2 py-0.5 rounded bg-gold-soft text-amber-800 text-xs font-bold">
                      যাচাই চলছে
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPayingItem(null);
                    setConfirmedTx(null);
                  }}
                  className="w-full min-h-[48px] rounded-2xl bg-forest hover:bg-forest-mid text-white font-bold cursor-pointer"
                >
                  ঠিক আছে
                </button>
              </div>
            ) : (
              /* Send Money + TrxID Input Form */
              <form onSubmit={handlePaySubmit} className="p-5 space-y-4">
                {/* Payment Method Picker */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-forest">ধাপ ১: পেমেন্ট মাধ্যম নির্বাচন করুন</p>
                  <div className="grid grid-cols-4 gap-2">
                    {(['bKash', 'Nagad', 'Rocket', 'Cash'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setMethod(m);
                          setError('');
                        }}
                        className={`min-h-[42px] rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          method === m
                            ? METHOD_META[m].activeClass
                            : 'bg-white border-border-strong text-ink hover:bg-canvas'
                        }`}
                      >
                        {METHOD_META[m].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Step 2: Send Money Instructions & Copy Number */}
                <div className="rounded-2xl bg-canvas border border-border-hair p-4 space-y-3">
                  <p className="text-xs font-bold text-forest">
                    {method === 'Cash'
                      ? 'ধাপ ২: নগদ প্রদানের নির্দেশনা'
                      : `ধাপ ২: নিচের নম্বরে ${formatBanglaTaka(payingItem.amount)} সেন্ড মানি করুন`}
                  </p>
                  <p className="text-xs text-ink-muted leading-relaxed">{activeMethod.hint}</p>

                  {method !== 'Cash' && (
                    <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-border-strong px-3.5 py-2.5">
                      <div>
                        <p className="text-[11px] text-ink-soft">সেন্ড মানি (Personal)</p>
                        <p className="text-lg font-bold text-forest tabular-nums">
                          {HADIYA_SEND_MONEY_NUMBER}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void copyText(HADIYA_SEND_MONEY_NUMBER, 'modal-num')}
                        className="min-h-[38px] px-3 rounded-lg bg-forest-soft text-forest text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedKey === 'modal-num' ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>কপি হয়েছে</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>কপি</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {activeMethod.ussd && (
                    <a
                      href={`tel:${encodeURIComponent(activeMethod.ussd)}`}
                      className={`w-full min-h-[40px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 ${activeMethod.accentClass}`}
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>ডায়াল করুন: {activeMethod.ussd}</span>
                    </a>
                  )}
                </div>

                {/* Step 3: TrxID Input */}
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-forest">
                    ধাপ ৩: {method === 'Cash' ? 'রশিদ নম্বর লিখুন' : 'ট্রানজেকশন আইডি (TrxID) লিখুন'}
                  </p>
                  <input
                    type="text"
                    required
                    value={txRef}
                    onChange={(e) => setTxRef(e.target.value.toUpperCase())}
                    placeholder={
                      method === 'Cash' ? 'রশিদ নম্বর লিখুন' : 'যেমন: BL45X89K2P'
                    }
                    className="w-full min-h-[48px] px-4 rounded-xl border border-border-strong focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15 text-[15px] font-semibold tracking-wider uppercase tabular-nums"
                  />
                  <input
                    type="tel"
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    placeholder={
                      method === 'Cash'
                        ? 'কোষাধ্যক্ষের নাম বা মন্তব্য (ঐচ্ছিক)'
                        : 'যে নম্বর থেকে টাকা পাঠিয়েছেন (ঐচ্ছিক)'
                    }
                    className="w-full min-h-[44px] px-4 rounded-xl border border-border-strong focus:border-forest focus:outline-none text-sm tabular-nums"
                  />
                </div>

                <div className="flex items-start gap-2 text-[11.5px] text-ink-soft leading-relaxed">
                  <ShieldCheck className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                  <span>
                    ট্রানজেকশন আইডি জমা দিলে তাৎক্ষণিকভাবে যাচাইয়ের জন্য অ্যাডমিনের কাছে পৌঁছে যাবে এবং মিললে আপনার হিসাব <strong>পরিশোধিত</strong> হয়ে যাবে।
                  </span>
                </div>

                {error && (
                  <p className="text-sm text-due font-medium bg-due-soft border border-red-200 rounded-xl px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[50px] rounded-2xl bg-forest hover:bg-forest-mid active:scale-[0.99] text-white font-bold text-[15.5px] cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'কনফার্ম হচ্ছে...' : 'ট্রানজেকশন কনফার্ম করুন'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
