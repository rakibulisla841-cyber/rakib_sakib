import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type {
  AdminMarker,
  BloodDonor,
  BloodGroup,
  FundPaymentMethod,
  FundTransaction,
  GalleryItem,
  HadiyaRecord,
  MemberApplication,
  Notice,
  OrgEvent,
  PublicMember,
  UserProfile,
} from '../types/org';
import { extractArea, sanitizeDocId, todayBanglaLabel } from '../utils/formatters';

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      return { ...data, uid: user.uid };
    }
    const isBootstrapped =
      Boolean(user.emailVerified) &&
      (user.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

    const profile: UserProfile = {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || 'সদস্য',
      fatherName: '',
      phone: '',
      bloodGroup: '',
      address: '',
      memberId: isBootstrapped ? 'AEYS-001' : '',
      role: isBootstrapped ? 'admin' : 'member',
      status: isBootstrapped ? 'approved' : 'guest',
      isBloodDonor: false,
      photoData: '',
    };

    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchMyApplication(uid: string): Promise<MemberApplication | null> {
  const path = `member_applications/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'member_applications', uid));
    return snap.exists() ? (snap.data() as MemberApplication) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitMemberApplication(params: {
  uid: string;
  fullName: string;
  fatherName: string;
  phone: string;
  bloodGroup: BloodGroup;
  address: string;
  photoData: string;
  isUpdating?: boolean;
}): Promise<void> {
  const path = `member_applications/${params.uid}`;
  const ref = doc(db, 'member_applications', params.uid);
  try {
    if (params.isUpdating) {
      await updateDoc(ref, {
        fullName: params.fullName.trim(),
        fatherName: params.fatherName.trim(),
        phone: params.phone.trim(),
        bloodGroup: params.bloodGroup,
        address: params.address.trim(),
        photoData: params.photoData,
        status: 'pending',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: params.uid,
        fullName: params.fullName.trim(),
        fatherName: params.fatherName.trim(),
        phone: params.phone.trim(),
        bloodGroup: params.bloodGroup,
        address: params.address.trim(),
        photoData: params.photoData,
        status: 'pending',
        memberId: '',
        reviewNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Sync editable non-privileged profile info
    const userRef = doc(db, 'users', params.uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      await updateDoc(userRef, {
        displayName: params.fullName.trim(),
        fatherName: params.fatherName.trim(),
        phone: params.phone.trim(),
        bloodGroup: params.bloodGroup,
        address: params.address.trim(),
        photoData: params.photoData,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateOwnProfile(
  uid: string,
  updates: Pick<
    UserProfile,
    'displayName' | 'fatherName' | 'phone' | 'bloodGroup' | 'address' | 'isBloodDonor' | 'photoData'
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: updates.displayName.trim(),
      fatherName: updates.fatherName.trim(),
      phone: updates.phone.trim(),
      bloodGroup: updates.bloodGroup,
      address: updates.address.trim(),
      isBloodDonor: updates.isBloodDonor,
      photoData: updates.photoData,
      updatedAt: serverTimestamp(),
    });

    if (updates.isBloodDonor && updates.bloodGroup && updates.phone.trim().length >= 6) {
      const donorRef = doc(db, 'blood_donors', uid);
      const donorSnap = await getDoc(donorRef);
      const payload = {
        uid,
        displayName: updates.displayName.trim(),
        bloodGroup: updates.bloodGroup,
        phone: updates.phone.trim(),
        area: extractArea(updates.address),
        lastDonationDate: donorSnap.exists()
          ? String(donorSnap.data().lastDonationDate || '')
          : '',
        available: true,
        updatedAt: serverTimestamp(),
      };
      if (donorSnap.exists()) {
        await updateDoc(donorRef, payload);
      } else {
        await setDoc(donorRef, { ...payload, createdAt: serverTimestamp() });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchNotices(): Promise<Notice[]> {
  const path = 'notices';
  try {
    const snap = await getDocs(query(collection(db, path), limit(40)));
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Notice, 'id'>) }));
    return list.sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createNotice(params: {
  title: string;
  body: string;
  category: string;
  isPinned: boolean;
  authorId: string;
}): Promise<Notice> {
  const id = sanitizeDocId('ntc');
  const path = `notices/${id}`;
  const item = {
    title: params.title.trim(),
    body: params.body.trim(),
    category: params.category.trim() || 'সাধারণ',
    isPinned: params.isPinned,
    dateLabel: todayBanglaLabel(),
    authorId: params.authorId,
  };
  try {
    await setDoc(doc(db, 'notices', id), {
      ...item,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...item };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteNotice(id: string): Promise<void> {
  const path = `notices/${id}`;
  try {
    await deleteDoc(doc(db, 'notices', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchEvents(): Promise<OrgEvent[]> {
  const path = 'events';
  try {
    const snap = await getDocs(query(collection(db, path), limit(40)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrgEvent, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createEvent(params: {
  title: string;
  description: string;
  dateLabel: string;
  timeLabel: string;
  location: string;
  category: string;
  authorId: string;
}): Promise<OrgEvent> {
  const id = sanitizeDocId('evt');
  const path = `events/${id}`;
  const item = {
    title: params.title.trim(),
    description: params.description.trim(),
    dateLabel: params.dateLabel.trim() || todayBanglaLabel(),
    timeLabel: params.timeLabel.trim(),
    location: params.location.trim(),
    category: params.category.trim() || 'সামাজিক',
    authorId: params.authorId,
  };
  try {
    await setDoc(doc(db, 'events', id), {
      ...item,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...item };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteEvent(id: string): Promise<void> {
  const path = `events/${id}`;
  try {
    await deleteDoc(doc(db, 'events', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertEventRsvp(params: {
  eventId: string;
  uid: string;
  displayName: string;
  status: 'going' | 'interested';
}): Promise<void> {
  const path = `events/${params.eventId}/rsvps/${params.uid}`;
  const ref = doc(db, 'events', params.eventId, 'rsvps', params.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName: params.displayName.trim() || 'সদস্য',
        status: params.status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: params.uid,
        eventId: params.eventId,
        displayName: params.displayName.trim() || 'সদস্য',
        status: params.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchBloodDonors(): Promise<BloodDonor[]> {
  const path = 'blood_donors';
  try {
    const q = query(collection(db, path), where('available', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as BloodDonor);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function registerBloodDonor(donor: BloodDonor): Promise<void> {
  const path = `blood_donors/${donor.uid}`;
  const ref = doc(db, 'blood_donors', donor.uid);
  try {
    const snap = await getDoc(ref);
    const payload = {
      uid: donor.uid,
      displayName: donor.displayName.trim(),
      bloodGroup: donor.bloodGroup,
      phone: donor.phone.trim(),
      area: donor.area.trim(),
      lastDonationDate: donor.lastDonationDate.trim(),
      available: donor.available,
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicMembers(): Promise<PublicMember[]> {
  const path = 'public_members';
  try {
    const snap = await getDocs(query(collection(db, path), limit(120)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PublicMember, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateMemberDesignationAdmin(
  docId: string,
  designation: string
): Promise<void> {
  const path = `public_members/${docId}`;
  const cleanDesignation = designation.trim().slice(0, 80) || 'সাধারণ সদস্য';
  try {
    await updateDoc(doc(db, 'public_members', docId), {
      designation: cleanDesignation,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertPublicMemberAdmin(params: {
  memberId: string;
  uid: string;
  displayName: string;
  designation: string;
  bloodGroup: BloodGroup | '';
  area: string;
  isBloodDonor?: boolean;
}): Promise<void> {
  const cleanId =
    params.memberId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) ||
    `AEYS-${Date.now().toString().slice(-4)}`;
  const path = `public_members/${cleanId}`;
  const ref = doc(db, 'public_members', cleanId);
  try {
    const snap = await getDoc(ref);
    const payload = {
      memberId: cleanId,
      uid: params.uid.trim(),
      displayName: params.displayName.trim().slice(0, 120),
      designation: params.designation.trim().slice(0, 80) || 'সাধারণ সদস্য',
      bloodGroup: params.bloodGroup,
      area: params.area.trim().slice(0, 120) || 'পুরাইকাটি–গোপালপুর',
      isBloodDonor: params.isBloodDonor ?? false,
      joinedLabel: snap.exists()
        ? String(snap.data().joinedLabel || todayBanglaLabel())
        : todayBanglaLabel(),
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchGallery(): Promise<GalleryItem[]> {
  const path = 'gallery';
  try {
    const snap = await getDocs(query(collection(db, path), limit(40)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createGalleryItem(params: {
  title: string;
  caption: string;
  category: string;
  theme: GalleryItem['theme'];
  authorId: string;
}): Promise<GalleryItem> {
  const id = sanitizeDocId('gal');
  const path = `gallery/${id}`;
  const item = {
    title: params.title.trim(),
    caption: params.caption.trim(),
    category: params.category.trim() || 'কার্যক্রম',
    theme: params.theme,
    dateLabel: todayBanglaLabel(),
    authorId: params.authorId,
  };
  try {
    await setDoc(doc(db, 'gallery', id), {
      ...item,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...item };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteGalleryItem(id: string): Promise<void> {
  const path = `gallery/${id}`;
  try {
    await deleteDoc(doc(db, 'gallery', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchHadiyaForUser(uid: string): Promise<HadiyaRecord[]> {
  const path = 'hadiya_records';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<HadiyaRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllHadiyaAdmin(): Promise<HadiyaRecord[]> {
  const path = 'hadiya_records';
  try {
    const snap = await getDocs(query(collection(db, path), limit(120)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<HadiyaRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitHadiyaPayment(params: {
  id: string;
  method: 'bKash' | 'Nagad' | 'Rocket' | 'Cash';
  txRef: string;
  note: string;
}): Promise<void> {
  const path = `hadiya_records/${params.id}`;
  try {
    await updateDoc(doc(db, 'hadiya_records', params.id), {
      status: 'submitted',
      method: params.method,
      txRef: params.txRef.trim(),
      note: params.note.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createHadiyaDueAdmin(params: {
  userId: string;
  memberName: string;
  month: string;
  amount: number;
  note: string;
}): Promise<void> {
  const id = sanitizeDocId('hdy');
  const path = `hadiya_records/${id}`;
  try {
    await setDoc(doc(db, 'hadiya_records', id), {
      userId: params.userId.trim(),
      memberName: params.memberName.trim(),
      month: params.month.trim(),
      amount: Number(params.amount),
      status: 'due',
      method: '',
      txRef: '',
      note: params.note.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateHadiyaStatusAdmin(
  id: string,
  status: 'due' | 'submitted' | 'paid',
  note?: string
): Promise<void> {
  const path = `hadiya_records/${id}`;
  try {
    const payload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (typeof note === 'string') payload.note = note.trim();
    await updateDoc(doc(db, 'hadiya_records', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchFundTransactions(): Promise<FundTransaction[]> {
  const path = 'fund_transactions';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    const list = snap.docs.map((d) => {
      const data = d.data() as Omit<FundTransaction, 'id'> & { createdAt?: { toMillis?: () => number } };
      return {
        id: d.id,
        type: data.type,
        title: data.title,
        category: data.category,
        amount: Number(data.amount || 0),
        memberName: data.memberName || '',
        memberId: data.memberId || '',
        method: (data.method || '') as FundPaymentMethod,
        dateLabel: data.dateLabel || '',
        note: data.note || '',
        sourceRef: data.sourceRef || '',
        authorId: data.authorId || '',
        _ts: typeof data.createdAt?.toMillis === 'function' ? data.createdAt.toMillis() : 0,
      };
    });
    list.sort((a, b) => b._ts - a._ts);
    return list.map(({ _ts, ...rest }) => rest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createFundTransactionAdmin(params: {
  type: 'income' | 'expense';
  title: string;
  category: string;
  amount: number;
  memberName: string;
  memberId: string;
  method: FundPaymentMethod;
  dateLabel: string;
  note: string;
  sourceRef?: string;
  authorId: string;
  customId?: string;
}): Promise<FundTransaction> {
  const id = (params.customId || sanitizeDocId(params.type === 'income' ? 'finc' : 'fexp'))
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 120);
  const path = `fund_transactions/${id}`;
  const item = {
    type: params.type,
    title: params.title.trim().slice(0, 160),
    category: params.category.trim().slice(0, 60) || (params.type === 'income' ? 'অন্যান্য জমা' : 'অন্যান্য খরচ'),
    amount: Math.max(1, Math.min(10000000, Number(params.amount))),
    memberName: params.memberName.trim().slice(0, 120),
    memberId: params.memberId.trim().slice(0, 40),
    method: params.method,
    dateLabel: params.dateLabel.trim().slice(0, 60) || todayBanglaLabel(),
    note: params.note.trim().slice(0, 600),
    sourceRef: (params.sourceRef || '').trim().slice(0, 128),
    authorId: params.authorId,
  };
  try {
    await setDoc(doc(db, 'fund_transactions', id), {
      ...item,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...item };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFundTransactionAdmin(
  id: string,
  params: {
    type: 'income' | 'expense';
    title: string;
    category: string;
    amount: number;
    memberName: string;
    memberId: string;
    method: FundPaymentMethod;
    dateLabel: string;
    note: string;
    sourceRef?: string;
  }
): Promise<void> {
  const path = `fund_transactions/${id}`;
  try {
    await updateDoc(doc(db, 'fund_transactions', id), {
      type: params.type,
      title: params.title.trim().slice(0, 160),
      category: params.category.trim().slice(0, 60) || (params.type === 'income' ? 'অন্যান্য জমা' : 'অন্যান্য খরচ'),
      amount: Math.max(1, Math.min(10000000, Number(params.amount))),
      memberName: params.memberName.trim().slice(0, 120),
      memberId: params.memberId.trim().slice(0, 40),
      method: params.method,
      dateLabel: params.dateLabel.trim().slice(0, 60) || todayBanglaLabel(),
      note: params.note.trim().slice(0, 600),
      sourceRef: (params.sourceRef || '').trim().slice(0, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFundTransactionAdmin(id: string): Promise<void> {
  const path = `fund_transactions/${id}`;
  try {
    await deleteDoc(doc(db, 'fund_transactions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncHadiyaToFundAdmin(params: {
  record: HadiyaRecord;
  memberId: string;
  adminUid: string;
}): Promise<void> {
  const txId = `hdy_fund_${params.record.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  const ref = doc(db, 'fund_transactions', txId);
  const snap = await getDoc(ref);
  const title = `মাসিক হাদিয়া — ${params.record.month}`.slice(0, 160);
  const payload = {
    type: 'income' as const,
    title,
    category: 'মাসিক হাদিয়া',
    amount: Math.max(1, Math.min(10000000, Number(params.record.amount))),
    memberName: params.record.memberName.trim().slice(0, 120),
    memberId: params.memberId.trim().slice(0, 40),
    method: (params.record.method || 'Cash') as FundPaymentMethod,
    dateLabel: todayBanglaLabel(),
    note: 'হাদিয়া পেমেন্ট নিশ্চিতকরণ থেকে স্বয়ংক্রিয়ভাবে ফান্ডে যুক্ত।',
    sourceRef: params.record.id.slice(0, 128),
  };
  if (snap.exists()) {
    await updateFundTransactionAdmin(txId, payload);
  } else {
    await createFundTransactionAdmin({
      ...payload,
      authorId: params.adminUid,
      customId: txId,
    });
  }
}

export async function fetchPendingApplicationsAdmin(): Promise<MemberApplication[]> {
  const path = 'member_applications';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => d.data() as MemberApplication);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, path), limit(120)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function checkIsAdminMarker(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchAdminMarkers(): Promise<AdminMarker[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, path), limit(60)));
    return snap.docs.map((d) => d.data() as AdminMarker);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function grantAdminRole(target: UserProfile): Promise<void> {
  const path = `admins/${target.uid}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'admins', target.uid), {
      uid: target.uid,
      email: target.email,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', target.uid), {
      role: 'admin',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function revokeAdminRole(targetUid: string): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'admins', targetUid));
    batch.update(doc(db, 'users', targetUid), {
      role: 'member',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function reviewApplicationAdmin(params: {
  app: MemberApplication;
  decision: 'approved' | 'rejected';
  memberId: string;
  designation: string;
  reviewNote: string;
}): Promise<void> {
  const path = `member_applications/${params.app.uid}`;
  try {
    const batch = writeBatch(db);
    const cleanMemberId = params.memberId.trim().replace(/[^a-zA-Z0-9_-]/g, '') || `AEYS-${Date.now().toString().slice(-4)}`;

    batch.update(doc(db, 'member_applications', params.app.uid), {
      status: params.decision,
      memberId: params.decision === 'approved' ? cleanMemberId : '',
      reviewNote: params.reviewNote.trim(),
      updatedAt: serverTimestamp(),
    });

    const userRef = doc(db, 'users', params.app.uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      batch.update(userRef, {
        status: params.decision,
        memberId: params.decision === 'approved' ? cleanMemberId : '',
        updatedAt: serverTimestamp(),
      });
    }

    if (params.decision === 'approved') {
      batch.set(doc(db, 'public_members', cleanMemberId), {
        memberId: cleanMemberId,
        uid: params.app.uid,
        displayName: params.app.fullName.trim(),
        designation: params.designation.trim() || 'সাধারণ সদস্য',
        bloodGroup: params.app.bloodGroup,
        area: extractArea(params.app.address),
        isBloodDonor: true,
        joinedLabel: todayBanglaLabel(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'blood_donors', params.app.uid), {
        uid: params.app.uid,
        displayName: params.app.fullName.trim(),
        bloodGroup: params.app.bloodGroup,
        phone: params.app.phone.trim(),
        area: extractArea(params.app.address),
        lastDonationDate: '',
        available: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedStarterOrgContent(adminUid: string): Promise<void> {
  try {
    const existingNotices = await getDocs(query(collection(db, 'notices'), limit(1)));
    if (existingNotices.empty) {
      await createNotice({
        title: 'মাসিক সাধারণ সভা ও আলোচনা',
        body: 'আগামী শুক্রবার বাদ এশা পুরাইকাটি–গোপালপুর কেন্দ্রীয় মসজিদ প্রাঙ্গণে সংগঠনের মাসিক সাধারণ সভা অনুষ্ঠিত হবে। সকল সদস্যকে যথাসময়ে উপস্থিত থাকার অনুরোধ করা হলো।',
        category: 'সভা',
        isPinned: true,
        authorId: adminUid,
      });
      await createNotice({
        title: 'স্বেচ্ছায় রক্তদান ও ফ্রি ব্লাড গ্রুপিং কর্মসূচি',
        body: 'জরুরি প্রয়োজনে এলাকার মানুষের পাশে দাঁড়াতে আমাদের রক্তদাতা তালিকায় আপনার নাম ও রক্তের গ্রুপ যুক্ত করুন।',
        category: 'রক্তদান',
        isPinned: false,
        authorId: adminUid,
      });
    }

    const existingEvents = await getDocs(query(collection(db, 'events'), limit(1)));
    if (existingEvents.empty) {
      await createEvent({
        title: 'বৃক্ষরোপণ ও পরিবেশ পরিচ্ছন্নতা অভিযান',
        description: 'পুরাইকাটি ও গোপালপুর এলাকার মসজিদ, মাদরাসা ও রাস্তার পাশে ফলজ ও বনজ বৃক্ষরোপণ এবং পরিচ্ছন্নতা কার্যক্রম।',
        dateLabel: '১৫ জানুয়ারি ২০২৬',
        timeLabel: 'সকাল ৯:০০টা',
        location: 'পুরাইকাটি–গোপালপুর বাজার প্রাঙ্গণ',
        category: 'সমাজসেবা',
        authorId: adminUid,
      });
      await createEvent({
        title: 'শীতবস্ত্র বিতরণ ও দুস্থ সহায়তা',
        description: 'এলাকার অসহায় ও শীতার্ত পরিবারের মাঝে কম্বল ও প্রয়োজনীয় খাদ্যসামগ্রী বিতরণ।',
        dateLabel: '২২ জানুয়ারি ২০২৬',
        timeLabel: 'বিকাল ৩:৩০টা',
        location: 'সংগঠনের অস্থায়ী কার্যালয়',
        category: 'ত্রাণ',
        authorId: adminUid,
      });
    }

    const existingGallery = await getDocs(query(collection(db, 'gallery'), limit(1)));
    if (existingGallery.empty) {
      await createGalleryItem({
        title: 'প্রতিষ্ঠাকালীন মতবিনিময় সভা',
        caption: 'একতা, সেবা ও নৈতিকতার লক্ষ্যে পুরাইকাটি ও গোপালপুরের তরুণদের প্রথম মিলনমেলা।',
        category: 'সংগঠন',
        theme: 'emerald',
        authorId: adminUid,
      });
      await createGalleryItem({
        title: 'মসজিদ প্রাঙ্গণে ইফতার ও দোয়া',
        caption: 'সম্মিলিত ইফতার মাহফিল ও দেশ-জাতির কল্যাণে বিশেষ মোনাজাত।',
        category: 'ধর্মীয়',
        theme: 'gold',
        authorId: adminUid,
      });
      await createGalleryItem({
        title: 'স্বেচ্ছায় রক্তদান কার্যক্রম',
        caption: 'জরুরি রোগীর পাশে সবসময় আল-ইত্তিহাদ রক্তদান ইউনিট।',
        category: 'সেবা',
        theme: 'maroon',
        authorId: adminUid,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed');
  }
}
