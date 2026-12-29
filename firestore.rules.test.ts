/**
 * Dirty Dozen security rule verification specification for
 * পুরাইকাটি–গোপালপুর আল-ইত্তিহাদ যুব সংঘ (firestore.rules).
 * Run with @firebase/rules-unit-testing against the Firestore emulator.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Role self-escalation on users create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Shadow ghost field on users update', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified admin email spoof on notices create', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Cross-user PII read on users/{otherUid}', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Non-admin list scraping on member_applications', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Orphaned RSVP create under nonexistent event', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Direct paid status shortcut on hadiya_records', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Tampering with paid hadiya_records (terminal lock)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Immutable uid swap on member_applications update', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Forged client timestamp on notices create', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Oversized photoData payload (>32000 chars)', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'ID poisoning with invalid characters', expected: 'PERMISSION_DENIED' },
] as const;
