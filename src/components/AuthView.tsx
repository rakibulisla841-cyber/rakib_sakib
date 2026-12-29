import React from 'react';
import { ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import { OrgEmblem } from './OrgEmblem';
import { AppView, ORG_NAME } from '../types/org';

interface AuthViewProps {
  loading: boolean;
  error: string;
  onGoogleLogin: () => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  loading,
  error,
  onGoogleLogin,
  onNavigate,
}) => {
  return (
    <div className="min-h-screen w-full bg-canvas flex flex-col">
      {/* Top Curved Deep Forest Header */}
      <div className="bg-forest header-curve px-6 pt-12 pb-10 flex flex-col items-center text-center shadow-sm">
        <div className="drop-shadow-[0_10px_22px_rgba(0,0,0,0.38)] mb-4">
          <OrgEmblem size={108} />
        </div>
        <h1 className="text-[28px] font-bold text-white leading-tight">স্বাগতম</h1>
        <p className="mt-1.5 text-[15px] text-white/85">
          আপনার সদস্য অ্যাকাউন্টে লগইন করুন
        </p>
        <p className="mt-1 text-xs text-gold-bright/95 font-medium">{ORG_NAME}</p>
      </div>

      {/* Form Body */}
      <div className="flex-1 w-full max-w-md mx-auto px-5 py-8 flex flex-col">
        <div className="bg-white rounded-3xl border border-border-hair soft-card p-6 space-y-5">
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-forest-tint border border-forest-soft">
            <ShieldCheck className="w-5 h-5 text-forest shrink-0 mt-0.5" />
            <p className="text-[13.5px] text-ink-muted leading-relaxed">
              নিরাপদ প্রবেশাধিকারের জন্য আপনার গুগল অ্যাকাউন্ট ব্যবহার করে লগইন করুন।
              প্রথমবার লগইনের পর সদস্য হতে আবেদন করতে পারবেন এবং হাদিয়া, প্রোফাইল ও ডিজিটাল আইডি কার্ড দেখতে পারবেন।
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-due-soft border border-red-200 text-due text-sm font-medium">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => void onGoogleLogin()}
            className="w-full min-h-[52px] rounded-2xl bg-forest hover:bg-forest-mid active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-[16px] inline-flex items-center justify-center gap-3 transition-all cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#ffffff"
                  d="M21.35 11.1H12v2.92h5.35c-.23 1.48-1.69 4.35-5.35 4.35-3.22 0-5.85-2.66-5.85-5.95S8.78 6.47 12 6.47c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.69 3.92 14.55 3 12 3 7.03 3 3 7.03 3 12s4.03 9 9 9c5.19 0 8.63-3.65 8.63-8.79 0-.59-.06-1.04-.14-1.48z"
                />
              </svg>
            )}
            <span>{loading ? 'লগইন হচ্ছে...' : 'গুগল দিয়ে লগইন করুন'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('apply')}
            className="w-full min-h-[50px] rounded-2xl bg-white border-[1.5px] border-forest text-forest hover:bg-forest-tint font-semibold text-[15.5px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>নতুন সদস্য? আবেদন করুন</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="w-full min-h-[44px] text-forest font-semibold text-[15px] hover:underline underline-offset-4 transition-colors cursor-pointer"
          >
            লগইন ছাড়াই হোমে যান
          </button>
        </div>
      </div>
    </div>
  );
};
