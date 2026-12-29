import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  CheckCircle2,
  CreditCard,
  LogOut,
  Pencil,
  Plus,
  Printer,
  Search,
  Shield,
  Sparkles,
  UserRound,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  AdminMarker,
  BLOOD_GROUPS,
  BloodGroup,
  HadiyaRecord,
  MemberApplication,
  ORG_ESTABLISHED,
  ORG_NAME,
  PublicMember,
  SUGGESTED_DESIGNATIONS,
  UserProfile,
} from '../types/org';
import {
  createHadiyaDueAdmin,
  grantAdminRole,
  reviewApplicationAdmin,
  revokeAdminRole,
  seedStarterOrgContent,
  syncHadiyaToFundAdmin,
  updateHadiyaStatusAdmin,
  updateMemberDesignationAdmin,
  updateOwnProfile,
  upsertPublicMemberAdmin,
} from '../services/orgService';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase';
import { formatBanglaTaka, getInitials } from '../utils/formatters';
import { OrgEmblem } from './OrgEmblem';

interface MembersViewProps {
  members: PublicMember[];
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
}

export const MembersView: React.FC<MembersViewProps> = ({ members, isAdmin, onRefresh }) => {
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState<'ALL' | BloodGroup>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftDesignation, setDraftDesignation] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (group !== 'ALL' && m.bloodGroup !== group) return false;
      if (!q) return true;
      return (
        m.displayName.toLowerCase().includes(q) ||
        m.memberId.toLowerCase().includes(q) ||
        m.designation.toLowerCase().includes(q) ||
        m.area.toLowerCase().includes(q)
      );
    });
  }, [members, search, group]);

  const handleSaveDesignation = async (docId: string) => {
    setSavingId(docId);
    try {
      await updateMemberDesignationAdmin(docId, draftDesignation);
      setEditingId(null);
      await onRefresh();
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-forest">সদস্য তালিকা</h1>
        <p className="text-sm text-ink-muted">
          অনুমোদিত সদস্য ও কমিটির পদবি
          {isAdmin ? ' · অ্যাডমিন হিসেবে সরাসরি পদবি পরিবর্তন করতে পারবেন' : ''}
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-border-hair p-4 space-y-3">
        <div className="relative">
          <Search className="w-5 h-5 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="নাম, পদবি, আইডি বা এলাকা লিখে খুঁজুন..."
            className="w-full min-h-[46px] pl-11 pr-4 rounded-xl bg-canvas border border-border-hair focus:border-forest focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setGroup('ALL')}
            className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
              group === 'ALL' ? 'bg-forest text-white' : 'bg-forest-tint text-forest'
            }`}
          >
            সবাই
          </button>
          {BLOOD_GROUPS.map((bg) => (
            <button
              key={bg}
              type="button"
              onClick={() => setGroup(bg)}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                group === bg ? 'bg-forest text-white' : 'bg-canvas text-ink-muted'
              }`}
            >
              {bg}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border-hair p-10 text-center space-y-2">
          <Users className="w-10 h-10 text-ink-soft mx-auto" />
          <p className="font-semibold text-ink">কোনো অনুমোদিত সদস্য পাওয়া যায়নি</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => {
            const isEditing = editingId === m.id;
            const isSpecialRole = m.designation && m.designation !== 'সাধারণ সদস্য';
            return (
              <div
                key={m.id}
                className="bg-white rounded-2xl border border-border-hair p-4 space-y-3"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-forest-soft text-forest font-bold text-lg flex items-center justify-center shrink-0">
                    {getInitials(m.displayName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-bold text-[15.5px] text-ink truncate">{m.displayName}</h2>
                    <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11.5px] font-semibold ${
                          isSpecialRole
                            ? 'bg-gold-soft text-amber-900'
                            : 'bg-forest-tint text-forest'
                        }`}
                      >
                        {m.designation || 'সাধারণ সদস্য'}
                      </span>
                      <span className="text-xs text-ink-muted truncate">{m.area}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-xs font-semibold text-forest tabular-nums">
                        {m.memberId}
                      </span>
                      {m.bloodGroup && (
                        <span className="px-2 py-0.5 rounded bg-due-soft text-due text-[11px] font-bold">
                          {m.bloodGroup}
                        </span>
                      )}
                    </div>
                  </div>
                  {isAdmin && !isEditing && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(m.id);
                        setDraftDesignation(m.designation || 'সাধারণ সদস্য');
                      }}
                      aria-label="পদবি পরিবর্তন করুন"
                      title="পদবি পরিবর্তন করুন"
                      className="p-2 rounded-xl text-forest bg-forest-tint hover:bg-forest-soft transition-colors cursor-pointer shrink-0"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {isAdmin && isEditing && (
                  <div className="pt-2.5 border-t border-border-hair space-y-2">
                    <input
                      type="text"
                      value={draftDesignation}
                      onChange={(e) => setDraftDesignation(e.target.value)}
                      placeholder="যেকোনো পদবি লিখুন..."
                      className="w-full min-h-[40px] px-3 rounded-xl border border-forest text-sm focus:outline-none focus:ring-2 focus:ring-forest/15"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {SUGGESTED_DESIGNATIONS.slice(0, 6).map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => setDraftDesignation(role)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            draftDesignation === role
                              ? 'bg-forest text-white'
                              : 'bg-canvas text-ink-muted hover:bg-forest-tint'
                          }`}
                        >
                          {role}
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="min-h-[36px] px-3 rounded-xl bg-canvas text-ink-muted text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        বাতিল
                      </button>
                      <button
                        type="button"
                        disabled={savingId === m.id}
                        onClick={() => void handleSaveDesignation(m.id)}
                        className="min-h-[36px] px-3.5 rounded-xl bg-forest text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {savingId === m.id ? 'সংরক্ষণ...' : 'সংরক্ষণ'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface ProfileViewProps {
  profile: UserProfile;
  members: PublicMember[];
  isAdmin: boolean;
  onOpenApply: () => void;
  onOpenAdmin: () => void;
  onLogout: () => Promise<void>;
  onRefresh: () => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  members,
  isAdmin,
  onOpenApply,
  onOpenAdmin,
  onLogout,
  onRefresh,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [fatherName, setFatherName] = useState(profile.fatherName);
  const [phone, setPhone] = useState(profile.phone);
  const [bloodGroup, setBloodGroup] = useState<BloodGroup | ''>(profile.bloodGroup);
  const [address, setAddress] = useState(profile.address);
  const [isBloodDonor, setIsBloodDonor] = useState(profile.isBloodDonor);
  const [saving, setSaving] = useState(false);

  const memberCard = useMemo(
    () =>
      members.find(
        (m) =>
          (profile.uid && m.uid === profile.uid) ||
          (profile.memberId && m.memberId === profile.memberId)
      ),
    [members, profile.uid, profile.memberId]
  );

  const designation = memberCard?.designation || (isAdmin ? 'অ্যাডমিন' : 'সাধারণ সদস্য');

  useEffect(() => {
    const code = profile.memberId || `UID-${profile.uid.slice(0, 8)}`;
    QRCode.toDataURL(`${ORG_NAME} | ${code} | ${profile.displayName} | ${designation}`, {
      width: 160,
      margin: 1,
      color: { dark: '#07430c', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [profile, designation]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateOwnProfile(profile.uid, {
        displayName,
        fatherName,
        phone,
        bloodGroup,
        address,
        isBloodDonor,
        photoData: profile.photoData,
      });
      setEditing(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-6">
      <div className="flex items-center justify-between gap-3 no-print">
        <h1 className="text-2xl font-bold text-forest">আমার প্রোফাইল</h1>
        <button
          type="button"
          onClick={() => void onLogout()}
          className="min-h-[42px] px-4 rounded-xl border border-red-200 bg-due-soft text-due font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>লগআউট</span>
        </button>
      </div>

      {/* Digital Member ID Card */}
      <section className="print-card max-w-md mx-auto bg-white rounded-3xl border-2 border-forest overflow-hidden soft-card">
        <div className="bg-forest px-5 py-4 flex items-center gap-3 text-white">
          <OrgEmblem size={52} />
          <div className="min-w-0">
            <h2 className="font-bold text-[15px] leading-snug">{ORG_NAME}</h2>
            <p className="text-[11px] text-gold-bright">{ORG_ESTABLISHED} · ডিজিটাল সদস্য কার্ড</p>
          </div>
        </div>

        <div className="p-5 flex items-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-forest-soft border border-forest/20 overflow-hidden flex items-center justify-center shrink-0">
            {profile.photoData ? (
              <img src={profile.photoData} alt={profile.displayName} className="w-full h-full object-cover" />
            ) : (
              <UserRound className="w-10 h-10 text-forest" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <h3 className="font-bold text-[18px] text-ink truncate">{profile.displayName}</h3>
            <p className="text-xs font-semibold text-amber-800 bg-gold-soft inline-block px-2 py-0.5 rounded-md">
              {designation}
            </p>
            <p className="text-xs text-ink-muted tabular-nums pt-0.5">
              আইডি: <strong className="text-forest">{profile.memberId || 'অপেক্ষমাণ'}</strong>
            </p>
            <p className="text-xs text-ink-muted">
              রক্তের গ্রুপ: <strong className="text-due">{profile.bloodGroup || 'উল্লেখ নেই'}</strong>
            </p>
            <p className="text-xs text-ink-muted">
              অবস্থা:{' '}
              <strong className="text-forest">
                {profile.status === 'approved'
                  ? 'অনুমোদিত সদস্য'
                  : profile.status === 'pending'
                  ? 'আবেদন পর্যালোচনাধীন'
                  : 'নিবন্ধিত ব্যবহারকারী'}
              </strong>
            </p>
          </div>
        </div>

        <div className="px-5 pb-5 flex items-center justify-between gap-4 border-t border-border-hair pt-3.5">
          <div className="text-xs text-ink-muted space-y-0.5">
            <p>{profile.phone || profile.email}</p>
            <p className="truncate max-w-[200px]">{profile.address || 'পুরাইকাটি–গোপালপুর'}</p>
          </div>
          {qrDataUrl && (
            <img src={qrDataUrl} alt="সদস্য QR কোড" className="w-16 h-16 rounded-lg border border-border-hair shrink-0" />
          )}
        </div>
      </section>

      <div className="flex flex-wrap justify-center gap-3 no-print">
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[44px] px-5 rounded-xl bg-forest text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>কার্ড প্রিন্ট করুন</span>
        </button>
        {profile.status !== 'approved' && (
          <button
            type="button"
            onClick={onOpenApply}
            className="min-h-[44px] px-5 rounded-xl bg-cta-orange text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            <span>সদস্য হতে আবেদন করুন</span>
          </button>
        )}
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="min-h-[44px] px-5 rounded-xl bg-lavender border border-lavender-border text-forest font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Shield className="w-4 h-4" />
            <span>অ্যাডমিন প্যানেল</span>
          </button>
        )}
      </div>

      {/* Edit Profile Form */}
      <section className="bg-white rounded-2xl border border-border-hair p-5 space-y-4 no-print">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-forest text-[17px]">ব্যক্তিগত তথ্য</h2>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="text-sm font-semibold text-forest hover:underline cursor-pointer"
          >
            {editing ? 'বাতিল' : 'সম্পাদনা করুন'}
          </button>
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="space-y-3">
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="পূর্ণ নাম"
              className="w-full min-h-[44px] px-4 rounded-xl border border-border-strong"
            />
            <input
              type="text"
              value={fatherName}
              onChange={(e) => setFatherName(e.target.value)}
              placeholder="পিতার নাম"
              className="w-full min-h-[44px] px-4 rounded-xl border border-border-strong"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="মোবাইল নম্বর"
              className="w-full min-h-[44px] px-4 rounded-xl border border-border-strong tabular-nums"
            />
            <select
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value as BloodGroup | '')}
              className="w-full min-h-[44px] px-4 rounded-xl border border-border-strong bg-white"
            >
              <option value="">রক্তের গ্রুপ নির্বাচন করুন</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="ঠিকানা"
              className="w-full px-4 py-2.5 rounded-xl border border-border-strong"
            />
            <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={isBloodDonor}
                onChange={(e) => setIsBloodDonor(e.target.checked)}
                className="w-4 h-4 accent-due"
              />
              <span>আমাকে রক্তদাতা তালিকায় দেখান</span>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[46px] rounded-xl bg-forest text-white font-bold cursor-pointer"
            >
              {saving ? 'সংরক্ষণ হচ্ছে...' : 'তথ্য সংরক্ষণ করুন'}
            </button>
          </form>
        ) : (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-ink-soft">পূর্ণ নাম</dt>
              <dd className="font-semibold text-ink">{profile.displayName}</dd>
            </div>
            <div>
              <dt className="text-ink-soft">পিতার নাম</dt>
              <dd className="font-semibold text-ink">{profile.fatherName || '—'}</dd>
            </div>
            <div>
              <dt className="text-ink-soft">মোবাইল</dt>
              <dd className="font-semibold text-ink tabular-nums">{profile.phone || '—'}</dd>
            </div>
            <div>
              <dt className="text-ink-soft">ইমেইল</dt>
              <dd className="font-semibold text-ink break-all">{profile.email}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-ink-soft">ঠিকানা</dt>
              <dd className="font-semibold text-ink">{profile.address || '—'}</dd>
            </div>
          </dl>
        )}
      </section>
    </div>
  );
};

interface AdminPanelViewProps {
  adminUid: string;
  isSuperAdmin: boolean;
  applications: MemberApplication[];
  users: UserProfile[];
  members: PublicMember[];
  adminMarkers: AdminMarker[];
  hadiyaRecords: HadiyaRecord[];
  onRefresh: () => Promise<void>;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  adminUid,
  isSuperAdmin,
  applications,
  users,
  members,
  adminMarkers,
  hadiyaRecords,
  onRefresh,
}) => {
  const [tab, setTab] = useState<'apps' | 'roles' | 'admins' | 'hadiya'>('apps');
  const [memberIdInput, setMemberIdInput] = useState<Record<string, string>>({});
  const [designationInput, setDesignationInput] = useState<Record<string, string>>({});
  const [seeding, setSeeding] = useState(false);

  // Admin management state
  const [adminSearch, setAdminSearch] = useState('');
  const [busyAdminUid, setBusyAdminUid] = useState<string | null>(null);
  const [confirmRevokeUid, setConfirmRevokeUid] = useState<string | null>(null);

  // Designation customization state
  const [roleDrafts, setRoleDrafts] = useState<Record<string, string>>({});
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState('');
  const [newMemberUserUid, setNewMemberUserUid] = useState('');
  const [newMemberId, setNewMemberId] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('সাধারণ সদস্য');
  const [newMemberBlood, setNewMemberBlood] = useState<BloodGroup | ''>('');
  const [newMemberArea, setNewMemberArea] = useState('পুরাইকাটি–গোপালপুর');
  const [addingMember, setAddingMember] = useState(false);

  const [targetUserId, setTargetUserId] = useState('');
  const [dueMonth, setDueMonth] = useState('');
  const [dueAmount, setDueAmount] = useState('200');
  const [dueNote, setDueNote] = useState('');
  const [addingDue, setAddingDue] = useState(false);

  const adminUidSet = useMemo(() => {
    const s = new Set<string>();
    adminMarkers.forEach((m) => s.add(m.uid));
    return s;
  }, [adminMarkers]);

  const handleGrantAdmin = async (u: UserProfile) => {
    setBusyAdminUid(u.uid);
    try {
      await grantAdminRole(u);
      await onRefresh();
      showSaved(`${u.displayName}-কে নতুন অ্যাডমিন হিসেবে অনুমোদন দেওয়া হয়েছে`);
    } finally {
      setBusyAdminUid(null);
    }
  };

  const handleRevokeAdmin = async (u: UserProfile) => {
    setBusyAdminUid(u.uid);
    try {
      await revokeAdminRole(u.uid);
      setConfirmRevokeUid(null);
      await onRefresh();
      showSaved(`${u.displayName}-এর অ্যাডমিন অধিকার বাতিল করা হয়েছে`);
    } finally {
      setBusyAdminUid(null);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedStarterOrgContent(adminUid);
      await onRefresh();
    } finally {
      setSeeding(false);
    }
  };

  const showSaved = (text: string) => {
    setSavedNotice(text);
    window.setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleSaveRole = async (member: PublicMember) => {
    const nextRole = (roleDrafts[member.id] ?? member.designation).trim();
    if (!nextRole) return;
    setSavingRoleId(member.id);
    try {
      await updateMemberDesignationAdmin(member.id, nextRole);
      await onRefresh();
      showSaved(`${member.displayName}-এর পদবি "${nextRole}" হিসেবে সংরক্ষিত হয়েছে`);
    } finally {
      setSavingRoleId(null);
    }
  };

  const handleSelectExistingUserForRole = (uid: string) => {
    setNewMemberUserUid(uid);
    const u = users.find((x) => x.uid === uid);
    if (!u) return;
    setNewMemberName(u.displayName);
    setNewMemberId(u.memberId || `AEYS-${u.uid.slice(0, 4).toUpperCase()}`);
    setNewMemberBlood(u.bloodGroup);
    setNewMemberArea(u.address || 'পুরাইকাটি–গোপালপুর');
  };

  const handleUpsertMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    setAddingMember(true);
    try {
      await upsertPublicMemberAdmin({
        memberId: newMemberId || `AEYS-${Date.now().toString().slice(-4)}`,
        uid: newMemberUserUid,
        displayName: newMemberName,
        designation: newMemberRole,
        bloodGroup: newMemberBlood,
        area: newMemberArea,
      });
      setNewMemberUserUid('');
      setNewMemberId('');
      setNewMemberName('');
      setNewMemberRole('সাধারণ সদস্য');
      setNewMemberBlood('');
      await onRefresh();
      showSaved('সদস্য ও পদবি সফলভাবে সংরক্ষিত হয়েছে');
    } finally {
      setAddingMember(false);
    }
  };

  const handleCreateDue = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = users.find((u) => u.uid === targetUserId);
    if (!chosen || !dueMonth.trim()) return;
    setAddingDue(true);
    try {
      await createHadiyaDueAdmin({
        userId: chosen.uid,
        memberName: chosen.displayName,
        month: dueMonth,
        amount: Number(dueAmount) || 200,
        note: dueNote,
      });
      setDueMonth('');
      setDueNote('');
      await onRefresh();
    } finally {
      setAddingDue(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-forest">অ্যাডমিন প্যানেল</h1>
          <p className="text-sm text-ink-muted">
            সদস্য আবেদন অনুমোদন, পদবি কাস্টমাইজেশন ও হাদিয়া ব্যবস্থাপনা
          </p>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={() => void handleSeed()}
          className="min-h-[42px] px-4 rounded-xl bg-gold-soft border border-amber-200 text-amber-900 font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>{seeding ? 'যোগ হচ্ছে...' : 'প্রাথমিক নোটিশ ও কার্যক্রম যোগ করুন'}</span>
        </button>
      </div>

      {savedNotice && (
        <div className="p-3.5 rounded-2xl bg-forest-soft border border-forest/20 text-forest text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('apps')}
          className={`min-h-[44px] px-5 rounded-xl font-semibold text-sm cursor-pointer ${
            tab === 'apps' ? 'bg-forest text-white' : 'bg-white border border-border-hair text-ink'
          }`}
        >
          সদস্য আবেদন ({applications.filter((a) => a.status === 'pending').length})
        </button>
        <button
          type="button"
          onClick={() => setTab('roles')}
          className={`min-h-[44px] px-5 rounded-xl font-semibold text-sm cursor-pointer ${
            tab === 'roles' ? 'bg-forest text-white' : 'bg-white border border-border-hair text-ink'
          }`}
        >
          পদবি ও সদস্য ({members.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('admins')}
          className={`min-h-[44px] px-5 rounded-xl font-semibold text-sm cursor-pointer ${
            tab === 'admins' ? 'bg-forest text-white' : 'bg-white border border-border-hair text-ink'
          }`}
        >
          অ্যাডমিন টিম ({adminMarkers.length + 1})
        </button>
        <button
          type="button"
          onClick={() => setTab('hadiya')}
          className={`min-h-[44px] px-5 rounded-xl font-semibold text-sm cursor-pointer ${
            tab === 'hadiya' ? 'bg-forest text-white' : 'bg-white border border-border-hair text-ink'
          }`}
        >
          হাদিয়া ব্যবস্থাপনা ({hadiyaRecords.length})
        </button>
      </div>

      {tab === 'apps' ? (
        <div className="space-y-4">
          {applications.length === 0 ? (
            <div className="bg-white rounded-2xl border border-border-hair p-8 text-center text-ink-muted">
              কোনো সদস্য আবেদন পাওয়া যায়নি।
            </div>
          ) : (
            applications.map((app) => (
              <div
                key={app.uid}
                className="bg-white rounded-2xl border border-border-hair p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-forest-soft overflow-hidden flex items-center justify-center shrink-0">
                      {app.photoData ? (
                        <img src={app.photoData} alt={app.fullName} className="w-full h-full object-cover" />
                      ) : (
                        <UserRound className="w-7 h-7 text-forest" />
                      )}
                    </div>
                    <div>
                      <h2 className="font-bold text-[17px] text-ink">{app.fullName}</h2>
                      <p className="text-sm text-ink-muted">পিতা: {app.fatherName}</p>
                      <p className="text-xs text-ink-soft tabular-nums">
                        মোবাইল: {app.phone} · রক্তের গ্রুপ: <strong className="text-due">{app.bloodGroup}</strong>
                      </p>
                      <p className="text-xs text-ink-muted mt-0.5">{app.address}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 ${
                      app.status === 'approved'
                        ? 'bg-forest-soft text-forest'
                        : app.status === 'rejected'
                        ? 'bg-due-soft text-due'
                        : 'bg-gold-soft text-amber-800'
                    }`}
                  >
                    {app.status === 'approved' ? 'অনুমোদিত' : app.status === 'rejected' ? 'বাতিল' : 'অপেক্ষমাণ'}
                  </span>
                </div>

                {app.status === 'pending' && (
                  <div className="space-y-3 pt-2 border-t border-border-hair">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={memberIdInput[app.uid] ?? `AEYS-${app.uid.slice(0, 4).toUpperCase()}`}
                        onChange={(e) => setMemberIdInput((prev) => ({ ...prev, [app.uid]: e.target.value }))}
                        placeholder="সদস্য আইডি"
                        className="min-h-[42px] px-3 rounded-xl border border-border-strong text-sm tabular-nums"
                      />
                      <input
                        type="text"
                        list="designation-presets"
                        value={designationInput[app.uid] ?? 'সাধারণ সদস্য'}
                        onChange={(e) => setDesignationInput((prev) => ({ ...prev, [app.uid]: e.target.value }))}
                        placeholder="পদবি (লিখুন বা নির্বাচন করুন)"
                        className="min-h-[42px] px-3 rounded-xl border border-border-strong text-sm"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SUGGESTED_DESIGNATIONS.slice(0, 8).map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => setDesignationInput((prev) => ({ ...prev, [app.uid]: role }))}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                            (designationInput[app.uid] ?? 'সাধারণ সদস্য') === role
                              ? 'bg-forest text-white'
                              : 'bg-canvas text-ink-muted hover:bg-forest-tint'
                          }`}
                        >
                          {role}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          void reviewApplicationAdmin({
                            app,
                            decision: 'approved',
                            memberId: memberIdInput[app.uid] || `AEYS-${app.uid.slice(0, 4).toUpperCase()}`,
                            designation: designationInput[app.uid] || 'সাধারণ সদস্য',
                            reviewNote: 'অনুমোদিত',
                          }).then(onRefresh)
                        }
                        className="min-h-[44px] rounded-xl bg-forest text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>অনুমোদন করুন</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void reviewApplicationAdmin({
                            app,
                            decision: 'rejected',
                            memberId: '',
                            designation: '',
                            reviewNote: 'তথ্য অসম্পূর্ণ',
                          }).then(onRefresh)
                        }
                        className="min-h-[44px] rounded-xl bg-due-soft text-due font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>বাতিল করুন</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : tab === 'roles' ? (
        <div className="space-y-5">
          <datalist id="designation-presets">
            {SUGGESTED_DESIGNATIONS.map((role) => (
              <option key={role} value={role} />
            ))}
          </datalist>

          {/* Add or Update Member Designation Form */}
          <form
            onSubmit={handleUpsertMember}
            className="bg-white rounded-2xl border border-border-hair p-5 space-y-3.5"
          >
            <div className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-forest" />
              <h2 className="font-bold text-forest text-[16.5px]">
                সদস্য যোগ করুন বা পদবি নির্ধারণ করুন
              </h2>
            </div>

            {users.length > 0 && (
              <select
                value={newMemberUserUid}
                onChange={(e) => handleSelectExistingUserForRole(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-border-strong bg-white text-sm"
              >
                <option value="">নিবন্ধিত ব্যবহারকারী থেকে নির্বাচন করুন (ঐচ্ছিক)</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.displayName} ({u.email})
                  </option>
                ))}
              </select>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                placeholder="সদস্যের পূর্ণ নাম"
                className="min-h-[44px] px-3 rounded-xl border border-border-strong text-sm"
              />
              <input
                type="text"
                value={newMemberId}
                onChange={(e) => setNewMemberId(e.target.value)}
                placeholder="সদস্য আইডি (যেমন: AEYS-001)"
                className="min-h-[44px] px-3 rounded-xl border border-border-strong text-sm tabular-nums"
              />
              <input
                type="text"
                list="designation-presets"
                required
                value={newMemberRole}
                onChange={(e) => setNewMemberRole(e.target.value)}
                placeholder="পদবি (যেকোনো পদ লিখুন)"
                className="min-h-[44px] px-3 rounded-xl border border-border-strong text-sm"
              />
              <select
                value={newMemberBlood}
                onChange={(e) => setNewMemberBlood(e.target.value as BloodGroup | '')}
                className="min-h-[44px] px-3 rounded-xl border border-border-strong bg-white text-sm"
              >
                <option value="">রক্তের গ্রুপ (ঐচ্ছিক)</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newMemberArea}
                onChange={(e) => setNewMemberArea(e.target.value)}
                placeholder="এলাকা / গ্রাম"
                className="min-h-[44px] px-3 rounded-xl border border-border-strong text-sm"
              />
              <button
                type="submit"
                disabled={addingMember}
                className="min-h-[44px] rounded-xl bg-forest text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
              >
                {addingMember ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {SUGGESTED_DESIGNATIONS.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setNewMemberRole(role)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    newMemberRole === role
                      ? 'bg-forest text-white'
                      : 'bg-forest-tint text-forest hover:bg-forest-soft'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </form>

          {/* Existing members inline designation customization */}
          <div className="space-y-3">
            {members.length === 0 ? (
              <div className="bg-white rounded-2xl border border-border-hair p-8 text-center text-ink-muted">
                এখনো কোনো অনুমোদিত সদস্য তালিকায় নেই। উপরের ফর্ম থেকে যোগ করুন।
              </div>
            ) : (
              members.map((m) => {
                const draft = roleDrafts[m.id] ?? m.designation ?? 'সাধারণ সদস্য';
                const changed = draft.trim() !== (m.designation ?? 'সাধারণ সদস্য').trim();
                return (
                  <div
                    key={m.id}
                    className="bg-white rounded-2xl border border-border-hair p-4 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-forest-soft text-forest font-bold flex items-center justify-center shrink-0">
                          {getInitials(m.displayName)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-ink truncate">{m.displayName}</h3>
                          <p className="text-xs text-ink-soft tabular-nums">
                            {m.memberId} · {m.area}
                            {m.bloodGroup ? ` · ${m.bloodGroup}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <input
                          type="text"
                          list="designation-presets"
                          value={draft}
                          onChange={(e) =>
                            setRoleDrafts((prev) => ({ ...prev, [m.id]: e.target.value }))
                          }
                          placeholder="কাস্টম পদবি লিখুন..."
                          className="flex-1 sm:w-56 min-h-[42px] px-3 rounded-xl border border-border-strong text-sm focus:border-forest focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingRoleId === m.id || !changed}
                          onClick={() => void handleSaveRole(m)}
                          className="min-h-[42px] px-4 rounded-xl bg-forest disabled:bg-forest/40 text-white text-xs font-bold cursor-pointer shrink-0"
                        >
                          {savingRoleId === m.id ? 'সংরক্ষণ...' : 'আপডেট'}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {SUGGESTED_DESIGNATIONS.slice(0, 8).map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => setRoleDrafts((prev) => ({ ...prev, [m.id]: role }))}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            draft === role
                              ? 'bg-forest text-white'
                              : 'bg-canvas text-ink-muted hover:bg-forest-tint'
                          }`}
                        >
                          {role}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : tab === 'admins' ? (
        <div className="space-y-5">
          <div className="bg-forest text-white rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white/15 text-gold-bright flex items-center justify-center shrink-0">
                <Shield className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-gold-bright">প্রধান অ্যাডমিন (সুপার অ্যাডমিন)</p>
                <p className="font-bold text-[15.5px] truncate">{BOOTSTRAPPED_ADMIN_EMAIL}</p>
                <p className="text-xs text-white/80 mt-0.5">
                  {isSuperAdmin
                    ? 'আপনি নিবন্ধিত সদস্যদের অ্যাডমিন হিসেবে অনুমোদন বা বাতিল করতে পারবেন।'
                    : 'নতুন অ্যাডমিন অনুমোদন বা বাতিলের অধিকার শুধু প্রধান অ্যাডমিনের রয়েছে।'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-border-hair p-4">
            <div className="relative">
              <Search className="w-5 h-5 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                placeholder="নাম, ইমেইল বা আইডি লিখে সদস্য খুঁজুন..."
                className="w-full min-h-[46px] pl-11 pr-4 rounded-xl bg-canvas border border-border-hair focus:border-forest focus:outline-none text-sm"
              />
            </div>
          </div>

          <div className="space-y-3">
            {users
              .filter((u) => {
                const q = adminSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  u.displayName.toLowerCase().includes(q) ||
                  u.email.toLowerCase().includes(q) ||
                  u.memberId.toLowerCase().includes(q)
                );
              })
              .map((u) => {
                const isFounder =
                  u.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
                const isActiveAdmin = isFounder || adminUidSet.has(u.uid);
                const busy = busyAdminUid === u.uid;

                return (
                  <div
                    key={u.uid}
                    className="bg-white rounded-2xl border border-border-hair p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl font-bold flex items-center justify-center shrink-0 ${
                          isActiveAdmin
                            ? 'bg-forest text-gold-bright'
                            : 'bg-forest-soft text-forest'
                        }`}
                      >
                        {isActiveAdmin ? <Shield className="w-5 h-5" /> : getInitials(u.displayName)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-ink truncate">{u.displayName}</h3>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                              isFounder
                                ? 'bg-gold-soft text-amber-900'
                                : isActiveAdmin
                                ? 'bg-forest-soft text-forest'
                                : 'bg-canvas text-ink-muted'
                            }`}
                          >
                            {isFounder ? 'প্রধান অ্যাডমিন' : isActiveAdmin ? 'অ্যাডমিন' : 'সদস্য'}
                          </span>
                        </div>
                        <p className="text-xs text-ink-soft break-all mt-0.5">{u.email}</p>
                        {u.memberId && (
                          <p className="text-xs text-forest font-semibold tabular-nums">
                            {u.memberId}
                          </p>
                        )}
                      </div>
                    </div>

                    {isSuperAdmin && !isFounder && (
                      <div className="shrink-0">
                        {isActiveAdmin ? (
                          confirmRevokeUid === u.uid ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleRevokeAdmin(u)}
                                className="min-h-[38px] px-3.5 rounded-xl bg-due text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                              >
                                {busy ? 'বাতিল হচ্ছে...' : 'নিশ্চিত বাতিল'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRevokeUid(null)}
                                className="min-h-[38px] px-3 rounded-xl bg-canvas text-ink-muted text-xs font-semibold cursor-pointer"
                              >
                                না
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRevokeUid(u.uid)}
                              className="min-h-[40px] px-4 rounded-xl bg-due-soft text-due text-xs font-bold cursor-pointer hover:bg-red-100"
                            >
                              অ্যাডমিন বাতিল
                            </button>
                          )
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleGrantAdmin(u)}
                            className="min-h-[40px] px-4 rounded-xl bg-forest text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-forest-mid disabled:opacity-60"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{busy ? 'অনুমোদন হচ্ছে...' : 'অ্যাডমিন করুন'}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Assign new hadiya due */}
          <form
            onSubmit={handleCreateDue}
            className="bg-white rounded-2xl border border-border-hair p-5 space-y-3"
          >
            <h2 className="font-bold text-forest text-[16px]">নতুন মাসিক হাদিয়া ধার্য করুন</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                required
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="min-h-[44px] px-3 rounded-xl border border-border-strong bg-white"
              >
                <option value="">সদস্য নির্বাচন করুন</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.displayName} {u.memberId ? `(${u.memberId})` : ''}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={dueMonth}
                onChange={(e) => setDueMonth(e.target.value)}
                placeholder="মাস (যেমন: জানুয়ারি ২০২৬)"
                className="min-h-[44px] px-3 rounded-xl border border-border-strong"
              />
              <input
                type="number"
                required
                min={1}
                value={dueAmount}
                onChange={(e) => setDueAmount(e.target.value)}
                placeholder="পরিমাণ (টাকা)"
                className="min-h-[44px] px-3 rounded-xl border border-border-strong tabular-nums"
              />
              <button
                type="submit"
                disabled={addingDue}
                className="min-h-[44px] rounded-xl bg-forest text-white font-semibold cursor-pointer"
              >
                {addingDue ? 'যোগ হচ্ছে...' : 'ধার্য করুন'}
              </button>
            </div>
            <input
              type="text"
              value={dueNote}
              onChange={(e) => setDueNote(e.target.value)}
              placeholder="মন্তব্য (ঐচ্ছিক)"
              className="w-full min-h-[42px] px-3 rounded-xl border border-border-strong text-sm"
            />
          </form>

          {/* Verify submitted payments */}
          <div className="space-y-3">
            {hadiyaRecords.map((rec) => (
              <div
                key={rec.id}
                className="bg-white rounded-2xl border border-border-hair p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-ink">
                      {rec.memberName} · <span className="text-forest">{rec.month}</span>
                    </p>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        rec.status === 'paid'
                          ? 'bg-forest-soft text-forest'
                          : rec.status === 'submitted'
                          ? 'bg-gold-soft text-amber-800'
                          : 'bg-due-soft text-due'
                      }`}
                    >
                      {rec.status === 'paid'
                        ? 'পরিশোধিত'
                        : rec.status === 'submitted'
                        ? 'যাচাই চলছে'
                        : 'বকেয়া'}
                    </span>
                  </div>
                  <p className="text-sm text-ink-muted tabular-nums">
                    <strong className="text-forest">{formatBanglaTaka(rec.amount)}</strong>
                    {rec.method ? ` · ${rec.method === 'Cash' ? 'নগদ' : rec.method}` : ''}
                    {rec.txRef && (
                      <>
                        {' · '}
                        TrxID:{' '}
                        <span className="px-1.5 py-0.5 rounded bg-canvas border border-border-hair font-bold text-ink">
                          {rec.txRef}
                        </span>
                      </>
                    )}
                  </p>
                  {rec.note && <p className="text-xs text-ink-soft tabular-nums">{rec.note}</p>}
                </div>
                <div className="flex gap-2 shrink-0">
                  {rec.status !== 'paid' && (
                    <button
                      type="button"
                      onClick={() => {
                        const matchedMember = members.find((m) => m.uid === rec.userId);
                        void updateHadiyaStatusAdmin(
                          rec.id,
                          'paid',
                          `অ্যাডমিন কর্তৃক নিশ্চিত${rec.txRef ? ` (${rec.txRef})` : ''}`
                        )
                          .then(() =>
                            syncHadiyaToFundAdmin({
                              record: rec,
                              memberId: matchedMember?.memberId || '',
                              adminUid,
                            })
                          )
                          .then(onRefresh);
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-forest text-white text-xs font-bold cursor-pointer"
                    >
                      পরিশোধ নিশ্চিত করুন
                    </button>
                  )}
                  {rec.status === 'submitted' && (
                    <button
                      type="button"
                      onClick={() =>
                        void updateHadiyaStatusAdmin(rec.id, 'due', 'ট্রানজেকশন আইডি মেলেনি').then(
                          onRefresh
                        )
                      }
                      className="min-h-[40px] px-3 rounded-xl bg-due-soft text-due text-xs font-bold cursor-pointer"
                    >
                      পুনরায় বকেয়া
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
