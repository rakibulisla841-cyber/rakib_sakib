import React, { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Pencil,
  PenLine,
  Plus,
  Search,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import type { UploadedFileRecord, Voter } from '../types/voter';
import { DEMO_VOTER_LIST, makeId, toBn, toEn } from '../utils/bangla';
import { normalizeForSearch } from '../utils/banglaPdfFix';
import {
  downloadSampleExcel,
  parseExcelFile,
  parsePastedText,
  parsePdfFile,
} from '../utils/parsers';
import { savePdfBlob } from '../utils/pdfStorage';
import { PdfPageViewerModal } from './PdfPageViewerModal';
import { PdfVoterCrop } from './PdfVoterCrop';

function formatFileSizeBn(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${toBn(bytes)} বাইট`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${toBn(Math.round(kb))} কেবি`;
  const mb = kb / 1024;
  return `${toBn(mb.toFixed(1))} এমবি`;
}

interface Step1VoterListProps {
  voters: Voter[];
  uploadedFiles: UploadedFileRecord[];
  onAppendFiles: (records: UploadedFileRecord[], newVoters: Voter[]) => void;
  onAddVoter: (voter: Voter) => void;
  onUpdateVoter: (id: string, patch: Partial<Voter>) => void;
  onRemoveVoter: (id: string) => void;
  onRemoveFile: (fileId: string) => void;
  onClearAllFiles: () => void;
  onWipeAll: () => void;
  onSpeak: (text: string) => void;
}

export const Step1VoterList: React.FC<Step1VoterListProps> = ({
  voters,
  uploadedFiles,
  onAppendFiles,
  onAddVoter,
  onUpdateVoter,
  onRemoveVoter,
  onRemoveFile,
  onClearAllFiles,
  onWipeAll,
  onSpeak,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [status, setStatus] = useState<{ kind: 'ok' | 'warn' | 'err'; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [imagePreview, setImagePreview] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteFileId, setConfirmDeleteFileId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [editingVoterId, setEditingVoterId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editFather, setEditFather] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [viewerState, setViewerState] = useState<{
    fileId: string;
    fileName: string;
    page: number;
    hint: string;
  } | null>(null);

  const [mSerial, setMSerial] = useState('');
  const [mName, setMName] = useState('');
  const [mFather, setMFather] = useState('');
  const [mVoterNo, setMVoterNo] = useState('');
  const [mAddress, setMAddress] = useState('');
  const [mCenter, setMCenter] = useState('');

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setBusy(true);
    setProgressLabel('');
    setStatus(null);
    setImagePreview('');

    const newRecords: UploadedFileRecord[] = [];
    const allNewVoters: Voter[] = [];
    const warnings: string[] = [];
    const errors: string[] = [];
    let scanPdfCount = 0;

    try {
      for (let idx = 0; idx < files.length; idx++) {
        const file = files[idx];
        const lower = file.name.toLowerCase();
        const fileId = makeId('file');
        setProgressLabel(`ফাইল ${toBn(idx + 1)}/${toBn(files.length)}: ${file.name}`);

        try {
          const isExcelOrSheet =
            lower.endsWith('.xlsx') ||
            lower.endsWith('.xls') ||
            lower.endsWith('.xlsm') ||
            lower.endsWith('.ods') ||
            lower.endsWith('.csv') ||
            lower.endsWith('.tsv') ||
            file.type.includes('spreadsheet') ||
            file.type.includes('excel') ||
            file.type === 'text/csv';
          const isPlainText = lower.endsWith('.txt') || file.type === 'text/plain';
          const isPdf = lower.endsWith('.pdf') || file.type === 'application/pdf';

          if (isExcelOrSheet) {
            const parsed = (await parseExcelFile(file)).map((v) => ({
              ...v,
              sourceFileId: fileId,
            }));
            if (parsed.length === 0) {
              warnings.push(`“${file.name}” ফাইলে কোনো ভোটার পাওয়া যায়নি।`);
            } else {
              newRecords.push({
                id: fileId,
                name: file.name,
                voterCount: parsed.length,
                fileType: 'excel',
                fileSize: file.size,
                storageMode: 'idb',
                uploadedAt: new Date().toISOString(),
              });
              allNewVoters.push(...parsed);
            }
          } else if (isPlainText) {
            const txt = await file.text();
            const parsed = parsePastedText(txt).map((v) => ({
              ...v,
              sourceFileId: fileId,
            }));
            if (parsed.length === 0) {
              warnings.push(`“${file.name}” টেক্সট ফাইলে কোনো ভোটার পাওয়া যায়নি।`);
            } else {
              newRecords.push({
                id: fileId,
                name: file.name,
                voterCount: parsed.length,
                fileType: 'paste',
                fileSize: file.size,
                storageMode: 'idb',
                uploadedAt: new Date().toISOString(),
              });
              allNewVoters.push(...parsed);
            }
          } else if (isPdf) {
            let parsedVoters: Voter[] = [];
            let pageCount = 0;
            let rawTextLength = 0;

            // Store an independent Blob slice FIRST so parsePdfFile can safely read file.arrayBuffer()
            const blobResult = await savePdfBlob(fileId, file.slice(0, file.size, 'application/pdf'));

            try {
              const result = await parsePdfFile(file, fileId, (curr, total) => {
                setProgressLabel(
                  `ফাইল ${toBn(idx + 1)}/${toBn(files.length)} · পাতা ${toBn(curr)}/${toBn(total)} পড়া হচ্ছে...`,
                );
              });
              parsedVoters = result.voters;
              pageCount = result.pageCount;
              rawTextLength = result.rawTextLength;
            } catch {
              // Non-fatal: the raw PDF is already saved locally so user can still open & inspect every page
            }

            if (blobResult.mode === 'memory') {
              warnings.push(
                `“${file.name}” বড় বা ব্রাউজারের সেভ সীমার কারণে এই সেশনের মেমোরিতে রাখা হয়েছে (রিফ্রেশ করলে আবার দিতে হতে পারে)।`,
              );
            }

            if (parsedVoters.length > 0) {
              newRecords.push({
                id: fileId,
                name: file.name,
                voterCount: parsedVoters.length,
                fileType: 'pdf',
                hasPdfBlob: blobResult.ok,
                pageCount: pageCount || undefined,
                fileSize: file.size,
                storageMode: blobResult.mode,
                uploadedAt: new Date().toISOString(),
              });
              allNewVoters.push(...parsedVoters);
            } else if (blobResult.ok) {
              newRecords.push({
                id: fileId,
                name: file.name,
                voterCount: 0,
                fileType: 'pdf-scan',
                hasPdfBlob: true,
                pageCount: pageCount || undefined,
                fileSize: file.size,
                storageMode: blobResult.mode,
                uploadedAt: new Date().toISOString(),
              });
              scanPdfCount++;
              warnings.push(
                rawTextLength < 20
                  ? `“${file.name}” স্ক্যান/ছবি PDF হিসেবে যুক্ত হয়েছে — “মূল PDF” থেকে সরাসরি দেখতে পারবেন।`
                  : `“${file.name}” PDF যুক্ত হয়েছে — নাম আলাদা করা যায়নি, “মূল PDF” থেকে দেখতে পারবেন।`,
              );
            } else {
              errors.push(`“${file.name}” ফাইলটি রাখা যায়নি।`);
            }
          } else if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = () => setImagePreview(String(reader.result || ''));
            reader.readAsDataURL(file);
            setManualOpen(true);
            warnings.push(`“${file.name}” ছবি হিসেবে রাখা হয়েছে — নিচে দেখে নাম যোগ করুন।`);
          } else {
            warnings.push(`“${file.name}” সমর্থিত ফাইল নয় (PDF, Excel, CSV বা TXT দিন)।`);
          }
        } catch {
          errors.push(`“${file.name}” পড়তে সমস্যা হয়েছে।`);
        }
      }

      if (newRecords.length > 0) {
        onAppendFiles(newRecords, allNewVoters);
      }

      const parts: string[] = [];
      if (newRecords.length > 0) {
        const readableMsg =
          allNewVoters.length > 0
            ? `${toBn(newRecords.length)}টি ফাইল যুক্ত হয়েছে (${toBn(allNewVoters.length)} জন ভোটার)।`
            : `${toBn(scanPdfCount)}টি PDF ফাইল যুক্ত হয়েছে।`;
        parts.push(readableMsg);
      }
      if (warnings.length > 0) parts.push(warnings.join(' '));
      if (errors.length > 0) parts.push(errors.join(' '));

      if (parts.length > 0) {
        const kind =
          errors.length > 0 && newRecords.length === 0
            ? 'err'
            : warnings.length > 0 || errors.length > 0
              ? 'warn'
              : 'ok';
        setStatus({ kind, msg: parts.join(' ') });
      }
    } finally {
      setBusy(false);
      setProgressLabel('');
    }
  };

  const handleParsePaste = () => {
    const fileId = makeId('paste');
    const parsed = parsePastedText(pasteText).map((v) => ({
      ...v,
      sourceFileId: fileId,
    }));
    if (parsed.length === 0) {
      setStatus({
        kind: 'err',
        msg: 'পেস্ট করা লেখায় কোনো ভোটার পাওয়া যায়নি। Excel বা PDF থেকে কপি করা সারি দিন।',
      });
      return;
    }
    onAppendFiles(
      [
        {
          id: fileId,
          name: `পেস্ট করা তালিকা (${toBn(parsed.length)} জন)`,
          voterCount: parsed.length,
          fileType: 'paste',
          uploadedAt: new Date().toISOString(),
        },
      ],
      parsed,
    );
    setStatus({
      kind: 'ok',
      msg: `পেস্ট করা লেখা থেকে ${toBn(parsed.length)} জন ভোটার যোগ হয়েছে।`,
    });
    setPasteOpen(false);
    setPasteText('');
  };

  const handleManualAdd = () => {
    if (!mName.trim()) {
      setStatus({ kind: 'err', msg: 'ভোটারের নাম লেখা বাধ্যতামূলক।' });
      return;
    }
    const voter: Voter = {
      id: makeId('man'),
      serial: mSerial.trim() ? toBn(mSerial.trim()) : toBn(voters.length + 1),
      name: mName.trim(),
      fatherOrHusband: mFather.trim(),
      voterNo: mVoterNo.trim(),
      address: mAddress.trim(),
      center: mCenter.trim(),
      gender: '',
    };
    onAddVoter(voter);
    setMSerial('');
    setMName('');
    setMFather('');
    setMVoterNo('');
    setMAddress('');
    setStatus({ kind: 'ok', msg: `“${voter.name}” তালিকায় যোগ হয়েছে।` });
  };

  const startEdit = (v: Voter) => {
    setEditingVoterId(v.id);
    setEditName(v.name);
    setEditFather(v.fatherOrHusband);
    setEditAddress(v.address);
  };

  const saveEdit = (v: Voter) => {
    if (!editName.trim()) return;
    onUpdateVoter(v.id, {
      name: editName.trim(),
      fatherOrHusband: editFather.trim(),
      address: editAddress.trim(),
    });
    setEditingVoterId(null);
  };

  const fileMap = new Map<string, UploadedFileRecord>();
  uploadedFiles.forEach((f) => fileMap.set(f.id, f));

  const trimmedQuery = searchQuery.trim();
  const normalizedQuery = trimmedQuery ? normalizeForSearch(trimmedQuery) : '';
  const numericQuery = trimmedQuery ? toEn(trimmedQuery).replace(/[^0-9]/g, '') : '';

  const filteredPreview = trimmedQuery
    ? voters.filter((v) => {
        const hay = normalizeForSearch(
          `${v.name} ${v.fatherOrHusband} ${v.address} ${v.area || ''} ${v.center || ''}`,
        );
        if (normalizedQuery && hay.includes(normalizedQuery)) return true;
        if (numericQuery) {
          const serialEn = toEn(v.serial).replace(/[^0-9]/g, '');
          const voterNoEn = toEn(v.voterNo || '').replace(/[^0-9]/g, '');
          if (serialEn.includes(numericQuery) || voterNoEn.includes(numericQuery)) return true;
        }
        return false;
      })
    : [];

  const hasAnyData = uploadedFiles.length > 0 || voters.length > 0;

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-full bg-civic text-white font-bold text-sm inline-flex items-center justify-center shrink-0">
            ১
          </span>
          <div>
            <h2 className="text-xl font-bold text-ink leading-tight">ভোটার তালিকা দিন</h2>
            <p className="text-sm text-ink-muted mt-0.5">
              তালিকা আপনার কাছেই থাকে। একাধিক PDF বা Excel ফাইল একসাথে বা একে একে দিতে পারবেন।
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            onSpeak(
              'ধাপ এক। ভোটার তালিকা দিন। আপনি একাধিক পিডিএফ বা এক্সেল ফাইল একসাথে আপলোড করতে পারবেন। সব তথ্য আপনার ডিভাইসেই নিরাপদে থাকে।',
            )
          }
          className="inline-flex items-center gap-1.5 text-sm font-medium text-civic bg-civic-soft hover:bg-civic-soft/80 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          শুনুন
        </button>
      </div>

      {/* Saved Locally Notice */}
      {hasAnyData && (
        <div className="bg-civic-soft/70 border border-civic/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-ink space-y-0.5">
            <p className="font-semibold">
              মোট {toBn(uploadedFiles.length || 1)}টি ফাইল
              {voters.length > 0 ? ` (${toBn(voters.length)} জন ভোটার)` : ''} এই ডিভাইসে সেভ আছে।
            </p>
            <p className="text-ink-muted">
              পেজ বন্ধ করে আবার খুললেও থাকবে। দোকানের বা অন্যের কম্পিউটার হলে কাজ শেষে মুছে দিন।
            </p>
          </div>
          <button
            type="button"
            onClick={onWipeAll}
            className="text-sm font-semibold text-crimson hover:text-crimson-hover underline underline-offset-4 whitespace-nowrap shrink-0 text-left sm:text-right cursor-pointer"
          >
            এখান থেকে আমার সব তথ্য মুছুন
          </button>
        </div>
      )}

      {/* Official Voter List Acquisition Guide */}
      <details className="vp-details border border-border-hair rounded-xl bg-surface-subtle/50 overflow-hidden">
        <summary className="px-4 py-3 text-sm font-semibold text-ink flex items-center justify-between gap-2 hover:bg-surface-subtle transition-colors">
          <span>তালিকা নেই? সরকারি তালিকা এভাবে নিন</span>
          <ChevronDown className="w-4 h-4 text-ink-soft shrink-0" />
        </summary>
        <div className="px-4 pb-4 pt-1 text-sm text-ink-muted space-y-2.5 border-t border-border-hair/60">
          <ol className="list-decimal pl-5 space-y-1.5 text-ink">
            <li>
              <b>উপজেলা নির্বাচন অফিসে</b> যান, ছবি ছাড়া ভোটার তালিকার সিডি বা ইলেকট্রনিক কপি চান।
            </li>
            <li>
              দাম <b>৫০০ টাকা</b>, চালান বা পে-অর্ডারে। ওয়ার্ড অনুযায়ী দাম আলাদা হতে পারে — আগে জেনে নিন।
            </li>
            <li>পাওয়া PDF ফাইলগুলো নিচের বাক্সে দিন।</li>
          </ol>
          <p className="text-amber-warn bg-amber-soft px-3 py-2 rounded-lg text-[13.5px] leading-relaxed">
            সতর্কতা: টেলিগ্রাম বা অচেনা সাইট থেকে তালিকা বা “সার্ভার কপি” কিনবেন না। তালিকা পুরোনো বা ভুল হতে পারে, আর ভোটারের গোপন তথ্য কেনাবেচা আপনাকে বিপদে ফেলতে পারে।
          </p>
          <a
            href="https://voteprochar.com/niyom.html#voterlist"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-civic font-semibold underline underline-offset-4 hover:text-civic-hover"
          >
            বিস্তারিত ও সূত্র
          </a>
        </div>
      </details>

      {/* Main Multi-File Upload Dropzone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files?.length) void handleFiles(e.dataTransfer.files);
        }}
        className="border-2 border-dashed border-border-strong hover:border-civic bg-surface rounded-xl p-6 md:p-7 text-center transition-colors"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.xlsx,.xls,.xlsm,.ods,.csv,.tsv,.txt,image/*"
          className="sr-only"
          onChange={(e) => {
            const picked = e.target.files ? Array.from(e.target.files) : [];
            e.target.value = '';
            if (picked.length) void handleFiles(picked);
          }}
        />
        <div className="w-12 h-12 rounded-xl bg-civic-soft text-civic mx-auto flex items-center justify-center mb-3">
          <Upload className="w-6 h-6" />
        </div>
        <p className="text-base font-bold text-ink">
          {busy
            ? progressLabel || 'ফাইল পড়া হচ্ছে...'
            : uploadedFiles.length > 0
              ? 'আরও PDF বা Excel ফাইল যোগ করুন'
              : 'PDF বা Excel ভোটার তালিকা এখানে দিন (একাধিক ফাইল দেওয়া যাবে)'}
        </p>
        <p className="text-sm text-ink-soft mt-1 mb-4">
          বড় PDF/Excel ফাইলও (কয়েক এমবি থেকে ১০০+ পাতা) একসাথে বা একে একে আপলোড করতে পারবেন
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
            className="inline-flex items-center gap-2 bg-civic hover:bg-civic-hover text-white font-semibold text-sm px-5 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {uploadedFiles.length > 0 ? <Plus className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
            {uploadedFiles.length > 0 ? 'আরও ফাইল যোগ করুন' : 'ফাইল বেছে নিন'}
          </button>
          <button
            type="button"
            onClick={() => {
              const demoId = makeId('demo');
              onAppendFiles(
                [
                  {
                    id: demoId,
                    name: 'নমুনা তালিকা (১৪ জন).xlsx',
                    voterCount: DEMO_VOTER_LIST.length,
                    fileType: 'demo',
                    uploadedAt: new Date().toISOString(),
                  },
                ],
                DEMO_VOTER_LIST.map((v) => ({ ...v, sourceFileId: demoId })),
              );
              setStatus({
                kind: 'ok',
                msg: '১৪ জন ভোটারসহ নমুনা তালিকা যুক্ত হয়েছে — নিচে নাম লিখে সার্চ করে দেখতে পারবেন।',
              });
            }}
            className="inline-flex items-center gap-2 bg-surface border border-border-strong hover:bg-surface-subtle text-ink font-semibold text-sm px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-civic" />
            নমুনা তালিকা দিয়ে দেখুন
          </button>
        </div>
      </div>

      {status && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-sm font-medium border ${
            status.kind === 'ok'
              ? 'bg-civic-soft border-civic/25 text-civic'
              : status.kind === 'warn'
                ? 'bg-amber-soft border-amber-warn/25 text-amber-warn'
                : 'bg-crimson-soft border-crimson/25 text-crimson'
          }`}
        >
          {status.msg}
        </div>
      )}

      {imagePreview && (
        <div className="border border-border-hair rounded-xl p-3 bg-surface-subtle">
          <p className="text-xs font-semibold text-ink-muted mb-2">তালিকার ছবির প্রিভিউ:</p>
          <img
            src={imagePreview}
            alt="তালিকার ছবি"
            className="max-h-56 rounded-lg border border-border-hair object-contain mx-auto"
          />
        </div>
      )}

      {/* Alternative Entry Methods */}
      <details
        className="vp-details border border-border-hair rounded-xl bg-surface overflow-hidden"
        open={pasteOpen || manualOpen || undefined}
      >
        <summary className="px-4 py-3 text-sm font-semibold text-ink flex items-center justify-between gap-2 hover:bg-surface-subtle transition-colors">
          <span>PDF নেই? অন্যভাবে তালিকা দিন</span>
          <ChevronDown className="w-4 h-4 text-ink-soft shrink-0" />
        </summary>
        <div className="px-4 pb-4 pt-3 border-t border-border-hair/60 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setPasteOpen((v) => !v);
                setManualOpen(false);
              }}
              className={`inline-flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                pasteOpen
                  ? 'bg-civic text-white border-civic'
                  : 'bg-surface text-ink border-border-strong hover:bg-surface-subtle'
              }`}
            >
              <Copy className="w-4 h-4" />
              লেখা পেস্ট করুন
            </button>
            <button
              type="button"
              onClick={() => {
                setManualOpen((v) => !v);
                setPasteOpen(false);
              }}
              className={`inline-flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                manualOpen
                  ? 'bg-civic text-white border-civic'
                  : 'bg-surface text-ink border-border-strong hover:bg-surface-subtle'
              }`}
            >
              <PenLine className="w-4 h-4" />
              হাতে লিখে যোগ করুন
            </button>
            <button
              type="button"
              onClick={downloadSampleExcel}
              className="inline-flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg border border-border-strong bg-surface text-ink hover:bg-surface-subtle transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              নমুনা Excel ফাইল
            </button>
          </div>

          {pasteOpen && (
            <div className="space-y-3 pt-1">
              <label className="block text-sm font-medium text-ink">
                Excel থেকে কপি করা সারি, অথবা PDF থেকে কপি করা লেখা এখানে পেস্ট করুন
                <textarea
                  rows={6}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder={`ক্রমিক\tনাম\tপিতা/স্বামী\tভোটার নং\tঠিকানা\n১\tমোঃ করিম\tআব্দুল হক\t১২৩৪৫৬৭৮৯০১২\tচাঁনপুর`}
                  className="mt-1.5 w-full rounded-lg border border-border-strong bg-surface px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
                />
              </label>
              <button
                type="button"
                onClick={handleParsePaste}
                className="bg-civic hover:bg-civic-hover text-white font-semibold text-sm px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                তালিকা পড়ুন
              </button>
            </div>
          )}

          {manualOpen && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="block text-sm font-medium text-ink">
                ক্রমিক নং
                <input
                  type="text"
                  value={mSerial}
                  onChange={(e) => setMSerial(e.target.value)}
                  placeholder={toBn(voters.length + 1)}
                  className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
                />
              </label>
              <label className="block text-sm font-medium text-ink">
                ভোটারের নাম <span className="text-crimson">*</span>
                <input
                  type="text"
                  value={mName}
                  onChange={(e) => setMName(e.target.value)}
                  placeholder="যেমন: মোঃ করিম উদ্দিন"
                  className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
                />
              </label>
              <label className="block text-sm font-medium text-ink">
                পিতা / স্বামী
                <input
                  type="text"
                  value={mFather}
                  onChange={(e) => setMFather(e.target.value)}
                  placeholder="যেমন: আব্দুল হক"
                  className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
                />
              </label>
              <label className="block text-sm font-medium text-ink">
                ভোটার নং <span className="text-ink-soft font-normal">(ইচ্ছা হলে)</span>
                <input
                  type="text"
                  value={mVoterNo}
                  onChange={(e) => setMVoterNo(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
                />
              </label>
              <label className="block text-sm font-medium text-ink">
                ঠিকানা / গ্রাম
                <input
                  type="text"
                  value={mAddress}
                  onChange={(e) => setMAddress(e.target.value)}
                  placeholder="যেমন: মোল্লা বাড়ি, চাঁনপুর"
                  className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
                />
              </label>
              <label className="block text-sm font-medium text-ink">
                ভোটকেন্দ্র
                <input
                  type="text"
                  value={mCenter}
                  onChange={(e) => setMCenter(e.target.value)}
                  placeholder="যেমন: চাঁনপুর সরকারি প্রাথমিক বিদ্যালয়"
                  className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
                />
              </label>
              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={handleManualAdd}
                  className="bg-civic hover:bg-civic-hover text-white font-semibold text-sm px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
                >
                  + যোগ করুন
                </button>
              </div>
            </div>
          )}
        </div>
      </details>

      {/* Uploaded Files List + Search-Only Voter Lookup */}
      {hasAnyData && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-ink">
              আপলোড করা ফাইলসমূহ ({toBn(uploadedFiles.length || 1)})
            </h3>
            {uploadedFiles.length > 1 &&
              (!confirmClearAll ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="text-xs font-semibold text-crimson hover:underline cursor-pointer"
                >
                  সব ফাইল মুছুন
                </button>
              ) : (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-crimson font-semibold">সব ফাইল মুছবেন?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllFiles();
                      setSearchQuery('');
                      setConfirmClearAll(false);
                      setStatus({ kind: 'ok', msg: 'সব আপলোড করা ফাইল মুছে ফেলা হয়েছে।' });
                    }}
                    className="bg-crimson text-white font-semibold px-2.5 py-1 rounded cursor-pointer"
                  >
                    হ্যাঁ
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="border border-border-strong px-2.5 py-1 rounded cursor-pointer"
                  >
                    না
                  </button>
                </div>
              ))}
          </div>

          <div className="space-y-2">
            {uploadedFiles.map((file) => {
              const confirming = confirmDeleteFileId === file.id;
              const isPdf = file.fileType === 'pdf' || file.fileType === 'pdf-scan';
              return (
                <div
                  key={file.id}
                  className="border border-civic/25 bg-civic-soft/45 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {isPdf ? (
                      <FileText className="w-5 h-5 text-crimson shrink-0" />
                    ) : (
                      <FileSpreadsheet className="w-5 h-5 text-civic shrink-0" />
                    )}
                    <div className="min-w-0 text-sm">
                      <p className="font-bold text-ink truncate">{file.name}</p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {file.fileType === 'pdf-scan'
                          ? 'স্ক্যান/ছবি PDF — “মূল PDF” দেখুন'
                          : `${toBn(file.voterCount)} জন ভোটার`}
                        {file.pageCount ? ` · ${toBn(file.pageCount)} পাতা` : ''}
                        {file.fileSize ? ` · ${formatFileSizeBn(file.fileSize)}` : ''}
                        {file.storageMode === 'memory' ? ' · অস্থায়ী' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {file.hasPdfBlob && (
                      <button
                        type="button"
                        onClick={() =>
                          setViewerState({
                            fileId: file.id,
                            fileName: file.name,
                            page: 1,
                            hint: '',
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-civic bg-surface border border-civic/30 hover:bg-civic-soft px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        মূল PDF
                      </button>
                    )}

                    {!confirming ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteFileId(file.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-crimson bg-surface hover:bg-crimson-soft border border-crimson/30 px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        ফাইল মুছুন
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onRemoveFile(file.id);
                            setConfirmDeleteFileId(null);
                            setStatus({
                              kind: 'ok',
                              msg: `“${file.name}” ফাইলটি মুছে ফেলা হয়েছে।`,
                            });
                          }}
                          className="bg-crimson hover:bg-crimson-hover text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer"
                        >
                          নিশ্চিত
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteFileId(null)}
                          className="bg-surface border border-border-strong text-ink text-xs font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer"
                        >
                          বাতিল
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Search Box (Only way to view voter names) */}
          {voters.length > 0 && (
            <>
              <div className="relative pt-1">
                <Search className="w-4 h-4 text-ink-soft absolute left-3 top-[calc(50%+2px)] -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ভোটারের নাম, পিতা/স্বামী, ভোটার নং বা ক্রমিক লিখে সার্চ করুন..."
                  className="w-full pl-9 pr-4 py-2.5 text-sm border border-border-strong rounded-xl bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-civic/30 focus:border-civic"
                />
              </div>

              {trimmedQuery ? (
                <div className="border border-border-hair rounded-xl overflow-hidden bg-surface">
                  <div className="px-3.5 py-2.5 text-xs font-medium text-ink-muted bg-[#eff2ee] border-b border-border-hair flex items-center justify-between gap-2">
                    <span className="tabular-nums">
                      “{trimmedQuery}” — {toBn(filteredPreview.length)} জন ভোটার পাওয়া গেছে
                    </span>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-civic font-semibold hover:underline cursor-pointer whitespace-nowrap"
                    >
                      সার্চ মুছুন
                    </button>
                  </div>

                  <div className="max-h-[460px] overflow-y-auto divide-y divide-border-hair/80">
                    {filteredPreview.slice(0, 40).map((v) => {
                      const srcFile = v.sourceFileId ? fileMap.get(v.sourceFileId) : undefined;
                      const canViewPage = Boolean(srcFile?.hasPdfBlob && v.sourcePage);
                      const hasCrop = Boolean(canViewPage && v.bbox && srcFile);
                      const isEditing = editingVoterId === v.id;

                      return (
                        <div key={v.id} className="p-3 sm:p-3.5 space-y-2.5 bg-surface hover:bg-surface-subtle/40 transition-colors">
                          {/* Crisp direct snapshot from the original official EC PDF (100% authentic Bengali) */}
                          {hasCrop && srcFile && v.bbox && v.sourcePage && (
                            <PdfVoterCrop
                              fileId={srcFile.id}
                              page={v.sourcePage}
                              bbox={v.bbox}
                              ariaLabel={`${v.serial} নং ভোটারের মূল PDF অংশ বড় করে দেখুন`}
                              onClick={() =>
                                setViewerState({
                                  fileId: srcFile.id,
                                  fileName: srcFile.name,
                                  page: v.sourcePage || 1,
                                  hint: `ক্রমিক ${v.serial}`,
                                })
                              }
                            />
                          )}

                          {!isEditing ? (
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1 space-y-0.5 text-sm">
                                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                  <span className="font-bold text-civic tabular-nums shrink-0">
                                    ক্রমিক {v.serial}
                                  </span>
                                  <span className="font-bold text-ink break-words">
                                    {v.name}
                                  </span>
                                </div>
                                {v.fatherOrHusband && (
                                  <p className="text-xs text-ink-muted break-words">
                                    পিতা/স্বামী: {v.fatherOrHusband}
                                  </p>
                                )}
                                {(v.address || v.voterNo) && (
                                  <p className="text-xs text-ink-soft break-words tabular-nums">
                                    {v.voterNo ? `ভোটার নং: ${v.voterNo}` : ''}
                                    {v.voterNo && v.address ? ' · ' : ''}
                                    {v.address || ''}
                                  </p>
                                )}
                                {srcFile && (
                                  <p className="text-[11px] text-ink-soft truncate pt-0.5">
                                    {srcFile.name}
                                    {v.sourcePage ? ` · পাতা ${toBn(v.sourcePage)}` : ''}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                {canViewPage && srcFile && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setViewerState({
                                        fileId: srcFile.id,
                                        fileName: srcFile.name,
                                        page: v.sourcePage || 1,
                                        hint: `ক্রমিক ${v.serial} — ${v.name}`,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-civic bg-civic-soft/70 hover:bg-civic-soft px-2 py-1.5 rounded-lg whitespace-nowrap cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    পাতা
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => startEdit(v)}
                                  aria-label="নাম ঠিক করুন"
                                  title="নাম/তথ্য ঠিক করুন"
                                  className="text-ink-muted hover:text-civic hover:bg-civic-soft/60 p-1.5 rounded-lg cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRemoveVoter(v.id)}
                                  aria-label={`${v.name} বাদ দিন`}
                                  className="text-ink-soft hover:text-crimson hover:bg-crimson-soft/60 p-1.5 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2 bg-surface-subtle p-2.5 rounded-lg border border-border-hair">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  placeholder="ভোটারের নাম"
                                  className="rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-sm text-ink focus:outline-none focus:border-civic"
                                />
                                <input
                                  type="text"
                                  value={editFather}
                                  onChange={(e) => setEditFather(e.target.value)}
                                  placeholder="পিতা / স্বামী"
                                  className="rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-sm text-ink focus:outline-none focus:border-civic"
                                />
                                <input
                                  type="text"
                                  value={editAddress}
                                  onChange={(e) => setEditAddress(e.target.value)}
                                  placeholder="ঠিকানা"
                                  className="sm:col-span-2 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-sm text-ink focus:outline-none focus:border-civic"
                                />
                              </div>
                              <div className="flex items-center gap-2 justify-end">
                                <button
                                  type="button"
                                  onClick={() => saveEdit(v)}
                                  className="inline-flex items-center gap-1 bg-civic hover:bg-civic-hover text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  সেভ করুন
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingVoterId(null)}
                                  className="inline-flex items-center gap-1 bg-surface border border-border-strong text-ink text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  বাতিল
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {filteredPreview.length === 0 && (
                      <div className="py-6 text-center text-sm text-ink-soft px-4">
                        “{trimmedQuery}” নামে কোনো ভোটার পাওয়া যায়নি।
                      </div>
                    )}
                  </div>

                  {filteredPreview.length > 40 && (
                    <div className="px-3 py-2 text-xs text-ink-soft bg-[#eff2ee] border-t border-border-hair text-center">
                      মোট {toBn(filteredPreview.length)} জনের মধ্যে প্রথম ৪০ জন দেখানো হচ্ছে। আরও নির্দিষ্ট নাম লিখুন।
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-ink-soft px-1">
                  গোপনীয়তার জন্য পুরো তালিকা এখানে দেখানো হচ্ছে না — সার্চ বক্সে নাম বা ক্রমিক লিখলে আসল PDF-এর পরিষ্কার বাংলা ছবিসহ ভোটারের তথ্য আসবে। প্রয়োজনে পেন্সিল বোতামে চেপে নাম ঠিকও করে নিতে পারবেন।
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* Original PDF Page Modal (100% crisp official Bengali font rendering) */}
      {viewerState && (
        <PdfPageViewerModal
          fileId={viewerState.fileId}
          fileName={viewerState.fileName}
          initialPage={viewerState.page}
          highlightHint={viewerState.hint}
          onClose={() => setViewerState(null)}
        />
      )}
    </div>
  );
};
