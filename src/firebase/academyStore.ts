import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type {
  ReportOverallRating,
  SessionReportData,
} from '../components/reports/reportStore';
import type {
  StudentBookCheckpoint,
  StudentLevel,
  StudentReadingCheckpoint,
  StudentTajweedCheckpoint,
} from '../components/students/studentStore';
import type {
  ScheduleDayId,
  ScheduleSessionStatus,
  ScheduleSubjectKind,
} from '../components/schedule/scheduleStore';
import { db, handleFirestoreError, OperationType } from './config';

export const PRIMARY_ADMIN_EMAIL = 'alaaebeed123@gmail.com';

export type AcademyRole = 'admin' | 'teacher' | 'student' | 'unassigned';

export const ACADEMY_ROLE_LABELS: Record<AcademyRole, string> = {
  admin: 'الإدارة',
  teacher: 'معلم',
  student: 'طالب',
  unassigned: 'بانتظار التفعيل',
};

export interface AcademyTeacherRecord {
  email: string;
  name: string;
  specialty: string;
  notes: string;
  status: 'active' | 'disabled';
  uid?: string;
  photoURL?: string;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface AcademyStudentRecord {
  id: string;
  name: string;
  studentEmail: string;
  teacherEmail: string;
  teacherName: string;
  teacherUid: string;
  level: StudentLevel;
  goal: string;
  notes: string;
  status: 'active' | 'archived';
  mushafSurahId?: number;
  mushafSurahName?: string;
  mushafAyahNum?: number;
  mushafPage?: number;
  tajweed?: StudentTajweedCheckpoint;
  reading?: StudentReadingCheckpoint;
  book?: StudentBookCheckpoint;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface AcademyReportMistakeMeta {
  id: string;
  surahId: number;
  surahName: string;
  ayahNum: number;
  endAyahNum?: number;
  isFullSurah?: boolean;
  pageNum: number;
  ayahText: string;
  category: 'memorization' | 'recitation' | 'tajweed';
  note: string;
  capturedAt: number;
}

export interface AcademyReportRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  teacherEmail: string;
  teacherName: string;
  academyTitle: string;
  sessionDate: string;
  surahSummary: string;
  overallRating: ReportOverallRating;
  newHifzToday: string;
  reviewToday: string;
  tajweedLesson: string;
  readingLesson: string;
  nextHifz: string;
  nextReview: string;
  teacherNote: string;
  mistakesMeta: AcademyReportMistakeMeta[];
  createdAt: number;
  updatedAt: number;
}

export interface AcademyScheduleRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  teacherEmail: string;
  teacherName: string;
  day: ScheduleDayId;
  startTime: string;
  durationMin: number;
  subjectKind: ScheduleSubjectKind;
  customSubject?: string;
  note: string;
  status: ScheduleSessionStatus;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface ResolvedAcademyIdentity {
  role: AcademyRole;
  isDisabledTeacher?: boolean;
  isArchivedStudent?: boolean;
  teacherProfile: AcademyTeacherRecord | null;
  studentProfile: AcademyStudentRecord | null;
}

const EMAIL_REGEX = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
const VALID_RATINGS = new Set<ReportOverallRating>([
  'excellent',
  'very_good',
  'good',
  'needs_focus',
]);

export function normalizeEmail(raw: string | null | undefined): string {
  return (raw || '').trim().toLowerCase().slice(0, 180);
}

export function isValidEmailAddress(raw: string): boolean {
  const email = normalizeEmail(raw);
  return email.length >= 5 && email.length <= 180 && EMAIL_REGEX.test(email);
}

function clampStr(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function toMs(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

function createSafeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v));
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function parseTeacherDoc(data: Record<string, unknown>, id: string): AcademyTeacherRecord {
  return {
    email: normalizeEmail((data.email as string) || id),
    name: clampStr(data.name, 120) || id.split('@')[0],
    specialty: clampStr(data.specialty, 160),
    notes: clampStr(data.notes, 1000),
    status: data.status === 'disabled' ? 'disabled' : 'active',
    uid: typeof data.uid === 'string' && data.uid ? data.uid : undefined,
    photoURL: typeof data.photoURL === 'string' && data.photoURL ? data.photoURL : undefined,
    createdBy: clampStr(data.createdBy, 180),
    createdAt: toMs(data.createdAt),
    updatedAt: toMs(data.updatedAt),
  };
}

function parseStudentDoc(data: Record<string, unknown>, id: string): AcademyStudentRecord {
  return {
    id,
    name: clampStr(data.name, 120) || 'طالب',
    studentEmail: normalizeEmail(data.studentEmail as string),
    teacherEmail: normalizeEmail(data.teacherEmail as string),
    teacherName: clampStr(data.teacherName, 120),
    teacherUid: clampStr(data.teacherUid, 128),
    level: data.level === 'foundation' ? 'foundation' : 'memorization',
    goal: clampStr(data.goal, 500),
    notes: clampStr(data.notes, 2000),
    status: data.status === 'archived' ? 'archived' : 'active',
    mushafSurahId:
      typeof data.mushafSurahId === 'number' && data.mushafSurahId >= 1 && data.mushafSurahId <= 114
        ? Math.round(data.mushafSurahId)
        : undefined,
    mushafSurahName: typeof data.mushafSurahName === 'string' ? data.mushafSurahName : undefined,
    mushafAyahNum:
      typeof data.mushafAyahNum === 'number' && data.mushafAyahNum >= 1
        ? Math.round(data.mushafAyahNum)
        : undefined,
    mushafPage:
      typeof data.mushafPage === 'number' && data.mushafPage >= 1 && data.mushafPage <= 604
        ? Math.round(data.mushafPage)
        : undefined,
    tajweed: isPlainObject(data.tajweed)
      ? (data.tajweed as unknown as StudentTajweedCheckpoint)
      : undefined,
    reading: isPlainObject(data.reading)
      ? (data.reading as unknown as StudentReadingCheckpoint)
      : undefined,
    book: isPlainObject(data.book)
      ? (data.book as unknown as StudentBookCheckpoint)
      : undefined,
    createdBy: clampStr(data.createdBy, 180),
    createdAt: toMs(data.createdAt),
    updatedAt: toMs(data.updatedAt),
  };
}

function parseAcademyReportDoc(data: Record<string, unknown>, id: string): AcademyReportRecord {
  const rawMistakes = Array.isArray(data.mistakesMeta) ? data.mistakesMeta : [];
  const mistakesMeta: AcademyReportMistakeMeta[] = rawMistakes
    .filter((item): item is Record<string, unknown> => isPlainObject(item))
    .map((m) => ({
      id: clampStr(m.id, 128) || createSafeId('mis'),
      surahId: Number(m.surahId) || 1,
      surahName: clampStr(m.surahName, 80),
      ayahNum: Number(m.ayahNum) || 1,
      ...(typeof m.endAyahNum === 'number' && m.endAyahNum > (Number(m.ayahNum) || 1)
        ? { endAyahNum: Math.round(m.endAyahNum) }
        : {}),
      ...(m.isFullSurah === true ? { isFullSurah: true } : {}),
      pageNum: Number(m.pageNum) || 1,
      ayahText: clampStr(m.ayahText, 1200),
      category:
        m.category === 'memorization' || m.category === 'tajweed' ? m.category : 'recitation',
      note: clampStr(m.note, 600),
      capturedAt: Number(m.capturedAt) || Date.now(),
    }));

  return {
    id,
    studentId: clampStr(data.studentId, 128),
    studentName: clampStr(data.studentName, 120),
    studentEmail: normalizeEmail(data.studentEmail as string),
    teacherEmail: normalizeEmail(data.teacherEmail as string),
    teacherName: clampStr(data.teacherName, 120),
    academyTitle: clampStr(data.academyTitle, 160),
    sessionDate: clampStr(data.sessionDate, 20),
    surahSummary: clampStr(data.surahSummary, 400),
    overallRating: VALID_RATINGS.has(data.overallRating as ReportOverallRating)
      ? (data.overallRating as ReportOverallRating)
      : 'excellent',
    newHifzToday: clampStr(data.newHifzToday, 1500),
    reviewToday: clampStr(data.reviewToday, 1500),
    tajweedLesson: clampStr(data.tajweedLesson, 600),
    readingLesson: clampStr(data.readingLesson, 600),
    nextHifz: clampStr(data.nextHifz, 1500),
    nextReview: clampStr(data.nextReview, 1500),
    teacherNote: clampStr(data.teacherNote, 3000),
    mistakesMeta,
    createdAt: toMs(data.createdAt),
    updatedAt: toMs(data.updatedAt),
  };
}

/**
 * Resolves the signed-in Google user's authoritative role from Firestore.
 */
export async function resolveUserAcademyIdentity(user: User): Promise<ResolvedAcademyIdentity> {
  const email = normalizeEmail(user.email);
  if (!email) {
    return { role: 'unassigned', teacherProfile: null, studentProfile: null };
  }

  // 1. Check primary bootstrapped admin
  if (email === PRIMARY_ADMIN_EMAIL && user.emailVerified) {
    return { role: 'admin', teacherProfile: null, studentProfile: null };
  }

  // 2. Check explicit /admins/{uid}
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    if (adminSnap.exists()) {
      return { role: 'admin', teacherProfile: null, studentProfile: null };
    }
  } catch {
    // Non-admin or missing doc; continue checking teacher/student
  }

  // 3. Check /academyTeachers/{email}
  if (isValidEmailAddress(email)) {
    try {
      const teacherRef = doc(db, 'academyTeachers', email);
      const teacherSnap = await getDoc(teacherRef);
      if (teacherSnap.exists()) {
        const teacherProfile = parseTeacherDoc(teacherSnap.data(), teacherSnap.id);
        if (teacherProfile.status === 'active') {
          // Lazily link Firebase UID & photo on first sign-in (best-effort)
          const nextPhoto = (user.photoURL || '').slice(0, 500);
          if (teacherProfile.uid !== user.uid || (nextPhoto && teacherProfile.photoURL !== nextPhoto)) {
            void updateDoc(teacherRef, {
              uid: user.uid,
              photoURL: nextPhoto,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
          return {
            role: 'teacher',
            teacherProfile: { ...teacherProfile, uid: user.uid, photoURL: nextPhoto || teacherProfile.photoURL },
            studentProfile: null,
          };
        }
        return {
          role: 'unassigned',
          isDisabledTeacher: true,
          teacherProfile,
          studentProfile: null,
        };
      }
    } catch {
      // Continue to student check
    }
  }

  // 4. Check /academyStudents where studentEmail == email
  if (isValidEmailAddress(email)) {
    try {
      const studentQ = query(
        collection(db, 'academyStudents'),
        where('studentEmail', '==', email),
        limit(10)
      );
      const studentSnap = await getDocs(studentQ);
      if (!studentSnap.empty) {
        const records = studentSnap.docs.map((d) => parseStudentDoc(d.data(), d.id));
        const activeRecord = records.find((r) => r.status === 'active') || null;
        if (activeRecord) {
          return {
            role: 'student',
            teacherProfile: null,
            studentProfile: activeRecord,
          };
        }
        return {
          role: 'unassigned',
          isArchivedStudent: true,
          teacherProfile: null,
          studentProfile: records[0] || null,
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'academyStudents');
    }
  }

  return { role: 'unassigned', teacherProfile: null, studentProfile: null };
}

export function subscribeAcademyTeachers(
  onData: (teachers: AcademyTeacherRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'academyTeachers';
  const q = query(collection(db, path), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => parseTeacherDoc(d.data(), d.id))
        .sort((a, b) => b.createdAt - a.createdAt);
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Already logged
      }
    }
  );
}

export function subscribeAcademyStudents(
  scope: { role: 'admin' | 'teacher' | 'student'; email: string },
  onData: (students: AcademyStudentRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'academyStudents';
  const normalized = normalizeEmail(scope.email);
  const q =
    scope.role === 'admin'
      ? query(collection(db, path), limit(250))
      : scope.role === 'teacher'
        ? query(collection(db, path), where('teacherEmail', '==', normalized), limit(150))
        : query(collection(db, path), where('studentEmail', '==', normalized), limit(10));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => parseStudentDoc(d.data(), d.id))
        .sort((a, b) => b.updatedAt - a.updatedAt);
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Already logged
      }
    }
  );
}

export function subscribeAcademyReports(
  scope: { role: 'admin' | 'teacher' | 'student'; email: string },
  onData: (reports: AcademyReportRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'academyReports';
  const normalized = normalizeEmail(scope.email);
  const q =
    scope.role === 'admin'
      ? query(collection(db, path), limit(150))
      : scope.role === 'teacher'
        ? query(collection(db, path), where('teacherEmail', '==', normalized), limit(100))
        : query(collection(db, path), where('studentEmail', '==', normalized), limit(50));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => parseAcademyReportDoc(d.data(), d.id))
        .sort((a, b) => b.updatedAt - a.updatedAt);
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Already logged
      }
    }
  );
}

export async function createAcademyTeacher(
  input: {
    email: string;
    name: string;
    specialty?: string;
    notes?: string;
  },
  actorEmail: string
): Promise<void> {
  const email = normalizeEmail(input.email);
  if (!isValidEmailAddress(email)) {
    throw new Error('يرجى إدخال بريد إلكتروني صحيح لحساب Google.');
  }
  const name = clampStr(input.name, 120);
  if (!name) {
    throw new Error('يرجى إدخال اسم المعلم.');
  }

  const path = `academyTeachers/${email}`;
  const ref = doc(db, 'academyTeachers', email);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        name,
        specialty: clampStr(input.specialty || '', 160),
        notes: clampStr(input.notes || '', 1000),
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        email,
        name,
        specialty: clampStr(input.specialty || '', 160),
        notes: clampStr(input.notes || '', 1000),
        status: 'active',
        createdBy: normalizeEmail(actorEmail) || PRIMARY_ADMIN_EMAIL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateAcademyTeacher(
  teacherEmail: string,
  patch: Partial<Pick<AcademyTeacherRecord, 'name' | 'specialty' | 'notes' | 'status'>>
): Promise<void> {
  const email = normalizeEmail(teacherEmail);
  const path = `academyTeachers/${email}`;
  const ref = doc(db, 'academyTeachers', email);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.name !== undefined) payload.name = clampStr(patch.name, 120);
  if (patch.specialty !== undefined) payload.specialty = clampStr(patch.specialty, 160);
  if (patch.notes !== undefined) payload.notes = clampStr(patch.notes, 1000);
  if (patch.status !== undefined) payload.status = patch.status === 'disabled' ? 'disabled' : 'active';

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAcademyTeacher(teacherEmail: string): Promise<void> {
  const email = normalizeEmail(teacherEmail);
  const path = `academyTeachers/${email}`;
  try {
    await deleteDoc(doc(db, 'academyTeachers', email));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createAcademyStudent(
  input: {
    id?: string;
    name: string;
    studentEmail: string;
    teacherEmail?: string;
    teacherName?: string;
    teacherUid?: string;
    level?: StudentLevel;
    goal?: string;
    notes?: string;
  },
  actor: { email: string; uid: string; role: AcademyRole }
): Promise<string> {
  const studentEmail = normalizeEmail(input.studentEmail);
  if (!isValidEmailAddress(studentEmail)) {
    throw new Error('يرجى إدخال بريد إلكتروني صحيح لحساب Google الخاص بالطالب.');
  }
  const name = clampStr(input.name, 120);
  if (!name) {
    throw new Error('يرجى إدخال اسم الطالب.');
  }

  const id = input.id && /^[a-zA-Z0-9_-]{1,128}$/.test(input.id) ? input.id : createSafeId('stu');
  const resolvedTeacherEmail =
    actor.role === 'teacher'
      ? normalizeEmail(actor.email)
      : normalizeEmail(input.teacherEmail || '');
  const resolvedTeacherUid =
    actor.role === 'teacher' ? actor.uid : clampStr(input.teacherUid || '', 128);
  const resolvedTeacherName = clampStr(input.teacherName || '', 120);

  const path = `academyStudents/${id}`;
  const ref = doc(db, 'academyStudents', id);
  try {
    await setDoc(ref, {
      id,
      name,
      studentEmail,
      teacherEmail: resolvedTeacherEmail,
      teacherName: resolvedTeacherName,
      teacherUid: resolvedTeacherUid,
      level: input.level === 'foundation' ? 'foundation' : 'memorization',
      goal: clampStr(input.goal || '', 500),
      notes: clampStr(input.notes || '', 2000),
      status: 'active',
      createdBy: normalizeEmail(actor.email) || actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAcademyStudent(
  studentId: string,
  patch: Partial<
    Pick<
      AcademyStudentRecord,
      | 'name'
      | 'studentEmail'
      | 'teacherEmail'
      | 'teacherName'
      | 'teacherUid'
      | 'level'
      | 'goal'
      | 'notes'
      | 'status'
      | 'mushafSurahId'
      | 'mushafSurahName'
      | 'mushafAyahNum'
      | 'mushafPage'
      | 'tajweed'
      | 'reading'
      | 'book'
    >
  >,
  allowTeacherReassign = false
): Promise<void> {
  const path = `academyStudents/${studentId}`;
  const ref = doc(db, 'academyStudents', studentId);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.name !== undefined) payload.name = clampStr(patch.name, 120);
  if (patch.studentEmail !== undefined) {
    const email = normalizeEmail(patch.studentEmail);
    if (!isValidEmailAddress(email)) {
      throw new Error('البريد الإلكتروني للطالب غير صالح.');
    }
    payload.studentEmail = email;
  }
  if (allowTeacherReassign && patch.teacherEmail !== undefined) {
    payload.teacherEmail = normalizeEmail(patch.teacherEmail);
  }
  if (patch.teacherName !== undefined) payload.teacherName = clampStr(patch.teacherName, 120);
  if (patch.teacherUid !== undefined) payload.teacherUid = clampStr(patch.teacherUid, 128);
  if (patch.level !== undefined) {
    payload.level = patch.level === 'foundation' ? 'foundation' : 'memorization';
  }
  if (patch.goal !== undefined) payload.goal = clampStr(patch.goal, 500);
  if (patch.notes !== undefined) payload.notes = clampStr(patch.notes, 2000);
  if (patch.status !== undefined) {
    payload.status = patch.status === 'archived' ? 'archived' : 'active';
  }
  if (patch.mushafSurahId !== undefined) payload.mushafSurahId = Math.round(patch.mushafSurahId);
  if (patch.mushafSurahName !== undefined) {
    payload.mushafSurahName = clampStr(patch.mushafSurahName, 80);
  }
  if (patch.mushafAyahNum !== undefined) payload.mushafAyahNum = Math.round(patch.mushafAyahNum);
  if (patch.mushafPage !== undefined) payload.mushafPage = Math.round(patch.mushafPage);
  if (patch.tajweed !== undefined) payload.tajweed = stripUndefinedDeep(patch.tajweed);
  if (patch.reading !== undefined) payload.reading = stripUndefinedDeep(patch.reading);
  if (patch.book !== undefined) payload.book = stripUndefinedDeep(patch.book);

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAcademyStudent(studentId: string): Promise<void> {
  const path = `academyStudents/${studentId}`;
  try {
    await deleteDoc(doc(db, 'academyStudents', studentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function publishAcademyReportForStudent(
  report: SessionReportData,
  student: AcademyStudentRecord,
  teacherEmail: string
): Promise<void> {
  const safeId = (report.id || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || createSafeId('rep');
  const path = `academyReports/${safeId}`;
  const ref = doc(db, 'academyReports', safeId);

  const mistakesMeta = (report.mistakes || []).slice(0, 30).map((m) => ({
    id: (m.id || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || createSafeId('mis'),
    surahId: Number(m.surahId) || 1,
    surahName: clampStr(m.surahName, 80),
    ayahNum: Number(m.ayahNum) || 1,
    ...(typeof m.endAyahNum === 'number' && m.endAyahNum > (Number(m.ayahNum) || 1)
      ? { endAyahNum: Math.round(m.endAyahNum) }
      : {}),
    ...(m.isFullSurah ? { isFullSurah: true } : {}),
    pageNum: Number(m.pageNum) || 1,
    ayahText: clampStr(m.ayahText, 1200),
    category: m.category === 'memorization' || m.category === 'tajweed' ? m.category : 'recitation',
    note: clampStr(m.note, 600),
    capturedAt: Number(m.capturedAt) || Date.now(),
  }));

  const rawDate = clampStr(report.sessionDate, 20);
  const safeDate = rawDate.length >= 8 ? rawDate : new Date().toISOString().slice(0, 10);

  const base = {
    studentName: clampStr(student.name, 120),
    studentEmail: normalizeEmail(student.studentEmail),
    teacherEmail: normalizeEmail(teacherEmail),
    teacherName: clampStr(report.teacherName || student.teacherName, 120),
    academyTitle: clampStr(report.academyTitle, 160),
    sessionDate: safeDate,
    surahSummary: clampStr(report.surahSummary, 400),
    overallRating: VALID_RATINGS.has(report.overallRating) ? report.overallRating : 'excellent',
    newHifzToday: clampStr(report.newHifzToday, 1500),
    reviewToday: clampStr(report.reviewToday, 1500),
    tajweedLesson: clampStr(report.tajweedLesson, 600),
    readingLesson: clampStr(report.readingLesson, 600),
    nextHifz: clampStr(report.nextHifz, 1500),
    nextReview: clampStr(report.nextReview, 1500),
    teacherNote: clampStr(report.teacherNote, 3000),
    mistakesMeta,
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        id: safeId,
        studentId: student.id,
        ...base,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, base);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

const VALID_SCHEDULE_DAYS = new Set<ScheduleDayId>([
  'saturday',
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
]);
const VALID_SCHEDULE_SUBJECTS = new Set<ScheduleSubjectKind>([
  'mushaf',
  'reading',
  'tajweed',
  'books',
  'whiteboard',
  'custom',
]);
const VALID_SCHEDULE_STATUSES = new Set<ScheduleSessionStatus>([
  'scheduled',
  'done',
  'postponed',
  'absent',
]);

function parseScheduleDoc(data: Record<string, unknown>, id: string): AcademyScheduleRecord {
  return {
    id,
    studentId: clampStr(data.studentId, 128),
    studentName: clampStr(data.studentName, 120) || 'طالب',
    studentEmail: normalizeEmail(data.studentEmail as string),
    teacherEmail: normalizeEmail(data.teacherEmail as string),
    teacherName: clampStr(data.teacherName, 120),
    day: VALID_SCHEDULE_DAYS.has(data.day as ScheduleDayId)
      ? (data.day as ScheduleDayId)
      : 'saturday',
    startTime: clampStr(data.startTime, 8) || '17:00',
    durationMin: Math.max(5, Math.min(480, Number(data.durationMin) || 30)),
    subjectKind: VALID_SCHEDULE_SUBJECTS.has(data.subjectKind as ScheduleSubjectKind)
      ? (data.subjectKind as ScheduleSubjectKind)
      : 'mushaf',
    customSubject: typeof data.customSubject === 'string' && data.customSubject ? data.customSubject : undefined,
    note: clampStr(data.note, 800),
    status: VALID_SCHEDULE_STATUSES.has(data.status as ScheduleSessionStatus)
      ? (data.status as ScheduleSessionStatus)
      : 'scheduled',
    createdBy: clampStr(data.createdBy, 180),
    createdAt: toMs(data.createdAt),
    updatedAt: toMs(data.updatedAt),
  };
}

export function subscribeAcademySchedules(
  scope: { role: 'admin' | 'teacher' | 'student'; email: string },
  onData: (sessions: AcademyScheduleRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'academySchedules';
  const normalized = normalizeEmail(scope.email);
  const q =
    scope.role === 'admin'
      ? query(collection(db, path), limit(250))
      : scope.role === 'teacher'
        ? query(collection(db, path), where('teacherEmail', '==', normalized), limit(150))
        : query(collection(db, path), where('studentEmail', '==', normalized), limit(50));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => parseScheduleDoc(d.data(), d.id))
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Already logged
      }
    }
  );
}

export async function createAcademySchedule(
  input: {
    studentId: string;
    studentName: string;
    studentEmail: string;
    teacherEmail: string;
    teacherName: string;
    day: ScheduleDayId;
    startTime: string;
    durationMin: number;
    subjectKind: ScheduleSubjectKind;
    customSubject?: string;
    note?: string;
  },
  actorEmail: string
): Promise<string> {
  const studentEmail = normalizeEmail(input.studentEmail);
  const teacherEmail = normalizeEmail(input.teacherEmail);
  if (!isValidEmailAddress(studentEmail)) {
    throw new Error('بريد الطالب غير صالح.');
  }
  if (!isValidEmailAddress(teacherEmail)) {
    throw new Error('يرجى تحديد معلم لهذه الحصة.');
  }
  const id = createSafeId('sch');
  const startTime = /^\d{1,2}:\d{2}$/.test(input.startTime) ? input.startTime : '17:00';
  const durationMin = Math.max(5, Math.min(480, Math.round(Number(input.durationMin) || 30)));
  const path = `academySchedules/${id}`;

  const payload: Record<string, unknown> = {
    id,
    studentId: clampStr(input.studentId, 128) || createSafeId('stu'),
    studentName: clampStr(input.studentName, 120) || 'طالب',
    studentEmail,
    teacherEmail,
    teacherName: clampStr(input.teacherName, 120),
    day: VALID_SCHEDULE_DAYS.has(input.day) ? input.day : 'saturday',
    startTime,
    durationMin,
    subjectKind: VALID_SCHEDULE_SUBJECTS.has(input.subjectKind) ? input.subjectKind : 'mushaf',
    note: clampStr(input.note || '', 800),
    status: 'scheduled',
    createdBy: normalizeEmail(actorEmail) || PRIMARY_ADMIN_EMAIL,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.customSubject && input.customSubject.trim()) {
    payload.customSubject = clampStr(input.customSubject, 120);
  }

  try {
    await setDoc(doc(db, 'academySchedules', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAcademySchedule(
  sessionId: string,
  patch: Partial<
    Pick<
      AcademyScheduleRecord,
      'day' | 'startTime' | 'durationMin' | 'subjectKind' | 'customSubject' | 'note' | 'status'
    >
  >
): Promise<void> {
  const path = `academySchedules/${sessionId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.day && VALID_SCHEDULE_DAYS.has(patch.day)) payload.day = patch.day;
  if (patch.startTime && /^\d{1,2}:\d{2}$/.test(patch.startTime)) payload.startTime = patch.startTime;
  if (patch.durationMin !== undefined) {
    payload.durationMin = Math.max(5, Math.min(480, Math.round(Number(patch.durationMin) || 30)));
  }
  if (patch.subjectKind && VALID_SCHEDULE_SUBJECTS.has(patch.subjectKind)) {
    payload.subjectKind = patch.subjectKind;
  }
  if (patch.customSubject !== undefined) {
    payload.customSubject = clampStr(patch.customSubject, 120);
  }
  if (patch.note !== undefined) payload.note = clampStr(patch.note, 800);
  if (patch.status && VALID_SCHEDULE_STATUSES.has(patch.status)) payload.status = patch.status;

  try {
    await updateDoc(doc(db, 'academySchedules', sessionId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAcademySchedule(sessionId: string): Promise<void> {
  const path = `academySchedules/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'academySchedules', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
