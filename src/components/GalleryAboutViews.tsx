import React, { useState } from 'react';
import {
  BookOpen,
  HeartHandshake,
  Image as ImageIcon,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  GalleryItem,
  ORG_ESTABLISHED,
  ORG_NAME,
  ORG_SLOGAN,
} from '../types/org';
import { createGalleryItem, deleteGalleryItem } from '../services/orgService';
import { OrgEmblem } from './OrgEmblem';

const THEME_STYLES: Record<GalleryItem['theme'], string> = {
  emerald: 'from-[#07430c] via-[#0c6115] to-[#138320]',
  gold: 'from-[#8c5a00] via-[#b87b08] to-[#dca424]',
  teal: 'from-[#0c4a4e] via-[#0f6b70] to-[#178a8f]',
  maroon: 'from-[#5f0f18] via-[#881623] to-[#ab2635]',
  sky: 'from-[#0b4f6c] via-[#136f99] to-[#2092c2]',
};

interface GalleryViewProps {
  items: GalleryItem[];
  isAdmin: boolean;
  adminUid: string;
  onRefresh: () => Promise<void>;
}

export const GalleryView: React.FC<GalleryViewProps> = ({
  items,
  isAdmin,
  adminUid,
  onRefresh,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState('কার্যক্রম');
  const [theme, setTheme] = useState<GalleryItem['theme']>('emerald');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await createGalleryItem({ title, caption, category, theme, authorId: adminUid });
      setTitle('');
      setCaption('');
      setShowForm(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-forest">গ্যালারি</h1>
          <p className="text-sm text-ink-muted">সংগঠনের স্মরণীয় মুহূর্ত ও সামাজিক কার্যক্রম</p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="min-h-[44px] px-4 rounded-xl bg-forest text-white font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>যোগ করুন</span>
          </button>
        )}
      </div>

      {isAdmin && showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl border border-border-hair p-5 space-y-3"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="শিরোনাম"
            className="w-full min-h-[44px] px-4 rounded-xl border border-border-strong"
          />
          <textarea
            rows={2}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="সংক্ষিপ্ত বিবরণ"
            className="w-full px-4 py-2.5 rounded-xl border border-border-strong"
          />
          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="বিভাগ"
              className="min-h-[42px] px-3 rounded-xl border border-border-strong"
            />
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as GalleryItem['theme'])}
              className="min-h-[42px] px-3 rounded-xl border border-border-strong bg-white"
            >
              <option value="emerald">সবুজ</option>
              <option value="gold">সোনালি</option>
              <option value="teal">টিল</option>
              <option value="maroon">মেরুন</option>
              <option value="sky">আকাশি</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[42px] px-5 rounded-xl bg-forest text-white font-semibold cursor-pointer"
          >
            {saving ? 'যোগ হচ্ছে...' : 'সংরক্ষণ করুন'}
          </button>
        </form>
      )}

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border-hair p-10 text-center space-y-2">
          <ImageIcon className="w-10 h-10 text-ink-soft mx-auto" />
          <p className="font-semibold text-ink">গ্যালারিতে এখনো কোনো আইটেম নেই</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="bg-white rounded-2xl border border-border-hair overflow-hidden flex flex-col"
            >
              <div
                className={`h-44 bg-gradient-to-br ${THEME_STYLES[item.theme] || THEME_STYLES.emerald} p-5 flex flex-col justify-between text-white relative`}
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-lg bg-white/20 text-xs font-semibold">
                    {item.category}
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => void deleteGalleryItem(item.id).then(onRefresh)}
                      className="p-1.5 rounded-lg bg-black/20 hover:bg-black/35 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div>
                  <p className="text-xs text-white/80 mb-1">{item.dateLabel}</p>
                  <h2 className="text-lg font-bold leading-snug">{item.title}</h2>
                </div>
              </div>
              {item.caption && (
                <p className="p-4 text-sm text-ink-muted leading-relaxed">{item.caption}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export const AboutView: React.FC = () => {
  const pillars = [
    {
      icon: Users,
      title: 'একতা ও ভ্রাতৃত্ব',
      text: 'পুরাইকাটি ও গোপালপুরের তরুণদের মধ্যে পারস্পরিক সহযোগিতা, সৌহার্দ্য ও শক্তিশালী সামাজিক বন্ধন গড়ে তোলা।',
    },
    {
      icon: HeartHandshake,
      title: 'মানবসেবা ও রক্তদান',
      text: 'জরুরি রক্তদান, শীতবস্ত্র বিতরণ, দুস্থ সহায়তা ও প্রাকৃতিক দুর্যোগে মানুষের পাশে দ্রুত দাঁড়ানো।',
    },
    {
      icon: BookOpen,
      title: 'শিক্ষা ও নৈতিকতা',
      text: 'ইসলামী মূল্যবোধ, সুস্থ সংস্কৃতি, ক্রীড়া ও শিক্ষাবিস্তারের মাধ্যমে আদর্শ সমাজ বিনির্মাণ।',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12 space-y-6">
      <div className="bg-forest text-white rounded-3xl p-7 sm:p-9 flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
        <div className="shrink-0 drop-shadow-[0_10px_22px_rgba(0,0,0,0.4)]">
          <OrgEmblem size={118} />
        </div>
        <div className="space-y-2">
          <p className="text-gold-bright font-semibold text-sm">{ORG_ESTABLISHED}</p>
          <h1 className="text-2xl sm:text-3xl font-bold leading-snug">{ORG_NAME}</h1>
          <p className="text-white/85 text-[15px] leading-relaxed">{ORG_SLOGAN}</p>
        </div>
      </div>

      <section className="bg-white rounded-2xl border border-border-hair p-6 space-y-3">
        <h2 className="text-xl font-bold text-forest">সংগঠনের পরিচিতি</h2>
        <p className="text-[15.5px] text-ink-muted leading-relaxed">
          {ORG_NAME} হলো একটি অরাজনৈতিক, সেবামূলক ও আদর্শিক যুব সংগঠন। ২০২৫ সালে এলাকার সচেতন ও উদ্যমী তরুণদের সমন্বয়ে প্রতিষ্ঠিত এই সংগঠনটি পুরাইকাটি ও গোপালপুর অঞ্চলের সামাজিক উন্নয়ন, জরুরি রক্তদান, ধর্মীয়-শিক্ষামূলক কার্যক্রম এবং অসহায় মানুষের সেবায় নিরলসভাবে কাজ করে যাচ্ছে।
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {pillars.map((p) => {
          const Icon = p.icon;
          return (
            <div
              key={p.title}
              className="bg-white rounded-2xl border border-border-hair p-5 space-y-2.5"
            >
              <div className="w-11 h-11 rounded-xl bg-forest-soft text-forest flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-[16.5px] text-ink">{p.title}</h3>
              <p className="text-sm text-ink-muted leading-relaxed">{p.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
