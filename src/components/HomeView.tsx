import React, { useEffect, useState } from 'react';
import {
  Bell,
  CalendarCheck2,
  Droplets,
  HandCoins,
  Image as ImageIcon,
  Info,
  MoonStar,
  PhoneCall,
  Shield,
  Users,
  ChevronRight,
  MapPin,
  Pin,
  Wallet,
} from 'lucide-react';
import {
  AppView,
  Notice,
  ORG_ESTABLISHED,
  ORG_NAME,
  ORG_SLOGAN,
  OrgEvent,
  UserProfile,
} from '../types/org';
import { formatBanglaTaka, toBanglaDigits } from '../utils/formatters';
import { getNextPrayer, PrayerTimingsData } from '../services/prayerService';
import { PWAInstallButton } from './PWAInstallButton';
import { OrgEmblem } from './OrgEmblem';

interface HomeViewProps {
  profile: UserProfile | null;
  isAdmin: boolean;
  totalDue: number;
  fundSummary: { income: number; expense: number; balance: number };
  notices: Notice[];
  events: OrgEvent[];
  pendingAppCount: number;
  prayerData: PrayerTimingsData | null;
  onNavigate: (view: AppView) => void;
}

interface QuickActionItem {
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  locked?: boolean;
}

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  isAdmin,
  totalDue,
  fundSummary,
  notices,
  events,
  pendingAppCount,
  prayerData,
  onNavigate,
}) => {
  const isLoggedIn = Boolean(profile);
  const [nowTick, setNowTick] = useState(() => new Date());

  useEffect(() => {
    if (!prayerData) return;
    const t = window.setInterval(() => setNowTick(new Date()), 1000);
    return () => window.clearInterval(t);
  }, [prayerData]);

  const nextPrayer = prayerData ? getNextPrayer(prayerData, nowTick) : null;

  const actions: QuickActionItem[] = [
    { id: 'fund', label: 'ফান্ড হিসাব', icon: Wallet },
    { id: 'notices', label: 'নোটিশ', icon: Bell },
    { id: 'events', label: 'কার্যক্রম', icon: CalendarCheck2 },
    { id: 'donors', label: 'রক্তদাতা', icon: Droplets },
    { id: 'hotlines', label: 'হটলাইন', icon: PhoneCall },
    { id: 'prayer', label: 'নামাজ', icon: MoonStar },
    { id: 'gallery', label: 'গ্যালারি', icon: ImageIcon },
    { id: 'about', label: 'পরিচিতি', icon: Info },
    { id: 'hadiya', label: 'হাদিয়া', icon: HandCoins, locked: !isLoggedIn },
    { id: 'members', label: 'সদস্য', icon: Users, locked: !isLoggedIn },
    ...(isAdmin ? [{ id: 'admin' as AppView, label: 'অ্যাডমিন', icon: Shield }] : []),
  ];

  return (
    <div className="pb-24 md:pb-12">
      {/* Curved Deep Forest Header — mirrors Screenshots 4 & 5 on mobile, expands elegantly on desktop */}
      <section className="bg-forest header-curve md:rounded-3xl md:mx-6 md:mt-5 px-5 pt-7 pb-10 md:px-10 md:py-9 text-white relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-gold-bright/10"
        />

        <div className="max-w-5xl mx-auto relative z-10">
          {!isLoggedIn ? (
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="hidden sm:block shrink-0 drop-shadow-[0_6px_14px_rgba(0,0,0,0.35)]">
                  <OrgEmblem size={76} />
                </div>
                <div>
                  <p className="text-[14.5px] text-white/80">আসসালামু আলাইকুম</p>
                  <h1 className="text-[21px] sm:text-[25px] font-bold leading-snug mt-0.5">
                    {ORG_NAME}
                  </h1>
                  <p className="hidden md:block text-sm text-gold-bright/95 mt-1">
                    {ORG_SLOGAN} · {ORG_ESTABLISHED}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 w-full md:w-auto md:min-w-[330px]">
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="min-h-[48px] px-5 rounded-xl bg-cta-orange hover:bg-cta-orange-hover active:scale-[0.985] text-white font-bold text-[15.5px] transition-all cursor-pointer shadow-sm"
                >
                  লগইন
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('apply')}
                  className="min-h-[48px] px-4 rounded-xl bg-transparent border-[1.5px] border-white/75 hover:bg-white/10 active:scale-[0.985] text-white font-semibold text-[14.5px] transition-all cursor-pointer"
                >
                  সদস্য হতে আবেদন
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="hidden sm:block shrink-0">
                  <OrgEmblem size={64} />
                </div>
                <div className="min-w-0">
                  <p className="text-[14.5px] text-white/80">আসসালামু আলাইকুম</p>
                  <h1 className="text-[22px] sm:text-[26px] font-bold leading-tight truncate mt-0.5">
                    {profile?.displayName}
                  </h1>
                  {profile?.memberId && (
                    <p className="text-xs text-gold-bright/95 mt-1 tabular-nums">
                      সদস্য আইডি: {profile.memberId}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('notices')}
                aria-label="নোটিশ দেখুন"
                className="relative w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <Bell className="w-6 h-6 text-white" />
                {notices.length > 0 && (
                  <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-forest" />
                )}
              </button>
            </div>
          )}
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-5 md:mt-5 space-y-6 relative z-10">
        {/* Elevated Lavender Card — mirrors Screenshots 4 & 5 */}
        {!isLoggedIn ? (
          <div
            onClick={() => onNavigate('login')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onNavigate('login');
            }}
            className="bg-lavender border border-lavender-border rounded-2xl soft-card px-5 py-4 sm:py-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-[#eee5f5] transition-colors"
          >
            <div>
              <h2 className="text-[17px] font-bold text-forest">সদস্যদের জন্য</h2>
              <p className="text-[14px] text-ink-muted mt-0.5">
                হাদিয়া, প্রোফাইল ও আইডি কার্ড দেখতে লগইন করুন
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-forest shrink-0" />
          </div>
        ) : (
          <div className="bg-lavender border border-lavender-border rounded-2xl soft-card px-5 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14.5px] text-ink-muted font-medium">মোট বকেয়া হাদিয়া</p>
              <p className="text-[28px] sm:text-[32px] font-bold text-due leading-tight mt-0.5 tabular-nums">
                {formatBanglaTaka(totalDue)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('hadiya')}
              className="min-h-[48px] px-6 rounded-xl bg-forest hover:bg-forest-mid active:scale-[0.985] text-white font-bold text-[15px] shrink-0 transition-all cursor-pointer"
            >
              পরিশোধ করুন
            </button>
          </div>
        )}

        {/* Admin Quick Alert when there are pending applications */}
        {isAdmin && pendingAppCount > 0 && (
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="w-full text-left bg-gold-soft border border-amber-200 rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-amber-100/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-800 flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-amber-950 text-[15px]">
                  {toBanglaDigits(pendingAppCount)}টি নতুন সদস্য আবেদন অপেক্ষমাণ
                </p>
                <p className="text-xs text-amber-800">অ্যাডমিন প্যানেল থেকে যাচাই ও অনুমোদন করুন</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-amber-800 shrink-0" />
          </button>
        )}

        {/* Quick Actions Grid — 4 columns on mobile matching Screenshots 4 & 5 */}
        <section className="pt-1">
          <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-8 lg:grid-cols-9 gap-x-2 gap-y-5">
            {actions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.locked ? 'login' : item.id)}
                  className="flex flex-col items-center gap-2 group cursor-pointer focus:outline-none"
                >
                  <div
                    className={`w-[58px] h-[58px] sm:w-[64px] sm:h-[64px] rounded-2xl flex items-center justify-center transition-all ${
                      item.locked
                        ? 'bg-[#eff5f4] text-ink-soft/60'
                        : 'bg-forest-soft text-forest group-hover:bg-[#d7eeea] group-active:scale-95'
                    }`}
                  >
                    <Icon className="w-[26px] h-[26px] sm:w-[28px] sm:h-[28px]" />
                  </div>
                  <span
                    className={`text-[13.5px] font-medium text-center leading-tight ${
                      item.locked ? 'text-ink-soft/75' : 'text-ink'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Public Transparent Fund Summary Strip */}
        <button
          type="button"
          onClick={() => onNavigate('fund')}
          className="w-full text-left bg-forest text-white hover:bg-forest-mid rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 transition-colors cursor-pointer soft-card"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/15 text-gold-bright flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-white/80">স্বচ্ছ ফান্ড হিসাব ও ক্যালকুলেটর (সবাই দেখতে পারবে)</p>
              <p className="font-bold text-[16px] text-gold-bright tabular-nums truncate">
                বর্তমান তহবিল:{' '}
                {fundSummary.balance < 0
                  ? `− ${formatBanglaTaka(Math.abs(fundSummary.balance))}`
                  : formatBanglaTaka(fundSummary.balance)}
              </p>
              <p className="text-[11.5px] text-white/80 tabular-nums mt-0.5">
                জমা {formatBanglaTaka(fundSummary.income)} · খরচ {formatBanglaTaka(fundSummary.expense)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden sm:inline-block px-3 py-1 rounded-lg bg-white/15 text-white text-xs font-bold">
              বিস্তারিত
            </span>
            <ChevronRight className="w-5 h-5 text-gold-bright" />
          </div>
        </button>

        {/* Live Prayer Time Compact Strip */}
        <button
          type="button"
          onClick={() => onNavigate('prayer')}
          className="w-full text-left bg-white hover:bg-forest-tint/70 border border-border-hair rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-forest text-gold-bright flex items-center justify-center shrink-0">
              <MoonStar className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-ink-soft">
                {prayerData ? `নামাজের সময়সূচী · ${prayerData.locationLabel}` : 'নামাজের সময়সূচী (অনলাইন)'}
              </p>
              <p className="font-bold text-[15px] text-forest truncate">
                {nextPrayer
                  ? `পরবর্তী: ${nextPrayer.label} — ${nextPrayer.timeBn}`
                  : 'আজকের লাইভ নামাজের সময় দেখুন'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {nextPrayer && (
              <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-forest-soft text-forest text-xs font-bold tabular-nums">
                বাকি {nextPrayer.remainingText}
              </span>
            )}
            <ChevronRight className="w-5 h-5 text-forest" />
          </div>
        </button>

        {/* PWA App Install / Download Banner */}
        <PWAInstallButton variant="banner" />

        {/* Live Highlights — fills desktop nicely and gives instant value on mobile scroll */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
          {/* Latest Notices */}
          <section className="bg-white rounded-2xl border border-border-hair p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-[17px] font-bold text-forest">সর্বশেষ নোটিশ</h2>
              <button
                type="button"
                onClick={() => onNavigate('notices')}
                className="text-sm font-semibold text-forest hover:underline cursor-pointer"
              >
                সব দেখুন
              </button>
            </div>
            {notices.length === 0 ? (
              <p className="text-sm text-ink-soft py-6 text-center">
                বর্তমানে কোনো নতুন নোটিশ নেই।
              </p>
            ) : (
              <div className="divide-y divide-border-hair">
                {notices.slice(0, 3).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onNavigate('notices')}
                    className="w-full text-left py-3 first:pt-1 last:pb-1 flex items-start gap-3 hover:bg-forest-tint/60 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-forest-soft text-forest flex items-center justify-center shrink-0 mt-0.5">
                      {n.isPinned ? <Pin className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[15px] text-ink truncate">{n.title}</p>
                      <p className="text-xs text-ink-soft mt-0.5">{n.dateLabel} · {n.category}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Upcoming Events */}
          <section className="bg-white rounded-2xl border border-border-hair p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-[17px] font-bold text-forest">আসন্ন কার্যক্রম</h2>
              <button
                type="button"
                onClick={() => onNavigate('events')}
                className="text-sm font-semibold text-forest hover:underline cursor-pointer"
              >
                সব দেখুন
              </button>
            </div>
            {events.length === 0 ? (
              <p className="text-sm text-ink-soft py-6 text-center">
                এখন কোনো নির্ধারিত কার্যক্রম নেই।
              </p>
            ) : (
              <div className="divide-y divide-border-hair">
                {events.slice(0, 3).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onNavigate('events')}
                    className="w-full text-left py-3 first:pt-1 last:pb-1 flex items-start gap-3 hover:bg-forest-tint/60 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-gold-soft text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                      <CalendarCheck2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[15px] text-ink truncate">{ev.title}</p>
                      <p className="text-xs text-ink-soft mt-0.5 inline-flex items-center gap-1 flex-wrap">
                        <span>{ev.dateLabel}</span>
                        {ev.location && (
                          <>
                            <span>·</span>
                            <MapPin className="w-3 h-3 inline" />
                            <span>{ev.location}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
