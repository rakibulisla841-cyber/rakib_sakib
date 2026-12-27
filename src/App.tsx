import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ExternalLink,
  Globe,
  MessageCircle,
  Phone,
  Printer,
  Smartphone,
  Video,
  VolumeX,
} from 'lucide-react';
import { clearCachedPdfDocs, evictCachedPdfDoc } from './components/PdfVoterCrop';
import { getSlipsPerPage, PrintSheetOverlay } from './components/PrintSheetOverlay';
import { Step1VoterList } from './components/Step1VoterList';
import { Step2Candidate } from './components/Step2Candidate';
import { Step3Press } from './components/Step3Press';
import { Step4Design } from './components/Step4Design';
import { Step5Export } from './components/Step5Export';
import { useQrDataUrl, VoterSlipCard } from './components/VoterSlipCard';
import type {
  CandidateInfo,
  PersistedState,
  PressInfo,
  PrintPreviewMode,
  SlipOptions,
  UploadedFileRecord,
  Voter,
} from './types/voter';
import {
  buildMergeSuggestions,
  getTodayBangla,
  groupVotersByHouse,
  parseNumericSerial,
  SAMPLE_VOTER_FOR_PREVIEW,
  toBn,
} from './utils/bangla';
import { fixBrokenBanglaText } from './utils/banglaPdfFix';
import { filterVoters } from './utils/parsers';
import {
  clearAllPdfBlobs,
  deleteFileVoters,
  deletePdfBlob,
  loadAllVotersFromDb,
  saveFileVoters,
  saveVotersToDb,
} from './utils/pdfStorage';
import { DESIGN_LIST } from './utils/symbols';

const STORAGE_KEY = 'voter_slip_maker_bn_v1';

const STEP_LABELS = [
  { num: 1, title: 'ভোটার তালিকা' },
  { num: 2, title: 'প্রার্থীর তথ্য' },
  { num: 3, title: 'ছাপাখানা' },
  { num: 4, title: 'নকশা' },
  { num: 5, title: 'প্রিন্ট / PDF' },
];

function createDefaultState(): PersistedState {
  return {
    voters: [],
    uploadedFiles: [],
    candidate: {
      name: '',
      post: 'মেম্বার পদপ্রার্থী',
      symbolId: 'football',
      customSymbolName: '',
      customSymbolImage: '',
      photo: '',
      union: '',
      electionDate: '২১ জানুয়ারি ২০২৭',
      topText: '',
      slogan: 'আপনার মূল্যবান ভোট দিয়ে সেবা করার সুযোগ দিন',
    },
    press: {
      name: '',
      address: '',
      mobile: '',
      printDate: getTodayBangla(),
    },
    options: {
      design: 'civic-green',
      size: 'sm',
      seal: '',
      overrideWard: '',
      overrideCenter: '',
      showFields: ['f', 'm', 'v', 'd', 'o', 'a', 'ar'],
      qrMode: 'commit',
      qrLink: '',
      sortOrder: 'sl',
      filterArea: '',
      filterGender: '',
      rangeFrom: '',
      rangeTo: '',
    },
    mergedPairs: {},
    currentStep: 1,
    sourceFileName: '',
  };
}

function cleanVoterList(raw: unknown): Voter[] {
  if (!Array.isArray(raw)) return [];
  return (raw as Voter[])
    .filter((v) => v && typeof v === 'object')
    .map((v) => ({
      ...v,
      name: fixBrokenBanglaText(v.name || ''),
      fatherOrHusband: fixBrokenBanglaText(v.fatherOrHusband || ''),
      mother: v.mother ? fixBrokenBanglaText(v.mother) : v.mother,
      occupation: v.occupation ? fixBrokenBanglaText(v.occupation) : v.occupation,
      address: fixBrokenBanglaText(v.address || ''),
      area: v.area ? fixBrokenBanglaText(v.area) : v.area,
      center: v.center ? fixBrokenBanglaText(v.center) : v.center,
    }))
    .filter((v) => v.name && v.name !== 'নাম অজানা' && (v.serial || '').length <= 8);
}

function loadInitialMeta(): { state: PersistedState; legacyVoters: Voter[] } {
  const defaults = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: defaults, legacyVoters: [] };
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const legacyVoters = cleanVoterList(parsed.voters);

    let uploadedFiles: UploadedFileRecord[] = Array.isArray(parsed.uploadedFiles)
      ? parsed.uploadedFiles
      : [];

    // Seamless migration for previously saved single-file data
    if (uploadedFiles.length === 0 && legacyVoters.length > 0) {
      const legacyId = 'legacy-file';
      uploadedFiles = [
        {
          id: legacyId,
          name: parsed.sourceFileName || 'আপলোড করা ভোটার তালিকা',
          voterCount: legacyVoters.length,
          fileType: (parsed.sourceFileName || '').toLowerCase().endsWith('.pdf') ? 'pdf' : 'excel',
          uploadedAt: new Date().toISOString(),
        },
      ];
      legacyVoters.forEach((v) => {
        if (!v.sourceFileId) v.sourceFileId = legacyId;
      });
    }

    const ALL_FIELDS: SlipOptions['showFields'] = ['f', 'm', 'v', 'd', 'o', 'a', 'ar'];
    const rawOpts = parsed.options || ({} as Partial<SlipOptions>);
    const migratedFieldsFlag = 'voter_slip_all_fields_v2';
    let nextShowFields: SlipOptions['showFields'] = Array.isArray(rawOpts.showFields)
      ? rawOpts.showFields
      : ALL_FIELDS;
    try {
      if (!localStorage.getItem(migratedFieldsFlag)) {
        nextShowFields = ALL_FIELDS;
        localStorage.setItem(migratedFieldsFlag, '1');
      }
    } catch {
      nextShowFields = ALL_FIELDS;
    }

    return {
      state: {
        ...defaults,
        ...parsed,
        candidate: { ...defaults.candidate, ...(parsed.candidate || {}) },
        press: { ...defaults.press, ...(parsed.press || {}) },
        options: { ...defaults.options, ...rawOpts, showFields: nextShowFields },
        voters: [], // Hydrated asynchronously from IndexedDB (no 5MB quota limit!)
        uploadedFiles,
        mergedPairs: parsed.mergedPairs || {},
        currentStep:
          typeof parsed.currentStep === 'number' &&
          parsed.currentStep >= 1 &&
          parsed.currentStep <= 5
            ? parsed.currentStep
            : 1,
      },
      legacyVoters,
    };
  } catch {
    return { state: defaults, legacyVoters: [] };
  }
}

export default function App() {
  const initialRef = useRef<{ state: PersistedState; legacyVoters: Voter[] } | null>(null);
  if (!initialRef.current) {
    initialRef.current = loadInitialMeta();
  }

  const [state, setState] = useState<PersistedState>(initialRef.current.state);
  const [stepError, setStepError] = useState('');
  const [printMode, setPrintMode] = useState<PrintPreviewMode>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechNote, setSpeechNote] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);

  // Hydrate voter records from IndexedDB once on mount (migrating any legacy localStorage rows)
  useEffect(() => {
    let active = true;
    const legacy = initialRef.current?.legacyVoters || [];

    (async () => {
      const fromDb = await loadAllVotersFromDb();
      if (!active) return;

      if (fromDb && fromDb.length > 0) {
        const cleaned = cleanVoterList(fromDb);
        setState((prev) => ({ ...prev, voters: cleaned }));
      } else if (legacy.length > 0) {
        setState((prev) => ({ ...prev, voters: legacy }));
        await saveVotersToDb(legacy);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Save lightweight metadata in localStorage (voters NEVER stored in localStorage so 5MB quota can never block multi-PDF uploads)
  useEffect(() => {
    try {
      const lightMeta: PersistedState = { ...state, voters: [] };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lightMeta));
    } catch {
      // Storage full fallback (e.g. very large candidate photo)
    }
  }, [
    state.uploadedFiles,
    state.candidate,
    state.press,
    state.options,
    state.mergedPairs,
    state.currentStep,
    state.sourceFileName,
  ]);

  const qrTargetUrl = useMemo(() => {
    if (state.options.qrMode === 'none') return '';
    if (state.options.qrMode === 'link') {
      return state.options.qrLink.trim() || 'https://voteprochar.com/';
    }
    return 'https://voteprochar.com/tools.html#commit';
  }, [state.options.qrMode, state.options.qrLink]);

  const qrDataUrl = useQrDataUrl(qrTargetUrl);

  const filteredVoters = useMemo(() => {
    return filterVoters(
      state.voters,
      state.options.filterArea,
      state.options.filterGender,
      state.options.rangeFrom,
      state.options.rangeTo,
    );
  }, [
    state.voters,
    state.options.filterArea,
    state.options.filterGender,
    state.options.rangeFrom,
    state.options.rangeTo,
  ]);

  const mergeSuggestions = useMemo(() => buildMergeSuggestions(filteredVoters), [filteredVoters]);

  const houseGroups = useMemo(
    () => groupVotersByHouse(filteredVoters, state.mergedPairs, mergeSuggestions),
    [filteredVoters, state.mergedPairs, mergeSuggestions],
  );

  const orderedVotersForPrint = useMemo(() => {
    if (state.options.sortOrder === 'hs') {
      return houseGroups.flatMap((g) => g.voters);
    }
    const fileOrder = new Map<string, number>();
    state.uploadedFiles.forEach((f, idx) => fileOrder.set(f.id, idx));
    return [...filteredVoters].sort((a, b) => {
      const fA = fileOrder.get(a.sourceFileId || '') ?? 9999;
      const fB = fileOrder.get(b.sourceFileId || '') ?? 9999;
      if (fA !== fB) return fA - fB;
      return parseNumericSerial(a.serial) - parseNumericSerial(b.serial);
    });
  }, [state.options.sortOrder, houseGroups, filteredVoters, state.uploadedFiles]);

  const previewVoter = SAMPLE_VOTER_FOR_PREVIEW;
  const perPage = getSlipsPerPage(state.options);
  const totalPages = Math.ceil(filteredVoters.length / perPage);
  const activeDesignMeta = DESIGN_LIST.find((d) => d.id === state.options.design);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const handleSpeak = (text: string) => {
    setSpeechNote('');
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechNote('এই ব্রাউজারে অডিও নির্দেশনা চালু নেই।');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'bn-BD';
    utter.rate = 0.95;
    const voices = window.speechSynthesis.getVoices();
    const bnVoice = voices.find((v) => v.lang.toLowerCase().startsWith('bn'));
    if (bnVoice) utter.voice = bnVoice;
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => {
      setIsSpeaking(false);
      setSpeechNote('বাংলা কণ্ঠস্বর এই ডিভাইসে পাওয়া যায়নি — লেখাটি পড়ে অনুসরণ করুন।');
    };
    window.speechSynthesis.speak(utter);
  };

  const updateCandidate = (patch: Partial<CandidateInfo>) => {
    setStepError('');
    setState((prev) => ({
      ...prev,
      candidate: { ...prev.candidate, ...patch },
    }));
  };

  const updatePress = (patch: Partial<PressInfo>) => {
    setStepError('');
    setState((prev) => ({
      ...prev,
      press: { ...prev.press, ...patch },
    }));
  };

  const updateOptions = (patch: Partial<SlipOptions>) => {
    setStepError('');
    setState((prev) => ({
      ...prev,
      options: { ...prev.options, ...patch },
    }));
  };

  const handleAppendFiles = (records: UploadedFileRecord[], newVoters: Voter[]) => {
    if (records.length === 0) return;
    setStepError('');

    // Persist ONLY each newly added file's voter chunk (never re-clones old files)
    if (newVoters.length > 0) {
      const grouped = new Map<string, Voter[]>();
      for (const v of newVoters) {
        const fid = v.sourceFileId || records[0].id;
        const bucket = grouped.get(fid);
        if (bucket) bucket.push(v);
        else grouped.set(fid, [v]);
      }
      grouped.forEach((list, fid) => {
        void saveFileVoters(fid, list);
      });
    }

    setState((prev) => ({
      ...prev,
      voters: newVoters.length > 0 ? [...prev.voters, ...newVoters] : prev.voters,
      uploadedFiles: [...prev.uploadedFiles, ...records],
      sourceFileName: records[records.length - 1].name,
      mergedPairs: newVoters.length > 0 ? {} : prev.mergedPairs,
    }));
  };

  const handleAddVoter = (voter: Voter) => {
    setStepError('');
    setState((prev) => {
      const manualId = 'manual-entries';
      const taggedVoter: Voter = { ...voter, sourceFileId: manualId };
      const nextVoters = [...prev.voters, taggedVoter];
      void saveFileVoters(
        manualId,
        nextVoters.filter((v) => v.sourceFileId === manualId),
      );
      const existing = prev.uploadedFiles.find((f) => f.id === manualId);
      const nextFiles: UploadedFileRecord[] = existing
        ? prev.uploadedFiles.map((f) =>
            f.id === manualId ? { ...f, voterCount: f.voterCount + 1 } : f,
          )
        : [
            ...prev.uploadedFiles,
            {
              id: manualId,
              name: 'হাতে লেখা তালিকা',
              voterCount: 1,
              fileType: 'manual',
              uploadedAt: new Date().toISOString(),
            },
          ];
      return {
        ...prev,
        voters: nextVoters,
        uploadedFiles: nextFiles,
        sourceFileName: prev.sourceFileName || 'হাতে লেখা তালিকা',
      };
    });
  };

  const handleUpdateVoter = (id: string, patch: Partial<Voter>) => {
    setState((prev) => {
      const target = prev.voters.find((v) => v.id === id);
      const nextVoters = prev.voters.map((v) => (v.id === id ? { ...v, ...patch } : v));
      if (target?.sourceFileId) {
        const fid = target.sourceFileId;
        void saveFileVoters(
          fid,
          nextVoters.filter((v) => v.sourceFileId === fid),
        );
      }
      return {
        ...prev,
        voters: nextVoters,
      };
    });
  };

  const handleRemoveVoter = (id: string) => {
    setState((prev) => {
      const target = prev.voters.find((v) => v.id === id);
      const nextVoters = prev.voters.filter((v) => v.id !== id);
      if (target?.sourceFileId) {
        const fid = target.sourceFileId;
        const remaining = nextVoters.filter((v) => v.sourceFileId === fid);
        if (remaining.length > 0) void saveFileVoters(fid, remaining);
        else void deleteFileVoters(fid);
      }
      const nextFiles = target?.sourceFileId
        ? prev.uploadedFiles
            .map((f) =>
              f.id === target.sourceFileId ? { ...f, voterCount: Math.max(0, f.voterCount - 1) } : f,
            )
            .filter((f) => f.fileType === 'pdf-scan' || f.voterCount > 0)
        : prev.uploadedFiles;
      return {
        ...prev,
        voters: nextVoters,
        uploadedFiles: nextFiles,
      };
    });
  };

  const handleRemoveFile = (fileId: string) => {
    evictCachedPdfDoc(fileId);
    void deletePdfBlob(fileId);
    setStepError('');
    setState((prev) => {
      const nextVoters = prev.voters.filter((v) => v.sourceFileId !== fileId);
      const nextFiles = prev.uploadedFiles.filter((f) => f.id !== fileId);
      return {
        ...prev,
        voters: nextVoters,
        uploadedFiles: nextFiles,
        sourceFileName: nextFiles[nextFiles.length - 1]?.name || '',
        mergedPairs: {},
      };
    });
  };

  const handleClearAllFiles = () => {
    clearCachedPdfDocs();
    void clearAllPdfBlobs();
    setStepError('');
    setState((prev) => ({
      ...prev,
      voters: [],
      uploadedFiles: [],
      sourceFileName: '',
      mergedPairs: {},
      options: {
        ...prev.options,
        filterArea: '',
        rangeFrom: '',
        rangeTo: '',
      },
    }));
  };

  const executeWipeAll = () => {
    clearCachedPdfDocs();
    void clearAllPdfBlobs();
    localStorage.removeItem(STORAGE_KEY);
    setState(createDefaultState());
    setConfirmWipe(false);
    setStepError('');
    stopSpeech();
  };

  const handleResetCandidate = () => {
    setState((prev) => ({
      ...prev,
      candidate: {
        ...prev.candidate,
        name: '',
        post: '',
        symbolId: '',
        customSymbolName: '',
        customSymbolImage: '',
        photo: '',
        union: '',
      },
    }));
  };

  const goToStep = (next: number) => {
    setStepError('');
    setState((prev) => ({ ...prev, currentStep: next }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextStep = () => {
    const s = state.currentStep;
    if (s === 2 && !state.candidate.name.trim()) {
      setStepError('পরের ধাপে যেতে অনুগ্রহ করে প্রার্থীর নাম লিখুন।');
      return;
    }
    if (s === 2 && !state.candidate.post) {
      setStepError('প্রার্থী কোন পদে নির্বাচন করছেন তা বেছে নিন।');
      return;
    }
    if (s === 3 && (!state.press.name.trim() || !state.press.mobile.trim())) {
      setStepError('আচরণবিধি অনুযায়ী ছাপাখানার নাম ও মোবাইল নম্বর দেওয়া আবশ্যক।');
      return;
    }
    if (s < 5) goToStep(s + 1);
  };

  const handleOpenPrintSlips = () => {
    if (orderedVotersForPrint.length === 0) {
      setStepError('স্লিপ তৈরি করতে ধাপ ১-এ অন্তত একজন ভোটারের তালিকা দিন বা “নমুনা তালিকা দিয়ে দেখুন” চাপুন।');
      return;
    }
    setStepError('');
    setPrintMode('slips');
  };

  const handleOpenHouseList = () => {
    if (houseGroups.length === 0) {
      setStepError('বাড়ির তালিকা প্রিন্ট করতে ধাপ ১-এ ভোটার তালিকা দিন।');
      return;
    }
    setStepError('');
    setPrintMode('house-list');
  };

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(
    'আপনার ভোটার নম্বর, ক্রমিক নম্বর ও ভোটকেন্দ্র ফ্রি দেখতে নির্বাচন কমিশনের Smart Election Management BD অ্যাপ ব্যবহার করুন অথবা ১০৫ নম্বরে কল করুন। ওয়েবসাইট: https://www.ecs.gov.bd/',
  )}`;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="no-print bg-surface border-b border-border-hair sticky top-0 z-30">
        <div className="max-w-[1160px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#wizard"
            className="text-lg font-bold tracking-tight text-civic whitespace-nowrap shrink-0"
          >
            ভোটার স্লিপ মেকার
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-ink-muted">
            <button
              type="button"
              onClick={() => goToStep(1)}
              className="hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ভোটার তালিকা
            </button>
            <button
              type="button"
              onClick={() => goToStep(4)}
              className="hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              নকশা
            </button>
            <a
              href="#sorkari"
              className="hover:text-ink transition-colors whitespace-nowrap shrink-0"
            >
              সরকারি লিংক
            </a>
            <button
              type="button"
              onClick={() => goToStep(3)}
              className="hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              নিয়মাবলি
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenPrintSlips}
              className="inline-flex items-center gap-1.5 bg-crimson hover:bg-crimson-hover text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              প্রিন্ট করুন
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="wizard" className="no-print flex-1 max-w-[1160px] w-full mx-auto px-4 md:px-6 py-6 md:py-8 space-y-8">
        {/* Intro Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight text-balance">
              ইউনিয়ন পরিষদ ভোটার স্লিপ তৈরি করুন
            </h1>
            <p className="text-sm md:text-base text-ink-muted">
              সম্পূর্ণ ফ্রি <span aria-hidden="true">·</span> কোনো পেমেন্ট নেই{' '}
              <span aria-hidden="true">·</span> তালিকা আপনার ফোন বা কম্পিউটারেই থাকে
            </p>
          </div>
          {isSpeaking && (
            <button
              type="button"
              onClick={stopSpeech}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-crimson bg-crimson-soft px-3 py-1.5 rounded-lg self-start md:self-auto cursor-pointer"
            >
              <VolumeX className="w-4 h-4" />
              অডিও থামান
            </button>
          )}
        </div>

        {speechNote && (
          <p className="text-xs font-medium text-amber-warn bg-amber-soft border border-amber-warn/20 px-3.5 py-2 rounded-lg">
            {speechNote}
          </p>
        )}

        {/* Inline Wipe Confirmation Banner */}
        {confirmWipe && (
          <div
            role="alertdialog"
            aria-label="সব তথ্য মুছবেন কি না"
            className="bg-crimson-soft border border-crimson/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <p className="text-sm font-semibold text-crimson">
              নিশ্চিত? এই ডিভাইসে সেভ করা ভোটার তালিকা, প্রার্থীর নাম ও ছবি সব মুছে যাবে।
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={executeWipeAll}
                className="bg-crimson hover:bg-crimson-hover text-white text-sm font-semibold px-4 py-1.5 rounded-lg cursor-pointer"
              >
                হ্যাঁ, সব মুছুন
              </button>
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                className="bg-surface border border-border-strong text-ink text-sm font-semibold px-4 py-1.5 rounded-lg cursor-pointer"
              >
                বাতিল
              </button>
            </div>
          </div>
        )}

        {/* 5-Step Clickable Horizontal Stepper */}
        <div
          role="tablist"
          aria-label="স্লিপ তৈরির ধাপসমূহ"
          className="grid grid-cols-5 gap-1.5 sm:gap-2"
        >
          {STEP_LABELS.map((step) => {
            const active = state.currentStep === step.num;
            const done = step.num < state.currentStep;
            return (
              <button
                key={step.num}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => goToStep(step.num)}
                className={`text-left px-2.5 sm:px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-civic text-white border-civic'
                    : done
                      ? 'bg-civic-soft/70 text-civic border-civic/25 hover:bg-civic-soft'
                      : 'bg-surface text-ink-muted border-border-hair hover:border-border-strong'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-5 h-5 rounded-full text-xs font-bold inline-flex items-center justify-center shrink-0 tabular-nums ${
                      active
                        ? 'bg-white text-civic'
                        : done
                          ? 'bg-civic text-white'
                          : 'bg-surface-subtle text-ink-muted'
                    }`}
                  >
                    {toBn(step.num)}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold truncate">{step.title}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* 2-Column Workspace Split (Desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Active Step Card */}
          <div className="lg:col-span-7 bg-surface border border-border-hair rounded-2xl p-5 md:p-6 space-y-6">
            {state.currentStep === 1 && (
              <Step1VoterList
                voters={state.voters}
                uploadedFiles={state.uploadedFiles}
                onAppendFiles={handleAppendFiles}
                onAddVoter={handleAddVoter}
                onUpdateVoter={handleUpdateVoter}
                onRemoveVoter={handleRemoveVoter}
                onRemoveFile={handleRemoveFile}
                onClearAllFiles={handleClearAllFiles}
                onWipeAll={() => setConfirmWipe(true)}
                onSpeak={handleSpeak}
              />
            )}

            {state.currentStep === 2 && (
              <Step2Candidate
                candidate={state.candidate}
                onChange={updateCandidate}
                onResetCandidate={handleResetCandidate}
                onSpeak={handleSpeak}
              />
            )}

            {state.currentStep === 3 && (
              <Step3Press
                press={state.press}
                onChange={updatePress}
                onSpeak={handleSpeak}
              />
            )}

            {state.currentStep === 4 && (
              <Step4Design
                previewVoter={previewVoter}
                candidate={state.candidate}
                press={state.press}
                options={state.options}
                qrDataUrl={qrDataUrl}
                onChange={updateOptions}
                onSpeak={handleSpeak}
              />
            )}

            {state.currentStep === 5 && (
              <Step5Export
                allVoters={state.voters}
                filteredVoters={orderedVotersForPrint}
                houseGroups={houseGroups}
                mergeSuggestions={mergeSuggestions}
                mergedPairs={state.mergedPairs}
                candidate={state.candidate}
                press={state.press}
                options={state.options}
                qrDataUrl={qrDataUrl}
                onChangeOptions={updateOptions}
                onToggleMergePair={(id, checked) =>
                  setState((prev) => ({
                    ...prev,
                    mergedPairs: { ...prev.mergedPairs, [id]: checked },
                  }))
                }
                onOpenPrintSlips={handleOpenPrintSlips}
                onOpenHouseList={handleOpenHouseList}
                validationError={stepError}
                onSpeak={handleSpeak}
              />
            )}

            {/* Step Navigation Footer */}
            <div className="pt-4 border-t border-border-hair space-y-3">
              {stepError && state.currentStep < 5 && (
                <p
                  role="alert"
                  className="text-sm font-semibold text-crimson bg-crimson-soft border border-crimson/25 rounded-lg px-3.5 py-2.5"
                >
                  {stepError}
                </p>
              )}
              <div className="flex items-center justify-between gap-3">
                {state.currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={() => goToStep(state.currentStep - 1)}
                    className="inline-flex items-center gap-2 border border-border-strong bg-surface hover:bg-surface-subtle text-ink font-semibold text-sm px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    আগের ধাপ
                  </button>
                ) : (
                  <span />
                )}

                {state.currentStep < 5 && (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="inline-flex items-center gap-2 bg-civic hover:bg-civic-hover text-white font-semibold text-sm px-6 py-2.5 rounded-lg transition-colors cursor-pointer"
                  >
                    পরের ধাপ
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Sticky Live Preview Panel (Desktop) */}
          <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div className="bg-surface border border-border-hair rounded-2xl p-5 space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-bold text-ink">আপনার স্লিপ এমন হবে:</h3>
                <span className="text-xs text-ink-soft">
                  {activeDesignMeta?.name || 'সবুজ সরকারি ছাপ'}
                </span>
              </div>

              <div className="bg-surface-subtle rounded-xl p-4 border border-border-hair/80">
                <VoterSlipCard
                  voter={previewVoter}
                  candidate={state.candidate}
                  press={state.press}
                  options={state.options}
                  qrDataUrl={qrDataUrl}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-ink-muted tabular-nums pt-1 border-t border-border-hair">
                <span>ভোটার: {toBn(filteredVoters.length)} জন</span>
                <span aria-hidden="true">·</span>
                <span>A4 পাতা: {toBn(totalPages)}</span>
                <span aria-hidden="true">·</span>
                <span>প্রতি পাতায়: {toBn(perPage)}টি</span>
              </div>

              <p className="text-xs text-ink-soft leading-relaxed">
                {state.voters.length === 0
                  ? 'এটি নমুনা ভোটারের প্রিভিউ। ধাপ ১-এ আপনার PDF/Excel ফাইল আপলোড করুন।'
                  : 'গোপনীয়তার জন্য প্রিভিউতে নমুনা নাম দেখানো হচ্ছে — নির্দিষ্ট ভোটার দেখতে ধাপ ১-এ সার্চ করুন।'}
              </p>

              <button
                type="button"
                onClick={handleOpenPrintSlips}
                className="w-full inline-flex items-center justify-center gap-2 bg-crimson hover:bg-crimson-hover text-white font-semibold text-sm py-2.5 px-4 rounded-lg transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                A4 প্রিন্ট প্রিভিউ দেখুন
              </button>
            </div>
          </aside>
        </div>

        {/* Official Government Links Section */}
        <section
          id="sorkari"
          className="bg-surface border border-border-hair rounded-2xl p-5 md:p-6 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-lg md:text-xl font-bold text-ink">
              শুধু নিজের ভোটার তথ্য চাই? সরকারি লিংক
            </h2>
            <p className="text-sm text-ink-muted">
              ভোটার নম্বর, ক্রমিক নম্বর ও ভোটকেন্দ্র সরাসরি নির্বাচন কমিশন থেকে দেখুন — ফ্রি।
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <a
              href="https://play.google.com/store/apps/details?id=com.electioncommissionsecretariat.sembd"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-civic hover:bg-civic-hover text-white font-semibold text-sm px-4 py-2.5 rounded-lg transition-colors"
            >
              <Smartphone className="w-4 h-4" />
              ইসির অ্যাপ নামান
            </a>
            <a
              href="tel:105"
              className="inline-flex items-center gap-2 border border-border-strong bg-surface hover:bg-surface-subtle text-ink font-semibold text-sm px-4 py-2.5 rounded-lg transition-colors"
            >
              <Phone className="w-4 h-4" />
              ১০৫-এ কল
            </a>
            <a
              href="https://www.ecs.gov.bd/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-border-strong bg-surface hover:bg-surface-subtle text-ink font-semibold text-sm px-4 py-2.5 rounded-lg transition-colors"
            >
              <Globe className="w-4 h-4" />
              ইসির ওয়েবসাইট
            </a>
            <a
              href={whatsappShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-border-strong bg-surface hover:bg-surface-subtle text-ink font-semibold text-sm px-4 py-2.5 rounded-lg transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              ভোটারদের পাঠান
            </a>
          </div>

          <details className="vp-details border border-border-hair rounded-xl bg-surface-subtle/50 overflow-hidden">
            <summary className="px-4 py-2.5 text-sm font-semibold text-ink flex items-center justify-between gap-2 hover:bg-surface-subtle">
              <span>কীভাবে দেখবেন</span>
              <ChevronDown className="w-4 h-4 text-ink-soft shrink-0" />
            </summary>
            <div className="px-4 pb-4 pt-2 border-t border-border-hair/60 text-sm text-ink-muted space-y-2.5">
              <ol className="list-decimal pl-5 space-y-1.5 text-ink">
                <li>
                  “Smart Election Management BD” অ্যাপ নামান। প্রকাশক{' '}
                  <b>Bangladesh Election Commission Secretariat</b> কি না মিলিয়ে নিন।
                </li>
                <li>
                  আপনার নির্বাচন বেছে নিয়ে “ভোট কেন্দ্র খুঁজুন” চাপুন, এনআইডি নম্বর ও জন্মতারিখ দিন।
                </li>
                <li>তথ্য এলে স্ক্রিনশট রাখুন — সেটাই ভোটের দিন কাজে লাগবে।</li>
              </ol>
              <p className="leading-relaxed">
                <b>জেনে রাখুন:</b> আলাদা “ভোটার স্লিপ ডাউনলোড” বোতাম ইসির সাইটে আমরা পাইনি (২১ ডিসেম্বর ২০২৬ দেখা)। আগের সংসদ নির্বাচনে এই অ্যাপে তথ্য ছিল; আপনার ইউপি ভোটের তথ্য উঠেছে কি না ১০৫ নম্বরে জেনে নিন (রবি–বৃহস্পতি, সকাল ৯টা–বিকাল ৪টা)।
              </p>
              <p className="text-amber-warn bg-amber-soft px-3 py-2 rounded-lg">
                সতর্কতা: এনআইডি নম্বর শুধু সরকারি অ্যাপে দিন। ভোটার স্লিপ মেকার কখনো এনআইডি নম্বর চায় না।
              </p>
            </div>
          </details>
        </section>

        {/* Video Campaign Banner */}
        <section className="bg-surface-subtle border border-border-hair rounded-2xl p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base md:text-lg font-bold text-ink flex items-center gap-2">
              <Video className="w-5 h-5 text-crimson shrink-0" />
              স্লিপের সাথে ফেসবুক ভিডিও
            </h2>
            <p className="text-sm text-ink-muted">
              স্লিপ দিয়ে আসার সময় পরিবারের হোয়াটসঅ্যাপে আপনার ভিডিও পাঠান — মনে থাকবে বেশি।
            </p>
          </div>
          <a
            href="https://voteprochar.com/index.html#demo"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 bg-crimson hover:bg-crimson-hover text-white font-semibold text-sm px-5 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            নমুনা ভিডিও দেখুন
            <ExternalLink className="w-4 h-4" />
          </a>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="no-print border-t border-border-hair bg-surface py-5 mt-8">
        <div className="max-w-[1160px] mx-auto px-4 md:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-soft">
          <span>ভোটার স্লিপ মেকার · সম্পূর্ণ ফ্রি ও অফলাইন-বান্ধব</span>
          <span>আপনার ভোটার তালিকা কেবল এই ডিভাইসেই সংরক্ষিত থাকে।</span>
        </div>
      </footer>

      {/* Dedicated A4 Print Sheet Modal + Native Print View */}
      <PrintSheetOverlay
        mode={printMode}
        onClose={() => setPrintMode(null)}
        voters={orderedVotersForPrint}
        houseGroups={houseGroups}
        candidate={state.candidate}
        press={state.press}
        options={state.options}
        qrDataUrl={qrDataUrl}
      />
    </div>
  );
}
