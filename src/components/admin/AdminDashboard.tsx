import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  GraduationCap,
  Mail,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  createAcademyStudent,
  createAcademyTeacher,
  deleteAcademyStudent,
  deleteAcademyTeacher,
  isValidEmailAddress,
  normalizeEmail,
  PRIMARY_ADMIN_EMAIL,
  subscribeAcademyTeachers,
  updateAcademyStudent,
  updateAcademyTeacher,
  type AcademyStudentRecord,
  type AcademyTeacherRecord,
} from '../../firebase/academyStore';
import { useFirebaseAuth } from '../../firebase/FirebaseProvider';
import { toArabicDigits } from '../../utils/mushafData';
import { STUDENT_LEVEL_LABELS, type StudentLevel } from '../students/studentStore';

type AdminTab = 'teachers' | 'students';

interface AdminDashboardProps {
  isActive?: boolean;
  embedded?: boolean;
  lockedTab?: AdminTab;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  embedded = false,
  lockedTab,
}) => {
  const { user, role, academyStudents, academyReports } = useFirebaseAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>(lockedTab ?? 'teachers');
  const [teachers, setTeachers] = useState<AcademyTeacherRecord[]>([]);
  const [teachersLoading, setTeachersLoading] = useState(true);

  useEffect(() => {
    if (lockedTab) {
      setActiveTab(lockedTab);
      setSearchQuery('');
    }
  }, [lockedTab]);
  const [searchQuery, setSearchQuery] = useState('');
  const [studentTeacherFilter, setStudentTeacherFilter] = useState<string>('all');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Teacher modal/drawer state
  const [showTeacherForm, setShowTeacherForm] = useState(false);
  const [editingTeacherEmail, setEditingTeacherEmail] = useState<string | null>(null);
  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  const [teacherSpecialty, setTeacherSpecialty] = useState('');
  const [teacherNotes, setTeacherNotes] = useState('');
  const [teacherSaving, setTeacherSaving] = useState(false);

  // Student modal/drawer state
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentLevel, setStudentLevel] = useState<StudentLevel>('memorization');
  const [studentTeacherEmail, setStudentTeacherEmail] = useState('');
  const [studentGoal, setStudentGoal] = useState('');
  const [studentNotes, setStudentNotes] = useState('');
  const [studentSaving, setStudentSaving] = useState(false);

  // Inline confirmation (avoids window.confirm inside iframe)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (role !== 'admin') return;
    setTeachersLoading(true);
    const unsub = subscribeAcademyTeachers(
      (list) => {
        setTeachers(list);
        setTeachersLoading(false);
      },
      () => {
        setTeachersLoading(false);
      }
    );
    return unsub;
  }, [role]);

  const activeTeachers = useMemo(
    () => teachers.filter((t) => t.status === 'active'),
    [teachers]
  );

  const teacherStudentCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of academyStudents) {
      if (s.status !== 'active' || !s.teacherEmail) continue;
      map.set(s.teacherEmail, (map.get(s.teacherEmail) || 0) + 1);
    }
    return map;
  }, [academyStudents]);

  const unassignedStudentsCount = useMemo(
    () => academyStudents.filter((s) => s.status === 'active' && !s.teacherEmail).length,
    [academyStudents]
  );

  const activeStudentsCount = useMemo(
    () => academyStudents.filter((s) => s.status === 'active').length,
    [academyStudents]
  );

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.specialty.toLowerCase().includes(q)
    );
  }, [teachers, searchQuery]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return academyStudents.filter((s) => {
      if (studentTeacherFilter === 'unassigned' && s.teacherEmail) return false;
      if (
        studentTeacherFilter !== 'all' &&
        studentTeacherFilter !== 'unassigned' &&
        s.teacherEmail !== studentTeacherFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.studentEmail.toLowerCase().includes(q) ||
        s.teacherName.toLowerCase().includes(q) ||
        s.teacherEmail.toLowerCase().includes(q)
      );
    });
  }, [academyStudents, searchQuery, studentTeacherFilter]);

  const notify = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const resetTeacherForm = () => {
    setEditingTeacherEmail(null);
    setTeacherName('');
    setTeacherEmail('');
    setTeacherSpecialty('');
    setTeacherNotes('');
    setShowTeacherForm(false);
  };

  const openEditTeacher = (t: AcademyTeacherRecord) => {
    setEditingTeacherEmail(t.email);
    setTeacherName(t.name);
    setTeacherEmail(t.email);
    setTeacherSpecialty(t.specialty);
    setTeacherNotes(t.notes);
    setShowTeacherForm(true);
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = normalizeEmail(teacherEmail);
    if (!teacherName.trim()) {
      notify('error', 'يرجى إدخال اسم المعلم.');
      return;
    }
    if (!isValidEmailAddress(cleanEmail)) {
      notify('error', 'يرجى إدخال بريد إلكتروني صحيح لحساب Google.');
      return;
    }

    setTeacherSaving(true);
    try {
      if (editingTeacherEmail) {
        await updateAcademyTeacher(editingTeacherEmail, {
          name: teacherName.trim(),
          specialty: teacherSpecialty.trim(),
          notes: teacherNotes.trim(),
        });
        notify('success', `تم تحديث بيانات المعلم "${teacherName.trim()}" بنجاح.`);
      } else {
        await createAcademyTeacher(
          {
            name: teacherName.trim(),
            email: cleanEmail,
            specialty: teacherSpecialty.trim(),
            notes: teacherNotes.trim(),
          },
          user?.email || PRIMARY_ADMIN_EMAIL
        );
        notify(
          'success',
          `تمت إضافة المعلم "${teacherName.trim()}". يمكنه الآن الدخول مباشرة بحساب Google.`
        );
      }
      resetTeacherForm();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'تعذّر حفظ بيانات المعلم.');
    } finally {
      setTeacherSaving(false);
    }
  };

  const handleToggleTeacherStatus = async (t: AcademyTeacherRecord) => {
    const nextStatus = t.status === 'active' ? 'disabled' : 'active';
    try {
      await updateAcademyTeacher(t.email, { status: nextStatus });
      notify(
        'success',
        nextStatus === 'active'
          ? `تم تفعيل حساب المعلم "${t.name}".`
          : `تم إيقاف حساب المعلم "${t.name}" مؤقتاً.`
      );
    } catch {
      notify('error', 'تعذّر تحديث حالة المعلم.');
    }
  };

  const handleDeleteTeacher = async (t: AcademyTeacherRecord) => {
    try {
      await deleteAcademyTeacher(t.email);
      setConfirmDeleteId(null);
      notify('success', `تم حذف المعلم "${t.name}" من القائمة.`);
    } catch {
      notify('error', 'تعذّر حذف المعلم.');
    }
  };

  const resetStudentForm = () => {
    setEditingStudentId(null);
    setStudentName('');
    setStudentEmail('');
    setStudentLevel('memorization');
    setStudentTeacherEmail('');
    setStudentGoal('');
    setStudentNotes('');
    setShowStudentForm(false);
  };

  const openEditStudent = (s: AcademyStudentRecord) => {
    setEditingStudentId(s.id);
    setStudentName(s.name);
    setStudentEmail(s.studentEmail);
    setStudentLevel(s.level);
    setStudentTeacherEmail(s.teacherEmail);
    setStudentGoal(s.goal);
    setStudentNotes(s.notes);
    setShowStudentForm(true);
  };

  const resolveTeacherMeta = (email: string) => {
    const clean = normalizeEmail(email);
    if (!clean) return { email: '', name: '', uid: '' };
    if (clean === PRIMARY_ADMIN_EMAIL) {
      return { email: PRIMARY_ADMIN_EMAIL, name: user?.displayName || 'الإدارة', uid: user?.uid || '' };
    }
    const found = teachers.find((t) => t.email === clean);
    return {
      email: clean,
      name: found?.name || clean.split('@')[0],
      uid: found?.uid || '',
    };
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = normalizeEmail(studentEmail);
    if (!studentName.trim()) {
      notify('error', 'يرجى إدخال اسم الطالب.');
      return;
    }
    if (!isValidEmailAddress(cleanEmail)) {
      notify('error', 'يرجى إدخال بريد إلكتروني صحيح لحساب Google الخاص بالطالب أو ولي الأمر.');
      return;
    }

    const teacherMeta = resolveTeacherMeta(studentTeacherEmail);
    setStudentSaving(true);
    try {
      if (editingStudentId) {
        await updateAcademyStudent(
          editingStudentId,
          {
            name: studentName.trim(),
            studentEmail: cleanEmail,
            level: studentLevel,
            teacherEmail: teacherMeta.email,
            teacherName: teacherMeta.name,
            teacherUid: teacherMeta.uid,
            goal: studentGoal.trim(),
            notes: studentNotes.trim(),
          },
          true
        );
        notify('success', `تم تحديث ملف الطالب "${studentName.trim()}" بنجاح.`);
      } else {
        await createAcademyStudent(
          {
            name: studentName.trim(),
            studentEmail: cleanEmail,
            level: studentLevel,
            teacherEmail: teacherMeta.email,
            teacherName: teacherMeta.name,
            teacherUid: teacherMeta.uid,
            goal: studentGoal.trim(),
            notes: studentNotes.trim(),
          },
          {
            email: user?.email || PRIMARY_ADMIN_EMAIL,
            uid: user?.uid || 'admin',
            role: 'admin',
          }
        );
        notify(
          'success',
          `تمت إضافة الطالب "${studentName.trim()}". يمكنه الآن الدخول بحساب Google المحدّد.`
        );
      }
      resetStudentForm();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'تعذّر حفظ بيانات الطالب.');
    } finally {
      setStudentSaving(false);
    }
  };

  const handleQuickReassignTeacher = async (
    student: AcademyStudentRecord,
    nextTeacherEmail: string
  ) => {
    const teacherMeta = resolveTeacherMeta(nextTeacherEmail);
    try {
      await updateAcademyStudent(
        student.id,
        {
          teacherEmail: teacherMeta.email,
          teacherName: teacherMeta.name,
          teacherUid: teacherMeta.uid,
        },
        true
      );
      notify(
        'success',
        teacherMeta.email
          ? `تم تعيين "${student.name}" للمعلم ${teacherMeta.name}.`
          : `تم إلغاء تعيين المعلم للطالب "${student.name}".`
      );
    } catch {
      notify('error', 'تعذّر تغيير المعلم المسؤول.');
    }
  };

  const handleToggleStudentStatus = async (student: AcademyStudentRecord) => {
    const nextStatus = student.status === 'active' ? 'archived' : 'active';
    try {
      await updateAcademyStudent(student.id, { status: nextStatus }, true);
      notify(
        'success',
        nextStatus === 'active'
          ? `تمت إعادة تفعيل حساب الطالب "${student.name}".`
          : `تمت أرشفة حساب الطالب "${student.name}".`
      );
    } catch {
      notify('error', 'تعذّر تحديث حالة الطالب.');
    }
  };

  const handleDeleteStudent = async (student: AcademyStudentRecord) => {
    try {
      await deleteAcademyStudent(student.id);
      setConfirmDeleteId(null);
      notify('success', `تم حذف الطالب "${student.name}".`);
    } catch {
      notify('error', 'تعذّر حذف الطالب.');
    }
  };

  if (role !== 'admin') {
    return (
      <main dir="rtl" className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-[22px] bg-white p-8 shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
          <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-[#0032C4]/45" aria-hidden="true" />
          <h2
            className="text-lg font-extrabold text-[#00238F]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            لوحة الإدارة مخصصة للمدير فقط
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            ليس لديك صلاحية للوصول إلى إعدادات الإدارة.
          </p>
        </div>
      </main>
    );
  }

  return (
    <div dir="rtl" className={embedded ? 'w-full' : 'mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6'}>
      {!embedded && (
        <section className="mb-6 grid grid-cols-2 divide-y divide-[#E7EFFC] overflow-hidden rounded-[22px] bg-white shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)] sm:grid-cols-4 sm:divide-x sm:divide-x-reverse sm:divide-y-0">
          <div className="px-5 py-4">
            <div className="text-[12.5px] font-bold text-slate-500">المعلمون النشطون</div>
            <div
              className="mt-1 text-[28px] font-extrabold tabular-nums text-[#00238F]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {toArabicDigits(activeTeachers.length)}
            </div>
            <div className="mt-0.5 text-[11.5px] text-slate-400">
              من إجمالي {toArabicDigits(teachers.length)} مسجّل
            </div>
          </div>

          <div className="px-5 py-4">
            <div className="text-[12.5px] font-bold text-slate-500">الطلاب النشطون</div>
            <div
              className="mt-1 text-[28px] font-extrabold tabular-nums text-[#003CE0]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {toArabicDigits(activeStudentsCount)}
            </div>
            <div className="mt-0.5 text-[11.5px] text-slate-400">
              من إجمالي {toArabicDigits(academyStudents.length)} ملف
            </div>
          </div>

          <div className="px-5 py-4">
            <div className="text-[12.5px] font-bold text-slate-500">بانتظار تعيين معلم</div>
            <div
              className="mt-1 text-[28px] font-extrabold tabular-nums text-amber-600"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {toArabicDigits(unassignedStudentsCount)}
            </div>
            <div className="mt-0.5 text-[11.5px] text-slate-400">طلاب بدون معلم حالي</div>
          </div>

          <div className="px-5 py-4">
            <div className="text-[12.5px] font-bold text-slate-500">التقارير المشتركة</div>
            <div
              className="mt-1 text-[28px] font-extrabold tabular-nums text-emerald-700"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {toArabicDigits(academyReports.length)}
            </div>
            <div className="mt-0.5 text-[11.5px] text-slate-400">مرئية في حسابات الطلاب</div>
          </div>
        </section>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`mb-5 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-[13.5px] font-bold ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Directory Workspace */}
      <section className="overflow-hidden rounded-[22px] bg-white shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
        {/* Toolbar Row */}
        <div className="flex flex-col gap-3 border-b border-[#E6EFFC] bg-[#F6FAFF] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          {lockedTab ? (
            <div
              className="flex items-center gap-2 text-[16.5px] font-extrabold text-[#00238F]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {lockedTab === 'teachers' ? (
                <>
                  <GraduationCap className="h-5 w-5 text-[#0032C4]" aria-hidden="true" />
                  <span>قائمة المعلمين ({toArabicDigits(teachers.length)})</span>
                </>
              ) : (
                <>
                  <Users className="h-5 w-5 text-[#0032C4]" aria-hidden="true" />
                  <span>قائمة طلاب الأكاديمية ({toArabicDigits(academyStudents.length)})</span>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('teachers');
                  setSearchQuery('');
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13.5px] font-extrabold transition ${
                  activeTab === 'teachers'
                    ? 'bg-gradient-to-l from-[#0032C4] to-[#0047FF] text-white shadow-sm'
                    : 'border border-[#C9DBFA] bg-white text-slate-700 hover:bg-[#EEF4FF]'
                }`}
              >
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                <span>المعلمون ({toArabicDigits(teachers.length)})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('students');
                  setSearchQuery('');
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13.5px] font-extrabold transition ${
                  activeTab === 'students'
                    ? 'bg-gradient-to-l from-[#0032C4] to-[#0047FF] text-white shadow-sm'
                    : 'border border-[#C9DBFA] bg-white text-slate-700 hover:bg-[#EEF4FF]'
                }`}
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>الطلاب ({toArabicDigits(academyStudents.length)})</span>
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64 sm:flex-initial">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeTab === 'teachers'
                    ? 'بحث باسم المعلم أو البريد...'
                    : 'بحث باسم الطالب أو البريد أو المعلم...'
                }
                className="w-full rounded-xl border border-[#C9DBFA] bg-white py-2 pl-3 pr-9 text-[13px] font-medium text-[#0A192F] placeholder:text-slate-400 focus:border-[#0047FF] focus:outline-none"
              />
            </div>

            {activeTab === 'students' && (
              <select
                value={studentTeacherFilter}
                onChange={(e) => setStudentTeacherFilter(e.target.value)}
                aria-label="تصفية حسب المعلم"
                className="!w-auto !rounded-xl !border !border-[#C9DBFA] !bg-white !px-3 !py-2 !text-[13px] font-bold text-[#00238F] focus:border-[#0047FF] focus:outline-none"
              >
                <option value="all">كل المعلمين</option>
                <option value="unassigned">بدون معلم</option>
                {teachers.map((t) => (
                  <option key={t.email} value={t.email}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => {
                if (activeTab === 'teachers') {
                  resetTeacherForm();
                  setShowTeacherForm(true);
                } else {
                  resetStudentForm();
                  setShowStudentForm(true);
                }
              }}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-4 py-2 text-[13px] font-extrabold text-white shadow-sm transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{activeTab === 'teachers' ? 'إضافة معلم' : 'إضافة طالب'}</span>
            </button>
          </div>
        </div>

        {/* Inline Add/Edit Teacher Form */}
        {activeTab === 'teachers' && showTeacherForm && (
          <form
            onSubmit={handleSaveTeacher}
            className="border-b border-[#E6EFFC] bg-[#F5F9FF] p-5"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3
                className="text-[16px] font-extrabold text-[#00238F]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {editingTeacherEmail ? 'تعديل بيانات المعلم' : 'إضافة معلم جديد بحساب Google'}
              </h3>
              <button
                type="button"
                onClick={resetTeacherForm}
                className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-[#00238F]"
                aria-label="إغلاق النموذج"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[12.5px] font-bold text-slate-700">
                  اسم المعلم *
                </label>
                <input
                  type="text"
                  required
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  placeholder="مثال: أ. محمود عبد الله"
                  className="w-full rounded-xl border border-[#C9DBFA] bg-white px-3.5 py-2 text-[13.5px] text-[#0A192F] focus:border-[#0047FF] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12.5px] font-bold text-slate-700">
                  بريد Google الإلكتروني *
                </label>
                <input
                  type="email"
                  dir="ltr"
                  required
                  disabled={Boolean(editingTeacherEmail)}
                  value={teacherEmail}
                  onChange={(e) => setTeacherEmail(e.target.value)}
                  placeholder="teacher@gmail.com"
                  className="w-full rounded-xl border border-[#C9DBFA] bg-white px-3.5 py-2 text-left font-mono text-[13px] text-[#0A192F] focus:border-[#0047FF] focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12.5px] font-bold text-slate-700">
                  التخصص (اختياري)
                </label>
                <input
                  type="text"
                  value={teacherSpecialty}
                  onChange={(e) => setTeacherSpecialty(e.target.value)}
                  placeholder="مثال: قرآن وتجويد / تأسيس قرائي"
                  className="w-full rounded-xl border border-[#C9DBFA] bg-white px-3.5 py-2 text-[13.5px] text-[#0A192F] focus:border-[#0047FF] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="mb-1 block text-[12.5px] font-bold text-slate-700">
                  ملاحظات إدارية (اختياري)
                </label>
                <input
                  type="text"
                  value={teacherNotes}
                  onChange={(e) => setTeacherNotes(e.target.value)}
                  placeholder="مواعيد العمل أو ملاحظات خاصة..."
                  className="w-full rounded-xl border border-[#C9DBFA] bg-white px-3.5 py-2 text-[13.5px] text-[#0A192F] focus:border-[#0047FF] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetTeacherForm}
                  className="rounded-xl border border-[#C9DBFA] bg-white px-4 py-2 text-[13px] font-bold text-slate-600 hover:bg-slate-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={teacherSaving}
                  className="rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-5 py-2 text-[13px] font-extrabold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
                >
                  {teacherSaving
                    ? 'جاري الحفظ...'
                    : editingTeacherEmail
                      ? 'حفظ التعديلات'
                      : 'تفعيل المعلم'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Inline Add/Edit Student Form */}
        {activeTab === 'students' && showStudentForm && (
          <form
            onSubmit={handleSaveStudent}
            className="border-b border-[#E6EFFC] bg-[#F5F9FF] p-5"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3
                className="text-[16px] font-extrabold text-[#00238F]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {editingStudentId ? 'تعديل حساب الطالب' : 'إضافة طالب جديد وربطه بحساب Google'}
              </h3>
              <button
                type="button"
                onClick={resetStudentForm}
                className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-[#00238F]"
                aria-label="إغلاق النموذج"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[12.5px] font-bold text-slate-700">
                  اسم الطالب *
                </label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="مثال: عمر أحمد"
                  className="w-full rounded-xl border border-[#C9DBFA] bg-white px-3.5 py-2 text-[13.5px] text-[#0A192F] focus:border-[#0047FF] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12.5px] font-bold text-slate-700">
                  بريد Google للطالب أو ولي الأمر *
                </label>
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="student@gmail.com"
                  className="w-full rounded-xl border border-[#C9DBFA] bg-white px-3.5 py-2 text-left font-mono text-[13px] text-[#0A192F] focus:border-[#0047FF] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12.5px] font-bold text-slate-700">
                  المسار التعليمي
                </label>
                <select
                  value={studentLevel}
                  onChange={(e) => setStudentLevel(e.target.value as StudentLevel)}
                  className="!rounded-xl !border !border-[#C9DBFA] !bg-white !px-3 !py-2 !text-[13px] font-bold text-[#00238F]"
                >
                  <option value="memorization">قرآن وتجويد</option>
                  <option value="foundation">تأسيس قرائي</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[12.5px] font-bold text-slate-700">
                  المعلم المسؤول
                </label>
                <select
                  value={studentTeacherEmail}
                  onChange={(e) => setStudentTeacherEmail(e.target.value)}
                  className="!rounded-xl !border !border-[#C9DBFA] !bg-white !px-3 !py-2 !text-[13px] font-bold text-[#00238F]"
                >
                  <option value="">— غير معيّن بعد —</option>
                  <option value={PRIMARY_ADMIN_EMAIL}>الإدارة ({PRIMARY_ADMIN_EMAIL})</option>
                  {activeTeachers.map((t) => (
                    <option key={t.email} value={t.email}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="mb-1 block text-[12.5px] font-bold text-slate-700">
                  الهدف التعليمي (اختياري)
                </label>
                <input
                  type="text"
                  value={studentGoal}
                  onChange={(e) => setStudentGoal(e.target.value)}
                  placeholder="مثال: إتمام جزء عمّ مع إتقان أحكام النون الساكنة"
                  className="w-full rounded-xl border border-[#C9DBFA] bg-white px-3.5 py-2 text-[13.5px] text-[#0A192F] focus:border-[#0047FF] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetStudentForm}
                  className="rounded-xl border border-[#C9DBFA] bg-white px-4 py-2 text-[13px] font-bold text-slate-600 hover:bg-slate-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={studentSaving}
                  className="rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-5 py-2 text-[13px] font-extrabold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
                >
                  {studentSaving
                    ? 'جاري الحفظ...'
                    : editingStudentId
                      ? 'حفظ التعديلات'
                      : 'إنشاء حساب الطالب'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Teachers Table / List */}
        {activeTab === 'teachers' && (
          <div className="overflow-x-auto">
            {teachersLoading ? (
              <div className="divide-y divide-[#EEF3FA] p-5">
                {[1, 2, 3].map((row) => (
                  <div key={row} className="flex items-center justify-between py-3.5">
                    <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
                    <div className="h-4 w-32 animate-pulse rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : filteredTeachers.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <UserPlus className="mx-auto mb-3 h-10 w-10 text-[#0047FF]/35" aria-hidden="true" />
                <div
                  className="text-[17px] font-extrabold text-[#00238F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {searchQuery ? 'لا توجد نتائج مطابقة للبحث' : 'لم تتم إضافة معلمين بعد'}
                </div>
                <p className="mx-auto mt-1 max-w-md text-[13.5px] text-slate-500">
                  أضف بريد Google لأي معلم ليتمكن من الدخول فوراً وإدارة طلابه وحلقاته من حسابه
                  الخاص.
                </p>
                {!searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      resetTeacherForm();
                      setShowTeacherForm(true);
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-4 py-2 text-[13px] font-extrabold text-white shadow-sm transition hover:brightness-110"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>إضافة أول معلم</span>
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full min-w-[680px] border-collapse text-right">
                <thead>
                  <tr className="border-b border-[#E8F0FC] bg-[#F8FBFF] text-[12px] font-extrabold text-slate-500">
                    <th className="px-5 py-3">المعلم</th>
                    <th className="px-4 py-3">بريد Google</th>
                    <th className="px-4 py-3">التخصص</th>
                    <th className="px-4 py-3 text-center">الطلاب</th>
                    <th className="px-4 py-3">الحالة</th>
                    <th className="px-5 py-3 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF4FC] text-[13.5px]">
                  {filteredTeachers.map((t) => {
                    const count = teacherStudentCountMap.get(t.email) || 0;
                    const confirming = confirmDeleteId === `t:${t.email}`;
                    return (
                      <tr key={t.email} className="transition hover:bg-[#F7FAFF]">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            {t.photoURL ? (
                              <img
                                src={t.photoURL}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="h-8 w-8 rounded-full border border-[#DCE5F2] object-cover"
                              />
                            ) : (
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF4FF] text-[13px] font-extrabold text-[#0032C4]">
                                {t.name.slice(0, 1)}
                              </div>
                            )}
                            <div>
                              <div className="font-extrabold text-[#0A192F]">{t.name}</div>
                              <div className="text-[11.5px] text-slate-400">
                                {t.uid ? 'تم ربط حساب Google' : 'بانتظار أول تسجيل دخول'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            dir="ltr"
                            className="inline-flex items-center gap-1.5 font-mono text-[12.5px] text-slate-600"
                          >
                            <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            {t.email}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">{t.specialty || '—'}</td>
                        <td className="px-4 py-3.5 text-center font-extrabold tabular-nums text-[#00238F]">
                          {toArabicDigits(count)}
                        </td>
                        <td className="px-4 py-3.5">
                          {t.status === 'active' ? (
                            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>نشط</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-amber-700">
                              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>موقوف</span>
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-left">
                          {confirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleDeleteTeacher(t)}
                                className="rounded-lg bg-rose-600 px-2.5 py-1 text-[12px] font-bold text-white hover:bg-rose-700"
                              >
                                تأكيد الحذف
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-bold text-slate-600"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditTeacher(t)}
                                title="تعديل بيانات المعلم"
                                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-[#EEF4FF] hover:text-[#0032C4]"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleToggleTeacherStatus(t)}
                                title={t.status === 'active' ? 'إيقاف الحساب مؤقتاً' : 'إعادة التفعيل'}
                                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-amber-50 hover:text-amber-700"
                              >
                                {t.status === 'active' ? (
                                  <UserMinus className="h-4 w-4" />
                                ) : (
                                  <UserCheck className="h-4 w-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(`t:${t.email}`)}
                                title="حذف المعلم"
                                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Students Table / List */}
        {activeTab === 'students' && (
          <div className="overflow-x-auto">
            {filteredStudents.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <Users className="mx-auto mb-3 h-10 w-10 text-[#0047FF]/35" aria-hidden="true" />
                <div
                  className="text-[17px] font-extrabold text-[#00238F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {searchQuery || studentTeacherFilter !== 'all'
                    ? 'لا يوجد طلاب مطابقون للتصفية'
                    : 'لم تتم إضافة طلاب بحسابات بعد'}
                </div>
                <p className="mx-auto mt-1 max-w-md text-[13.5px] text-slate-500">
                  أضف الطالب مع بريد Google الخاص به أو بولي أمره، وعيّن له معلمه ليظهر تلقائياً في
                  حساب المعلم ويتمكن الطالب من الدخول لحسابه.
                </p>
                {!searchQuery && studentTeacherFilter === 'all' && (
                  <button
                    type="button"
                    onClick={() => {
                      resetStudentForm();
                      setShowStudentForm(true);
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-4 py-2 text-[13px] font-extrabold text-white shadow-sm transition hover:brightness-110"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>إضافة أول طالب</span>
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full min-w-[740px] border-collapse text-right">
                <thead>
                  <tr className="border-b border-[#E8F0FC] bg-[#F8FBFF] text-[12px] font-extrabold text-slate-500">
                    <th className="px-5 py-3">الطالب</th>
                    <th className="px-4 py-3">بريد Google</th>
                    <th className="px-4 py-3">المسار</th>
                    <th className="px-4 py-3">المعلم المسؤول</th>
                    <th className="px-4 py-3">الحالة</th>
                    <th className="px-5 py-3 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF4FC] text-[13.5px]">
                  {filteredStudents.map((s) => {
                    const confirming = confirmDeleteId === `s:${s.id}`;
                    return (
                      <tr key={s.id} className="transition hover:bg-[#F7FAFF]">
                        <td className="px-5 py-3.5">
                          <div className="font-extrabold text-[#0A192F]">{s.name}</div>
                          {s.goal && (
                            <div className="max-w-[220px] truncate text-[11.5px] text-slate-400">
                              {s.goal}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            dir="ltr"
                            className="inline-flex items-center gap-1.5 font-mono text-[12.5px] text-slate-600"
                          >
                            <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            {s.studentEmail}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-bold text-slate-700">
                          {STUDENT_LEVEL_LABELS[s.level]}
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            aria-label={`تعيين معلم للطالب ${s.name}`}
                            value={s.teacherEmail}
                            onChange={(e) => void handleQuickReassignTeacher(s, e.target.value)}
                            className="!w-auto max-w-[180px] !rounded-lg !border !border-[#C9DBFA] !bg-white !px-2.5 !py-1 !text-[12.5px] font-bold text-[#00238F]"
                          >
                            <option value="">— بدون معلم —</option>
                            <option value={PRIMARY_ADMIN_EMAIL}>الإدارة</option>
                            {activeTeachers.map((t) => (
                              <option key={t.email} value={t.email}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3.5">
                          {s.status === 'active' ? (
                            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>نشط</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-slate-500">
                              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>مؤرشف</span>
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-left">
                          {confirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleDeleteStudent(s)}
                                className="rounded-lg bg-rose-600 px-2.5 py-1 text-[12px] font-bold text-white hover:bg-rose-700"
                              >
                                تأكيد الحذف
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-bold text-slate-600"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditStudent(s)}
                                title="تعديل بيانات الطالب"
                                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-[#EEF4FF] hover:text-[#0032C4]"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleToggleStudentStatus(s)}
                                title={s.status === 'active' ? 'أرشفة الحساب' : 'إعادة تفعيل الحساب'}
                                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-amber-50 hover:text-amber-700"
                              >
                                {s.status === 'active' ? (
                                  <UserMinus className="h-4 w-4" />
                                ) : (
                                  <UserCheck className="h-4 w-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(`s:${s.id}`)}
                                title="حذف الطالب"
                                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </section>

      {/* Admin Footnote — Clean Contrast over Royal Silk */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1 text-[12.5px] font-medium text-blue-100/85">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-amber-300" aria-hidden="true" />
          <span>
            الحساب الرئيسي للإدارة:{' '}
            <code dir="ltr" className="font-mono font-bold text-amber-200">
              {PRIMARY_ADMIN_EMAIL}
            </code>
          </span>
        </div>
        <span>
          أي معلم أو طالب تضيف بريده هنا يستطيع الدخول فوراً عبر زر «تسجيل الدخول بحساب Google».
        </span>
      </div>
    </div>
  );
};

export default AdminDashboard;
