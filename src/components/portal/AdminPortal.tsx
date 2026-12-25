import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ClipboardCheck,
  Clock,
  GraduationCap,
  LayoutDashboard,
  LayoutGrid,
  Plus,
  Users,
} from 'lucide-react';
import type { AcademyProgramView } from '../../data/programCatalog';
import {
  subscribeAcademyTeachers,
  type AcademyTeacherRecord,
} from '../../firebase/academyStore';
import { useFirebaseAuth } from '../../firebase/FirebaseProvider';
import { toArabicDigits } from '../../utils/mushafData';
import { playTabSwitch } from '../../utils/feedbackEffects';
import { AdminDashboard } from '../admin/AdminDashboard';
import { RATING_LABELS } from '../reports/reportStore';
import { AcademyPortalShell, type PortalNavItem } from './AcademyPortalShell';
import { AcademyReportsArchive } from './AcademyReportsArchive';
import { AcademyScheduleBoard } from './AcademyScheduleBoard';
import {
  formatTimeArabic12,
  getTimeGreeting,
  getTodayDayId,
  SUBJECT_LABEL_MAP,
} from './portalScheduleUtils';
import { PortalProgramsGrid } from './PortalProgramsGrid';

export type AdminPortalSection =
  | 'overview'
  | 'teachers'
  | 'students'
  | 'schedule'
  | 'reports'
  | 'programs';

interface AdminPortalProps {
  initialSection?: AdminPortalSection;
  onOpenProgram: (view: AcademyProgramView) => void;
  onPrewarmView?: (view: AcademyProgramView) => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  initialSection = 'overview',
  onOpenProgram,
  onPrewarmView,
}) => {
  const { user, academyStudents, academyReports, academySchedules } = useFirebaseAuth();
  const [section, setSection] = useState<AdminPortalSection>(initialSection);
  const [teachers, setTeachers] = useState<AcademyTeacherRecord[]>([]);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    return subscribeAcademyTeachers(setTeachers);
  }, []);

  const todayId = getTodayDayId();
  const greeting = getTimeGreeting();
  const adminFirstName = (user?.displayName || '').trim().split(/\s+/)[0] || '';

  const activeTeachersCount = useMemo(
    () => teachers.filter((t) => t.status === 'active').length,
    [teachers]
  );
  const activeStudentsCount = useMemo(
    () => academyStudents.filter((s) => s.status === 'active').length,
    [academyStudents]
  );
  const unassignedCount = useMemo(
    () => academyStudents.filter((s) => s.status === 'active' && !s.teacherEmail).length,
    [academyStudents]
  );
  const todaySessions = useMemo(
    () => academySchedules.filter((s) => s.day === todayId),
    [academySchedules, todayId]
  );

  const navItems: PortalNavItem[] = [
    { id: 'overview', label: 'لوحة التحكم', icon: LayoutDashboard },
    { id: 'teachers', label: 'المعلمون', icon: GraduationCap, badge: activeTeachersCount },
    { id: 'students', label: 'الطلاب', icon: Users, badge: activeStudentsCount },
    { id: 'schedule', label: 'جدول الحصص العام', icon: CalendarDays, badge: todaySessions.length },
    { id: 'reports', label: 'أرشيف التقارير', icon: ClipboardCheck, badge: academyReports.length },
    { id: 'programs', label: 'برامج التدريس', icon: LayoutGrid, group: 'classroom' },
  ];

  const goToSection = (next: AdminPortalSection) => {
    playTabSwitch();
    setSection(next);
  };

  return (
    <AcademyPortalShell
      portalTitle="بوابة الإدارة"
      portalSubtitle="الإشراف العام على المعلمين والطلاب والحلقات"
      role="admin"
      navItems={navItems}
      activeSectionId={section}
      onSelectSection={(id) => setSection(id as AdminPortalSection)}
    >
      {section === 'overview' && (
        <div className="space-y-6">
          {/* Clean Direct-on-Silk Greeting Row (Zero Blue-Box-on-Blue Clash) */}
          <section className="flex flex-col justify-between gap-4 px-1 text-white sm:flex-row sm:items-end">
            <div>
              <div className="text-[13px] font-bold text-amber-200/95">
                {greeting}
                {adminFirstName ? ` يا ${adminFirstName}` : ''}
              </div>
              <h2
                className="mt-0.5 text-[26px] font-extrabold text-white drop-shadow-[0_2px_12px_rgba(0,12,64,0.35)] sm:text-[30px]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                نظرة عامة على الأكاديمية
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => goToSection('teachers')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-white px-4 py-2.5 text-[13px] font-extrabold text-[#00238F] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#F3F8FF]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>إضافة معلم</span>
              </button>
              <button
                type="button"
                onClick={() => goToSection('students')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/24 bg-white/12 px-4 py-2.5 text-[13px] font-extrabold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                <Users className="h-4 w-4 text-amber-200" aria-hidden="true" />
                <span>إضافة طالب</span>
              </button>
              <button
                type="button"
                onClick={() => goToSection('schedule')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/24 bg-white/12 px-4 py-2.5 text-[13px] font-extrabold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                <CalendarDays className="h-4 w-4 text-sky-200" aria-hidden="true" />
                <span>جدولة حصة</span>
              </button>
            </div>
          </section>

          {/* Crisp Porcelain KPI Strip with Hairline Grid Dividers */}
          <section
            aria-label="ملخص الأكاديمية"
            className="grid grid-cols-2 gap-px overflow-hidden rounded-[22px] bg-[#E7EFFC] shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)] lg:grid-cols-5"
          >
            <button
              type="button"
              onClick={() => goToSection('teachers')}
              className="bg-white px-4 py-4 text-right transition hover:bg-[#F6FAFF] sm:px-5"
            >
              <div className="text-[12px] font-bold text-slate-500">المعلمون النشطون</div>
              <div
                className="mt-1 text-[26px] font-extrabold tabular-nums text-[#00238F] sm:text-[28px]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {toArabicDigits(activeTeachersCount)}
              </div>
              <div className="mt-0.5 text-[11.5px] font-semibold text-slate-400">
                من {toArabicDigits(teachers.length)} مسجّل
              </div>
            </button>

            <button
              type="button"
              onClick={() => goToSection('students')}
              className="bg-white px-4 py-4 text-right transition hover:bg-[#F6FAFF] sm:px-5"
            >
              <div className="text-[12px] font-bold text-slate-500">الطلاب النشطون</div>
              <div
                className="mt-1 text-[26px] font-extrabold tabular-nums text-[#003CE0] sm:text-[28px]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {toArabicDigits(activeStudentsCount)}
              </div>
              <div className="mt-0.5 text-[11.5px] font-semibold text-slate-400">
                من {toArabicDigits(academyStudents.length)} حساب
              </div>
            </button>

            <button
              type="button"
              onClick={() => goToSection('students')}
              className="bg-white px-4 py-4 text-right transition hover:bg-[#F6FAFF] sm:px-5"
            >
              <div className="text-[12px] font-bold text-slate-500">بانتظار تعيين معلم</div>
              <div
                className="mt-1 text-[26px] font-extrabold tabular-nums text-amber-600 sm:text-[28px]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {toArabicDigits(unassignedCount)}
              </div>
              <div className="mt-0.5 text-[11.5px] font-semibold text-slate-400">بحاجة لتوزيع</div>
            </button>

            <button
              type="button"
              onClick={() => goToSection('schedule')}
              className="bg-white px-4 py-4 text-right transition hover:bg-[#F6FAFF] sm:px-5"
            >
              <div className="text-[12px] font-bold text-slate-500">حصص اليوم</div>
              <div
                className="mt-1 text-[26px] font-extrabold tabular-nums text-sky-700 sm:text-[28px]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {toArabicDigits(todaySessions.length)}
              </div>
              <div className="mt-0.5 text-[11.5px] font-semibold text-slate-400">
                من {toArabicDigits(academySchedules.length)} أسبوعياً
              </div>
            </button>

            <button
              type="button"
              onClick={() => goToSection('reports')}
              className="col-span-2 bg-white px-4 py-4 text-right transition hover:bg-[#F6FAFF] sm:px-5 lg:col-span-1"
            >
              <div className="text-[12px] font-bold text-slate-500">التقارير المشتركة</div>
              <div
                className="mt-1 text-[26px] font-extrabold tabular-nums text-emerald-700 sm:text-[28px]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {toArabicDigits(academyReports.length)}
              </div>
              <div className="mt-0.5 text-[11.5px] font-semibold text-slate-400">مرئية للطلاب</div>
            </button>
          </section>

          {/* Two-Column Overview — Immediately Above the Fold */}
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Today's Schedule */}
            <section className="overflow-hidden rounded-[22px] bg-white shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
              <header className="flex items-center justify-between border-b border-[#E8F0FC] bg-[#F8FBFF] px-5 py-4">
                <h3
                  className="text-[16px] font-extrabold text-[#00238F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  حصص اليوم ({toArabicDigits(todaySessions.length)})
                </h3>
                <button
                  type="button"
                  onClick={() => goToSection('schedule')}
                  className="text-[12.5px] font-extrabold text-[#0032C4] hover:underline"
                >
                  الجدول الكامل
                </button>
              </header>

              {todaySessions.length === 0 ? (
                <div className="px-5 py-10 text-center text-[13.5px] font-medium text-slate-500">
                  لا توجد حصص مجدولة اليوم حتى الآن.
                </div>
              ) : (
                <div className="divide-y divide-[#EFF4FC]">
                  {todaySessions.slice(0, 6).map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0">
                        <div className="truncate text-[14.5px] font-extrabold text-[#0A192F]">
                          {s.studentName}
                        </div>
                        <div className="mt-0.5 text-[12px] font-semibold text-slate-500">
                          {s.subjectKind === 'custom' && s.customSubject
                            ? s.customSubject
                            : SUBJECT_LABEL_MAP[s.subjectKind]}{' '}
                          · المعلم: {s.teacherName || 'غير محدد'}
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-extrabold tabular-nums text-[#0032C4]">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatTimeArabic12(s.startTime)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recent Reports */}
            <section className="overflow-hidden rounded-[22px] bg-white shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
              <header className="flex items-center justify-between border-b border-[#E8F0FC] bg-[#F8FBFF] px-5 py-4">
                <h3
                  className="text-[16px] font-extrabold text-[#00238F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  أحدث التقارير ({toArabicDigits(academyReports.length)})
                </h3>
                <button
                  type="button"
                  onClick={() => goToSection('reports')}
                  className="text-[12.5px] font-extrabold text-[#0032C4] hover:underline"
                >
                  كل التقارير
                </button>
              </header>

              {academyReports.length === 0 ? (
                <div className="px-5 py-10 text-center text-[13.5px] font-medium text-slate-500">
                  لم يتم حفظ تقارير مشتركة مع الطلاب بعد.
                </div>
              ) : (
                <div className="divide-y divide-[#EFF4FC]">
                  {academyReports.slice(0, 6).map((rep) => (
                    <div key={rep.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0">
                        <div className="truncate text-[14.5px] font-extrabold text-[#0A192F]">
                          {rep.studentName}
                        </div>
                        <div className="mt-0.5 truncate text-[12px] font-semibold text-slate-500">
                          {rep.surahSummary || 'تقرير حصة'} · {toArabicDigits(rep.sessionDate)}
                        </div>
                      </div>
                      <span className="shrink-0 text-[12.5px] font-extrabold text-[#0032C4]">
                        {RATING_LABELS[rep.overallRating] || 'ممتاز'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {section === 'teachers' && <AdminDashboard isActive embedded lockedTab="teachers" />}
      {section === 'students' && <AdminDashboard isActive embedded lockedTab="students" />}

      {section === 'schedule' && (
        <AcademyScheduleBoard mode="admin" onLaunchProgram={onOpenProgram} />
      )}

      {section === 'reports' && (
        <AcademyReportsArchive
          mode="admin"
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

export default AdminPortal;
