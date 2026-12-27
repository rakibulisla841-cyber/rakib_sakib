import React, { useEffect, useRef, useState } from 'react';
import { loadPdfBlob } from '../utils/pdfStorage';

interface PdfDocLike {
  numPages: number;
  getPage: (pageNumber: number) => Promise<{
    getViewport: (opts: { scale: number }) => { width: number; height: number };
    render: (opts: {
      canvasContext: CanvasRenderingContext2D;
      viewport: { width: number; height: number };
      transform?: number[];
    }) => { promise: Promise<void>; cancel: () => void };
    cleanup: () => void;
  }>;
  destroy?: () => Promise<void> | void;
}

// Small in-memory LRU cache of opened PDF documents so rendering multiple search
// result crops from the same PDF is instant and never reloads the blob repeatedly.
const docPromiseCache = new Map<string, Promise<PdfDocLike | null>>();
const MAX_CACHED_DOCS = 3;

export function evictCachedPdfDoc(fileId: string): void {
  const existing = docPromiseCache.get(fileId);
  if (existing) {
    docPromiseCache.delete(fileId);
    void existing.then((doc) => {
      try {
        void doc?.destroy?.();
      } catch {
        // ignore
      }
    });
  }
}

export function clearCachedPdfDocs(): void {
  for (const key of Array.from(docPromiseCache.keys())) {
    evictCachedPdfDoc(key);
  }
}

async function getCachedPdfDoc(fileId: string): Promise<PdfDocLike | null> {
  const hit = docPromiseCache.get(fileId);
  if (hit) {
    // Refresh LRU order
    docPromiseCache.delete(fileId);
    docPromiseCache.set(fileId, hit);
    return hit;
  }

  // Evict oldest if cache is full
  while (docPromiseCache.size >= MAX_CACHED_DOCS) {
    const oldestKey = docPromiseCache.keys().next().value;
    if (!oldestKey) break;
    evictCachedPdfDoc(oldestKey);
  }

  const promise = (async (): Promise<PdfDocLike | null> => {
    const buf = await loadPdfBlob(fileId);
    if (!buf) return null;
    const pdfjsLib = await import('pdfjs-dist');
    const workerUrl = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url);
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl.toString();
    const doc = await pdfjsLib.getDocument({
      data: new Uint8Array(buf),
      useSystemFonts: true,
    }).promise;
    return doc as unknown as PdfDocLike;
  })().catch(() => {
    docPromiseCache.delete(fileId);
    return null;
  });

  docPromiseCache.set(fileId, promise);
  return promise;
}

interface PdfVoterCropProps {
  fileId: string;
  page: number;
  bbox: { x: number; y: number; w: number; h: number };
  onClick?: () => void;
  ariaLabel?: string;
}

/**
 * Renders a razor-sharp cropped snapshot of a single voter's exact card directly
 * from the original official PDF stored locally in IndexedDB — 100% authentic
 * Bengali shaping, zero broken Unicode characters, strictly offline.
 */
export const PdfVoterCrop: React.FC<PdfVoterCropProps> = ({
  fileId,
  page,
  bbox,
  onClick,
  ariaLabel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;
    let renderTask: { promise: Promise<void>; cancel: () => void } | null = null;

    setStatus('loading');

    (async () => {
      try {
        const doc = await getCachedPdfDoc(fileId);
        if (!doc || cancelled) {
          if (!cancelled) setStatus('error');
          return;
        }
        const safePage = Math.min(Math.max(1, page), doc.numPages);
        const pdfPage = await doc.getPage(safePage);
        if (cancelled) return;

        // Render at high sharpness (2.25x) cropped cleanly to bbox using canvas transform
        const scale = 2.25;
        const viewport = pdfPage.getViewport({ scale });

        const sx = Math.max(0, Math.floor(bbox.x * scale));
        const sy = Math.max(0, Math.floor(bbox.y * scale));
        const sw = Math.max(40, Math.min(Math.ceil(viewport.width) - sx, Math.ceil(bbox.w * scale)));
        const sh = Math.max(24, Math.min(Math.ceil(viewport.height) - sy, Math.ceil(bbox.h * scale)));

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setStatus('error');
          return;
        }

        canvas.width = sw;
        canvas.height = sh;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, sw, sh);

        // Shift the PDF page rendering so bbox top-left lands at (0, 0)
        renderTask = pdfPage.render({
          canvasContext: ctx,
          viewport,
          transform: [1, 0, 0, 1, -sx, -sy],
        });
        await renderTask.promise;
        if (!cancelled) setStatus('ready');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // ignore cancel errors
      }
    };
  }, [fileId, page, bbox.x, bbox.y, bbox.w, bbox.h]);

  if (status === 'error') return null;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel || 'মূল PDF অংশ বড় করে দেখুন'}
      className="block w-full text-left bg-white border border-civic/25 hover:border-civic rounded-lg p-1.5 transition-colors cursor-pointer overflow-hidden"
    >
      {status === 'loading' && (
        <div className="h-14 w-full bg-surface-subtle rounded animate-pulse" />
      )}
      <canvas
        ref={canvasRef}
        className={`w-full h-auto max-h-40 object-contain block ${status === 'ready' ? '' : 'hidden'}`}
      />
    </button>
  );
};
