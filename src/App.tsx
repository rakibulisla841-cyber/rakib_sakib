import React, { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  Bell,
  CalendarCheck2,
  Droplets,
  HandCoins,
  Home,
  Shield,
  UserRound,
  Users,
} from 'lucide-react';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SplashScreen } from './components/SplashScreen';
import { AuthView } from './components/AuthView';
import { ApplyMemberView } from './components/ApplyMemberView';
import { HomeView } from './components/HomeView';
import { EventsView, NoticesView } from './components/NoticesEventsViews';
import { BloodDonorsView } from './components/BloodDonorsView';
import { AboutView, GalleryView } from './components/GalleryAboutViews';
import { HadiyaView } from './components/HadiyaView';
import { FundLedgerView } from './components/FundLedgerView';
import { AdminPanelView, MembersView, ProfileView } from './components/MembersProfileViews';
import { PrayerTimesView } from './components/PrayerTimesView';
import { HotlinesView } from './components/HotlinesView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { OrgEmblem } from './components/OrgEmblem';
import {
  BANGLADESH_PRAYER_CITIES,
  fetchOnlinePrayerTimes,
  PrayerSchool,
  PrayerTimingsData,
} from './services/prayerService';
import {
  AdminMarker,
  AppView,
  BloodDonor,
  FundTransaction,
  GalleryItem,
  HadiyaRecord,
  MemberApplication,
  Notice,
  ORG_SHORT_NAME,
  OrgEvent,
  PublicMember,
  UserProfile,
} from './types/org';
import {
  checkIsAdminMarker,
  ensureUserProfile,
  fetchAdminMarkers,
  fetchAllHadiyaAdmin,
  fetchAllUsersAdmin,
  fetchBloodDonors,
  fetchEvents,
  fetchFundTransactions,
  fetchGallery,
  fetchHadiyaForUser,
  fetchMyApplication,
  fetchNotices,
  fetchPendingApplicationsAdmin,
  fetchPublicMembers,
} from './services/orgService';

function PortalApp() {
  const [view, setView] = useState<AppView>(() => {
    try {
      return sessionStorage.getItem('al_ittihad_started') === '1' ? 'home' : 'splash';
    } catch {
      return 'splash';
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [myApplication, setMyApplication] = useState<MemberApplication | null>(null);

  const [notices, setNotices] = useState<Notice[]>([]);
  const [events, setEvents] = useState<OrgEvent[]>([]);
  const [donors, setDonors] = useState<BloodDonor[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [members, setMembers] = useState<PublicMember[]>([]);
  const [fundTransactions, setFundTransactions] = useState<FundTransaction[]>([]);
  const [myHadiya, setMyHadiya] = useState<HadiyaRecord[]>([]);

  // Admin state
  const [adminApps, setAdminApps] = useState<MemberApplication[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [adminMarkers, setAdminMarkers] = useState<AdminMarker[]>([]);
  const [adminHadiya, setAdminHadiya] = useState<HadiyaRecord[]>([]);
  const [hasAdminMarker, setHasAdminMarker] = useState(false);

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Online prayer times state
  const [prayerCityId, setPrayerCityId] = useState<string>(() => {
    try {
      return localStorage.getItem('al_ittihad_prayer_city') || 'paikgachha';
    } catch {
      return 'paikgachha';
    }
  });
  const [prayerGps, setPrayerGps] = useState<{ lat: number; lon: number; label: string } | null>(null);
  const [prayerSchool, setPrayerSchool] = useState<PrayerSchool>(() => {
    try {
      return localStorage.getItem('al_ittihad_prayer_school') === '0' ? 0 : 1;
    } catch {
      return 1;
    }
  });
  const [prayerData, setPrayerData] = useState<PrayerTimingsData | null>(null);

  const isSuperAdmin = Boolean(
    user &&
      user.emailVerified &&
      (user.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );

  const isAdmin = Boolean(isSuperAdmin || (user && user.emailVerified && hasAdminMarker));

  const loadPublicData = useCallback(async () => {
    const [ntc, evt, dnr, gal, mem, fnd] = await Promise.all([
      fetchNotices(),
      fetchEvents(),
      fetchBloodDonors(),
      fetchGallery(),
      fetchPublicMembers(),
      fetchFundTransactions(),
    ]);
    setNotices(ntc);
    setEvents(evt);
    setDonors(dnr);
    setGallery(gal);
    setMembers(mem);
    setFundTransactions(fnd);
  }, []);

  const loadPrivateData = useCallback(async (activeUser: User) => {
    const prof = await ensureUserProfile(activeUser);
    setProfile(prof);

    const [app, hdy] = await Promise.all([
      fetchMyApplication(activeUser.uid),
      fetchHadiyaForUser(activeUser.uid),
    ]);
    setMyApplication(app);
    setMyHadiya(hdy);

    const markerExists = await checkIsAdminMarker(activeUser.uid);
    setHasAdminMarker(markerExists);

    const adminFlag =
      Boolean(activeUser.emailVerified) &&
      ((activeUser.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() ||
        markerExists);

    if (adminFlag) {
      const [allApps, allUsers, allHdy, allMarkers] = await Promise.all([
        fetchPendingApplicationsAdmin(),
        fetchAllUsersAdmin(),
        fetchAllHadiyaAdmin(),
        fetchAdminMarkers(),
      ]);
      setAdminApps(allApps);
      setAdminUsers(allUsers);
      setAdminHadiya(allHdy);
      setAdminMarkers(allMarkers);
    } else {
      setAdminApps([]);
      setAdminUsers([]);
      setAdminHadiya([]);
      setAdminMarkers([]);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await loadPublicData();
    if (user) {
      await loadPrivateData(user);
    }
  }, [loadPublicData, loadPrivateData, user]);

  useEffect(() => {
    void loadPublicData().catch((err) => console.error('Initial public load error:', err));
  }, [loadPublicData]);

  useEffect(() => {
    const city =
      BANGLADESH_PRAYER_CITIES.find((c) => c.id === prayerCityId) || BANGLADESH_PRAYER_CITIES[0];
    const lat = prayerGps ? prayerGps.lat : city.lat;
    const lon = prayerGps ? prayerGps.lon : city.lon;
    const locationLabel = prayerGps ? prayerGps.label : city.label;

    try {
      localStorage.setItem('al_ittihad_prayer_city', prayerCityId);
      localStorage.setItem('al_ittihad_prayer_school', String(prayerSchool));
    } catch {
      // ignore
    }

    void fetchOnlinePrayerTimes({ lat, lon, locationLabel, school: prayerSchool })
      .then(setPrayerData)
      .catch((err) => console.error('Prayer times fetch error:', err));
  }, [prayerCityId, prayerGps, prayerSchool]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        void loadPrivateData(firebaseUser).catch((err) => console.error('Private load error:', err));
      } else {
        setProfile(null);
        setMyApplication(null);
        setMyHadiya([]);
        setAdminApps([]);
        setAdminUsers([]);
        setAdminHadiya([]);
        setAdminMarkers([]);
        setHasAdminMarker(false);
      }
    });
    return unsub;
  }, [loadPrivateData]);

  const handleStart = () => {
    try {
      sessionStorage.setItem('al_ittihad_started', '1');
    } catch {
      // ignore storage errors
    }
    setView('home');
  };

  const getAuthErrorMessage = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'আপনার ডোমেইন';
      return `এই ডোমেইনটি (${host}) Firebase-এ অনুমোদিত নয়। Firebase Console → Authentication → Settings → Authorized domains-এ "${host}" যোগ করুন।`;
    }
    if (code === 'auth/popup-blocked') {
      return 'ব্রাউজার লগইন পপআপ ব্লক করেছে। পপআপ অনুমতি দিন অথবা Chrome/Safari-এ খুলুন।';
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return 'লগইন উইন্ডো বন্ধ করা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। পাসওয়ার্ড ভুলে গেলে নিচের "পাসওয়ার্ড ভুলে গেছেন?" থেকে রিকভারি করুন।';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'ইমেইল/পাসওয়ার্ড লগইন এখনো Firebase Console-এ চালু নেই। আপাতত গুগল দিয়ে লগইন করুন।';
    }
    if (code === 'auth/network-request-failed') {
      return 'ইন্টারনেট সংযোগে সমস্যা হয়েছে। সংযোগ যাচাই করে আবার চেষ্টা করুন।';
    }
    return code
      ? `লগইন সম্পন্ন হয়নি (${code})। অনুগ্রহ করে পুনরায় চেষ্টা করুন।`
      : 'লগইন সম্পন্ন হয়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।';
  };

  const handleEmailLogin = async (email: string, password: string): Promise<void> => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      try {
        sessionStorage.setItem('al_ittihad_started', '1');
      } catch {
        // ignore
      }
      await loadPrivateData(cred.user);
      setView('home');
    } catch (err) {
      console.error('Email sign-in error:', err);
      setAuthError(getAuthErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleLogin = async (): Promise<User | null> => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      try {
        sessionStorage.setItem('al_ittihad_started', '1');
      } catch {
        // ignore
      }
      await loadPrivateData(cred.user);
      setView('home');
      return cred.user;
    } catch (err) {
      console.error('Google sign-in error:', err);
      setAuthError(getAuthErrorMessage(err));
      return null;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleLoginForApply = async (): Promise<User | null> => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await loadPrivateData(cred.user);
      return cred.user;
    } catch (err) {
      console.error('Google sign-in error:', err);
      setAuthError(getAuthErrorMessage(err));
      return null;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setView('home');
  };

  const navigate = (next: AppView) => {
    if ((next === 'hadiya' || next === 'profile' || next === 'members') && !user) {
      setView('login');
      return;
    }
    if (next === 'admin' && !isAdmin) {
      setView('home');
      return;
    }
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalDue = myHadiya
    .filter((r) => r.status === 'due')
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);

  const fundSummary = fundTransactions.reduce(
    (acc, tx) => {
      const amt = Number(tx.amount || 0);
      if (tx.type === 'income') acc.income += amt;
      else acc.expense += amt;
      acc.balance = acc.income - acc.expense;
      return acc;
    },
    { income: 0, expense: 0, balance: 0 }
  );

  const pendingAppCount = adminApps.filter((a) => a.status === 'pending').length;

  if (!authReady && view === 'splash') {
    return <SplashScreen onStart={handleStart} />;
  }

  if (view === 'splash') {
    return <SplashScreen onStart={handleStart} />;
  }

  if (view === 'login') {
    return (
      <AuthView
        loading={authLoading}
        error={authError}
        onGoogleLogin={async () => {
          await handleGoogleLogin();
        }}
        onEmailLogin={handleEmailLogin}
        onNavigate={navigate}
      />
    );
  }

  if (view === 'apply') {
    return (
      <ApplyMemberView
        user={user}
        existingApp={myApplication}
        onGoogleLogin={handleGoogleLoginForApply}
        onSubmitted={refreshAll}
        onBack={navigate}
      />
    );
  }

  const desktopNavItems: { id: AppView; label: string }[] = [
    { id: 'home', label: 'হোম' },
    { id: 'fund', label: 'ফান্ড হিসাব' },
    { id: 'notices', label: 'নোটিশ' },
    { id: 'events', label: 'কার্যক্রম' },
    { id: 'donors', label: 'রক্তদাতা' },
    { id: 'hotlines', label: 'হটলাইন' },
    { id: 'prayer', label: 'নামাজ' },
    { id: 'gallery', label: 'গ্যালারি' },
    { id: 'about', label: 'পরিচিতি' },
    ...(profile
      ? [
          { id: 'hadiya' as AppView, label: 'হাদিয়া' },
          { id: 'members' as AppView, label: 'সদস্য' },
        ]
      : []),
    ...(isAdmin ? [{ id: 'admin' as AppView, label: 'অ্যাডমিন' }] : []),
  ];

  // Bottom navigation bar matching Screenshots 4 & 5
  const mobileNavItems: { id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    profile
      ? [
          { id: 'home', label: 'হোম', icon: Home },
          { id: 'notices', label: 'নোটিশ', icon: Bell },
          { id: 'hadiya', label: 'হাদিয়া', icon: HandCoins },
          { id: 'members', label: 'সদস্য', icon: Users },
          { id: 'profile', label: 'প্রোফাইল', icon: UserRound },
        ]
      : [
          { id: 'home', label: 'হোম', icon: Home },
          { id: 'notices', label: 'নোটিশ', icon: Bell },
          { id: 'events', label: 'কার্যক্রম', icon: CalendarCheck2 },
          { id: 'donors', label: 'রক্তদাতা', icon: Droplets },
          { id: 'login', label: 'লগইন', icon: UserRound },
        ];

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Desktop Sticky Top Navigation Bar */}
      <header className="hidden md:block sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-border-hair no-print">
        <div className="max-w-6xl mx-auto px-6 h-[68px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-3 cursor-pointer shrink-0"
          >
            <OrgEmblem size={44} />
            <div className="text-left leading-tight">
              <p className="font-bold text-forest text-[15px]">{ORG_SHORT_NAME}</p>
              <p className="text-[11px] text-ink-soft">পুরাইকাটি–গোপালপুর</p>
            </div>
          </button>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {desktopNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`px-3.5 py-2 rounded-xl text-[14.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  view === item.id
                    ? 'bg-lavender-pill text-forest'
                    : 'text-ink-muted hover:bg-forest-tint hover:text-forest'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="nav" />
            {profile ? (
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="min-h-[42px] px-4 rounded-xl bg-forest text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-forest-mid cursor-pointer"
              >
                {isAdmin ? <Shield className="w-4 h-4 text-gold-bright" /> : <UserRound className="w-4 h-4" />}
                <span className="max-w-[120px] truncate">{profile.displayName}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('apply')}
                  className="min-h-[40px] px-3.5 rounded-xl border border-forest text-forest text-sm font-semibold hover:bg-forest-tint cursor-pointer"
                >
                  আবেদন
                </button>
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="min-h-[40px] px-4 rounded-xl bg-cta-orange text-white text-sm font-bold hover:bg-cta-orange-hover cursor-pointer"
                >
                  লগইন
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full">
        {view === 'home' && (
          <HomeView
            profile={profile}
            isAdmin={isAdmin}
            totalDue={totalDue}
            fundSummary={fundSummary}
            notices={notices}
            events={events}
            pendingAppCount={pendingAppCount}
            prayerData={prayerData}
            onNavigate={navigate}
          />
        )}
        {view === 'notices' && (
          <NoticesView
            notices={notices}
            isAdmin={isAdmin}
            adminUid={user?.uid || ''}
            onRefresh={refreshAll}
          />
        )}
        {view === 'events' && (
          <EventsView
            events={events}
            profile={profile}
            isAdmin={isAdmin}
            onRequireLogin={() => navigate('login')}
            onRefresh={refreshAll}
          />
        )}
        {view === 'donors' && (
          <BloodDonorsView
            donors={donors}
            profile={profile}
            onRequireLogin={() => navigate('login')}
            onRefresh={refreshAll}
          />
        )}
        {view === 'gallery' && (
          <GalleryView
            items={gallery}
            isAdmin={isAdmin}
            adminUid={user?.uid || ''}
            onRefresh={refreshAll}
          />
        )}
        {view === 'about' && <AboutView />}
        {view === 'hotlines' && <HotlinesView />}
        {view === 'prayer' && (
          <PrayerTimesView
            selectedCityId={prayerCityId}
            onSelectCityId={setPrayerCityId}
            gpsCoords={prayerGps}
            onSetGpsCoords={setPrayerGps}
            school={prayerSchool}
            onChangeSchool={setPrayerSchool}
          />
        )}
        {view === 'fund' && (
          <FundLedgerView
            transactions={fundTransactions}
            members={members}
            isAdmin={isAdmin}
            adminUid={user?.uid || ''}
            onRefresh={refreshAll}
          />
        )}
        {view === 'hadiya' && profile && (
          <HadiyaView records={myHadiya} onRefresh={refreshAll} />
        )}
        {view === 'members' && profile && (
          <MembersView members={members} isAdmin={isAdmin} onRefresh={refreshAll} />
        )}
        {view === 'profile' && profile && (
          <ProfileView
            profile={profile}
            members={members}
            isAdmin={isAdmin}
            onOpenApply={() => navigate('apply')}
            onOpenAdmin={() => navigate('admin')}
            onLogout={handleLogout}
            onRefresh={refreshAll}
          />
        )}
        {view === 'admin' && isAdmin && user && (
          <AdminPanelView
            adminUid={user.uid}
            isSuperAdmin={isSuperAdmin}
            applications={adminApps}
            users={adminUsers}
            members={members}
            adminMarkers={adminMarkers}
            hadiyaRecords={adminHadiya}
            onRefresh={refreshAll}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar — matching Screenshots 4 & 5 */}
      <nav
        aria-label="প্রধান নেভিগেশন"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-border-hair nav-shadow pb-safe no-print"
      >
        <div className="grid grid-cols-5 px-2 pt-1.5 pb-1">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className="flex flex-col items-center justify-center gap-0.5 min-h-[52px] cursor-pointer focus:outline-none"
              >
                <span
                  className={`w-12 h-7 rounded-full flex items-center justify-center transition-colors ${
                    active ? 'bg-lavender-pill text-forest' : 'text-ink-muted'
                  }`}
                >
                  <Icon className="w-[21px] h-[21px]" />
                </span>
                <span
                  className={`text-[11.5px] leading-tight ${
                    active ? 'font-bold text-forest' : 'font-medium text-ink-muted'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalApp />
    </ErrorBoundary>
  );
}
