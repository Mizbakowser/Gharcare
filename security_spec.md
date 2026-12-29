# GharCare Security Specification

## 1. Data Invariants
1. **Strict User Isolation**: `/users/{userId}` holds email (PII) and immutable `role` (`patient` or `caregiver`). Only the owner can read or create their profile; nobody can change `role` after creation.
2. **Master Gate Access Control**: Every subcollection under `/patients/{patientId}` (`summaries`, `notes`, `contacts`, `caregivers`) grants access ONLY if `request.auth.uid == patientId` OR `/patients/{patientId}/caregivers/{request.auth.uid}` exists.
3. **One-Time Atomic Invite Redemption**: Only a `patient` creates `/invites/{code}` with an 8-character uppercase alphanumeric code expiring within 7 days. A `caregiver` redeems it in a single atomic batch that transitions `status` from `active` to `used`, creates `/patients/{patientId}/caregivers/{caregiverId}`, and creates `/caregiverLinks/{caregiverId}_{patientId}`.
4. **Instant Revocation**: Deleting `/patients/{patientId}/caregivers/{caregiverId}` immediately revokes all access to the patient workspace and subcollections.
5. **Upload Size Boundary**: `fileSizeBytes` on every `DischargeSummaryDoc` is strictly bounded between `0` and `5242880` bytes (5 MB). Compressed image thumbnails are capped at `220000` characters (`<= 220 KB`).
6. **Verified Identity & Server Timestamps**: Writes require `request.auth.token.email_verified == true` and enforce `createdAt == request.time` / `updatedAt == request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Expected: `PERMISSION_DENIED`)
1. Unauthenticated read of `/users/patientA`.
2. User B reading User A's private `/users/patientA` email.
3. Caregiver self-updating `/users/caregiverB` to set `role: "patient"`.
4. Patient creating `/users/patientA` with extra ghost field `isAdmin: true`.
5. Unlinked caregiver reading `/patients/patientA` or `/patients/patientA/summaries/sum1`.
6. Unlinked caregiver listing `/patients/patientA/notes`.
7. Patient trying to list `/invites` belonging to another patient.
8. Caregiver creating `/patients/patientA/caregivers/caregiverB` without an active, matching `/invites/{code}` transitioning atomically to `used`.
9. Redeeming an already-used or revoked invite code.
10. Uploading a `DischargeSummaryDoc` with `fileSizeBytes: 6000000` (over 5 MB limit).
11. Injecting a client-spoofed `createdAt` timestamp or `authorId` belonging to another user on `/patients/patientA/notes/note1`.
12. Passing a `1500`-character junk document ID on `/patients/{id}` or `/invites/{code}`.
