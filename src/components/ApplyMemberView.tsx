import React, { useRef, useState } from 'react';
import { Camera, CheckCircle2, ChevronLeft, Loader2, UserRound } from 'lucide-react';
import { User } from 'firebase/auth';
import {
  AppView,
  BLOOD_GROUPS,
  BloodGroup,
  MemberApplication,
} from '../types/org';
import { compressAvatarFile } from '../utils/formatters';
import { submitMemberApplication } from '../services/orgService';

interface ApplyMemberViewProps {
  user: User | null;
  existingApp: MemberApplication | null;
  onGoogleLogin: () => Promise<User | null>;
  onSubmitted: () => Promise<void>;
  onBack: (view: AppView) => void;
}

export const ApplyMemberView: React.FC<ApplyMemberViewProps> = ({
  user,
  existingApp,
  onGoogleLogin,
  onSubmitted,
  onBack,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [fullName, setFullName] = useState(existingApp?.fullName || user?.displayName || '');
  const [fatherName, setFatherName] = useState(existingApp?.fatherName || '');
  const [phone, setPhone] = useState(existingApp?.phone || '');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(existingApp?.bloodGroup || 'O+');
  const [address, setAddress] = useState(existingApp?.address || '');
  const [photoData, setPhotoData] = useState(existingApp?.photoData || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressed = await compressAvatarFile(file);
      setPhotoData(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ছবি যুক্ত করা যায়নি।');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('পূর্ণ নাম সঠিকভাবে লিখুন।');
      return;
    }
    if (fatherName.trim().length < 2) {
      setError('পিতার নাম সঠিকভাবে লিখুন।');
      return;
    }
    if (phone.trim().length < 6) {
      setError('সঠিক মোবাইল নম্বর লিখুন।');
      return;
    }
    if (address.trim().length < 2) {
      setError('আপনার বর্তমান ঠিকানা লিখুন।');
      return;
    }

    setSubmitting(true);
    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await onGoogleLogin();
        if (!activeUser) {
          setError('আবেদন জমা দিতে গুগল অ্যাকাউন্ট দিয়ে লগইন করা প্রয়োজন।');
          setSubmitting(false);
          return;
        }
      }

      await submitMemberApplication({
        uid: activeUser.uid,
        fullName,
        fatherName,
        phone,
        bloodGroup,
        address,
        photoData,
        isUpdating: Boolean(existingApp && existingApp.status !== 'approved'),
      });
      await onSubmitted();
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'আবেদন জমা দিতে সমস্যা হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Clean top bar matching Screenshot 2 */}
      <header className="sticky top-0 z-20 bg-white border-b border-border-hair px-4 min-h-[58px] flex items-center gap-3">
        <button
          type="button"
          onClick={() => onBack('home')}
          aria-label="পিছনে যান"
          className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-forest hover:bg-forest-tint transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="text-[20px] font-bold text-forest">সদস্য আবেদন</h1>
      </header>

      <main className="w-full max-w-xl mx-auto px-5 py-6 flex-1">
        {success ? (
          <div className="bg-white rounded-3xl border border-border-hair soft-card p-7 text-center space-y-4 mt-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-forest-soft text-forest flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h2 className="text-xl font-bold text-forest">আবেদন সফলভাবে জমা হয়েছে</h2>
            <p className="text-[15px] text-ink-muted leading-relaxed">
              আপনার সদস্য আবেদন অ্যাডমিন প্যানেলে পাঠানো হয়েছে। যাচাই ও অনুমোদনের পর আপনার সদস্য আইডি ও কার্ড চালু হবে।
            </p>
            <button
              type="button"
              onClick={() => onBack('home')}
              className="w-full min-h-[48px] rounded-2xl bg-forest text-white font-semibold hover:bg-forest-mid transition-colors cursor-pointer"
            >
              হোমে ফিরে যান
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 pb-10">
            <p className="text-[14.5px] text-ink-muted leading-relaxed">
              ফর্মটি পূরণ করুন। অ্যাডমিন যাচাই করে অনুমোদন দিলে আপনি সদস্য হবেন।
            </p>

            {existingApp?.status === 'pending' && (
              <div className="p-3.5 rounded-2xl bg-gold-soft border border-amber-200 text-amber-900 text-sm">
                আপনার একটি আবেদন ইতিমধ্যে পর্যালোচনাধীন আছে। চাইলে তথ্য হালনাগাদ করতে পারেন।
              </div>
            )}

            {existingApp?.status === 'rejected' && (
              <div className="p-3.5 rounded-2xl bg-due-soft border border-red-200 text-due text-sm">
                পূর্বের আবেদন বাতিল হয়েছে{existingApp.reviewNote ? `: ${existingApp.reviewNote}` : '।'} সংশোধন করে পুনরায় জমা দিতে পারেন।
              </div>
            )}

            {/* Photo Picker matching Screenshot 2 */}
            <div className="flex items-center gap-4 pt-1">
              <div className="w-20 h-20 rounded-2xl bg-white border border-border-hair flex items-center justify-center overflow-hidden shrink-0">
                {photoData ? (
                  <img src={photoData} alt="আবেদনকারীর ছবি" className="w-full h-full object-cover" />
                ) : (
                  <UserRound className="w-10 h-10 text-ink-soft" />
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handlePhotoChange(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="min-h-[44px] px-5 rounded-full bg-forest-soft text-forest font-semibold text-[15px] inline-flex items-center gap-2 hover:bg-[#d8ece8] transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>{photoData ? 'ছবি পরিবর্তন করুন' : 'ছবি যোগ করুন'}</span>
              </button>
            </div>

            {/* Full Name */}
            <label className="block space-y-1.5">
              <span className="text-[14.5px] font-semibold text-forest">পূর্ণ নাম</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="আপনার পূর্ণ নাম লিখুন"
                className="w-full min-h-[50px] px-4 rounded-2xl bg-white border border-border-strong focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15 text-[15.5px]"
              />
            </label>

            {/* Father's Name */}
            <label className="block space-y-1.5">
              <span className="text-[14.5px] font-semibold text-forest">পিতার নাম</span>
              <input
                type="text"
                required
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                placeholder="পিতার পূর্ণ নাম লিখুন"
                className="w-full min-h-[50px] px-4 rounded-2xl bg-white border border-border-strong focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15 text-[15.5px]"
              />
            </label>

            {/* Mobile Number */}
            <label className="block space-y-1.5">
              <span className="text-[14.5px] font-semibold text-forest">মোবাইল নম্বর</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full min-h-[50px] px-4 rounded-2xl bg-white border border-border-strong focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15 text-[15.5px] tabular-nums"
              />
            </label>

            {/* Blood Group Selector */}
            <div className="space-y-2">
              <span className="block text-[14.5px] font-semibold text-forest">রক্তের গ্রুপ</span>
              <div className="flex flex-wrap gap-2.5">
                {BLOOD_GROUPS.map((bg) => {
                  const active = bloodGroup === bg;
                  return (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => setBloodGroup(bg)}
                      className={`min-h-[44px] min-w-[60px] px-4 rounded-xl border text-[15px] font-semibold transition-all cursor-pointer ${
                        active
                          ? 'bg-forest border-forest text-white shadow-sm'
                          : 'bg-white border-border-strong text-ink hover:border-forest hover:bg-forest-tint'
                      }`}
                    >
                      {bg}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Address */}
            <label className="block space-y-1.5">
              <span className="text-[14.5px] font-semibold text-forest">ঠিকানা</span>
              <textarea
                required
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="গ্রাম, ওয়ার্ড, ইউনিয়ন, উপজেলা"
                className="w-full px-4 py-3 rounded-2xl bg-white border border-border-strong focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/15 text-[15.5px]"
              />
            </label>

            {error && (
              <div className="p-3.5 rounded-2xl bg-due-soft border border-red-200 text-due text-sm font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[54px] rounded-2xl bg-forest hover:bg-forest-mid active:scale-[0.99] disabled:opacity-60 text-white font-bold text-[16.5px] inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
              <span>{user ? 'আবেদন জমা দিন' : 'লগইন করে আবেদন জমা দিন'}</span>
            </button>
          </form>
        )}
      </main>
    </div>
  );
};
