export interface Voter {
  id: string;
  serial: string;
  name: string;
  fatherOrHusband: string;
  mother?: string;
  voterNo?: string;
  dob?: string;
  occupation?: string;
  address: string;
  area?: string;
  ward?: string;
  center?: string;
  gender?: 'পুরুষ' | 'নারী' | '';
  sourceFileId?: string;
  sourcePage?: number;
  bbox?: { x: number; y: number; w: number; h: number };
}

export interface UploadedFileRecord {
  id: string;
  name: string;
  voterCount: number;
  fileType: 'pdf' | 'pdf-scan' | 'excel' | 'paste' | 'manual' | 'demo';
  hasPdfBlob?: boolean;
  pageCount?: number;
  fileSize?: number;
  storageMode?: 'idb' | 'memory';
  uploadedAt: string;
}

export type CandidatePost =
  | ''
  | 'চেয়ারম্যান পদপ্রার্থী'
  | 'মেম্বার পদপ্রার্থী'
  | 'সংরক্ষিত নারী সদস্য পদপ্রার্থী';

export interface CandidateInfo {
  name: string;
  post: CandidatePost;
  symbolId: string;
  customSymbolName: string;
  customSymbolImage: string;
  photo: string;
  union: string;
  electionDate: string;
  topText: string;
  slogan: string;
}

export interface PressInfo {
  name: string;
  address: string;
  mobile: string;
  printDate: string;
}

export type DesignId =
  | 'classic-bw'
  | 'civic-green'
  | 'national-red-green'
  | 'royal-blue'
  | 'warm-amber'
  | 'compact-mono';

export type SlipSize = 'sm' | 'lg' | 'mn';

export type SealMode = '' | 'seal' | 'box';

export type QrMode = 'commit' | 'link' | 'none';

export type ShowField = 'f' | 'm' | 'v' | 'd' | 'o' | 'a' | 'ar';

export type SortOrder = 'sl' | 'hs';

export interface SlipOptions {
  design: DesignId;
  size: SlipSize;
  seal: SealMode;
  overrideWard: string;
  overrideCenter: string;
  showFields: ShowField[];
  qrMode: QrMode;
  qrLink: string;
  sortOrder: SortOrder;
  filterArea: string;
  filterGender: '' | 'পুরুষ' | 'নারী';
  rangeFrom: string;
  rangeTo: string;
}

export interface SymbolItem {
  id: string;
  name: string;
  posts: Exclude<CandidatePost, ''>[];
}

export interface HouseGroup {
  key: string;
  displayName: string;
  voters: Voter[];
}

export interface MergeSuggestion {
  id: string;
  keyA: string;
  keyB: string;
  nameA: string;
  nameB: string;
  countA: number;
  countB: number;
  reason: string;
  defaultChecked: boolean;
}

export interface DesignMeta {
  id: DesignId;
  name: string;
  subtitle: string;
  supportsMini: boolean;
  swatchPrimary: string;
  swatchAccent: string;
}

export type PrintPreviewMode = null | 'slips' | 'house-list';

export interface PersistedState {
  voters: Voter[];
  uploadedFiles: UploadedFileRecord[];
  candidate: CandidateInfo;
  press: PressInfo;
  options: SlipOptions;
  mergedPairs: Record<string, boolean>;
  currentStep: number;
  sourceFileName: string;
}
