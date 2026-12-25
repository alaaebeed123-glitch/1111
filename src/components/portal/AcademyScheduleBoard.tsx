import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Play,
  Plus,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  createAcademySchedule,
  deleteAcademySchedule,
  normalizeEmail,
  PRIMARY_ADMIN_EMAIL,
  updateAcademySchedule,
  type AcademyScheduleRecord,
} from '../../firebase/academyStore';
import { useFirebaseAuth } from '../../firebase/FirebaseProvider';
import { toArabicDigits } from '../../utils/mushafData';
import { playTabSwitch } from '../../utils/feedbackEffects';
import type {
  ScheduleDayId,
  ScheduleSessionStatus,
  ScheduleSubjectKind,
} from '../schedule/scheduleStore';
import {
  DAY_LABEL_MAP,
  findNextUpcomingSession,
  formatTimeArabic12,
  getTodayDayId,
  ORDERED_DAYS,
  STATUS_LABEL_MAP,
  SUBJECT_LABEL_MAP,
} from './portalScheduleUtils';
import type { AcademyProgramView } from '../../data/programCatalog';

interface AcademyScheduleBoardProps {
  mode: 'admin' | 'teacher' | 'student';
  onLaunchProgram?: (view: AcademyProgramView, studentId?: string) => void;
}

export const AcademyScheduleBoard: React.FC<AcademyScheduleBoardProps> = ({
  mode,
  onLaunchProgram,
}) => {
  const { user, academyStudents, academySchedules } = useFirebaseAuth();
  const todayId = getTodayDayId();

  const [selectedDay, setSelectedDay] = useState<'all' | ScheduleDayId>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [day, setDay] = useState<ScheduleDayId>(todayId);
  const [startTime, setStartTime] = useState('17:00');
  const [durationMin, setDurationMin] = useState(30);
  const [subjectKind, setSubjectKind] = useState<ScheduleSubjectKind>('mushaf');
  const [customSubject, setCustomSubject] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const canManage = mode === 'admin' || mode === 'teacher';
  const activeStudents = useMemo(
    () => academyStudents.filter((s) => s.status === 'active'),
    [academyStudents]
  );

  const nextMatch = useMemo(
    () => findNextUpcomingSession(academySchedules),
    [academySchedules]
  );

  const countsByDay = useMemo(() => {
    const map: Record<ScheduleDayId, number> = {
      saturday: 0,
      sunday: 0,
      monday: 0,
      tuesday: 0,
      wednesday: 0,
      thursday: 0,
      friday: 0,
    };
    for (const s of academySchedules) {
      map[s.day] = (map[s.day] || 0) + 1;
    }
    return map;
  }, [academySchedules]);

  const visibleDays = useMemo(
    () => (selectedDay === 'all' ? ORDERED_DAYS : ORDERED_DAYS.filter((d) => d.id === selectedDay)),
    [selectedDay]
  );

  const notify = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenStudent = activeStudents.find((s) => s.id === studentId);
    if (!chosenStudent) {
      notify('error', 'يرجى اختيار الطالب من القائمة أولاً.');
      return;
    }

    const teacherEmail =
      mode === 'teacher'
        ? normalizeEmail(user?.email)
        : normalizeEmail(chosenStudent.teacherEmail || user?.email || PRIMARY_ADMIN_EMAIL);
    const teacherName =
      mode === 'teacher'
        ? user?.displayName || user?.email?.split('@')[0] || 'المعلم'
        : chosenStudent.teacherName || user?.displayName || 'الإدارة';

    setSaving(true);
    try {
      await createAcademySchedule(
        {
          studentId: chosenStudent.id,
          studentName: chosenStudent.name,
          studentEmail: chosenStudent.studentEmail,
          teacherEmail,
          teacherName,
          day,
          startTime,
          durationMin,
          subjectKind,
          customSubject: subjectKind === 'custom' ? customSubject.trim() : undefined,
          note: note.trim(),
        },
        user?.email || PRIMARY_ADMIN_EMAIL
      );
      notify(
        'success',
        `تمت إضافة حصة «${chosenStudent.name}» يوم ${DAY_LABEL_MAP[day]} وستظهر تلقائياً في حسابه.`
      );
      setShowAddForm(false);
      setNote('');
      setCustomSubject('');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'تعذّر حفظ ميعاد الحصة.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (session: AcademyScheduleRecord, status: ScheduleSessionStatus) => {
    try {
      await updateAcademySchedule(session.id, { status });
    } catch {
      notify('error', 'تعذّر تحديث حالة الحصة.');
    }
  };

  const handleDelete = async (sessionId: string) => {
    try {
      await deleteAcademySchedule(sessionId);
      setConfirmDeleteId(null);
      notify('success', 'تم حذف الحصة من الجدول.');
    } catch {
      notify('error', 'تعذّر حذف الحصة.');
    }
  };

  const openSessionProgram = (subject: ScheduleSubjectKind, targetStudentId?: string) => {
    if (!onLaunchProgram) return;
    if (subject === 'custom') {
      onLaunchProgram('mushaf', targetStudentId);
    } else {
      onLaunchProgram(subject, targetStudentId);
    }
  };

  return (
    <div className="space-y-5">
      {/* Upcoming Class Spotlight — Crisp White Porcelain over Royal Silk */}
      {nextMatch && (
        <section className="flex flex-col justify-between gap-4 rounded-[22px] bg-white p-5 shadow-[0_16px_38px_-14px_rgba(0,16,74,0.4)] sm:flex-row sm:items-center sm:p-6">
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2 text-[12.5px] font-extrabold text-[#0032C4]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>الحصة القادمة · {nextMatch.relativeDayLabel}</span>
              {nextMatch.countdownLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700">{nextMatch.countdownLabel}</span>
                </>
              )}
            </div>
            <div
              className="text-[20px] font-extrabold text-[#00238F] sm:text-[22px]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {nextMatch.session.subjectKind === 'custom' && nextMatch.session.customSubject
                ? nextMatch.session.customSubject
                : SUBJECT_LABEL_MAP[nextMatch.session.subjectKind]}{' '}
              — {formatTimeArabic12(nextMatch.session.startTime)}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-semibold text-slate-600">
              <span>المدة: {toArabicDigits(nextMatch.session.durationMin)} دقيقة</span>
              <span aria-hidden="true">·</span>
              {mode === 'student' ? (
                <span>المعلم: {nextMatch.session.teacherName || 'المعلم'}</span>
              ) : (
                <span>الطالب: {nextMatch.session.studentName}</span>
              )}
              {nextMatch.session.note && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{nextMatch.session.note}</span>
                </>
              )}
            </div>
          </div>

          {onLaunchProgram && (
            <button
              type="button"
              onClick={() =>
                openSessionProgram(nextMatch.session.subjectKind, nextMatch.session.studentId)
              }
              className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-5 py-3 text-[13.5px] font-extrabold text-white shadow-sm transition hover:-translate-y-0.5 hover:brightness-110"
            >
              <Play className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>{mode === 'student' ? 'افتح برنامج الحصة' : 'ابدأ الحصة الآن'}</span>
            </button>
          )}
        </section>
      )}

      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-[13.5px] font-bold shadow-md backdrop-blur-md ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50/95 text-emerald-900'
              : 'border-rose-200 bg-rose-50/95 text-rose-900'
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

      {/* Day Filter Bar + Add Button */}
      <div className="flex flex-col gap-3 rounded-[22px] border border-white/60 bg-white/95 p-4 shadow-[0_18px_40px_-18px_rgba(0,18,86,0.38)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playTabSwitch();
              setSelectedDay('all');
            }}
            className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-[12.5px] font-extrabold transition ${
              selectedDay === 'all'
                ? 'bg-gradient-to-l from-[#0032C4] to-[#0047FF] text-white shadow-xs'
                : 'bg-[#EFF5FF] text-[#00238F] hover:bg-[#DFECFF]'
            }`}
          >
            الأسبوع كامل ({toArabicDigits(academySchedules.length)})
          </button>
          {ORDERED_DAYS.map((d) => {
            const active = selectedDay === d.id;
            const isToday = d.id === todayId;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  playTabSwitch();
                  setSelectedDay(d.id);
                }}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-xl px-3 py-2 text-[12.5px] font-bold transition ${
                  active
                    ? 'bg-gradient-to-l from-[#0032C4] to-[#0047FF] text-white shadow-xs'
                    : isToday
                      ? 'border border-amber-300 bg-amber-50 text-amber-900'
                      : 'bg-[#F4F8FF] text-slate-700 hover:bg-[#E4EEFF] hover:text-[#00238F]'
                }`}
              >
                <span>{d.label}</span>
                {countsByDay[d.id] > 0 && (
                  <span
                    className={`text-[11.5px] font-extrabold tabular-nums ${
                      active ? 'text-amber-200' : 'text-[#0032C4]'
                    }`}
                  >
                    ({toArabicDigits(countsByDay[d.id])})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-4 py-2.5 text-[13px] font-extrabold text-white shadow-sm transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>إضافة حصة للجدول</span>
          </button>
        )}
      </div>

      {/* Add Session Inline Form (Admin / Teacher) */}
      {canManage && showAddForm && (
        <form
          onSubmit={(e) => void handleCreateSession(e)}
          className="rounded-[22px] border border-white/65 bg-white/97 p-5 shadow-[0_20px_44px_-18px_rgba(0,18,86,0.42)] backdrop-blur-md"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3
              className="text-[16.5px] font-extrabold text-[#00238F]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              جدولة حصة أسبوعية جديدة (تظهر تلقائياً في حساب الطالب)
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-[#EFF5FF] hover:text-[#00238F]"
              aria-label="إغلاق"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {activeStudents.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-[13.5px] font-bold text-amber-900">
              أضف طالباً واحداً على الأقل بحساب Google أولاً من قسم «الطلاب»، ثم قم بجدولة حصصه هنا.
            </div>
          ) : (
            <>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">
                    الطالب *
                  </label>
                  <select
                    required
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="!rounded-xl !border !border-[#C9DBFA] !px-3 !py-2 !text-[13px] font-bold"
                  >
                    <option value="">اختر الطالب...</option>
                    {activeStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">اليوم *</label>
                  <select
                    value={day}
                    onChange={(e) => setDay(e.target.value as ScheduleDayId)}
                    className="!rounded-xl !border !border-[#C9DBFA] !px-3 !py-2 !text-[13px] font-bold"
                  >
                    {ORDERED_DAYS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">
                    وقت البدء *
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-xl border border-[#C9DBFA] bg-white px-3 py-2 font-mono text-[13px] text-[#0A192F] focus:border-[#0047FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">المدة</label>
                  <select
                    value={durationMin}
                    onChange={(e) => setDurationMin(Number(e.target.value))}
                    className="!rounded-xl !border !border-[#C9DBFA] !px-3 !py-2 !text-[13px] font-bold"
                  >
                    <option value={20}>{toArabicDigits(20)} دقيقة</option>
                    <option value={30}>{toArabicDigits(30)} دقيقة</option>
                    <option value={45}>{toArabicDigits(45)} دقيقة</option>
                    <option value={60}>{toArabicDigits(60)} دقيقة</option>
                    <option value={90}>{toArabicDigits(90)} دقيقة</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">
                    برنامج الحصة
                  </label>
                  <select
                    value={subjectKind}
                    onChange={(e) => setSubjectKind(e.target.value as ScheduleSubjectKind)}
                    className="!rounded-xl !border !border-[#C9DBFA] !px-3 !py-2 !text-[13px] font-bold"
                  >
                    <option value="mushaf">المصحف الشريف</option>
                    <option value="tajweed">برنامج التجويد</option>
                    <option value="reading">التدريب القرائي</option>
                    <option value="books">المكتبة والكتب</option>
                    <option value="whiteboard">السبورة التفاعلية</option>
                    <option value="custom">مادة مخصصة</option>
                  </select>
                </div>
              </div>

              <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-end">
                {subjectKind === 'custom' && (
                  <div className="sm:w-56">
                    <label className="mb-1 block text-[12px] font-bold text-slate-700">
                      اسم المادة
                    </label>
                    <input
                      type="text"
                      value={customSubject}
                      onChange={(e) => setCustomSubject(e.target.value)}
                      placeholder="مثال: مراجعة جزء تبارك"
                      className="w-full rounded-xl border border-[#C9DBFA] bg-white px-3 py-2 text-[13px] text-[#0A192F] focus:border-[#0047FF] focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex-1">
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">
                    ملاحظة أو رابط الحصة (اختياري)
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="مثال: تسميع سورة الملك + تطبيق الإدغام"
                    className="w-full rounded-xl border border-[#C9DBFA] bg-white px-3 py-2 text-[13px] text-[#0A192F] focus:border-[#0047FF] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="whitespace-nowrap rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-5 py-2.5 text-[13px] font-extrabold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
                >
                  {saving ? 'جاري الحفظ...' : 'حفظ الحصة'}
                </button>
              </div>
            </>
          )}
        </form>
      )}

      {/* Weekly Timetable Cards */}
      {academySchedules.length === 0 ? (
        <div className="rounded-[22px] border border-white/60 bg-white/95 px-6 py-14 text-center shadow-[0_18px_40px_-18px_rgba(0,18,86,0.38)] backdrop-blur-md">
          <CalendarDays className="mx-auto mb-3 h-10 w-10 text-[#0047FF]/35" aria-hidden="true" />
          <div
            className="text-[18px] font-extrabold text-[#00238F]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {mode === 'student'
              ? 'لم يتم تحديد جدول حصصك الأسبوعي بعد'
              : 'لا توجد حصص مجدولة حتى الآن'}
          </div>
          <p className="mx-auto mt-1.5 max-w-md text-[13.5px] text-slate-600">
            {mode === 'student'
              ? 'بمجرد أن يضيف معلمك أو الإدارة مواعيد حصصك الأسبوعية، ستظهر هنا تلقائياً مع تذكير بحصتك القادمة.'
              : 'أضف مواعيد حصص طلابك الأسبوعية هنا لتظهر مباشرة في حساب كل طالب ومعلم.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleDays.map((d) => {
            const daySessions = academySchedules.filter((s) => s.day === d.id);
            if (selectedDay === 'all' && daySessions.length === 0) return null;
            const isToday = d.id === todayId;

            return (
              <section
                key={d.id}
                className={`overflow-hidden rounded-[22px] border bg-white/96 shadow-[0_18px_40px_-18px_rgba(0,18,86,0.38)] backdrop-blur-md ${
                  isToday ? 'border-amber-300/80 ring-1 ring-amber-300/40' : 'border-white/60'
                }`}
              >
                <header
                  className={`flex items-center justify-between border-b px-5 py-3.5 ${
                    isToday
                      ? 'border-amber-200/80 bg-[#FFFDF5]'
                      : 'border-[#E8F0FC] bg-[#F8FBFF]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[16px] font-extrabold text-[#00238F]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {d.label}
                    </span>
                    {isToday && (
                      <span className="text-[12px] font-extrabold text-amber-700">
                        · اليوم
                      </span>
                    )}
                  </div>
                  <span className="text-[12.5px] font-bold tabular-nums text-slate-500">
                    {toArabicDigits(daySessions.length)}{' '}
                    {daySessions.length === 1 ? 'حصة' : 'حصص'}
                  </span>
                </header>

                {daySessions.length === 0 ? (
                  <div className="px-4 py-6 text-center text-[13px] text-slate-400">
                    لا توجد حصص مجدولة يوم {d.label}.
                  </div>
                ) : (
                  <div className="divide-y divide-[#EDF3FC]">
                    {daySessions.map((session) => {
                      const subjectTitle =
                        session.subjectKind === 'custom' && session.customSubject
                          ? session.customSubject
                          : SUBJECT_LABEL_MAP[session.subjectKind];
                      const confirming = confirmDeleteId === session.id;

                      return (
                        <div key={session.id} className="p-4 transition hover:bg-[#F7FAFF]">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-baseline gap-2">
                                <span className="text-[15px] font-extrabold text-[#0A192F]">
                                  {mode === 'student' ? subjectTitle : session.studentName}
                                </span>
                                <span aria-hidden="true" className="text-slate-300">
                                  ·
                                </span>
                                <span className="inline-flex items-center gap-1 text-[13px] font-extrabold tabular-nums text-[#0032C4]">
                                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                  {formatTimeArabic12(session.startTime)}
                                </span>
                                <span className="text-[12px] font-semibold text-slate-500">
                                  ({toArabicDigits(session.durationMin)} د)
                                </span>
                              </div>

                              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-slate-600">
                                {mode !== 'student' && (
                                  <span className="inline-flex items-center gap-1 font-semibold">
                                    <BookOpen className="h-3.5 w-3.5 text-[#0047FF]" aria-hidden="true" />
                                    {subjectTitle}
                                  </span>
                                )}
                                {(mode === 'student' || mode === 'admin') && session.teacherName && (
                                  <span className="inline-flex items-center gap-1 font-semibold">
                                    <UserCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                                    المعلم: {session.teacherName}
                                  </span>
                                )}
                              </div>

                              {session.note && (
                                <p className="mt-1.5 text-[12.5px] text-slate-500">{session.note}</p>
                              )}
                            </div>

                            <div className="flex shrink-0 flex-col items-end gap-1.5">
                              {canManage ? (
                                <>
                                  <select
                                    aria-label="حالة الحصة"
                                    value={session.status}
                                    onChange={(e) =>
                                      void handleStatusChange(
                                        session,
                                        e.target.value as ScheduleSessionStatus
                                      )
                                    }
                                    className="!w-auto !rounded-lg !border !border-[#C9DBFA] !px-2 !py-1 !text-[11.5px] font-bold"
                                  >
                                    <option value="scheduled">مجدولة</option>
                                    <option value="done">تمت</option>
                                    <option value="postponed">مؤجلة</option>
                                    <option value="absent">غياب</option>
                                  </select>

                                  <div className="flex items-center gap-1">
                                    {onLaunchProgram && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openSessionProgram(session.subjectKind, session.studentId)
                                        }
                                        className="rounded-lg bg-[#EEF4FF] px-2.5 py-1 text-[11.5px] font-extrabold text-[#0032C4] transition hover:bg-[#DCE9FF]"
                                      >
                                        بدء
                                      </button>
                                    )}
                                    {confirming ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => void handleDelete(session.id)}
                                          className="rounded-lg bg-rose-600 px-2 py-1 text-[11.5px] font-bold text-white"
                                        >
                                          تأكيد
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteId(null)}
                                          className="rounded-lg border border-slate-200 px-2 py-1 text-[11.5px] font-bold text-slate-600"
                                        >
                                          إلغاء
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(session.id)}
                                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                        title="حذف الحصة"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </>
                              ) : (
                                <span
                                  className={`text-[12px] font-extrabold ${
                                    session.status === 'done'
                                      ? 'text-emerald-700'
                                      : session.status === 'postponed'
                                        ? 'text-amber-700'
                                        : 'text-[#0032C4]'
                                  }`}
                                >
                                  {STATUS_LABEL_MAP[session.status]}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AcademyScheduleBoard;
