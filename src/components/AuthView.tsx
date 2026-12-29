import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  Mail,
  PhoneCall,
  ShieldCheck,
} from 'lucide-react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase';
import { OrgEmblem } from './OrgEmblem';
import { AppView, HADIYA_SEND_MONEY_NUMBER, ORG_NAME } from '../types/org';
import { toBanglaDigits } from '../utils/formatters';

interface AuthViewProps {
  loading: boolean;
  error: string;
  onGoogleLogin: () => Promise<void>;
  onEmailLogin: (email: string, password: string) => Promise<void>;
  onNavigate: (view: AppView) => void;
}

type AuthMode = 'login' | 'email_login' | 'forgot';

export const AuthView: React.FC<AuthViewProps> = ({
  loading,
  error,
  onGoogleLogin,
  onEmailLogin,
  onNavigate,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = resetEmail.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setResetError('অনুগ্রহ করে আপনার সঠিক ইমেইল ঠিকানা লিখুন।');
      return;
    }

    setResetLoading(true);
    setResetError('');
    setResetSent(false);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setResetSent(true);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/user-not-found') {
        setResetError('এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি। সঠিক ইমেইল যাচাই করুন বা গুগল দিয়ে লগইন করুন।');
      } else if (code === 'auth/invalid-email') {
        setResetError('ইমেইল ঠিকানাটি সঠিক নয়।');
      } else if (code === 'auth/operation-not-allowed') {
        setResetError(
          'ইমেইল পাসওয়ার্ড রিকভারি এখনো Firebase Console-এ চালু করা হয়নি। নিচের গুগল রিকভারি বাটন ব্যবহার করুন।'
        );
      } else if (code === 'auth/too-many-requests') {
        setResetError('অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।');
      } else if (code === 'auth/network-request-failed') {
        setResetError('ইন্টারনেট সংযোগে সমস্যা হয়েছে। সংযোগ যাচাই করে আবার চেষ্টা করুন।');
      } else {
        setResetError(
          code
            ? `রিসেট লিংক পাঠানো যায়নি (${code})। অনুগ্রহ করে গুগল রিকভারি চেষ্টা করুন।`
            : 'রিসেট লিংক পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
        );
      }
    } finally {
      setResetLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onEmailLogin(email.trim(), password);
  };

  return (
    <div className="min-h-screen w-full bg-canvas flex flex-col">
      {/* Top Curved Deep Forest Header */}
      <div className="bg-forest header-curve px-6 pt-12 pb-10 flex flex-col items-center text-center shadow-sm">
        <div className="drop-shadow-[0_10px_22px_rgba(0,0,0,0.38)] mb-4">
          <OrgEmblem size={108} />
        </div>
        <h1 className="text-[28px] font-bold text-white leading-tight">
          {mode === 'forgot' ? 'অ্যাকাউন্ট রিকভারি' : 'স্বাগতম'}
        </h1>
        <p className="mt-1.5 text-[15px] text-white/85">
          {mode === 'forgot'
            ? 'পাসওয়ার্ড রিসেট করে পুনরায় অ্যাপে প্রবেশ করুন'
            : 'আপনার সদস্য অ্যাকাউন্টে লগইন করুন'}
        </p>
        <p className="mt-1 text-xs text-gold-bright/95 font-medium">{ORG_NAME}</p>
      </div>

      {/* Form Body */}
      <div className="flex-1 w-full max-w-md mx-auto px-5 py-8 flex flex-col">
        {mode === 'forgot' ? (
          <div className="bg-white rounded-3xl border border-border-hair soft-card p-6 space-y-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setResetError('');
                setResetSent(false);
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>লগইনে ফিরে যান</span>
            </button>

            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-forest-tint border border-forest-soft">
              <KeyRound className="w-5 h-5 text-forest shrink-0 mt-0.5" />
              <p className="text-[13.5px] text-ink-muted leading-relaxed">
                আপনার নিবন্ধিত ইমেইল ঠিকানা দিলে পাসওয়ার্ড রিসেট লিংক পাঠানো হবে।
                লিংকে ক্লিক করে নতুন পাসওয়ার্ড সেট করার পর আবার অ্যাপে লগইন করতে পারবেন।
              </p>
            </div>

            {resetSent ? (
              <div className="p-4 rounded-2xl bg-forest-soft border border-forest/20 space-y-3">
                <div className="flex items-start gap-2.5 text-forest">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="text-sm leading-relaxed">
                    <p className="font-bold">রিকভারি লিংক পাঠানো হয়েছে!</p>
                    <p className="text-ink-muted mt-1">
                      <strong>{resetEmail}</strong>-এর Inbox অথবা Spam ফোল্ডার চেক করে
                      নতুন পাসওয়ার্ড সেট করুন, তারপর নিচের বাটনে চাপ দিয়ে লগইন করুন।
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(resetEmail);
                    setMode('email_login');
                    setResetSent(false);
                  }}
                  className="w-full min-h-[46px] rounded-xl bg-forest text-white font-bold text-sm cursor-pointer hover:bg-forest-mid"
                >
                  নতুন পাসওয়ার্ড দিয়ে লগইন করুন
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleResetSubmit(e)} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="recovery-email"
                    className="block text-sm font-semibold text-forest mb-1.5"
                  >
                    আপনার নিবন্ধিত ইমেইল
                  </label>
                  <div className="relative">
                    <Mail className="w-5 h-5 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="recovery-email"
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="example@gmail.com"
                      className="w-full min-h-[48px] pl-11 pr-4 rounded-xl bg-canvas border border-border-strong text-sm focus:border-forest focus:outline-none"
                    />
                  </div>
                </div>

                {resetError && (
                  <div className="p-3 rounded-xl bg-due-soft border border-red-200 text-due text-xs font-medium leading-relaxed">
                    {resetError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={resetLoading}
                  className="w-full min-h-[50px] rounded-2xl bg-forest hover:bg-forest-mid disabled:opacity-60 text-white font-bold text-[15.5px] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  {resetLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Mail className="w-4 h-4" />
                  )}
                  <span>{resetLoading ? 'লিংক পাঠানো হচ্ছে...' : 'রিকভারি লিংক পাঠান'}</span>
                </button>
              </form>
            )}

            {/* Google Account Recovery Option */}
            <div className="pt-4 border-t border-border-hair space-y-2.5">
              <p className="text-xs font-bold text-ink-muted">
                গুগল (Gmail) অ্যাকাউন্ট দিয়ে লগইন করে থাকলে:
              </p>
              <a
                href="https://accounts.google.com/signin/recovery"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[46px] px-4 rounded-xl bg-gold-soft border border-amber-200 text-amber-950 font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-amber-100 transition-colors"
              >
                <span>গুগল পাসওয়ার্ড রিকভারি করুন</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <button
                type="button"
                disabled={loading}
                onClick={() => void onGoogleLogin()}
                className="w-full min-h-[46px] px-4 rounded-xl border border-forest text-forest font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-forest-tint cursor-pointer disabled:opacity-60"
              >
                <span>রিকভারি শেষে গুগল দিয়ে পুনরায় প্রবেশ করুন</span>
              </button>

              <a
                href={`tel:${HADIYA_SEND_MONEY_NUMBER}`}
                className="w-full min-h-[44px] px-4 rounded-xl bg-canvas text-ink-muted font-semibold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-forest-tint hover:text-forest transition-colors"
              >
                <PhoneCall className="w-4 h-4 text-forest" />
                <span>অ্যাডমিন সহায়তা: {toBanglaDigits(HADIYA_SEND_MONEY_NUMBER)}</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-border-hair soft-card p-6 space-y-5">
            {mode === 'login' ? (
              <>
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-forest-tint border border-forest-soft">
                  <ShieldCheck className="w-5 h-5 text-forest shrink-0 mt-0.5" />
                  <p className="text-[13.5px] text-ink-muted leading-relaxed">
                    নিরাপদ প্রবেশাধিকারের জন্য আপনার গুগল অ্যাকাউন্ট ব্যবহার করে লগইন করুন।
                    প্রথমবার লগইনের পর সদস্য হতে আবেদন করতে পারবেন এবং হাদিয়া, প্রোফাইল ও ডিজিটাল আইডি কার্ড দেখতে পারবেন।
                  </p>
                </div>

                {error && (
                  <div className="p-3.5 rounded-2xl bg-due-soft border border-red-200 text-due text-sm font-medium leading-relaxed">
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

                <div className="flex items-center justify-between gap-2 text-sm pt-0.5">
                  <button
                    type="button"
                    onClick={() => setMode('email_login')}
                    className="text-ink-muted font-semibold hover:text-forest hover:underline cursor-pointer"
                  >
                    ইমেইল ও পাসওয়ার্ড দিয়ে লগইন
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetError('');
                      setResetSent(false);
                      setMode('forgot');
                    }}
                    className="text-forest font-bold hover:underline cursor-pointer"
                  >
                    পাসওয়ার্ড ভুলে গেছেন?
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-4">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>গুগল লগইনে ফিরে যান</span>
                </button>

                <div>
                  <label htmlFor="login-email" className="block text-sm font-semibold text-forest mb-1">
                    ইমেইল ঠিকানা
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    className="w-full min-h-[48px] px-4 rounded-xl bg-canvas border border-border-strong text-sm focus:border-forest focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="login-pass" className="text-sm font-semibold text-forest">
                      পাসওয়ার্ড
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmail(email);
                        setResetError('');
                        setResetSent(false);
                        setMode('forgot');
                      }}
                      className="text-xs font-bold text-forest hover:underline cursor-pointer"
                    >
                      পাসওয়ার্ড ভুলে গেছেন?
                    </button>
                  </div>
                  <input
                    id="login-pass"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[48px] px-4 rounded-xl bg-canvas border border-border-strong text-sm focus:border-forest focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="p-3.5 rounded-2xl bg-due-soft border border-red-200 text-due text-sm font-medium leading-relaxed">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[50px] rounded-2xl bg-forest hover:bg-forest-mid disabled:opacity-60 text-white font-bold text-[16px] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading && <Loader2 className="w-5 h-5 animate-spin" />}
                  <span>{loading ? 'লগইন হচ্ছে...' : 'লগইন করুন'}</span>
                </button>
              </form>
            )}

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
        )}
      </div>
    </div>
  );
};
