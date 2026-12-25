import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  getReportSnapshot,
  hasSubstantiveReportContent,
  mergeReportsFromCloud,
  type CapturedAyahMistake,
  type ReportMistakeCategory,
  type ReportOverallRating,
  type SessionReportData,
  type WhiteboardReportAttachment,
} from '../components/reports/reportStore';
import {
  buildDefaultStudentProfile,
  getStudentProfilesSnapshot,
  mergeStudentsFromCloud,
  type StudentLevel,
  type StudentProfileRecord,
} from '../components/students/studentStore';
import {
  getScheduleSessionsSnapshot,
  mergeScheduleFromCloud,
  type ScheduleDayId,
  type ScheduleSession,
  type ScheduleSessionStatus,
  type ScheduleSubjectKind,
} from '../components/schedule/scheduleStore';
import { db, handleFirestoreError, OperationType } from './config';

// Blueprint-synchronized maximum lengths
const MAX_ID_LEN = 128;
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const VALID_LEVELS = new Set<StudentLevel>(['foundation', 'memorization']);
const VALID_RATINGS = new Set<ReportOverallRating>([
  'excellent',
  'very_good',
  'good',
  'needs_focus',
]);
const VALID_DAYS = new Set<ScheduleDayId>([
  'saturday',
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
]);
const VALID_SUBJECTS = new Set<ScheduleSubjectKind>([
  'mushaf',
  'reading',
  'tajweed',
  'books',
  'whiteboard',
  'custom',
]);
const VALID_STATUSES = new Set<ScheduleSessionStatus>([
  'scheduled',
  'done',
  'postponed',
  'absent',
]);
const VALID_CATEGORIES = new Set<ReportMistakeCategory>([
  'memorization',
  'recitation',
  'tajweed',
]);

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, MAX_ID_LEN);
  if (cleaned.length > 0 && ID_PATTERN.test(cleaned)) return cleaned;
  return `${fallbackPrefix}_${Date.now().toString(36)}`;
}

function clampStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.slice(0, maxLen);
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

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function toTimestampMs(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

export async function ensureUserProfileDoc(user: User): Promise<void> {
  const uid = sanitizeId(user.uid, 'usr');
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const displayName = clampStr(user.displayName || user.email?.split('@')[0] || 'معلم', 120);
  const email = clampStr(user.email || '', 180);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data();
      if (data.displayName !== displayName || data.email !== email) {
        await updateDoc(ref, {
          displayName,
          email,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function buildReportPayload(
  report: SessionReportData,
  uid: string,
  includeCreatedAt: boolean
) {
  const safeId = sanitizeId(report.id, 'rep');
  const rating: ReportOverallRating = VALID_RATINGS.has(report.overallRating)
    ? report.overallRating
    : 'excellent';

  // Strip base64 imageDataUrl fields so Firestore documents stay compact (< 1MB)
  const mistakesMeta = (report.mistakes || []).slice(0, 30).map((m) => ({
    id: sanitizeId(m.id, 'mis'),
    surahId: Number(m.surahId) || 1,
    surahName: clampStr(m.surahName, 80),
    ayahNum: Number(m.ayahNum) || 1,
    ...(typeof m.endAyahNum === 'number' && m.endAyahNum > (Number(m.ayahNum) || 1)
      ? { endAyahNum: Math.round(m.endAyahNum) }
      : {}),
    ...(m.isFullSurah ? { isFullSurah: true } : {}),
    pageNum: Number(m.pageNum) || 1,
    ...(typeof m.endPageNum === 'number' && m.endPageNum >= 1
      ? { endPageNum: Math.round(m.endPageNum) }
      : {}),
    ...(typeof m.totalSpanPages === 'number' && m.totalSpanPages >= 1
      ? { totalSpanPages: Math.round(m.totalSpanPages) }
      : {}),
    ...(m.visualPagesTruncated ? { visualPagesTruncated: true } : {}),
    ayahText: clampStr(m.ayahText, 1200),
    contextMode: m.contextMode || 'before_and_after',
    category: VALID_CATEGORIES.has(m.category) ? m.category : 'recitation',
    note: clampStr(m.note, 600),
    imageAspectRatio: Number(m.imageAspectRatio) || 1.6,
    capturedAt: Number(m.capturedAt) || Date.now(),
  }));

  const whiteboardMeta = (report.whiteboardAttachments || []).slice(0, 10).map((b) => ({
    id: sanitizeId(b.id, 'wb'),
    title: clampStr(b.title, 160),
    note: clampStr(b.note, 600),
    imageAspectRatio: Number(b.imageAspectRatio) || 1.5,
    capturedAt: Number(b.capturedAt) || Date.now(),
  }));

  const rawDate = clampStr(report.sessionDate, 20).trim();
  const safeSessionDate = rawDate.length >= 8 ? rawDate : new Date().toISOString().slice(0, 10);

  const base = {
    studentName: clampStr(report.studentName, 120),
    teacherName: clampStr(report.teacherName, 120),
    academyTitle: clampStr(report.academyTitle, 160),
    sessionDate: safeSessionDate,
    surahSummary: clampStr(report.surahSummary, 400),
    overallRating: rating,
    newHifzToday: clampStr(report.newHifzToday, 1500),
    reviewToday: clampStr(report.reviewToday, 1500),
    tajweedLesson: clampStr(report.tajweedLesson, 600),
    islamicLesson: clampStr(report.islamicLesson, 600),
    readingLesson: clampStr(report.readingLesson, 600),
    nextHifz: clampStr(report.nextHifz, 1500),
    nextReview: clampStr(report.nextReview, 1500),
    teacherNote: clampStr(report.teacherNote, 3000),
    surahEntries: isPlainObject(report.surahEntries) ? stripUndefinedDeep(report.surahEntries) : {},
    skillRatings: isPlainObject(report.skillRatings) ? stripUndefinedDeep(report.skillRatings) : {},
    mistakesMeta,
    whiteboardMeta,
    clientUpdatedAt: Number(report.updatedAt) || Date.now(),
    updatedAt: serverTimestamp(),
  };

  if (includeCreatedAt) {
    return {
      id: safeId,
      ownerId: uid,
      ...base,
      createdAt: serverTimestamp(),
    };
  }
  return base;
}

function parseReportDoc(raw: Record<string, unknown>, id: string): SessionReportData {
  const rawMistakes = Array.isArray(raw.mistakesMeta) ? raw.mistakesMeta : [];
  const mistakes: CapturedAyahMistake[] = rawMistakes
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((m) => {
      const ayahNum = Number(m.ayahNum) || 1;
      const rawEnd = Number(m.endAyahNum);
      const endAyahNum = Number.isFinite(rawEnd) && rawEnd > ayahNum ? Math.round(rawEnd) : undefined;
      const rawEndPage = Number(m.endPageNum);
      const rawTotalPages = Number(m.totalSpanPages);
      return {
        id: clampStr(m.id, 128) || `mis_${Date.now().toString(36)}`,
        surahId: Number(m.surahId) || 1,
        surahName: clampStr(m.surahName, 80),
        ayahNum,
        endAyahNum,
        isFullSurah: m.isFullSurah === true ? true : undefined,
        pageNum: Number(m.pageNum) || 1,
        endPageNum: Number.isFinite(rawEndPage) && rawEndPage >= 1 ? Math.round(rawEndPage) : undefined,
        totalSpanPages:
          Number.isFinite(rawTotalPages) && rawTotalPages >= 1 ? Math.round(rawTotalPages) : undefined,
        visualPagesTruncated: m.visualPagesTruncated === true ? true : undefined,
        ayahText: clampStr(m.ayahText, 1200),
        contextMode:
          m.contextMode === 'before_only' ||
          m.contextMode === 'after_only' ||
          m.contextMode === 'target_only' ||
          m.contextMode === 'before_and_after'
            ? m.contextMode
            : 'before_and_after',
        imageDataUrl: '',
        imageAspectRatio: Number(m.imageAspectRatio) || 1.6,
        category: VALID_CATEGORIES.has(m.category as ReportMistakeCategory)
          ? (m.category as ReportMistakeCategory)
          : 'recitation',
        note: clampStr(m.note, 600),
        capturedAt: Number(m.capturedAt) || Date.now(),
      };
    });

  const rawBoards = Array.isArray(raw.whiteboardMeta) ? raw.whiteboardMeta : [];
  const whiteboardAttachments: WhiteboardReportAttachment[] = rawBoards
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((b) => ({
      id: clampStr(b.id, 128) || `wb_${Date.now().toString(36)}`,
      title: clampStr(b.title, 160),
      imageDataUrl: '',
      imageAspectRatio: Number(b.imageAspectRatio) || 1.5,
      note: clampStr(b.note, 600),
      capturedAt: Number(b.capturedAt) || Date.now(),
    }));

  return {
    id,
    studentName: clampStr(raw.studentName, 120),
    teacherName: clampStr(raw.teacherName, 120),
    academyTitle: clampStr(raw.academyTitle, 160),
    sessionDate: clampStr(raw.sessionDate, 20) || new Date().toISOString().slice(0, 10),
    surahSummary: clampStr(raw.surahSummary, 400),
    overallRating: VALID_RATINGS.has(raw.overallRating as ReportOverallRating)
      ? (raw.overallRating as ReportOverallRating)
      : 'excellent',
    skillRatings:
      raw.skillRatings && typeof raw.skillRatings === 'object'
        ? (raw.skillRatings as SessionReportData['skillRatings'])
        : {},
    newHifzToday: clampStr(raw.newHifzToday, 1500),
    reviewToday: clampStr(raw.reviewToday, 1500),
    tajweedLesson: clampStr(raw.tajweedLesson, 600),
    islamicLesson: clampStr(raw.islamicLesson, 600),
    readingLesson: clampStr(raw.readingLesson, 600),
    nextHifz: clampStr(raw.nextHifz, 1500),
    nextReview: clampStr(raw.nextReview, 1500),
    surahEntries:
      raw.surahEntries && typeof raw.surahEntries === 'object'
        ? (raw.surahEntries as SessionReportData['surahEntries'])
        : undefined,
    teacherNote: clampStr(raw.teacherNote, 3000),
    mistakes,
    whiteboardAttachments,
    updatedAt: toTimestampMs(raw.clientUpdatedAt ?? raw.updatedAt),
  };
}

function buildStudentPayload(
  student: StudentProfileRecord,
  uid: string,
  includeCreatedAt: boolean
) {
  const safeId = sanitizeId(student.id, 'stu');
  const level: StudentLevel = VALID_LEVELS.has(student.level) ? student.level : 'memorization';
  const base = {
    name: clampStr(student.name || 'طالب', 120),
    level,
    goal: clampStr(student.goal, 500),
    notes: clampStr(student.notes, 2000),
    ...(isPlainObject(student.tajweed) ? { tajweed: stripUndefinedDeep(student.tajweed) } : {}),
    ...(isPlainObject(student.reading) ? { reading: stripUndefinedDeep(student.reading) } : {}),
    ...(isPlainObject(student.whiteboard)
      ? { whiteboard: stripUndefinedDeep(student.whiteboard) }
      : {}),
    ...(isPlainObject(student.book) ? { book: stripUndefinedDeep(student.book) } : {}),
    clientUpdatedAt: Number(student.updatedAt) || Date.now(),
    updatedAt: serverTimestamp(),
  };

  if (includeCreatedAt) {
    return {
      id: safeId,
      ownerId: uid,
      ...base,
      createdAt: serverTimestamp(),
    };
  }
  return base;
}

function buildSchedulePayload(
  session: ScheduleSession,
  uid: string,
  includeCreatedAt: boolean
) {
  const safeId = sanitizeId(session.id, 'sch');
  const day: ScheduleDayId = VALID_DAYS.has(session.day) ? session.day : 'saturday';
  const subjectKind: ScheduleSubjectKind = VALID_SUBJECTS.has(session.subjectKind)
    ? session.subjectKind
    : 'mushaf';
  const status: ScheduleSessionStatus = VALID_STATUSES.has(session.status)
    ? session.status
    : 'scheduled';
  const startTime = /^\d{1,2}:\d{2}$/.test(session.startTime || '') ? session.startTime : '17:00';
  const durationMin = Math.max(5, Math.min(480, Number(session.durationMin) || 30));

  const base = {
    day,
    startTime,
    durationMin,
    studentName: clampStr(session.studentName || 'طالب', 120),
    ...(session.studentKey ? { studentKey: clampStr(session.studentKey, 120) } : {}),
    isExternalStudent: Boolean(session.isExternalStudent),
    subjectKind,
    ...(session.customSubject ? { customSubject: clampStr(session.customSubject, 120) } : {}),
    note: clampStr(session.note, 800),
    status,
    clientUpdatedAt: Number(session.updatedAt) || Date.now(),
    updatedAt: serverTimestamp(),
  };

  if (includeCreatedAt) {
    return {
      id: safeId,
      ownerId: uid,
      ...base,
      createdAt: serverTimestamp(),
    };
  }
  return base;
}

const pushedReportVersions = new Map<string, number>();
const pushedStudentVersions = new Map<string, number>();
const pushedScheduleVersions = new Map<string, number>();

export async function pullAllFromCloud(uid: string): Promise<void> {
  const reportsPath = `users/${uid}/reports`;
  const studentsPath = `users/${uid}/students`;
  const schedulePath = `users/${uid}/schedule`;

  try {
    const reportsSnap = await getDocs(
      query(collection(db, reportsPath), where('ownerId', '==', uid), limit(100))
    );
    const reports: SessionReportData[] = [];
    reportsSnap.forEach((docSnap) => {
      const parsed = parseReportDoc(docSnap.data(), docSnap.id);
      pushedReportVersions.set(docSnap.id, parsed.updatedAt);
      reports.push(parsed);
    });
    mergeReportsFromCloud(reports);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, reportsPath);
  }

  try {
    const studentsSnap = await getDocs(
      query(collection(db, studentsPath), where('ownerId', '==', uid), limit(100))
    );
    const students: StudentProfileRecord[] = [];
    studentsSnap.forEach((docSnap) => {
      const d = docSnap.data();
      const updatedAt = toTimestampMs(d.clientUpdatedAt ?? d.updatedAt);
      const fallback = buildDefaultStudentProfile(clampStr(d.name, 120) || 'طالب');
      pushedStudentVersions.set(docSnap.id, updatedAt);
      students.push({
        id: docSnap.id,
        name: clampStr(d.name, 120) || 'طالب',
        level: VALID_LEVELS.has(d.level as StudentLevel)
          ? (d.level as StudentLevel)
          : 'memorization',
        goal: clampStr(d.goal, 500),
        notes: clampStr(d.notes, 2000),
        tajweed: isPlainObject(d.tajweed)
          ? (d.tajweed as unknown as StudentProfileRecord['tajweed'])
          : fallback.tajweed,
        reading: isPlainObject(d.reading)
          ? (d.reading as unknown as StudentProfileRecord['reading'])
          : fallback.reading,
        whiteboard: isPlainObject(d.whiteboard)
          ? (d.whiteboard as unknown as StudentProfileRecord['whiteboard'])
          : fallback.whiteboard,
        ...(isPlainObject(d.book) ? { book: d.book as unknown as StudentProfileRecord['book'] } : {}),
        createdAt: toTimestampMs(d.createdAt),
        updatedAt,
      });
    });
    mergeStudentsFromCloud(students);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, studentsPath);
  }

  try {
    const scheduleSnap = await getDocs(
      query(collection(db, schedulePath), where('ownerId', '==', uid), limit(100))
    );
    const sessions: ScheduleSession[] = [];
    scheduleSnap.forEach((docSnap) => {
      const d = docSnap.data();
      const updatedAt = toTimestampMs(d.clientUpdatedAt ?? d.updatedAt);
      pushedScheduleVersions.set(docSnap.id, updatedAt);
      sessions.push({
        id: docSnap.id,
        day: VALID_DAYS.has(d.day as ScheduleDayId) ? (d.day as ScheduleDayId) : 'saturday',
        startTime: clampStr(d.startTime, 8) || '17:00',
        durationMin: Number(d.durationMin) || 30,
        studentName: clampStr(d.studentName, 120),
        ...(typeof d.studentKey === 'string' ? { studentKey: d.studentKey } : {}),
        isExternalStudent: Boolean(d.isExternalStudent),
        subjectKind: VALID_SUBJECTS.has(d.subjectKind as ScheduleSubjectKind)
          ? (d.subjectKind as ScheduleSubjectKind)
          : 'mushaf',
        ...(typeof d.customSubject === 'string' ? { customSubject: d.customSubject } : {}),
        note: clampStr(d.note, 800),
        status: VALID_STATUSES.has(d.status as ScheduleSessionStatus)
          ? (d.status as ScheduleSessionStatus)
          : 'scheduled',
        createdAt: toTimestampMs(d.createdAt),
        updatedAt,
      });
    });
    mergeScheduleFromCloud(sessions);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, schedulePath);
  }
}

export async function pushLocalChangesToCloud(uid: string): Promise<void> {
  // 1. Reports (history + substantive draft)
  const reportSnap = getReportSnapshot();
  const reportMap = new Map<string, SessionReportData>();
  for (const r of reportSnap.history) {
    if (hasSubstantiveReportContent(r)) reportMap.set(r.id, r);
  }
  if (hasSubstantiveReportContent(reportSnap.draft)) {
    reportMap.set(reportSnap.draft.id, reportSnap.draft);
  }

  for (const report of reportMap.values()) {
    const safeId = sanitizeId(report.id, 'rep');
    const lastVersion = pushedReportVersions.get(safeId);
    if (lastVersion !== undefined && report.updatedAt <= lastVersion) continue;
    const path = `users/${uid}/reports/${safeId}`;
    const ref = doc(db, 'users', uid, 'reports', safeId);
    try {
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        await setDoc(ref, buildReportPayload(report, uid, true));
      } else {
        await updateDoc(ref, buildReportPayload(report, uid, false));
      }
      pushedReportVersions.set(safeId, report.updatedAt);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  // 2. Students
  for (const student of getStudentProfilesSnapshot()) {
    const safeId = sanitizeId(student.id, 'stu');
    const lastVersion = pushedStudentVersions.get(safeId);
    if (lastVersion !== undefined && student.updatedAt <= lastVersion) continue;
    const path = `users/${uid}/students/${safeId}`;
    const ref = doc(db, 'users', uid, 'students', safeId);
    try {
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        await setDoc(ref, buildStudentPayload(student, uid, true));
      } else {
        await updateDoc(ref, buildStudentPayload(student, uid, false));
      }
      pushedStudentVersions.set(safeId, student.updatedAt);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  // 3. Weekly schedule
  for (const session of getScheduleSessionsSnapshot()) {
    const safeId = sanitizeId(session.id, 'sch');
    const lastVersion = pushedScheduleVersions.get(safeId);
    if (lastVersion !== undefined && session.updatedAt <= lastVersion) continue;
    const path = `users/${uid}/schedule/${safeId}`;
    const ref = doc(db, 'users', uid, 'schedule', safeId);
    try {
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        await setDoc(ref, buildSchedulePayload(session, uid, true));
      } else {
        await updateDoc(ref, buildSchedulePayload(session, uid, false));
      }
      pushedScheduleVersions.set(safeId, session.updatedAt);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
}

export function resetCloudSyncCache(): void {
  pushedReportVersions.clear();
  pushedStudentVersions.clear();
  pushedScheduleVersions.clear();
}
