const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatBanglaTaka(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const formatted = rounded.toLocaleString('en-IN');
  return `৳ ${toBanglaDigits(formatted)}`;
}

export function todayBanglaLabel(): string {
  const now = new Date();
  const months = [
    'জানুয়ারি',
    'ফেব্রুয়ারি',
    'মার্চ',
    'এপ্রিল',
    'মে',
    'জুন',
    'জুলাই',
    'আগস্ট',
    'সেপ্টেম্বর',
    'অক্টোবর',
    'নভেম্বর',
    'ডিসেম্বর',
  ];
  return `${toBanglaDigits(now.getDate())} ${months[now.getMonth()]} ${toBanglaDigits(now.getFullYear())}`;
}

export function sanitizeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const time = Date.now().toString(36);
  return `${prefix}_${time}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

/**
 * Compress an uploaded image to a tiny JPEG thumbnail data URL (< ~20KB)
 * so it safely fits inside Firestore's 32KB photoData limit without bloating docs.
 */
export async function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ছবি পড়া যায়নি'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ছবি ফরম্যাট সঠিক নয়'));
      img.onload = () => {
        const maxSide = 140;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('ছবি প্রসেস করা যায়নি'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        let quality = 0.72;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 28000 && quality > 0.35) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > 31000) {
          reject(new Error('ছবিটি অনেক বড়, অনুগ্রহ করে ছোট ছবি নির্বাচন করুন'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function extractArea(address: string): string {
  const trimmed = address.trim();
  if (trimmed.includes('পুরাইকাটি') && trimmed.includes('গোপালপুর')) return 'পুরাইকাটি–গোপালপুর';
  if (trimmed.includes('পুরাইকাটি')) return 'পুরাইকাটি';
  if (trimmed.includes('গোপালপুর')) return 'গোপালপুর';
  return trimmed.split(',')[0]?.trim().slice(0, 40) || 'পুরাইকাটি–গোপালপুর';
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'স';
  if (parts.length === 1) return parts[0].slice(0, 1);
  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`;
}
