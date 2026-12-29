import React, { useState } from 'react';
import { Download, Monitor, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { ORG_SHORT_NAME } from '../types/org';

interface InstallModalProps {
  isIOS: boolean;
  onClose: () => void;
}

const InstallGuideModal: React.FC<InstallModalProps> = ({ isIOS, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt={ORG_SHORT_NAME}
              className="w-12 h-12 rounded-2xl border border-border-hair shadow-sm shrink-0"
            />
            <div>
              <h3 className="text-lg font-bold text-forest">অ্যাপ ইনস্টল করুন</h3>
              <p className="text-xs text-ink-muted">{ORG_SHORT_NAME} — মোবাইল ও কম্পিউটার অ্যাপ</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-2 rounded-xl bg-canvas text-ink-muted hover:bg-forest-tint cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-sm">
          {isIOS ? (
            <div className="bg-forest-tint rounded-2xl p-4 space-y-2 border border-forest/10">
              <p className="font-bold text-forest flex items-center gap-2">
                <Share className="w-4 h-4" />
                <span>আইফোন / আইপ্যাড (Safari)</span>
              </p>
              <ol className="list-decimal list-inside space-y-1 text-ink-muted text-[13.5px]">
                <li>Safari ব্রাউজারের নিচে <strong>Share</strong> আইকনে ট্যাপ করুন।</li>
                <li>নিচে স্ক্রোল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।</li>
                <li>উপরের ডানদিকে <strong>Add</strong> চাপুন — অ্যাপ আইকন চলে আসবে।</li>
              </ol>
            </div>
          ) : (
            <div className="bg-forest-tint rounded-2xl p-4 space-y-2 border border-forest/10">
              <p className="font-bold text-forest flex items-center gap-2">
                <Smartphone className="w-4 h-4" />
                <span>অ্যান্ড্রয়েড ফোন (Chrome)</span>
              </p>
              <ol className="list-decimal list-inside space-y-1 text-ink-muted text-[13.5px]">
                <li>অ্যাপের পাবলিশ করা লিংকটি Chrome ব্রাউজারে খুলুন।</li>
                <li>উপরের ডানদিকে <strong>⋮ (তিন ডট)</strong> মেনুতে ট্যাপ করুন।</li>
                <li><strong>Install app</strong> বা <strong>Add to Home screen</strong> চাপুন।</li>
              </ol>
            </div>
          )}

          {!isIOS && (
            <div className="bg-gold-soft rounded-2xl p-4 space-y-1.5 border border-amber-200">
              <p className="font-bold text-amber-950 flex items-center gap-2">
                <Monitor className="w-4 h-4" />
                <span>কম্পিউটার (Chrome / Edge)</span>
              </p>
              <p className="text-[13px] text-amber-900">
                অ্যাড্রেস বারের ডানপাশে <strong>Install</strong> (ডাউনলোড) আইকনে ক্লিক করে সরাসরি
                ডেস্কটপ অ্যাপ হিসেবে ইনস্টল করুন।
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] rounded-xl bg-forest hover:bg-forest-mid text-white font-bold text-sm cursor-pointer"
        >
          বুঝেছি
        </button>
      </div>
    </div>
  );
};

interface PWAInstallButtonProps {
  variant?: 'nav' | 'banner';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'nav' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  if (variant === 'banner') {
    return (
      <>
        <button
          type="button"
          onClick={() => void handleClick()}
          className="w-full text-left bg-white hover:bg-forest-tint border border-forest/20 rounded-2xl px-4 py-3.5 sm:px-5 flex items-center justify-between gap-3 transition-colors cursor-pointer no-print"
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt={ORG_SHORT_NAME}
              className="w-11 h-11 rounded-xl border border-border-hair shrink-0"
            />
            <div className="min-w-0">
              <p className="font-bold text-[15px] text-forest truncate">
                অ্যাপ ডাউনলোড ও ইনস্টল করুন
              </p>
              <p className="text-xs text-ink-muted">
                ফোনের হোম স্ক্রিনে আইকন যোগ করুন — অফলাইনেও দ্রুত খুলবে
              </p>
            </div>
          </div>
          <span className="min-h-[38px] px-3.5 rounded-xl bg-cta-orange text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0">
            <Download className="w-4 h-4" />
            <span>ইনস্টল</span>
          </span>
        </button>

        {showGuide && <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title="অ্যাপ ইনস্টল করুন"
        className="min-h-[40px] px-3 rounded-xl bg-forest-soft hover:bg-[#d6ede9] text-forest text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
      >
        <Download className="w-4 h-4" />
        <span className="hidden lg:inline">অ্যাপ</span>
      </button>

      {showGuide && <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-lg whitespace-nowrap no-print"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>অফলাইন মোড — সংরক্ষিত তথ্য দেখানো হচ্ছে</span>
    </div>
  );
};
