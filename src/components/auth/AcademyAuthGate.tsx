import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Check,
  Copy,
  GraduationCap,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { SafaraTypographyLogo } from '../SafaraTypographyLogo';
import { SilkWaveBackground } from '../SilkWaveBackground';
import { useFirebaseAuth } from '../../firebase/FirebaseProvider';
import { playTabSwitch } from '../../utils/feedbackEffects';

type PreviewRoleTab = 'admin' | 'teacher' | 'student';

const ROLE_DESCRIPTIONS: Record<
  PreviewRoleTab,
  {
    title: string;
    subtitle: string;
    highlights: string[];
  }
> = {
  student: {
    title: 'دخول الطالب',
    subtitle: 'حسابك الشخصي لمتابعة الحفظ والمراجعة ومواعيد حصصك وتقاريرك.',
    highlights: [
      'معرفة ميعاد حصتك القادمة وجدولك الأسبوعي في لمحة واحدة',
      'استكمال القراءة مباشرة من آخر سورة أو درس توقفت عنده',
      'عرض تقارير الحصص وواجباتك ومواضع التركيز في المصحف بخصوصية تامة',
    ],
  },
  teacher: {
    title: 'دخول المعلم',
    subtitle: 'بيئة التدريس الكاملة وإدارة طلابك وحلقاتك وتقاريرهم.',
    highlights: [
      'المصحف، التجويد، التأسيس القرائي، المكتبة والسبورة التفاعلية',
      'إدارة طلابك المعيّنين لك والجدول الأسبوعي وإرسال التقارير لحظياً',
      'حفظ سحابي تلقائي ومزامنة فورية على جميع أجهزتك',
    ],
  },
  admin: {
    title: 'دخول الإدارة',
    subtitle: 'إدارة حسابات المعلمين والطلاب وتنظيم الحلقات والجدول العام.',
    highlights: [
      'إضافة وتفعيل أو إيقاف حسابات المعلمين عبر بريد Google',
      'إضافة الطلاب وتوزيعهم على المعلمين ومتابعة جدول الحصص العام',
      'وصول كامل إلى أرشيف التقارير وجميع البرامج التعليمية',
    ],
  },
};

function GoogleMark() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.87-3a7.17 7.17 0 0 1-10.68-3.77H1.4v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.4 14.33a7.22 7.22 0 0 1 0-4.66V6.58H1.4a12 12 0 0 0 0 10.84l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0 7.31 0 3.25 2.69 1.4 6.58l4 3.09A7.16 7.16 0 0 1 12 4.75Z"
      />
    </svg>
  );
}

export const AcademyAuthGate: React.FC = () => {
  const {
    authReady,
    user,
    roleLoading,
    identity,
    authError,
    clearAuthError,
    signInWithGoogle,
    signOutUser,
    refreshIdentity,
  } = useFirebaseAuth();

  const [selectedTab, setSelectedTab] = useState<PreviewRoleTab>('student');
  const [signingIn, setSigningIn] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // 1. Initial Auth / Role resolution loading state
  if (!authReady || (user && roleLoading)) {
    return (
      <div
        dir="rtl"
        className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden bg-transparent px-4"
      >
        <SilkWaveBackground />
        <div className="relative z-10 flex flex-col items-center gap-5 text-center">
          <SafaraTypographyLogo size="lg" showTagline={false} interactive={false} />
          <div className="lesson-title-deco-line" aria-hidden="true">
            <span className="deco-line-half" />
            <span className="deco-rosette">✦</span>
            <span className="deco-line-half deco-line-r" />
          </div>
          <div className="flex items-center gap-2.5 text-[15px] font-bold text-white/95">
            <RefreshCw className="h-4 w-4 animate-spin text-amber-300" aria-hidden="true" />
            <span>جاري التحقق من الحساب وتجهيز البوابة...</span>
          </div>
        </div>
      </div>
    );
  }

  // 2. Signed-in user whose Google email is not yet assigned a role (or disabled/archived)
  if (user) {
    const email = user.email || '';
    const isDisabledTeacher = Boolean(identity?.isDisabledTeacher);
    const isArchivedStudent = Boolean(identity?.isArchivedStudent);

    const statusTitle = isDisabledTeacher
      ? 'حساب المعلم موقوف مؤقتاً'
      : isArchivedStudent
        ? 'ملف الطالب مؤرشف حالياً'
        : 'حسابك بانتظار التفعيل في المنصة';

    const statusBody = isDisabledTeacher
      ? 'تم إيقاف صلاحية الدخول لهذا الحساب من قِبل الإدارة. يرجى التواصل مع مدير المنصة لإعادة تفعيله.'
      : isArchivedStudent
        ? 'ملفك الدراسي مؤرشف حالياً لدى الإدارة. يرجى التواصل مع معلمك أو الإدارة لإعادة تفعيل الحساب.'
        : 'تم تسجيل دخولك بنجاح بحساب Google، لكن بريدك الإلكتروني غير مسجّل بعد كمعلم أو طالب في المنصة. أرسل بريدك أدناه إلى الإدارة أو معلمك ليتم إضافتك فوراً.';

    const handleCopyEmail = async () => {
      if (!email) return;
      try {
        await navigator.clipboard.writeText(email);
        setCopiedEmail(true);
        window.setTimeout(() => setCopiedEmail(false), 2200);
      } catch {
        // Fallback ignored
      }
    };

    return (
      <div dir="rtl" className="fixed inset-0 z-40 overflow-y-auto bg-transparent">
        <SilkWaveBackground />
        <div className="relative z-10 flex min-h-full w-full items-center justify-center px-4 py-10">
          <div className="w-full max-w-lg overflow-hidden rounded-[26px] border border-white/35 bg-white/97 shadow-[0_28px_80px_rgba(0,14,72,0.5)] backdrop-blur-xl">
            <div className="bg-gradient-to-l from-[#002294] via-[#003BE0] to-[#0D5BFF] px-7 py-6 text-white">
              <div className="flex items-center justify-between gap-4">
                <SafaraTypographyLogo size="sm" showTagline={false} interactive={false} />
                <span className="text-[12.5px] font-extrabold text-amber-200">
                  ✦ بانتظار التفعيل
                </span>
              </div>
            </div>

            <div className="p-7 text-right">
              <div className="mb-5 flex items-center gap-3.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-full border-2 border-[#0047FF]/25 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF4FF] text-lg font-extrabold text-[#0032C4]">
                    {(user.displayName || email || '؟').slice(0, 1)}
                  </div>
                )}
                <div className="min-w-0">
                  <h1
                    className="text-[20px] font-extrabold text-[#0A192F]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {statusTitle}
                  </h1>
                  <p className="truncate text-[13px] font-semibold text-slate-500">
                    مرحباً {user.displayName || 'بك'}
                  </p>
                </div>
              </div>

              <p className="mb-5 text-[14px] leading-relaxed text-slate-600">{statusBody}</p>

              {email && (
                <div className="mb-6 rounded-2xl border border-[#D8E5FA] bg-[#F5F9FF] p-3.5">
                  <div className="mb-1 text-[12px] font-bold text-slate-500">
                    البريد الإلكتروني المسجّل به حالياً
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <code
                      dir="ltr"
                      className="truncate font-mono text-[13.5px] font-semibold text-[#00238F]"
                    >
                      {email}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#C6DAFA] bg-white px-3 py-1.5 text-[12.5px] font-bold text-[#0032C4] transition hover:bg-[#EEF4FF]"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          <span className="text-emerald-700">تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>نسخ البريد</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={refreshing}
                  onClick={async () => {
                    setRefreshing(true);
                    try {
                      await refreshIdentity();
                    } finally {
                      setRefreshing(false);
                    }
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-4 py-3 text-[14px] font-extrabold text-white shadow-md transition hover:brightness-110 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{refreshing ? 'جاري التحقق...' : 'تحديث حالة الحساب'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D8E5FA] bg-white px-4 py-3 text-[14px] font-bold text-slate-700 transition hover:bg-[#F5F9FF]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>تبديل الحساب</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. Signed-out Royal Silk Multi-Role Academy Login Screen
  const activeRoleCopy = ROLE_DESCRIPTIONS[selectedTab];

  return (
    <div dir="rtl" className="fixed inset-0 z-40 overflow-y-auto bg-transparent">
      <SilkWaveBackground />

      <div className="relative z-10 flex min-h-full w-full items-center justify-center px-4 py-8 sm:px-6">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-[26px] border border-white/28 bg-white shadow-[0_30px_80px_rgba(0,14,72,0.48)] lg:grid-cols-12">
          {/* Right Royal Brand Column (appears below sign-in on mobile so login CTA is immediately visible) */}
          <section className="order-2 relative flex flex-col justify-between bg-gradient-to-br from-[#001D7E] via-[#0036CC] to-[#0D5BFF] p-7 text-white sm:p-9 lg:order-1 lg:col-span-6">
            <div>
              <div className="mb-5">
                <SafaraTypographyLogo
                  size="lg"
                  showTagline={true}
                  interactive={false}
                  instanceId="auth-gate-brand-logo"
                />
              </div>

              <h1
                className="mb-2.5 text-[24px] font-extrabold leading-snug text-white sm:text-[28px]"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                منصة تعليم القرآن الكريم والتجويد والقراءة العربية
              </h1>

              <div className="mb-4 flex items-center gap-3 text-amber-300/90" aria-hidden="true">
                <span className="h-px flex-1 bg-gradient-to-l from-amber-300/55 to-transparent" />
                <span className="text-xs leading-none">✦</span>
                <span className="h-px flex-1 bg-gradient-to-r from-amber-300/55 to-transparent" />
              </div>

              <p className="mb-5 text-[14px] leading-relaxed text-blue-50/90">
                بوابة موحّدة تجمع الإدارة والمعلمين والطلاب، يحفظ فيها كل طالب مساره ومواعيد حصصه
                وتقاريره، ويدير فيها كل معلم حلقاته بوضوح.
              </p>

              <div className="divide-y divide-white/14 border-y border-white/15">
                <div className="flex items-start gap-3 py-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-300/18 text-amber-200">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-[14px] font-extrabold text-white">بوابة الإدارة</div>
                    <div className="text-[12.5px] text-blue-100/85">
                      اعتماد المعلمين وإضافة الطلاب وتنظيم الحلقات والجدول العام.
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 py-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-300/18 text-sky-100">
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-[14px] font-extrabold text-white">بوابة المعلم</div>
                    <div className="text-[12.5px] text-blue-100/85">
                      برامج الشرح التفاعلي الكاملة وملفات وتقارير طلابك في مكان واحد.
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 py-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-300/18 text-emerald-100">
                    <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-[14px] font-extrabold text-white">بوابة الطالب</div>
                    <div className="text-[12.5px] text-blue-100/85">
                      مصحفك ومواضع توقفك وجدول حصصك وتقاريرك في حسابك الخاص.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              className="mt-5 text-center text-[16px] font-bold tracking-wide text-amber-200/90"
              style={{ fontFamily: 'var(--font-quran)' }}
            >
              ﴿ الَّذِينَ آتَيْنَاهُمُ الْكِتَابَ يَتْلُونَهُ حَقَّ تِلَاوَتِهِ ﴾
            </div>
          </section>

          {/* Left Sign-In Form Column (first on mobile) */}
          <section className="order-1 flex flex-col justify-between bg-[#F7FAFF] p-7 sm:p-10 lg:order-2 lg:col-span-6">
            <div>
              <div className="mb-6">
                <h2
                  className="text-[24px] font-extrabold text-[#00238F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  تسجيل الدخول إلى المنصة
                </h2>
                <p className="mt-1.5 text-[14px] text-slate-600">
                  اختر نوع حسابك للتعرف على صلاحياتك، ثم سجّل الدخول بحساب Google الخاص بك.
                </p>
              </div>

              {/* Clean Segmented Role Guide Tabs */}
              <div
                role="tablist"
                aria-label="أنواع الحسابات"
                className="mb-6 grid grid-cols-3 rounded-2xl border border-[#D4E2FA] bg-white p-1.5 shadow-xs"
              >
                {(
                  [
                    { id: 'student', label: 'طالب', icon: BookOpenCheck },
                    { id: 'teacher', label: 'معلم', icon: GraduationCap },
                    { id: 'admin', label: 'الإدارة', icon: ShieldCheck },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = selectedTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        playTabSwitch();
                        setSelectedTab(tab.id);
                      }}
                      className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-[13.5px] font-extrabold transition ${
                        active
                          ? 'bg-gradient-to-l from-[#0032C4] to-[#0047FF] text-white shadow-sm'
                          : 'text-slate-600 hover:bg-[#EFF5FF] hover:text-[#00238F]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Role Summary Box */}
              <div className="mb-7 rounded-2xl border border-[#D8E5FA] bg-white p-5 shadow-[0_10px_24px_-16px_rgba(0,40,160,0.22)]">
                <div
                  className="text-[17px] font-extrabold text-[#00238F]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {activeRoleCopy.title}
                </div>
                <p className="mt-1 text-[13.5px] text-slate-600">{activeRoleCopy.subtitle}</p>
                <ul className="mt-4 space-y-2.5 text-[13px] font-semibold text-slate-700">
                  {activeRoleCopy.highlights.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]"
                        strokeWidth={2.6}
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-semibold text-rose-800"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                    <span>{authError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={clearAuthError}
                    className="text-sm font-bold text-rose-500 hover:text-rose-800"
                    aria-label="إغلاق التنبيه"
                  >
                    ×
                  </button>
                </div>
              )}

              <button
                type="button"
                id="academy-google-signin-btn"
                disabled={signingIn}
                onClick={async () => {
                  setSigningIn(true);
                  try {
                    await signInWithGoogle();
                  } finally {
                    setSigningIn(false);
                  }
                }}
                className="flex w-full items-center justify-center gap-3 rounded-2xl border border-[#BDD3FA] bg-white px-5 py-3.5 text-[15.5px] font-extrabold text-[#00238F] shadow-[0_12px_28px_-14px_rgba(0,40,160,0.3)] transition hover:-translate-y-0.5 hover:border-[#0047FF] hover:bg-[#F3F8FF] active:translate-y-0 disabled:opacity-60"
              >
                {signingIn ? (
                  <RefreshCw className="h-5 w-5 animate-spin text-[#0032C4]" aria-hidden="true" />
                ) : (
                  <GoogleMark />
                )}
                <span>{signingIn ? 'جاري فتح نافذة Google...' : 'تسجيل الدخول بحساب Google'}</span>
              </button>

              <p className="mt-4 text-center text-[12.5px] leading-relaxed text-slate-500">
                يتعرّف النظام تلقائياً على دورك (إدارة أو معلم أو طالب) بمجرد تسجيل الدخول ببريدك
                المعتمد في المنصة.
              </p>
            </div>

            <div className="mt-8 border-t border-[#DFEAFA] pt-4 text-center text-[12px] font-medium text-slate-500">
              دخول آمن ومشفّر عبر Google — بدون الحاجة لحفظ كلمات مرور إضافية
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AcademyAuthGate;
