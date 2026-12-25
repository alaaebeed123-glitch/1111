import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Clock,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  Play,
  Target,
  UserCheck,
} from 'lucide-react';
import type { AcademyProgramView } from '../../data/programCatalog';
import { getReadingUnitById } from '../../data/platformCurriculum';
import { useFirebaseAuth } from '../../firebase/FirebaseProvider';
import { requestJumpToMushafAyah } from '../reports/reportStore';
import { STUDENT_LEVEL_LABELS } from '../students/studentStore';
import { TAJWEED_TOPICS, type TajweedTabId } from '../tajweed/tajweedConfig';
import { ProgramEmblem } from '../ProgramEmblem';
import { toArabicDigits } from '../../utils/mushafData';
import { playTabSwitch } from '../../utils/feedbackEffects';
import { AcademyPortalShell, type PortalNavItem } from './AcademyPortalShell';
import { AcademyReportsArchive } from './AcademyReportsArchive';
import { AcademyScheduleBoard } from './AcademyScheduleBoard';
import {
  findNextUpcomingSession,
  formatTimeArabic12,
  getTimeGreeting,
  SUBJECT_LABEL_MAP,
} from './portalScheduleUtils';
import { PortalProgramsGrid } from './PortalProgramsGrid';

export type StudentPortalSection = 'overview' | 'schedule' | 'reports' | 'homework' | 'programs';
export type StudentAllowedProgram = 'mushaf' | 'tajweed' | 'reading' | 'books' | 'games';

const STUDENT_PROGRAMS: ReadonlyArray<StudentAllowedProgram> = [
  'mushaf',
  'tajweed',
  'reading',
  'books',
  'games',
];

interface StudentPortalProps {
  onOpenView: (
    view: StudentAllowedProgram,
    options?: {
      tajweedTopic?: string;
      tajweedTab?: TajweedTabId;
      readingTarget?: { mainCat: string; subTab: string; pageNum?: number };
      bookTarget?: { bookId: string; pageNum?: number };
    }
  ) => void;
  onPrewarmView?: (view: AcademyProgramView) => void;
}

export const StudentPortal: React.FC<StudentPortalProps> = ({
  onOpenView,
  onPrewarmView,
}) => {
  const { user, identity, academyReports, academySchedules } = useFirebaseAuth();
  const [section, setSection] = useState<StudentPortalSection>('overview');

  const student = identity?.studentProfile ?? null;
  const studentDisplayName = student?.name || user?.displayName || 'طالبنا الكريم';
  const levelLabel = student ? STUDENT_LEVEL_LABELS[student.level] : 'قرآن';
  const greeting = getTimeGreeting();

  const tajweedTopicMeta = student?.tajweed?.topicId
    ? TAJWEED_TOPICS.find((t) => t.id === student.tajweed?.topicId)
    : undefined;
  const readingUnitMeta = student?.reading?.unitId
    ? getReadingUnitById(student.reading.unitId)
    : undefined;

  const nextMatch = useMemo(
    () => findNextUpcomingSession(academySchedules),
    [academySchedules]
  );

  const latestReport = academyReports[0] ?? null;

  const allFocusAyahs = useMemo(() => {
    const items: Array<{
      id: string;
      surahId: number;
      surahName: string;
      ayahNum: number;
      pageNum: number;
      note?: string;
      sessionDate: string;
    }> = [];
    const seen = new Set<string>();
    for (const rep of academyReports) {
      for (const m of rep.mistakesMeta) {
        const key = `${m.surahId}:${m.ayahNum}:${m.note || ''}`;
        if (seen.has(key)) continue;
        seen.add(key);
        items.push({ ...m, sessionDate: rep.sessionDate });
      }
    }
    return items;
  }, [academyReports]);

  const navItems: PortalNavItem[] = [
    { id: 'overview', label: 'الرئيسية', icon: LayoutDashboard },
    { id: 'schedule', label: 'جدول حصصي', icon: CalendarDays, badge: academySchedules.length },
    { id: 'reports', label: 'تقاريري', icon: ClipboardCheck, badge: academyReports.length },
    {
      id: 'homework',
      label: 'واجباتي وملاحظاتي',
      icon: ListChecks,
      badge: allFocusAyahs.length,
    },
    { id: 'programs', label: 'المصحف والدروس', icon: LayoutGrid, group: 'classroom' },
  ];

  const goToSection = (next: StudentPortalSection) => {
    playTabSwitch();
    setSection(next);
  };

  const openProgramWithCheckpoint = (view: AcademyProgramView) => {
    if (view === 'mushaf') {
      if (student?.mushafSurahId && student?.mushafAyahNum) {
        requestJumpToMushafAyah(
          student.mushafPage || 1,
          student.mushafSurahId,
          student.mushafAyahNum
        );
      }
      onOpenView('mushaf');
      return;
    }
    if (view === 'tajweed') {
      onOpenView('tajweed', {
        tajweedTopic: student?.tajweed?.topicId,
        tajweedTab: student?.tajweed?.tabId,
      });
      return;
    }
    if (view === 'reading') {
      onOpenView(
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
    if (view === 'books') {
      onOpenView(
        'books',
        student?.book
          ? { bookTarget: { bookId: student.book.bookId, pageNum: student.book.pageNum } }
          : undefined
      );
      return;
    }
    if (view === 'games') {
      onOpenView('games');
    }
  };

  const programSubtitles: Partial<Record<AcademyProgramView, string>> = {
    mushaf: student?.mushafSurahName
      ? `توقفت عند: سورة ${student.mushafSurahName}${
          student.mushafAyahNum ? ` — آية ${toArabicDigits(student.mushafAyahNum)}` : ''
        }`
      : undefined,
    tajweed: tajweedTopicMeta ? `الدرس الحالي: ${tajweedTopicMeta.title}` : undefined,
    reading: readingUnitMeta ? `الوحدة الحالية: ${readingUnitMeta.title}` : undefined,
    books: student?.book?.bookTitle
      ? `${student.book.bookTitle} — صفحة ${toArabicDigits(student.book.pageNum)}`
      : undefined,
  };

  return (
    <AcademyPortalShell
      portalTitle="بوابة الطالب"
      portalSubtitle={`مسار ${levelLabel}`}
      role="student"
      navItems={navItems}
      activeSectionId={section}
      onSelectSection={(id) => setSection(id as StudentPortalSection)}
    >
      {section === 'overview' && (
        <div className="space-y-6">
          {/* Two-Zone Hero: Airy Direct-on-Silk Welcome + ONE Crisp White Porcelain Focal Next-Class Card */}
          <section className="grid items-stretch gap-5 lg:grid-cols-12">
            <div className="flex flex-col justify-between px-1 py-2 text-white lg:col-span-7">
              <div>
                <div className="text-[13px] font-bold text-emerald-200">
                  {greeting} · مسار {levelLabel}
                </div>
                <h2
                  className="mt-1 text-[28px] font-extrabold text-white drop-shadow-[0_2px_14px_rgba(0,12,64,0.38)] sm:text-[33px]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  أهلاً بك يا {studentDisplayName}
                </h2>
                {student?.goal && (
                  <p className="mt-2.5 flex items-center gap-2 text-[14.5px] font-semibold text-blue-50/92">
                    <Target className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                    <span>هدفك: {student.goal}</span>
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/16 pt-4">
                {student?.teacherName && (
                  <div className="inline-flex items-center gap-2 text-[13.5px] font-bold text-white">
                    <UserCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    <span>معلمك: {student.teacherName}</span>
                  </div>
                )}
                <span
                  className="text-[16px] font-bold text-amber-200/90"
                  style={{ fontFamily: 'var(--font-quran)' }}
                >
                  ﴿ وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا ﴾
                </span>
              </div>
            </div>

            {/* Dominant Focal Card: Next Class with Live Countdown */}
            <div className="flex flex-col justify-between rounded-[22px] bg-white p-6 shadow-[0_18px_40px_-14px_rgba(0,16,74,0.42)] lg:col-span-5">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-[#0032C4]">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    <span>ميعاد حصتك القادمة</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => goToSection('schedule')}
                    className="text-[12.5px] font-bold text-slate-500 hover:text-[#0032C4]"
                  >
                    كل الجدول
                  </button>
                </div>

                {nextMatch ? (
                  <>
                    <div
                      className="text-[22px] font-extrabold text-[#00238F]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {nextMatch.relativeDayLabel} · {formatTimeArabic12(nextMatch.session.startTime)}
                    </div>
                    {nextMatch.countdownLabel && (
                      <div className="mt-1 text-[13px] font-extrabold text-emerald-700">
                        {nextMatch.countdownLabel}
                      </div>
                    )}
                    <div className="mt-1.5 text-[13.5px] font-bold text-slate-600">
                      {nextMatch.session.subjectKind === 'custom' && nextMatch.session.customSubject
                        ? nextMatch.session.customSubject
                        : SUBJECT_LABEL_MAP[nextMatch.session.subjectKind]}{' '}
                      · {toArabicDigits(nextMatch.session.durationMin)} دقيقة
                    </div>
                    {nextMatch.session.note && (
                      <p className="mt-1 text-[12.5px] text-slate-500">{nextMatch.session.note}</p>
                    )}
                  </>
                ) : (
                  <p className="mt-2 text-[13.5px] leading-relaxed text-slate-600">
                    لم يحدّد معلمك جدول الحصص الأسبوعي بعد. سيظهر هنا تلقائياً فور إضافته.
                  </p>
                )}
              </div>

              <div className="mt-5">
                {nextMatch ? (
                  <button
                    type="button"
                    onClick={() =>
                      openProgramWithCheckpoint(
                        nextMatch.session.subjectKind === 'custom' ||
                          nextMatch.session.subjectKind === 'whiteboard'
                          ? 'mushaf'
                          : nextMatch.session.subjectKind
                      )
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-4 py-2.5 text-[13.5px] font-extrabold text-white shadow-sm transition hover:brightness-110"
                  >
                    <Play className="h-4 w-4 text-amber-300" aria-hidden="true" />
                    <span>افتح برنامج الحصة</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => goToSection('programs')}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#C9DBFA] bg-[#F5F9FF] px-4 py-2.5 text-[13.5px] font-extrabold text-[#0032C4] transition hover:bg-[#E7F0FF]"
                  >
                    <span>تصفّح المصحف والدروس</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Resume Checkpoints featuring Authentic Platform ProgramEmblems */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3
                className="text-[17.5px] font-extrabold text-white drop-shadow-[0_1px_10px_rgba(0,12,64,0.35)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                استكمل من حيث توقفت
              </h3>
              <button
                type="button"
                onClick={() => goToSection('programs')}
                className="text-[13px] font-extrabold text-amber-200 hover:underline"
              >
                كل البرامج ←
              </button>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {/* Mushaf Checkpoint */}
              <button
                type="button"
                onClick={() => openProgramWithCheckpoint('mushaf')}
                className="group flex flex-col justify-between rounded-[22px] bg-white p-5 text-right shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)] transition hover:-translate-y-1"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <ProgramEmblem programId="mushaf" size={44} />
                    <ArrowLeft className="h-4 w-4 text-slate-400 transition group-hover:-translate-x-1 group-hover:text-[#0032C4]" />
                  </div>
                  <div className="text-[15.5px] font-extrabold text-[#00238F]">المصحف الشريف</div>
                  <div
                    className="mt-1 text-[15px] font-bold text-[#0A192F]"
                    style={{ fontFamily: 'var(--font-quran)' }}
                  >
                    {student?.mushafSurahName
                      ? `سورة ${student.mushafSurahName}${
                          student.mushafAyahNum
                            ? ` — آية ${toArabicDigits(student.mushafAyahNum)}`
                            : ''
                        }`
                      : 'ابدأ القراءة الآن'}
                  </div>
                </div>
                <div className="mt-4 text-[12px] font-extrabold text-[#8E5B07]">
                  متابعة التلاوة ←
                </div>
              </button>

              {/* Tajweed Checkpoint */}
              <button
                type="button"
                onClick={() => openProgramWithCheckpoint('tajweed')}
                className="group flex flex-col justify-between rounded-[22px] bg-white p-5 text-right shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)] transition hover:-translate-y-1"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <ProgramEmblem programId="tajweed" size={44} />
                    <ArrowLeft className="h-4 w-4 text-slate-400 transition group-hover:-translate-x-1 group-hover:text-[#0032C4]" />
                  </div>
                  <div className="text-[15.5px] font-extrabold text-[#00238F]">برنامج التجويد</div>
                  <div className="mt-1 text-[13.5px] font-bold text-slate-700">
                    {tajweedTopicMeta ? tajweedTopicMeta.title : 'أحكام التلاوة والتجويد'}
                  </div>
                </div>
                <div className="mt-4 text-[12px] font-extrabold text-[#0032C4]">
                  متابعة الدرس ←
                </div>
              </button>

              {/* Reading Checkpoint */}
              <button
                type="button"
                onClick={() => openProgramWithCheckpoint('reading')}
                className="group flex flex-col justify-between rounded-[22px] bg-white p-5 text-right shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)] transition hover:-translate-y-1"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <ProgramEmblem programId="reading" size={44} />
                    <ArrowLeft className="h-4 w-4 text-slate-400 transition group-hover:-translate-x-1 group-hover:text-[#0032C4]" />
                  </div>
                  <div className="text-[15.5px] font-extrabold text-[#00238F]">التدريب القرائي</div>
                  <div className="mt-1 text-[13.5px] font-bold text-slate-700">
                    {readingUnitMeta ? readingUnitMeta.title : 'التأسيس القرائي'}
                  </div>
                </div>
                <div className="mt-4 text-[12px] font-extrabold text-[#057D56]">
                  متابعة التدريب ←
                </div>
              </button>

              {/* Books Checkpoint */}
              <button
                type="button"
                onClick={() => openProgramWithCheckpoint('books')}
                className="group flex flex-col justify-between rounded-[22px] bg-white p-5 text-right shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)] transition hover:-translate-y-1"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <ProgramEmblem programId="books" size={44} />
                    <ArrowLeft className="h-4 w-4 text-slate-400 transition group-hover:-translate-x-1 group-hover:text-[#0032C4]" />
                  </div>
                  <div className="text-[15.5px] font-extrabold text-[#00238F]">المكتبة والكتب</div>
                  <div className="mt-1 text-[13.5px] font-bold text-slate-700">
                    {student?.book?.bookTitle
                      ? `${student.book.bookTitle} · ص ${toArabicDigits(student.book.pageNum)}`
                      : 'تصفّح الكتب المقررة'}
                  </div>
                </div>
                <div className="mt-4 text-[12px] font-extrabold text-[#07718B]">
                  فتح الكتاب ←
                </div>
              </button>
            </div>
          </section>

          {/* Latest Homework + Reports Quick Preview */}
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="overflow-hidden rounded-[22px] bg-white shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
              <header className="flex items-center justify-between border-b border-[#E8F0FC] bg-[#F8FBFF] px-5 py-4">
                <h3
                  className="text-[16px] font-extrabold text-[#00238F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  واجب الحصة القادمة
                </h3>
                <button
                  type="button"
                  onClick={() => goToSection('homework')}
                  className="text-[12.5px] font-extrabold text-[#0032C4] hover:underline"
                >
                  كل الواجبات والملاحظات
                </button>
              </header>
              <div className="p-5">
                {latestReport && (latestReport.nextHifz || latestReport.nextReview || latestReport.teacherNote) ? (
                  <div className="space-y-3 text-[13.5px]">
                    {latestReport.nextHifz && (
                      <div className="rounded-xl bg-amber-50/90 px-4 py-3">
                        <div className="text-[12px] font-extrabold text-amber-800">الحفظ الجديد</div>
                        <div
                          className="mt-0.5 text-[15.5px] font-bold text-[#0A192F]"
                          style={{ fontFamily: 'var(--font-quran)' }}
                        >
                          {latestReport.nextHifz}
                        </div>
                      </div>
                    )}
                    {latestReport.nextReview && (
                      <div className="rounded-xl bg-[#F5F9FF] px-4 py-3">
                        <div className="text-[12px] font-extrabold text-[#0032C4]">المراجعة</div>
                        <div
                          className="mt-0.5 text-[15.5px] font-bold text-[#0A192F]"
                          style={{ fontFamily: 'var(--font-quran)' }}
                        >
                          {latestReport.nextReview}
                        </div>
                      </div>
                    )}
                    {latestReport.teacherNote && (
                      <p className="text-[13px] leading-relaxed text-slate-600">
                        <span className="font-extrabold text-[#00238F]">توجيه المعلم: </span>
                        {latestReport.teacherNote}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="py-6 text-center text-[13.5px] text-slate-500">
                    لا يوجد واجب مسجّل بعد. سيظهر هنا فور حفظ معلمك لأول تقرير حصة.
                  </p>
                )}
              </div>
            </section>

            <section className="overflow-hidden rounded-[22px] bg-white shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
              <header className="flex items-center justify-between border-b border-[#E8F0FC] bg-[#F8FBFF] px-5 py-4">
                <h3
                  className="text-[16px] font-extrabold text-[#00238F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  أحدث تقاريري ({toArabicDigits(academyReports.length)})
                </h3>
                <button
                  type="button"
                  onClick={() => goToSection('reports')}
                  className="text-[12.5px] font-extrabold text-[#0032C4] hover:underline"
                >
                  أرشيف التقارير
                </button>
              </header>
              {academyReports.length === 0 ? (
                <p className="px-5 py-10 text-center text-[13.5px] text-slate-500">
                  ستظهر هنا تقارير حصصك تلقائياً بعد كل حصة.
                </p>
              ) : (
                <div className="divide-y divide-[#EFF4FC]">
                  {academyReports.slice(0, 4).map((rep) => (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => goToSection('reports')}
                      className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-right transition hover:bg-[#F5F9FF]"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[14px] font-extrabold text-[#0A192F]">
                          {rep.surahSummary || 'تقرير حصة دراسية'}
                        </div>
                        <div className="mt-0.5 text-[12px] font-semibold text-slate-500">
                          {toArabicDigits(rep.sessionDate)} · {rep.teacherName || 'المعلم'}
                        </div>
                      </div>
                      <ArrowLeft className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {section === 'schedule' && (
        <AcademyScheduleBoard
          mode="student"
          onLaunchProgram={(view) => openProgramWithCheckpoint(view)}
        />
      )}

      {section === 'reports' && (
        <AcademyReportsArchive mode="student" onOpenMushaf={() => onOpenView('mushaf')} />
      )}

      {section === 'homework' && (
        <div className="space-y-5">
          {/* Homework from latest report */}
          <section className="overflow-hidden rounded-[22px] bg-white shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
            <header className="border-b border-[#E8F0FC] bg-[#F8FBFF] px-5 py-4">
              <h2
                className="text-[17px] font-extrabold text-[#00238F]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                المطلوب للحصة القادمة
              </h2>
            </header>
            <div className="p-5">
              {latestReport && (latestReport.nextHifz || latestReport.nextReview) ? (
                <div className="grid gap-3.5 sm:grid-cols-2">
                  {latestReport.nextHifz && (
                    <div className="rounded-xl bg-amber-50/90 p-4">
                      <div className="text-[12.5px] font-extrabold text-amber-800">
                        واجب الحفظ الجديد
                      </div>
                      <div
                        className="mt-1 text-[16.5px] font-bold text-[#0A192F]"
                        style={{ fontFamily: 'var(--font-quran)' }}
                      >
                        {latestReport.nextHifz}
                      </div>
                    </div>
                  )}
                  {latestReport.nextReview && (
                    <div className="rounded-xl bg-[#F5F9FF] p-4">
                      <div className="text-[12.5px] font-extrabold text-[#0032C4]">
                        واجب المراجعة
                      </div>
                      <div
                        className="mt-1 text-[16.5px] font-bold text-[#0A192F]"
                        style={{ fontFamily: 'var(--font-quran)' }}
                      >
                        {latestReport.nextReview}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="py-4 text-[13.5px] text-slate-500">
                  لا توجد واجبات محدّدة في آخر تقرير حتى الآن.
                </p>
              )}
            </div>
          </section>

          {/* Focus Ayahs List */}
          <section className="overflow-hidden rounded-[22px] bg-white shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
            <header className="flex items-center justify-between border-b border-[#E8F0FC] bg-[#F8FBFF] px-5 py-4">
              <div>
                <h2
                  className="text-[17px] font-extrabold text-[#00238F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  مواضع التركيز والمراجعة في المصحف ({toArabicDigits(allFocusAyahs.length)})
                </h2>
                <p className="text-[12.5px] font-medium text-slate-500">
                  اضغط على أي موضع لفتح الآية مباشرة في مصحفك والتدرّب عليها.
                </p>
              </div>
            </header>
            <div className="p-5">
              {allFocusAyahs.length === 0 ? (
                <p className="py-6 text-center text-[13.5px] text-slate-500">
                  لا توجد مواضع ملاحظات مسجّلة حتى الآن — أحسنت!
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {allFocusAyahs.map((m) => (
                    <button
                      key={`${m.id}-${m.sessionDate}`}
                      type="button"
                      onClick={() => {
                        requestJumpToMushafAyah(m.pageNum || 1, m.surahId, m.ayahNum);
                        onOpenView('mushaf');
                      }}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#D4E2FA] bg-[#F7FAFF] p-3.5 text-right transition hover:border-[#0047FF] hover:bg-[#ECF3FF]"
                    >
                      <div className="min-w-0">
                        <div
                          className="truncate text-[15px] font-bold text-[#00238F]"
                          style={{ fontFamily: 'var(--font-quran)' }}
                        >
                          سورة {m.surahName}
                          {m.ayahNum ? ` — آية ${toArabicDigits(m.ayahNum)}` : ''}
                        </div>
                        {m.note && (
                          <div className="mt-0.5 truncate text-[12.5px] font-bold text-[#0032C4]">
                            {m.note}
                          </div>
                        )}
                        <div className="mt-0.5 text-[11.5px] font-semibold text-slate-500">
                          {toArabicDigits(m.sessionDate)}
                        </div>
                      </div>
                      <BookOpen className="h-4 w-4 shrink-0 text-[#0032C4]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {section === 'programs' && (
        <PortalProgramsGrid
          allowedViews={STUDENT_PROGRAMS}
          subtitleMap={programSubtitles}
          onOpenProgram={(view) => openProgramWithCheckpoint(view)}
          onPrewarmView={onPrewarmView}
        />
      )}
    </AcademyPortalShell>
  );
};

export default StudentPortal;
