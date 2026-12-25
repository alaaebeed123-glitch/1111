import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Cloud,
  GraduationCap,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { ACADEMY_ROLE_LABELS } from './academyStore';
import { useFirebaseAuth } from './FirebaseProvider';

function formatSyncTime(ts: number | null): string {
  if (!ts) return 'لم تتم المزامنة بعد';
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return 'الآن';
  }
}

interface CloudAuthButtonProps {
  onOpenAdmin?: () => void;
}

export function CloudAuthButton({ onOpenAdmin }: CloudAuthButtonProps) {
  const {
    authReady,
    user,
    role,
    identity,
    syncState,
    lastSyncedAt,
    authError,
    clearAuthError,
    signInWithGoogle,
    signOutUser,
    syncNow,
  } = useFirebaseAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  if (!authReady) return null;

  if (!user) {
    return (
      <div className="relative flex-shrink-0">
        <button
          type="button"
          id="firebase-google-signin-btn"
          disabled={signingIn}
          onClick={async () => {
            setSigningIn(true);
            try {
              await signInWithGoogle();
            } finally {
              setSigningIn(false);
            }
          }}
          className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/25 bg-white/12 px-3 text-[13px] font-bold text-white shadow-sm backdrop-blur-md transition hover:border-amber-200/60 hover:bg-white/20 disabled:opacity-60"
          title="تسجيل الدخول بحساب Google"
        >
          <LogIn className="h-4 w-4 text-amber-200" strokeWidth={2.2} aria-hidden="true" />
          <span className="whitespace-nowrap">
            {signingIn ? 'جاري الدخول...' : 'تسجيل الدخول'}
          </span>
        </button>
        {authError && (
          <div
            role="alert"
            dir="rtl"
            className="absolute left-0 top-[calc(100%+8px)] z-[200] w-64 rounded-xl border border-rose-200 bg-white p-2.5 text-right text-[12px] font-semibold text-rose-800 shadow-lg"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-1.5">
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-rose-600" aria-hidden="true" />
                <span>{authError}</span>
              </div>
              <button
                type="button"
                onClick={clearAuthError}
                className="text-xs font-bold text-slate-400 hover:text-slate-700"
                aria-label="إغلاق"
              >
                ×
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const displayName =
    (role === 'student' && identity?.studentProfile?.name) ||
    (role === 'teacher' && identity?.teacherProfile?.name) ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'الحساب';

  const roleLabel = ACADEMY_ROLE_LABELS[role];

  const RoleIcon =
    role === 'admin' ? ShieldCheck : role === 'teacher' ? GraduationCap : BookOpen;

  const statusIcon =
    syncState === 'syncing' ? (
      <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-200" aria-hidden="true" />
    ) : syncState === 'synced' ? (
      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
    ) : syncState === 'error' ? (
      <AlertCircle className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
    ) : (
      <RoleIcon className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
    );

  return (
    <div ref={wrapRef} className="relative flex-shrink-0">
      <button
        type="button"
        id="firebase-cloud-status-btn"
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        onClick={() => setMenuOpen((prev) => !prev)}
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/25 bg-white/12 px-2.5 text-[12.5px] font-bold text-white shadow-sm backdrop-blur-md transition hover:border-amber-200/60 hover:bg-white/20"
        title={`${displayName} — ${roleLabel}`}
      >
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt=""
            className="h-5 w-5 rounded-full border border-white/40 object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-300/25 text-[10px] font-extrabold text-amber-100">
            {displayName.slice(0, 1)}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          {statusIcon}
          <span className="hidden sm:inline">{roleLabel}</span>
        </span>
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute left-0 top-[calc(100%+8px)] z-[200] w-64 rounded-2xl border border-[#DCE8FC] bg-white p-3 text-right text-[#0A192F] shadow-[0_20px_44px_-14px_rgba(0,16,74,0.42)]"
          dir="rtl"
        >
          <div className="mb-2.5 border-b border-[#E8F0FC] pb-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <div className="truncate text-[13.5px] font-extrabold text-[#00238F]">
                {displayName}
              </div>
              <span className="shrink-0 text-[11.5px] font-extrabold text-[#0032C4]">
                {roleLabel}
              </span>
            </div>
            {user.email && (
              <div className="mt-0.5 truncate text-[11.5px] font-medium text-slate-500" dir="ltr">
                {user.email}
              </div>
            )}
            {(role === 'admin' || role === 'teacher') && (
              <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-600">
                <Cloud className="h-3.5 w-3.5 text-[#0032C4]" aria-hidden="true" />
                <span>آخر مزامنة: {formatSyncTime(lastSyncedAt)}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            {role === 'admin' && onOpenAdmin && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAdmin();
                }}
                className="flex w-full items-center justify-between rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-3 py-2 text-[12.5px] font-extrabold text-white shadow-xs transition hover:brightness-110"
              >
                <span>بوابة الإدارة والحسابات</span>
                <ShieldCheck className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              disabled={syncState === 'syncing'}
              onClick={() => {
                void syncNow();
                setMenuOpen(false);
              }}
              className="flex w-full items-center justify-between rounded-xl bg-[#EEF4FF] px-3 py-2 text-[12.5px] font-bold text-[#0032C4] transition hover:bg-[#DCE9FF] disabled:opacity-60"
            >
              <span>{role === 'student' ? 'تحديث بياناتي' : 'مزامنة الآن'}</span>
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncState === 'syncing' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                void signOutUser();
              }}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[12.5px] font-bold text-rose-700 transition hover:bg-rose-50"
            >
              <span>تسجيل الخروج</span>
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
