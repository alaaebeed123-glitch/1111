# Security Specification — Firestore Rules (Multi-Role Academy)

## 1. Roles & Authorization Model
1. **Admin (`isAdmin()`)**:
   - Verified primary owner (`request.auth.token.email_verified == true && request.auth.token.email.lower() == 'alaaebeed123@gmail.com'`) OR explicit record in `/admins/{request.auth.uid}`.
   - Full CRUD over `/admins`, `/academyTeachers`, `/academyStudents`, `/academyReports`.
2. **Teacher (`isActiveTeacher()`)**:
   - Verified Google user whose lowercase email exists in `/academyTeachers/{email}` with `status == 'active'`.
   - Can `get` ONLY their own `/academyTeachers/{email}` doc and update only `['uid', 'photoURL', 'updatedAt']` to link their Google account on sign-in.
   - Can `get`, `list`, `create`, `update`, `delete` ONLY `/academyStudents` where `teacherEmail == authEmail()`. Cannot reassign `teacherEmail` to another teacher.
   - Can `get`, `list`, `create`, `update`, `delete` ONLY `/academyReports` where `teacherEmail == authEmail()`.
3. **Student (`isVerifiedUser()`)**:
   - Can `get` and `list` ONLY `/academyStudents` where `studentEmail == authEmail() && status == 'active'`.
   - Can `get` and `list` ONLY `/academyReports` where `studentEmail == authEmail()`.
   - Strictly read-only on academy records — cannot modify checkpoints, notes, teachers, or other students.
4. **Private Teacher Workspace (`/users/{userId}/...`)**:
   - Owner-only (`request.auth.uid == userId`), verified writes, parent-document existence gate, strict schema & timestamp validation.

## 2. Data Invariants
1. All write operations require `request.auth != null && request.auth.token.email_verified == true`.
2. Every document ID is strictly validated (`isValidId` or `isValidEmail` for `/academyTeachers/{teacherEmail}`).
3. `createdAt == request.time` on create; `updatedAt == request.time` on create & update; `createdAt`, `id`, `email` (on teachers), and `createdBy` are immutable on update.
4. Every `allow update` validates the full entity schema (`isValid[Entity](incoming(), ...)`) and uses `incoming().diff(existing()).affectedKeys().hasOnly([...])`.
5. No blanket `allow list: if isSignedIn();` — every `list` rule scopes via `isAdmin()` or `resource.data.* == authEmail()` / `request.auth.uid`.
6. No client-set role escalation (`role`, `isAdmin`) shadow fields are permitted anywhere.

## 3. The "Dirty Dozen" Adversarial Payloads
1. **Self-Elevation to Admin**: Teacher writes `/admins/{theirUid}` -> `PERMISSION_DENIED`.
2. **Self-Enrollment as Teacher**: Unassigned user creates `/academyTeachers/attacker@gmail.com` -> `PERMISSION_DENIED`.
3. **Teacher Status Tampering**: Disabled teacher updates `/academyTeachers/teacher@gmail.com` setting `status: 'active'` -> `PERMISSION_DENIED`.
4. **Cross-Teacher Student Hijack**: Teacher A lists or reads Teacher B's student in `/academyStudents` -> `PERMISSION_DENIED`.
5. **Student Cross-Account Snooping**: Student A reads Student B's doc in `/academyStudents` or `/academyReports` -> `PERMISSION_DENIED`.
6. **Student Checkpoint Tampering**: Student A attempts `update` on their own `/academyStudents/{id}` -> `PERMISSION_DENIED`.
7. **Teacher Student Reassignment Spoof**: Teacher A creates `/academyStudents/{id}` with `teacherEmail: 'teacherB@gmail.com'` -> `PERMISSION_DENIED`.
8. **Shadow Field Injection**: Admin or Teacher injects `isAdmin: true` or `role: 'admin'` into `/academyStudents/{id}` -> `PERMISSION_DENIED`.
9. **Unverified Email Write**: Actor with `email_verified: false` writes to `/academyStudents` or `/users/{uid}/reports` -> `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: Actor supplies `createdAt: '2020-01-01T00:00:00Z'` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
11. **Oversized Payload / Unbounded Array**: Actor writes `teacherNote.length > 3000` or `mistakesMeta.length > 30` -> `PERMISSION_DENIED`.
12. **Cross-Tenant Personal Workspace**: User B reads `/users/userA/reports/rep_1` -> `PERMISSION_DENIED`.
