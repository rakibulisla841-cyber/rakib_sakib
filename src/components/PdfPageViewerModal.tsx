import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { toBn } from '../utils/bangla';
import { loadPdfBlob } from '../utils/pdfStorage';

interface PdfPageViewerModalProps {
  fileId: string;
  fileName: string;
  initialPage: number;
  highlightHint?: string;
  onClose: () => void;
}

/**
 * Renders the EXACT original PDF page locally onto a high-DPI canvas using pdf.js,
 * guaranteeing 100% crisp official Bengali typography with zero broken glyphs.
 */
export const PdfPageViewerModal: React.FC<PdfPageViewerModalProps> = ({
  fileId,
  fileName,
  initialPage,
  highlightHint,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pageNum, setPageNum] = useState(Math.max(1, initialPage));
  const [totalPages, setTotalPages] = useState(1);
  const [scale, setScale] = useState(1.4);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let pdfDoc: { numPages: number; getPage: (n: number) => Promise<any>; cleanup?: () => void; destroy?: () => void } | null = null;

    async function renderPage() {
      setLoading(true);
      setError('');
      try {
        const buf = await loadPdfBlob(fileId);
        if (!buf) {
          if (!cancelled) {
            setError('এই PDF ফাইলটির মূল কপি ব্রাউজারে সংরক্ষিত নেই। অনুগ্রহ করে PDF-টি আবার আপলোড করুন।');
            setLoading(false);
          }
          return;
        }

        const pdfjsLib = await import('pdfjs-dist');
        const workerUrl = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url);
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl.toString();

        pdfDoc = await pdfjsLib.getDocument({
          data: new Uint8Array(buf),
          useSystemFonts: true,
        }).promise;
        if (cancelled || !pdfDoc) return;

        setTotalPages(pdfDoc.numPages);
        const safePage = Math.min(Math.max(1, pageNum), pdfDoc.numPages);
        const page = await pdfDoc.getPage(safePage);
        if (cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: scale * dpr });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.width = `${Math.round(viewport.width / dpr)}px`;
        canvas.style.height = `${Math.round(viewport.height / dpr)}px`;

        await page.render({ canvasContext: ctx, viewport }).promise;
      } catch {
        if (!cancelled) {
          setError('PDF পাতাটি দেখাতে সমস্যা হয়েছে।');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    renderPage();

    return () => {
      cancelled = true;
      if (pdfDoc) {
        try {
          if (typeof pdfDoc.destroy === 'function') pdfDoc.destroy();
          else if (typeof pdfDoc.cleanup === 'function') pdfDoc.cleanup();
        } catch {
          // ignore
        }
      }
    };
  }, [fileId, pageNum, scale]);

  return (
    <div className="no-print fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex flex-col">
      <div className="bg-surface border-b border-border-hair px-4 md:px-6 py-3 flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <h3 className="text-sm md:text-base font-bold text-ink truncate">
            {fileName} — পাতা {toBn(pageNum)} / {toBn(totalPages)}
          </h3>
          {highlightHint && (
            <p className="text-xs text-ink-soft truncate">
              মূল PDF পাতা (অফিসিয়াল বাংলা ফন্টে) · খুঁজছিলেন: {highlightHint}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.8, Number((s - 0.25).toFixed(2))))}
            aria-label="ছোট করুন"
            className="w-8 h-8 rounded-lg border border-border-hair inline-flex items-center justify-center hover:bg-surface-subtle cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.6, Number((s + 0.25).toFixed(2))))}
            aria-label="বড় করুন"
            className="w-8 h-8 rounded-lg border border-border-hair inline-flex items-center justify-center hover:bg-surface-subtle cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
            aria-label="আগের পাতা"
            className="w-8 h-8 rounded-lg border border-border-hair inline-flex items-center justify-center hover:bg-surface-subtle disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={pageNum >= totalPages}
            onClick={() => setPageNum((p) => Math.min(totalPages, p + 1))}
            aria-label="পরের পাতা"
            className="w-8 h-8 rounded-lg border border-border-hair inline-flex items-center justify-center hover:bg-surface-subtle disabled:opacity-35 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-lg border border-border-hair inline-flex items-center justify-center hover:bg-crimson-soft hover:text-crimson cursor-pointer ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4 md:p-6 flex justify-center items-start">
        {error ? (
          <div className="bg-surface border border-crimson/30 text-crimson rounded-xl px-5 py-4 text-sm font-medium max-w-md text-center">
            {error}
          </div>
        ) : (
          <div className="bg-white shadow-xl border border-border-hair relative">
            {loading && (
              <div className="px-6 py-10 text-sm text-ink-muted text-center">
                মূল PDF পাতা লোড হচ্ছে...
              </div>
            )}
            <canvas ref={canvasRef} className={loading ? 'hidden' : 'block max-w-full h-auto'} />
          </div>
        )}
      </div>
    </div>
  );
};
