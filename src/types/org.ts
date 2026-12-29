export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-';

export const BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export type AppView =
  | 'splash'
  | 'home'
  | 'login'
  | 'apply'
  | 'notices'
  | 'events'
  | 'donors'
  | 'gallery'
  | 'about'
  | 'prayer'
  | 'hotlines'
  | 'hadiya'
  | 'members'
  | 'profile'
  | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  fatherName: string;
  phone: string;
  bloodGroup: BloodGroup | '';
  address: string;
  memberId: string;
  role: 'member' | 'admin';
  status: 'guest' | 'pending' | 'approved' | 'rejected';
  isBloodDonor: boolean;
  photoData: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MemberApplication {
  uid: string;
  fullName: string;
  fatherName: string;
  phone: string;
  bloodGroup: BloodGroup;
  address: string;
  photoData: string;
  status: 'pending' | 'approved' | 'rejected';
  memberId: string;
  reviewNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicMember {
  id: string;
  memberId: string;
  uid: string;
  displayName: string;
  designation: string;
  bloodGroup: BloodGroup | '';
  area: string;
  isBloodDonor: boolean;
  joinedLabel: string;
}

export interface BloodDonor {
  uid: string;
  displayName: string;
  bloodGroup: BloodGroup;
  phone: string;
  area: string;
  lastDonationDate: string;
  available: boolean;
}

export interface Notice {
  id: string;
  title: string;
  body: string;
  category: string;
  isPinned: boolean;
  dateLabel: string;
  authorId: string;
}

export interface OrgEvent {
  id: string;
  title: string;
  description: string;
  dateLabel: string;
  timeLabel: string;
  location: string;
  category: string;
  authorId: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  category: string;
  theme: 'emerald' | 'gold' | 'teal' | 'maroon' | 'sky';
  dateLabel: string;
  authorId: string;
}

export interface HadiyaRecord {
  id: string;
  userId: string;
  memberName: string;
  month: string;
  amount: number;
  status: 'due' | 'submitted' | 'paid';
  method: '' | 'bKash' | 'Nagad' | 'Rocket' | 'Cash';
  txRef: string;
  note: string;
}

export interface AdminMarker {
  uid: string;
  email: string;
  createdAt?: unknown;
}

export const ORG_NAME = 'পুরাইকাটি–গোপালপুর আল-ইত্তিহাদ যুব সংঘ';
export const ORG_SHORT_NAME = 'আল-ইত্তিহাদ যুব সংঘ';
export const ORG_ESTABLISHED = 'স্থাপিত ২০২৫';
export const ORG_SLOGAN = 'একতা, সেবা ও নৈতিকতার পথে';
export const HADIYA_SEND_MONEY_NUMBER = '01980946073';

export const SUGGESTED_DESIGNATIONS: string[] = [
  'সভাপতি',
  'সহ-সভাপতি',
  'সাধারণ সম্পাদক',
  'যুগ্ম সাধারণ সম্পাদক',
  'সাংগঠনিক সম্পাদক',
  'কোষাধ্যক্ষ',
  'প্রচার সম্পাদক',
  'দপ্তর সম্পাদক',
  'রক্তদান ও সমাজসেবা সম্পাদক',
  'শিক্ষা ও সংস্কৃতি সম্পাদক',
  'ক্রীড়া সম্পাদক',
  'নির্বাহী সদস্য',
  'উপদেষ্টা',
  'সাধারণ সদস্য',
];
