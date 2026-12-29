# Security Specification — পুরাইকাটি–গোপালপুর আল-ইত্তিহাদ যুব সংঘ

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied (`allow read, write: if false;`).
2. **Verified Identity**: Every write requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Bootstrapped Admin**: Admin access is granted only if `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` OR `(request.auth.token.email == 'mdsakibulsardar886@gmail.com' && request.auth.token.email_verified == true)`.
4. **No Self-Escalation**: On `/users/{uid}` create/update, non-admin users cannot set or mutate `role`, `status`, `memberId`, `uid`, `email`, or `createdAt`.
5. **PII Isolation**: `/users/{uid}`, `/member_applications/{uid}`, and `/hadiya_records/{recordId}` strictly enforce owner-or-admin reads and resource-scoped list rules. Public member directory (`/public_members`) excludes email, phone, and street address.
6. **Master Gate on Subcollections**: `/events/{eventId}/rsvps/{uid}` requires the parent `/events/{eventId}` document to exist.
7. **Terminal State Lock on Hadiya**: Once a `hadiya_records` document has `status == 'paid'`, non-admin owners can no longer modify it.
8. **Temporal & ID Integrity**: All document IDs are checked with `isValidId()` (`^[a-zA-Z0-9_-]+$`, `size <= 128`). `createdAt` and `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Role Self-Escalation on Profile Create**: `users/{uid}` with `role: "admin", status: "approved"` by non-admin → `PERMISSION_DENIED`.
2. **Shadow Ghost Field on Profile Update**: `users/{uid}` updating `displayName` plus `isVerified: true` → `PERMISSION_DENIED`.
3. **Email Spoof Admin Attempt**: token `email: "mdsakibulsardar886@gmail.com"`, `email_verified: false` attempting admin write to `/notices` → `PERMISSION_DENIED`.
4. **Cross-User PII Read**: authenticated User A issuing `get` on `/users/userB` → `PERMISSION_DENIED`.
5. **Blanket List Scraping of Applications**: non-admin User A running `list` on `/member_applications` → `PERMISSION_DENIED`.
6. **Orphaned RSVP Write**: creating `/events/nonexistent_event/rsvps/{uid}` → `PERMISSION_DENIED`.
7. **Direct Paid Status Shortcutting**: member updating their `/hadiya_records/{id}` from `due` directly to `paid` → `PERMISSION_DENIED`.
8. **Terminal State Tampering**: member modifying `txRef` or `amount` on a `hadiya_records/{id}` that is already `status: "paid"` → `PERMISSION_DENIED`.
9. **Immutable Owner Swap**: updating `member_applications/{uid}` changing `uid` to another user → `PERMISSION_DENIED`.
10. **Forged Client Timestamp**: creating `/notices/{id}` with `createdAt` set to a past client date instead of `request.time` → `PERMISSION_DENIED`.
11. **Oversized Photo Payload Injection**: submitting `photoData` > 32,000 chars in `/member_applications/{uid}` → `PERMISSION_DENIED`.
12. **ID Poisoning Attack**: creating `/notices/bad$$$id...` with invalid characters or length > 128 → `PERMISSION_DENIED`.

## 3. Red Team Verification Checklist
- Every `create` validates `hasAll` + `hasOnly`, `isValid[Entity]()`, `createdAt == request.time`, `updatedAt == request.time`, and identity ownership.
- Every `update` wraps logic in `isValid[Entity](incoming())`, uses `affectedKeys().hasOnly(...)` action branches, preserves immutable keys, and validates `updatedAt == request.time`.
- Every `allow list` validates `resource.data` or is explicitly public non-PII/opted-in catalog data.
- `photoData` bounded strictly to `<= 32000` chars to prevent oversized Firestore documents.
