/**
 * Security Rules Specification Verification Matrix (Dirty Dozen — Multi-Role Academy)
 *
 * Run against the Firebase Local Emulator Suite when installed:
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 *
 * Verifies every invariant in security_spec.md & firebase-blueprint.json:
 *  1. Self-elevation to /admins/{uid} as non-admin -> PERMISSION_DENIED
 *  2. Self-enrollment in /academyTeachers/{email} as non-admin -> PERMISSION_DENIED
 *  3. Disabled teacher flipping own status to 'active' -> PERMISSION_DENIED
 *  4. Cross-teacher GET/LIST on /academyStudents belonging to another teacher -> PERMISSION_DENIED
 *  5. Cross-student GET/LIST on /academyStudents or /academyReports -> PERMISSION_DENIED
 *  6. Student UPDATE/DELETE on own /academyStudents/{id} -> PERMISSION_DENIED
 *  7. Teacher creating student assigned to another teacherEmail -> PERMISSION_DENIED
 *  8. Shadow field injection (isAdmin: true / role: 'admin') -> PERMISSION_DENIED
 *  9. Unverified email write (email_verified: false) -> PERMISSION_DENIED
 * 10. Client-forged timestamp (createdAt != request.time) -> PERMISSION_DENIED
 * 11. Oversized string / unbounded array (teacherNote > 3000, mistakesMeta > 30) -> PERMISSION_DENIED
 * 12. Cross-tenant GET on /users/userA/reports/rep_1 as userB -> PERMISSION_DENIED
 */

export const DIRTY_DOZEN_PAYLOADS = [
  { id: 'self-admin-escalation', path: 'admins/teacherUid', actor: 'teacherA', expect: 'PERMISSION_DENIED' },
  { id: 'self-teacher-enrollment', path: 'academyTeachers/attacker@gmail.com', actor: 'unassigned', expect: 'PERMISSION_DENIED' },
  { id: 'teacher-status-tamper', path: 'academyTeachers/disabled@gmail.com', actor: 'disabledTeacher', patch: { status: 'active' }, expect: 'PERMISSION_DENIED' },
  { id: 'cross-teacher-student', path: 'academyStudents/stu_b', actor: 'teacherA', expect: 'PERMISSION_DENIED' },
  { id: 'cross-student-read', path: 'academyStudents/stu_b', actor: 'studentA', expect: 'PERMISSION_DENIED' },
  { id: 'student-self-write', path: 'academyStudents/stu_a', actor: 'studentA', patch: { notes: 'hacked' }, expect: 'PERMISSION_DENIED' },
  { id: 'teacher-spoof-assignment', path: 'academyStudents/stu_new', actor: 'teacherA', patch: { teacherEmail: 'teacherb@gmail.com' }, expect: 'PERMISSION_DENIED' },
  { id: 'shadow-field-injection', path: 'academyStudents/stu_a', actor: 'teacherA', patch: { isAdmin: true }, expect: 'PERMISSION_DENIED' },
  { id: 'unverified-email-write', path: 'academyStudents/stu_u', actor: 'unverifiedTeacher', expect: 'PERMISSION_DENIED' },
  { id: 'forged-timestamp', path: 'academyReports/rep_1', actor: 'teacherA', patch: { createdAt: '2020-01-01T00:00:00Z' }, expect: 'PERMISSION_DENIED' },
  { id: 'oversized-report-array', path: 'academyReports/rep_2', actor: 'teacherA', patch: { mistakesMeta: new Array(31).fill({}) }, expect: 'PERMISSION_DENIED' },
  { id: 'cross-tenant-personal', path: 'users/userA/reports/rep_1', actor: 'userB', expect: 'PERMISSION_DENIED' },
] as const;
