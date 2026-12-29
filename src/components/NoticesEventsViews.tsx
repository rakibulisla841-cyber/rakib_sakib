import React, { useState } from 'react';
import {
  Bell,
  CalendarCheck2,
  Check,
  Clock,
  MapPin,
  Pin,
  Plus,
  Trash2,
} from 'lucide-react';
import { Notice, OrgEvent, UserProfile } from '../types/org';
import {
  createEvent,
  createNotice,
  deleteEvent,
  deleteNotice,
  upsertEventRsvp,
} from '../services/orgService';

interface NoticesViewProps {
  notices: Notice[];
  isAdmin: boolean;
  adminUid: string;
  onRefresh: () => Promise<void>;
}

export const NoticesView: React.FC<NoticesViewProps> = ({
  notices,
  isAdmin,
  adminUid,
  onRefresh,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('সাধারণ');
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSaving(true);
    try {
      await createNotice({ title, body, category, isPinned, authorId: adminUid });
      setTitle('');
      setBody('');
      setCategory('সাধারণ');
      setIsPinned(false);
      setShowForm(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteNotice(id);
    setConfirmDeleteId(null);
    await onRefresh();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-forest">নোটিশ বোর্ড</h1>
          <p className="text-sm text-ink-muted">সংগঠনের সকল জরুরি ঘোষণা ও বিজ্ঞপ্তি</p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="min-h-[44px] px-4 rounded-xl bg-forest text-white font-semibold text-sm inline-flex items-center gap-1.5 hover:bg-forest-mid cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন নোটিশ</span>
          </button>
        )}
      </div>

      {isAdmin && showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-border-hair p-5 space-y-4"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="নোটিশের শিরোনাম"
            className="w-full min-h-[46px] px-4 rounded-xl border border-border-strong focus:border-forest focus:outline-none"
          />
          <textarea
            rows={4}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="নোটিশের বিস্তারিত বিবরণ..."
            className="w-full px-4 py-3 rounded-xl border border-border-strong focus:border-forest focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[44px] px-3 rounded-xl border border-border-strong bg-white"
            >
              <option value="সাধারণ">সাধারণ</option>
              <option value="সভা">সভা</option>
              <option value="রক্তদান">রক্তদান</option>
              <option value="হাদিয়া">হাদিয়া</option>
              <option value="জরুরি">জরুরি</option>
            </select>
            <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="w-4 h-4 accent-forest"
              />
              <span>উপরে পিন করে রাখুন</span>
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[42px] px-4 rounded-xl border border-border-strong text-ink-muted font-medium cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] px-5 rounded-xl bg-forest text-white font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'প্রকাশ হচ্ছে...' : 'প্রকাশ করুন'}
            </button>
          </div>
        </form>
      )}

      {notices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border-hair p-10 text-center space-y-2">
          <Bell className="w-10 h-10 text-ink-soft mx-auto" />
          <p className="font-semibold text-ink">এখনো কোনো নোটিশ প্রকাশ করা হয়নি</p>
          <p className="text-sm text-ink-muted">নতুন নোটিশ প্রকাশ হলে এখানে দেখা যাবে।</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notices.map((n) => (
            <article
              key={n.id}
              className="bg-white rounded-2xl border border-border-hair p-5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-lg bg-forest-soft text-forest text-xs font-semibold">
                    {n.category}
                  </span>
                  {n.isPinned && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-gold-soft text-amber-800 text-xs font-semibold inline-flex items-center gap-1">
                      <Pin className="w-3 h-3" /> পিনকৃত
                    </span>
                  )}
                  <span className="text-xs text-ink-soft">{n.dateLabel}</span>
                </div>
                {isAdmin && (
                  <div className="shrink-0">
                    {confirmDeleteId === n.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDelete(n.id)}
                          className="text-xs px-2.5 py-1 rounded-lg bg-due text-white font-semibold cursor-pointer"
                        >
                          মুছুন
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-xs px-2.5 py-1 rounded-lg bg-canvas text-ink-muted cursor-pointer"
                        >
                          না
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(n.id)}
                        aria-label="নোটিশ মুছুন"
                        className="p-2 rounded-lg text-ink-soft hover:text-due hover:bg-due-soft transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
              <h2 className="text-[18px] font-bold text-ink">{n.title}</h2>
              <p className="text-[15px] text-ink-muted leading-relaxed whitespace-pre-line">
                {n.body}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

interface EventsViewProps {
  events: OrgEvent[];
  profile: UserProfile | null;
  isAdmin: boolean;
  onRequireLogin: () => void;
  onRefresh: () => Promise<void>;
}

export const EventsView: React.FC<EventsViewProps> = ({
  events,
  profile,
  isAdmin,
  onRequireLogin,
  onRefresh,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dateLabel, setDateLabel] = useState('');
  const [timeLabel, setTimeLabel] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('সমাজসেবা');
  const [saving, setSaving] = useState(false);
  const [rsvpState, setRsvpState] = useState<Record<string, 'going' | 'interested'>>({});

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !profile) return;
    setSaving(true);
    try {
      await createEvent({
        title,
        description,
        dateLabel,
        timeLabel,
        location,
        category,
        authorId: profile.uid,
      });
      setTitle('');
      setDescription('');
      setDateLabel('');
      setTimeLabel('');
      setLocation('');
      setShowForm(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleRsvp = async (eventId: string, status: 'going' | 'interested') => {
    if (!profile) {
      onRequireLogin();
      return;
    }
    await upsertEventRsvp({
      eventId,
      uid: profile.uid,
      displayName: profile.displayName,
      status,
    });
    setRsvpState((prev) => ({ ...prev, [eventId]: status }));
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-forest">কার্যক্রম ও ইভেন্ট</h1>
          <p className="text-sm text-ink-muted">আসন্ন সামাজিক ও ধর্মীয় কর্মসূচিসমূহ</p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="min-h-[44px] px-4 rounded-xl bg-forest text-white font-semibold text-sm inline-flex items-center gap-1.5 hover:bg-forest-mid cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন কার্যক্রম</span>
          </button>
        )}
      </div>

      {isAdmin && showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-border-hair p-5 space-y-4"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="কার্যক্রমের নাম"
            className="w-full min-h-[46px] px-4 rounded-xl border border-border-strong focus:border-forest focus:outline-none"
          />
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="বিস্তারিত বিবরণ..."
            className="w-full px-4 py-3 rounded-xl border border-border-strong focus:border-forest focus:outline-none"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={dateLabel}
              onChange={(e) => setDateLabel(e.target.value)}
              placeholder="তারিখ (যেমন: ১৫ জানুয়ারি)"
              className="min-h-[44px] px-3 rounded-xl border border-border-strong"
            />
            <input
              type="text"
              value={timeLabel}
              onChange={(e) => setTimeLabel(e.target.value)}
              placeholder="সময় (যেমন: সকাল ৯টা)"
              className="min-h-[44px] px-3 rounded-xl border border-border-strong"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[44px] px-3 rounded-xl border border-border-strong bg-white"
            >
              <option value="সমাজসেবা">সমাজসেবা</option>
              <option value="ধর্মীয়">ধর্মীয়</option>
              <option value="শিক্ষা">শিক্ষা</option>
              <option value="ত্রাণ">ত্রাণ</option>
              <option value="ক্রীড়া">ক্রীড়া</option>
            </select>
          </div>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="স্থান"
            className="w-full min-h-[44px] px-3 rounded-xl border border-border-strong"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[42px] px-4 rounded-xl border border-border-strong text-ink-muted cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] px-5 rounded-xl bg-forest text-white font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      )}

      {events.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border-hair p-10 text-center space-y-2">
          <CalendarCheck2 className="w-10 h-10 text-ink-soft mx-auto" />
          <p className="font-semibold text-ink">কোনো কার্যক্রম তালিকাভুক্ত নেই</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => {
            const myStatus = rsvpState[ev.id];
            return (
              <article
                key={ev.id}
                className="bg-white rounded-2xl border border-border-hair p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-gold-soft text-amber-800 text-xs font-semibold">
                      {ev.category}
                    </span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => void deleteEvent(ev.id).then(onRefresh)}
                        aria-label="কার্যক্রম মুছুন"
                        className="p-1.5 rounded-lg text-ink-soft hover:text-due hover:bg-due-soft cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <h2 className="text-[18px] font-bold text-ink leading-snug">{ev.title}</h2>
                  <p className="text-[14.5px] text-ink-muted leading-relaxed">{ev.description}</p>
                  <div className="space-y-1 pt-1 text-sm text-ink-muted">
                    <p className="flex items-center gap-2">
                      <CalendarCheck2 className="w-4 h-4 text-forest shrink-0" />
                      <span>{ev.dateLabel}</span>
                    </p>
                    {ev.timeLabel && (
                      <p className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-forest shrink-0" />
                        <span>{ev.timeLabel}</span>
                      </p>
                    )}
                    {ev.location && (
                      <p className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-forest shrink-0" />
                        <span>{ev.location}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-border-hair">
                  <button
                    type="button"
                    onClick={() => void handleRsvp(ev.id, 'going')}
                    className={`flex-1 min-h-[42px] rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      myStatus === 'going'
                        ? 'bg-forest text-white'
                        : 'bg-forest-soft text-forest hover:bg-[#d7eeea]'
                    }`}
                  >
                    {myStatus === 'going' && <Check className="w-4 h-4" />}
                    <span>অংশ নেব</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRsvp(ev.id, 'interested')}
                    className={`flex-1 min-h-[42px] rounded-xl font-semibold text-sm transition-colors cursor-pointer ${
                      myStatus === 'interested'
                        ? 'bg-lavender-pill text-forest'
                        : 'bg-canvas text-ink-muted hover:bg-lavender'
                    }`}
                  >
                    আগ্রহী
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
