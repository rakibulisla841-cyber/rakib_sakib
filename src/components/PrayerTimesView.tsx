import React, { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  LocateFixed,
  MapPin,
  Moon,
  MoonStar,
  RefreshCw,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import {
  BANGLADESH_PRAYER_CITIES,
  fetchOnlinePrayerTimes,
  formatTimeBn,
  getNextPrayer,
  PrayerSchool,
  PrayerTimingsData,
} from '../services/prayerService';

interface PrayerTimesViewProps {
  selectedCityId: string;
  onSelectCityId: (id: string) => void;
  gpsCoords: { lat: number; lon: number; label: string } | null;
  onSetGpsCoords: (coords: { lat: number; lon: number; label: string } | null) => void;
  school: PrayerSchool;
  onChangeSchool: (school: PrayerSchool) => void;
}

export const PrayerTimesView: React.FC<PrayerTimesViewProps> = ({
  selectedCityId,
  onSelectCityId,
  gpsCoords,
  onSetGpsCoords,
  school,
  onChangeSchool,
}) => {
  const [data, setData] = useState<PrayerTimingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [nowTick, setNowTick] = useState(() => new Date());

  const activeLocation = gpsCoords
    ? { lat: gpsCoords.lat, lon: gpsCoords.lon, label: gpsCoords.label }
    : (() => {
        const found =
          BANGLADESH_PRAYER_CITIES.find((c) => c.id === selectedCityId) ||
          BANGLADESH_PRAYER_CITIES[0];
        return { lat: found.lat, lon: found.lon, label: found.label };
      })();

  const loadTimes = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      setError('');
      try {
        const result = await fetchOnlinePrayerTimes({
          lat: activeLocation.lat,
          lon: activeLocation.lon,
          locationLabel: activeLocation.label,
          school,
          forceRefresh,
        });
        setData(result);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'ইন্টারনেট সংযোগ পরীক্ষা করে পুনরায় চেষ্টা করুন।'
        );
      } finally {
        setLoading(false);
      }
    },
    [activeLocation.lat, activeLocation.lon, activeLocation.label, school]
  );

  useEffect(() => {
    void loadTimes(false);
  }, [loadTimes]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setError('আপনার ডিভাইসে লোকেশন সুবিধা নেই।');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onSetGpsCoords({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          label: 'আপনার বর্তমান অবস্থান',
        });
        setLocating(false);
      },
      () => {
        setError('লোকেশন অনুমতি পাওয়া যায়নি। তালিকা থেকে আপনার এলাকা বেছে নিন।');
        setLocating(false);
      },
      { timeout: 10000 }
    );
  };

  const nextPrayer = data ? getNextPrayer(data, nowTick) : null;

  const scheduleRows = data
    ? [
        { key: 'Fajr', label: 'ফজর', time: data.timings.Fajr, icon: Sunrise, isWaqt: true },
        { key: 'Sunrise', label: 'সূর্যোদয়', time: data.timings.Sunrise, icon: Sun, isWaqt: false },
        { key: 'Dhuhr', label: 'যোহর', time: data.timings.Dhuhr, icon: Sun, isWaqt: true },
        { key: 'Asr', label: 'আসর', time: data.timings.Asr, icon: Clock, isWaqt: true },
        { key: 'Maghrib', label: 'মাগরিব (ইফতার)', time: data.timings.Maghrib, icon: Sunset, isWaqt: true },
        { key: 'Isha', label: 'ইশা', time: data.timings.Isha, icon: Moon, isWaqt: true },
      ]
    : [];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-5">
      {/* Live Next Prayer Hero Banner */}
      <section className="bg-forest text-white rounded-3xl p-6 sm:p-7 soft-card relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full bg-gold-bright/12"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs text-gold-bright font-semibold flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>{activeLocation.label}</span>
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold">নামাজের সময়সূচী</h1>
            {data && (
              <p className="text-sm text-white/85">
                {data.gregorianLabel}
                {data.hijriLabel ? ` · ${data.hijriLabel}` : ''}
              </p>
            )}
          </div>

          {nextPrayer && (
            <div className="bg-white/12 border border-white/20 rounded-2xl px-5 py-3.5 text-center sm:text-right shrink-0">
              <p className="text-xs text-white/80">পরবর্তী ওয়াক্ত</p>
              <p className="text-xl font-bold text-gold-bright mt-0.5">{nextPrayer.label}</p>
              <p className="text-sm text-white font-semibold tabular-nums">
                {nextPrayer.timeBn}
              </p>
              <p className="text-xs text-white/85 tabular-nums mt-1">
                বাকি: <strong className="text-white">{nextPrayer.remainingText}</strong>
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Location, GPS, Madhab & Refresh Controls */}
      <section className="bg-white rounded-2xl border border-border-hair p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            value={gpsCoords ? '__gps__' : selectedCityId}
            onChange={(e) => {
              const val = e.target.value;
              if (val === '__gps__') return;
              onSetGpsCoords(null);
              onSelectCityId(val);
            }}
            className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-border-strong bg-white text-sm font-medium"
          >
            {gpsCoords && <option value="__gps__">আপনার বর্তমান অবস্থান (GPS)</option>}
            {BANGLADESH_PRAYER_CITIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={locating}
            onClick={handleUseGps}
            className="min-h-[44px] px-4 rounded-xl bg-forest-soft text-forest font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[#d5ece8] cursor-pointer shrink-0 disabled:opacity-60"
          >
            <LocateFixed className="w-4 h-4" />
            <span>{locating ? 'অবস্থান খুঁজছে...' : 'আমার অবস্থান'}</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadTimes(true)}
            className="min-h-[44px] px-4 rounded-xl border border-border-strong text-ink font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-canvas cursor-pointer shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>আপডেট</span>
          </button>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-muted font-medium">মাজহাব:</span>
            <button
              type="button"
              onClick={() => onChangeSchool(1)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                school === 1 ? 'bg-forest text-white' : 'bg-canvas text-ink-muted'
              }`}
            >
              হানাফি
            </button>
            <button
              type="button"
              onClick={() => onChangeSchool(0)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                school === 0 ? 'bg-forest text-white' : 'bg-canvas text-ink-muted'
              }`}
            >
              শাফেয়ি
            </button>
          </div>
          <span className="text-[11.5px] text-ink-soft">
            উৎস: Aladhan অনলাইন API (করাচি পদ্ধতি)
          </span>
        </div>
      </section>

      {error && (
        <div className="p-4 rounded-2xl bg-due-soft border border-red-200 text-due text-sm font-medium">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="bg-white rounded-2xl border border-border-hair p-10 text-center space-y-2">
          <MoonStar className="w-9 h-9 text-forest mx-auto animate-pulse" />
          <p className="font-semibold text-forest">অনলাইন থেকে নামাজের সময়সূচী আনা হচ্ছে...</p>
        </div>
      ) : data ? (
        <>
          {/* Extra Sahri / Iftar / Tahajjud Strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-lavender border border-lavender-border rounded-2xl p-3.5 text-center">
              <p className="text-[11.5px] text-ink-muted font-medium">সেহরির শেষ</p>
              <p className="text-sm sm:text-base font-bold text-forest tabular-nums mt-0.5">
                {formatTimeBn(data.timings.Imsak)}
              </p>
            </div>
            <div className="bg-gold-soft border border-amber-200 rounded-2xl p-3.5 text-center">
              <p className="text-[11.5px] text-amber-900 font-medium">ইফতার</p>
              <p className="text-sm sm:text-base font-bold text-amber-900 tabular-nums mt-0.5">
                {formatTimeBn(data.timings.Maghrib)}
              </p>
            </div>
            <div className="bg-forest-tint border border-forest-soft rounded-2xl p-3.5 text-center">
              <p className="text-[11.5px] text-ink-muted font-medium">মধ্যরাত</p>
              <p className="text-sm sm:text-base font-bold text-forest tabular-nums mt-0.5">
                {formatTimeBn(data.timings.Midnight)}
              </p>
            </div>
          </div>

          {/* Main Prayer Schedule List */}
          <section className="bg-white rounded-2xl border border-border-hair divide-y divide-border-hair overflow-hidden">
            {scheduleRows.map((row) => {
              const Icon = row.icon;
              const isNext = row.isWaqt && nextPrayer?.key === row.key;
              return (
                <div
                  key={row.key}
                  className={`px-5 py-4 flex items-center justify-between gap-4 transition-colors ${
                    isNext ? 'bg-forest text-white' : 'text-ink'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isNext ? 'bg-white/15 text-gold-bright' : 'bg-forest-soft text-forest'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className={`font-bold text-[16px] ${isNext ? 'text-white' : 'text-ink'}`}>
                        {row.label}
                      </p>
                      {isNext && (
                        <p className="text-[11.5px] text-gold-bright font-semibold">
                          পরবর্তী ওয়াক্ত · বাকি {nextPrayer?.remainingText}
                        </p>
                      )}
                    </div>
                  </div>
                  <p
                    className={`font-bold text-[16.5px] tabular-nums ${
                      isNext ? 'text-gold-bright' : 'text-forest'
                    }`}
                  >
                    {formatTimeBn(row.time)}
                  </p>
                </div>
              );
            })}
          </section>
        </>
      ) : null}
    </div>
  );
};
