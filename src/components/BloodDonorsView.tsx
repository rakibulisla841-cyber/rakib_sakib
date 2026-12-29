import React, { useMemo, useState } from 'react';
import { Droplets, MapPin, Phone, Plus, Search, X } from 'lucide-react';
import { BLOOD_GROUPS, BloodDonor, BloodGroup, UserProfile } from '../types/org';
import { registerBloodDonor } from '../services/orgService';

interface BloodDonorsViewProps {
  donors: BloodDonor[];
  profile: UserProfile | null;
  onRequireLogin: () => void;
  onRefresh: () => Promise<void>;
}

export const BloodDonorsView: React.FC<BloodDonorsViewProps> = ({
  donors,
  profile,
  onRequireLogin,
  onRefresh,
}) => {
  const [groupFilter, setGroupFilter] = useState<'ALL' | BloodGroup>('ALL');
  const [search, setSearch] = useState('');
  const [showRegister, setShowRegister] = useState(false);

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>((profile?.bloodGroup as BloodGroup) || 'O+');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [area, setArea] = useState('পুরাইকাটি–গোপালপুর');
  const [lastDonationDate, setLastDonationDate] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return donors.filter((d) => {
      if (groupFilter !== 'ALL' && d.bloodGroup !== groupFilter) return false;
      if (!q) return true;
      return (
        d.displayName.toLowerCase().includes(q) ||
        d.area.toLowerCase().includes(q) ||
        d.bloodGroup.toLowerCase().includes(q)
      );
    });
  }, [donors, groupFilter, search]);

  const handleOpenRegister = () => {
    if (!profile) {
      onRequireLogin();
      return;
    }
    setDisplayName(profile.displayName || '');
    setBloodGroup((profile.bloodGroup as BloodGroup) || 'O+');
    setPhone(profile.phone || '');
    setShowRegister(true);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await registerBloodDonor({
        uid: profile.uid,
        displayName,
        bloodGroup,
        phone,
        area,
        lastDonationDate,
        available: true,
      });
      setShowRegister(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-forest">রক্তদাতা ডিরেক্টরি</h1>
          <p className="text-sm text-ink-muted">জরুরি রক্তের প্রয়োজনে সরাসরি কল করুন</p>
        </div>
        <button
          type="button"
          onClick={handleOpenRegister}
          className="min-h-[44px] px-4 rounded-xl bg-due text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-red-800 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>রক্তদাতা হিসেবে যুক্ত হোন</span>
        </button>
      </div>

      {/* Search & Blood Group Filters */}
      <div className="bg-white rounded-2xl border border-border-hair p-4 space-y-3.5">
        <div className="relative">
          <Search className="w-5 h-5 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="নাম বা এলাকা লিখে খুঁজুন..."
            className="w-full min-h-[46px] pl-11 pr-4 rounded-xl bg-canvas border border-border-hair focus:border-forest focus:outline-none text-[15px]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setGroupFilter('ALL')}
            className={`min-h-[38px] px-3.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              groupFilter === 'ALL'
                ? 'bg-forest text-white'
                : 'bg-forest-tint text-forest hover:bg-forest-soft'
            }`}
          >
            সব গ্রুপ
          </button>
          {BLOOD_GROUPS.map((bg) => (
            <button
              key={bg}
              type="button"
              onClick={() => setGroupFilter(bg)}
              className={`min-h-[38px] px-3.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                groupFilter === bg
                  ? 'bg-due text-white'
                  : 'bg-due-soft text-due hover:bg-red-100'
              }`}
            >
              {bg}
            </button>
          ))}
        </div>
      </div>

      {/* Donor Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border-hair p-10 text-center space-y-2">
          <Droplets className="w-10 h-10 text-due/60 mx-auto" />
          <p className="font-semibold text-ink">এই ফিল্টারে কোনো রক্তদাতা পাওয়া যায়নি</p>
          <p className="text-sm text-ink-muted">আপনি নিজেও রক্তদাতা হিসেবে নাম যুক্ত করতে পারেন।</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((donor) => (
            <div
              key={donor.uid}
              className="bg-white rounded-2xl border border-border-hair p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-due-soft text-due font-bold text-xl flex items-center justify-center shrink-0">
                  {donor.bloodGroup}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold text-[16px] text-ink truncate">{donor.displayName}</h2>
                  <p className="text-sm text-ink-muted flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{donor.area}</span>
                  </p>
                  {donor.lastDonationDate && (
                    <p className="text-xs text-ink-soft mt-1">
                      সর্বশেষ রক্তদান: {donor.lastDonationDate}
                    </p>
                  )}
                </div>
              </div>
              <a
                href={`tel:${donor.phone}`}
                className="w-full min-h-[44px] rounded-xl bg-forest text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-forest-mid transition-colors tabular-nums"
              >
                <Phone className="w-4 h-4" />
                <span>কল করুন · {donor.phone}</span>
              </a>
            </div>
          ))}
        </div>
      )}

      {/* Self-Registration Modal */}
      {showRegister && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleRegister}
            className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4 soft-card"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-forest">রক্তদাতা হিসেবে নিবন্ধন</h2>
              <button
                type="button"
                onClick={() => setShowRegister(false)}
                className="p-2 rounded-xl hover:bg-canvas cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="পূর্ণ নাম"
              className="w-full min-h-[46px] px-4 rounded-xl border border-border-strong"
            />
            <div className="flex flex-wrap gap-2">
              {BLOOD_GROUPS.map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => setBloodGroup(bg)}
                  className={`min-h-[40px] min-w-[52px] px-3 rounded-xl border text-sm font-semibold cursor-pointer ${
                    bloodGroup === bg
                      ? 'bg-due border-due text-white'
                      : 'bg-white border-border-strong text-ink'
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="মোবাইল নম্বর"
              className="w-full min-h-[46px] px-4 rounded-xl border border-border-strong tabular-nums"
            />
            <input
              type="text"
              required
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="এলাকা / গ্রাম"
              className="w-full min-h-[46px] px-4 rounded-xl border border-border-strong"
            />
            <input
              type="text"
              value={lastDonationDate}
              onChange={(e) => setLastDonationDate(e.target.value)}
              placeholder="সর্বশেষ রক্তদানের তারিখ (ঐচ্ছিক)"
              className="w-full min-h-[46px] px-4 rounded-xl border border-border-strong"
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] rounded-xl bg-forest text-white font-bold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'সংরক্ষণ হচ্ছে...' : 'তালিকায় যুক্ত করুন'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
