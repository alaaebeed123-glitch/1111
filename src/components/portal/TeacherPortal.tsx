import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FolderOpen,
  LayoutDashboard,
  LayoutGrid,
  Mail,
  Play,
  Plus,
  Users,
  X,
} from 'lucide-react';
import type { AcademyProgramView } from '../../data/programCatalog';
import {
  createAcademyStudent,
  isValidEmailAddress,
  normalizeEmail,
  type AcademyStudentRecord,
} from '../../firebase/academyStore';
import { useFirebaseAuth } from '../../firebase/FirebaseProvider';
import { toArabicDigits } from '../../utils/mushafData';
import { playTabSwitch } from '../../utils/feedbackEffects';
import { requestJumpToMushafAyah } from '../reports/reportStore';
import { STUDENT_LEVEL_LABELS, type StudentLevel } from '../students/studentStore';
import { type TajweedTabId } from '../tajweed/tajweedConfig';
import { AcademyPortalShell, type PortalNavItem } from './AcademyPortalShell';
import { AcademyReportsArchive } from './AcademyReportsArchive';
import { AcademyScheduleBoard } from './AcademyScheduleBoard';
import {
  findNextUpcomingSession,
  formatTimeArabic12,
  getTimeGreeting,
  getTodayDayId,
  SUBJECT_LABEL_MAP,
} from './portalScheduleUtils';
import { PortalProgramsGrid } from './PortalProgramsGrid';

export type TeacherPortalSection = 'overview' | 'programs' | 'students' | 'schedule' | 'reports';

export interface TeacherLaunchOptions {
  tajweedTopic?: string;
  tajweedTab?: TajweedTabId;
  readingTarget?: { mainCat: string; subTab: string; pageNum?: number };
  bookTarget?: { bookId: string; pageNum?: number };
}

interface TeacherPortalProps {
  onOpenProgram: (view: AcademyProgramView, options?: TeacherLaunchOptions) => void;
  onPrewarmView?: (view: AcademyProgramView) => void;
}

export const TeacherPortal: React.FC<TeacherPortalProps> = ({
  onOpenProgram,
  onPrewarmView,
}) => {
  const { user, identity, academyStudents, academyReports, academySchedules } = useFirebaseAuth();
  const [section, setSection] = useState<TeacherPortalSection>('overview');

  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newLevel, setNewLevel] = useState<StudentLevel>('memorization');
  const [newGoal, setNewGoal] = useState('');
  const [savingStudent, setSavingStudent] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const teacherName =
    identity?.teacherProfile?.name || user?.displayName || user?.email?.split('@')[0] || 'المعلم';
  const greeting = getTimeGreeting();

  const activeStudents = useMemo(
    () => academyStudents.filter((s) => s.status === 'active'),
    [academyStudents]
  );

  const studentById = useMemo(() => {
    const map = new Map<string, AcademyStudentRecord>();
    for (const s of academyStudents) map.set(s.id, s);
    return map;
  }, [academyStudents]);

  const todayId = getTodayDayId();
  const todaySessions = useMemo(
    () => academySchedules.filter((s) => s.day === todayId),
    [academySchedules, todayId]
  );
  const nextMatch = useMemo(
    () => findNextUpcomingSession(academySchedules),
    [academySchedules]
  );

  const navItems: PortalNavItem[] = [
    { id: 'overview', label: 'الرئيسية', icon: LayoutDashboard },
    { id: 'students', label: 'طلابي', icon: Users, badge: activeStudents.length },
    { id: 'schedule', label: 'جدول حصصي', icon: CalendarDays, badge: todaySessions.length },
    { id: 'reports', label: 'التقارير', icon: ClipboardCheck, badge: academyReports.length },
    { id: 'programs', label: 'برامج التدريس', icon: LayoutGrid, group: 'classroom' },
  ];

  const goToSection = (next: TeacherPortalSection) => {
    playTabSwitch();
    setSection(next);
  };

  const notify = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const openStudentMushaf = (student?: AcademyStudentRecord | null) => {
    if (student?.mushafSurahId && student?.mushafAyahNum) {
      requestJumpToMushafAyah(
        student.mushafPage || 1,
        student.mushafSurahId,
        student.mushafAyahNum
      );
    }
    onOpenProgram('mushaf');
  };

  const launchSession = (subject: string, studentId?: string) => {
    const student = studentId ? studentById.get(studentId) : null;
    if (subject === 'mushaf' || subject === 'custom') {
      openStudentMushaf(student);
      return;
    }
    if (subject === 'tajweed') {
      onOpenProgram(
        'tajweed',
        student?.tajweed
          ? { tajweedTopic: student.tajweed.topicId, tajweedTab: student.tajweed.tabId }
          : undefined
      );
      return;
    }
    if (subject === 'reading') {
      onOpenProgram(
        'reading',
        student?.reading
          ? {
              readingTarget: {
                mainCat: student.reading.unitId,
                subTab: student.reading.subTab,
                pageNum: student.reading.pageNum,
              },
            }
          : undefined
      );
      return;
    }
    if (subject === 'books') {
      onOpenProgram(
        'books',
        student?.book
          ? { bookTarget: { bookId: student.book.bookId, pageNum: student.book.pageNum } }
          : undefined
      );
      return;
    }
    if (subject === 'whiteboard') {
      onOpenProgram('whiteboard');
      return;
    }
    onOpenProgram('mushaf');
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const cleanEmail = normalizeEmail(newEmail);
    if (!cleanName) {
      notify('error', 'يرجى كتابة اسم الطالب.');
      return;
    }
    if (!isValidEmailAddress(cleanEmail)) {
      notify('error', 'يرجى كتابة بريد Google صحيح للطالب.');
      return;
    }

    setSavingStudent(true);
    try {
      await createAcademyStudent(
        {
          name: cleanName,
          studentEmail: cleanEmail,
          teacherEmail: normalizeEmail(user?.email),
          teacherName,
          teacherUid: user?.uid || '',
          level: newLevel,
          goal: newGoal.trim(),
        },
        {
          email: user?.email || '',
          uid: user?.uid || '',
          role: 'teacher',
        }
      );
      notify(
        'success',
        `تمت إضافة الطالب «${cleanName}» وربطه بحسابك؛ يمكنه الدخول الآن بحساب Google.`
      );
      setNewName('');
      setNewEmail('');
      setNewGoal('');
      setShowAddStudent(false);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'تعذّر إضافة الطالب.');
    } finally {
      setSavingStudent(false);
    }
  };

  return (
    <AcademyPortalShell
      portalTitle="بوابة المعلم"
      portalSubtitle={`أهلاً أستاذ ${teacherName}`}
      role="teacher"
      navItems={navItems}
      activeSectionId={section}
      onSelectSection={(id) => setSection(id as TeacherPortalSection)}
    >
      {section === 'overview' && (
        <div className="space-y-6">
          {/* Direct-on-Silk Teacher Welcome + Next Class Launch */}
          <section className="flex flex-col justify-between gap-4 px-1 text-white sm:flex-row sm:items-end">
            <div>
              <div className="text-[13px] font-bold text-sky-200">
                {greeting} · {identity?.teacherProfile?.specialty || 'تحفيظ وتجويد وقراءة'}
              </div>
              <h2
                className="mt-0.5 text-[26px] font-extrabold text-white drop-shadow-[0_2px_12px_rgba(0,12,64,0.35)] sm:text-[30px]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                أهلاً بك يا {teacherName}
              </h2>
              {nextMatch ? (
                <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[13.5px] font-semibold text-blue-50/95">
                  <Clock className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>
                    حصتك القادمة ({nextMatch.relativeDayLabel}
                    {nextMatch.countdownLabel ? ` · ${nextMatch.countdownLabel}` : ''}) الساعة{' '}
                    <strong className="text-amber-200">
                      {formatTimeArabic12(nextMatch.session.startTime)}
                    </strong>{' '}
                    مع <strong className="text-white">{nextMatch.session.studentName}</strong>
                  </span>
                </p>
              ) : (
                <p className="mt-1.5 text-[13.5px] text-blue-100/85">
                  أضف مواعيد حصصك من «جدول حصصي» لتظهر هنا وفي حسابات طلابك تلقائياً.
                </p>
              )}
            </div>

            {nextMatch ? (
              <button
                type="button"
                onClick={() =>
                  launchSession(nextMatch.session.subjectKind, nextMatch.session.studentId)
                }
                className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-gradient-to-l from-amber-300 to-amber-400 px-5 py-3 text-[13.5px] font-extrabold text-[#001868] shadow-md transition hover:-translate-y-0.5 hover:brightness-105"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>بدء الحصة الآن</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goToSection('programs')}
                className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-white px-5 py-3 text-[13.5px] font-extrabold text-[#00238F] shadow-md transition hover:-translate-y-0.5 hover:bg-[#F3F8FF]"
              >
                <LayoutGrid className="h-4 w-4 text-[#0032C4]" aria-hidden="true" />
                <span>افتح قاعة التدريس</span>
              </button>
            )}
          </section>

          {/* Crisp Porcelain KPI Strip */}
          <section className="grid grid-cols-3 gap-px overflow-hidden rounded-[22px] bg-[#E7EFFC] shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
            <button
              type="button"
              onClick={() => goToSection('students')}
              className="bg-white px-3 py-3.5 text-right transition hover:bg-[#F6FAFF] sm:px-5 sm:py-4"
            >
              <div className="text-[11px] font-bold text-slate-500 sm:text-[12px]">طلابي النشطون</div>
              <div
                className="mt-1 text-[24px] font-extrabold tabular-nums text-[#00238F] sm:text-[28px]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {toArabicDigits(activeStudents.length)}
              </div>
            </button>

            <button
              type="button"
              onClick={() => goToSection('schedule')}
              className="bg-white px-3 py-3.5 text-right transition hover:bg-[#F6FAFF] sm:px-5 sm:py-4"
            >
              <div className="text-[11px] font-bold text-slate-500 sm:text-[12px]">حصص اليوم</div>
              <div
                className="mt-1 text-[24px] font-extrabold tabular-nums text-[#003CE0] sm:text-[28px]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {toArabicDigits(todaySessions.length)}
              </div>
            </button>

            <button
              type="button"
              onClick={() => goToSection('reports')}
              className="bg-white px-3 py-3.5 text-right transition hover:bg-[#F6FAFF] sm:px-5 sm:py-4"
            >
              <div className="text-[11px] font-bold text-slate-500 sm:text-[12px]">تقاريري المنشورة</div>
              <div
                className="mt-1 text-[24px] font-extrabold tabular-nums text-emerald-700 sm:text-[28px]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {toArabicDigits(academyReports.length)}
              </div>
            </button>
          </section>

          {/* Two-Column Overview */}
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Today's Classes */}
            <section className="overflow-hidden rounded-[22px] bg-white shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
              <header className="flex items-center justify-between border-b border-[#E8F0FC] bg-[#F8FBFF] px-5 py-4">
                <h3
                  className="text-[16px] font-extrabold text-[#00238F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  حصصك اليوم ({toArabicDigits(todaySessions.length)})
                </h3>
                <button
                  type="button"
                  onClick={() => goToSection('schedule')}
                  className="text-[12.5px] font-extrabold text-[#0032C4] hover:underline"
                >
                  إدارة الجدول
                </button>
              </header>
              {todaySessions.length === 0 ? (
                <div className="px-5 py-10 text-center text-[13.5px] text-slate-500">
                  لا توجد حصص مجدولة لك اليوم.
                </div>
              ) : (
                <div className="divide-y divide-[#EFF4FC]">
                  {todaySessions.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0">
                        <div className="truncate text-[14.5px] font-extrabold text-[#0A192F]">
                          {s.studentName}
                        </div>
                        <div className="mt-0.5 text-[12px] font-semibold text-slate-500">
                          {s.subjectKind === 'custom' && s.customSubject
                            ? s.customSubject
                            : SUBJECT_LABEL_MAP[s.subjectKind]}{' '}
                          · {formatTimeArabic12(s.startTime)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => launchSession(s.subjectKind, s.studentId)}
                        className="shrink-0 rounded-xl bg-[#EEF4FF] px-3.5 py-1.5 text-[12px] font-extrabold text-[#0032C4] transition hover:bg-[#DCE9FF]"
                      >
                        فتح الحصة
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Quick Student List */}
            <section className="overflow-hidden rounded-[22px] bg-white shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
              <header className="flex items-center justify-between border-b border-[#E8F0FC] bg-[#F8FBFF] px-5 py-4">
                <h3
                  className="text-[16px] font-extrabold text-[#00238F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  طلابي ({toArabicDigits(activeStudents.length)})
                </h3>
                <button
                  type="button"
                  onClick={() => goToSection('students')}
                  className="text-[12.5px] font-extrabold text-[#0032C4] hover:underline"
                >
                  عرض الكل
                </button>
              </header>
              {activeStudents.length === 0 ? (
                <div className="px-5 py-10 text-center text-[13.5px] text-slate-500">
                  لم يُعيَّن لك طلاب بعد. يمكنك إضافة طالب جديد من قسم «طلابي».
                </div>
              ) : (
                <div className="divide-y divide-[#EFF4FC]">
                  {activeStudents.slice(0, 6).map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0">
                        <div className="truncate text-[14.5px] font-extrabold text-[#0A192F]">
                          {s.name}
                        </div>
                        <div className="mt-0.5 truncate text-[12px] font-semibold text-slate-500">
                          {STUDENT_LEVEL_LABELS[s.level]}
                          {s.mushafSurahName ? ` · سورة ${s.mushafSurahName}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openStudentMushaf(s)}
                        className="inline-flex shrink-0 items-center gap-1 text-[12px] font-extrabold text-[#0032C4] hover:underline"
                      >
                        <span>مصحفه</span>
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {section === 'students' && (
        <div className="space-y-5">
          {feedback && (
            <div
              role="status"
              className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-[13.5px] font-bold shadow-md ${
                feedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              <div className="flex items-center gap-2">
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-rose-600" aria-hidden="true" />
                )}
                <span>{feedback.text}</span>
              </div>
              <button type="button" onClick={() => setFeedback(null)} aria-label="إغلاق">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Students Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-white p-4 shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
            <div>
              <h2
                className="text-[17px] font-extrabold text-[#00238F]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                قائمة طلابي ({toArabicDigits(activeStudents.length)})
              </h2>
              <p className="text-[12.5px] font-medium text-slate-500">
                كل طالب هنا يرتبط تلقائياً بجدول حصصه وتقاريره بحساب Google الخاص به.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenProgram('students')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#C9DBFA] bg-[#F5F9FF] px-3.5 py-2 text-[12.5px] font-extrabold text-[#0032C4] transition hover:bg-[#E7F0FF]"
              >
                <FolderOpen className="h-4 w-4" aria-hidden="true" />
                <span>ملفات المتابعة التفصيلية</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddStudent((prev) => !prev)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-4 py-2 text-[12.5px] font-extrabold text-white shadow-sm transition hover:brightness-110"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>إضافة طالب جديد</span>
              </button>
            </div>
          </div>

          {showAddStudent && (
            <form
              onSubmit={(e) => void handleAddStudent(e)}
              className="rounded-[22px] bg-white p-5 shadow-[0_16px_38px_-14px_rgba(0,16,74,0.38)]"
            >
              <div className="mb-3.5 flex items-center justify-between">
                <h3
                  className="text-[16px] font-extrabold text-[#00238F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  إضافة طالب بحساب Google (يُعيَّن لك مباشرة)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddStudent(false)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-[#EFF5FF]"
                  aria-label="إغلاق"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">
                    اسم الطالب *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="مثال: عمر خالد"
                    className="w-full rounded-xl border border-[#C9DBFA] bg-white px-3 py-2 text-[13px] text-[#0A192F] focus:border-[#0047FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">
                    بريد Google للطالب *
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="student@gmail.com"
                    className="w-full rounded-xl border border-[#C9DBFA] bg-white px-3 py-2 font-mono text-[13px] text-[#0A192F] focus:border-[#0047FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">المسار</label>
                  <select
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value as StudentLevel)}
                    className="!rounded-xl !border !border-[#C9DBFA] !px-3 !py-2 !text-[13px] font-bold"
                  >
                    {(Object.keys(STUDENT_LEVEL_LABELS) as StudentLevel[]).map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {STUDENT_LEVEL_LABELS[lvl]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">
                    الهدف الدراسي (اختياري)
                  </label>
                  <input
                    type="text"
                    value={newGoal}
                    onChange={(e) => setNewGoal(e.target.value)}
                    placeholder="مثال: إتمام جزء عمّ"
                    className="w-full rounded-xl border border-[#C9DBFA] bg-white px-3 py-2 text-[13px] text-[#0A192F] focus:border-[#0047FF] focus:outline-none"
                  />
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={savingStudent}
                  className="rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-5 py-2.5 text-[13px] font-extrabold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
                >
                  {savingStudent ? 'جاري الإضافة...' : 'حفظ وإضافة الطالب'}
                </button>
              </div>
            </form>
          )}

          {activeStudents.length === 0 ? (
            <div className="rounded-[22px] bg-white px-6 py-14 text-center shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
              <Users className="mx-auto mb-3 h-10 w-10 text-[#0047FF]/35" aria-hidden="true" />
              <div
                className="text-[18px] font-extrabold text-[#00238F]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                لا يوجد طلاب معيّنون لك بعد
              </div>
              <p className="mt-1 text-[13.5px] text-slate-600">
                اضغط «إضافة طالب جديد» بالأعلى أو اطلب من الإدارة تعيين طلاب لك.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {activeStudents.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-col justify-between rounded-[22px] bg-white p-5 shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="truncate text-[16px] font-extrabold text-[#0A192F]">
                        {s.name}
                      </h3>
                      <span className="shrink-0 text-[12px] font-extrabold text-[#0032C4]">
                        {STUDENT_LEVEL_LABELS[s.level]}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-slate-500">
                      <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span dir="ltr" className="truncate font-mono">
                        {s.studentEmail}
                      </span>
                    </div>
                    {s.mushafSurahName && (
                      <div
                        className="mt-2.5 text-[14.5px] font-bold text-[#00238F]"
                        style={{ fontFamily: 'var(--font-quran)' }}
                      >
                        المصحف: سورة {s.mushafSurahName}
                        {s.mushafAyahNum ? ` — آية ${toArabicDigits(s.mushafAyahNum)}` : ''}
                      </div>
                    )}
                    {s.goal && (
                      <p className="mt-1.5 line-clamp-2 text-[12.5px] text-slate-600">
                        الهدف: {s.goal}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-[#E8F0FC] pt-3">
                    <button
                      type="button"
                      onClick={() => openStudentMushaf(s)}
                      className="flex-1 rounded-xl bg-[#EEF4FF] py-2 text-[12.5px] font-extrabold text-[#0032C4] transition hover:bg-[#DCE9FF]"
                    >
                      فتح مصحفه
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenProgram('reports')}
                      className="flex-1 rounded-xl border border-[#C9DBFA] bg-white py-2 text-[12.5px] font-extrabold text-[#00238F] transition hover:bg-[#F5F9FF]"
                    >
                      تقرير جديد
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'schedule' && (
        <AcademyScheduleBoard
          mode="teacher"
          onLaunchProgram={(view, sid) => launchSession(view, sid)}
        />
      )}

      {section === 'reports' && (
        <AcademyReportsArchive
          mode="teacher"
          onOpenMushaf={() => onOpenProgram('mushaf')}
          onCreateNewReport={() => onOpenProgram('reports')}
        />
      )}

      {section === 'programs' && (
        <PortalProgramsGrid onOpenProgram={onOpenProgram} onPrewarmView={onPrewarmView} />
      )}
    </AcademyPortalShell>
  );
};

export default TeacherPortal;
