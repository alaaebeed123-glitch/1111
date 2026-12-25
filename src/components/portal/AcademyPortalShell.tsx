import React, { useState } from 'react';
import {
  LogOut,
  Menu,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  X,
  type LucideIcon,
} from 'lucide-react';
import { SafaraTypographyLogo } from '../SafaraTypographyLogo';
import { ACADEMY_ROLE_LABELS, type AcademyRole } from '../../firebase/academyStore';
import { useFirebaseAuth } from '../../firebase/FirebaseProvider';
import { toArabicDigits } from '../../utils/mushafData';
import { playTabSwitch } from '../../utils/feedbackEffects';
import { formatArabicTodayDate } from './portalScheduleUtils';

const SIDEBAR_COLLAPSE_STORAGE_KEY = 'talakah_portal_sidebar_collapsed_v1';

function loadSidebarCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export interface PortalNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  group?: 'main' | 'classroom';
}

interface AcademyPortalShellProps {
  portalTitle: string;
  portalSubtitle: string;
  role: AcademyRole;
  navItems: ReadonlyArray<PortalNavItem>;
  activeSectionId: string;
  onSelectSection: (id: string) => void;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

const ROLE_ACCENT_STYLES: Record<
  AcademyRole,
  {
    kickerText: string;
    activeIcon: string;
    classroomActiveBg: string;
    classroomIcon: string;
    avatarRing: string;
    badgeBg: string;
  }
> = {
  admin: {
    kickerText: 'text-amber-300',
    activeIcon: 'text-[#0032C4]',
    classroomActiveBg: 'bg-gradient-to-l from-amber-300 to-amber-400 text-[#001868]',
    classroomIcon: 'text-amber-300',
    avatarRing: 'border-amber-300/75',
    badgeBg: 'bg-amber-300 text-[#001868]',
  },
  teacher: {
    kickerText: 'text-sky-200',
    activeIcon: 'text-[#0032C4]',
    classroomActiveBg: 'bg-white text-[#00289E]',
    classroomIcon: 'text-sky-300',
    avatarRing: 'border-sky-300/75',
    badgeBg: 'bg-sky-300 text-[#001868]',
  },
  student: {
    kickerText: 'text-emerald-200',
    activeIcon: 'text-[#057D56]',
    classroomActiveBg: 'bg-gradient-to-l from-emerald-300 to-emerald-400 text-[#001868]',
    classroomIcon: 'text-emerald-300',
    avatarRing: 'border-emerald-300/75',
    badgeBg: 'bg-emerald-300 text-[#001868]',
  },
  unassigned: {
    kickerText: 'text-blue-200',
    activeIcon: 'text-[#0032C4]',
    classroomActiveBg: 'bg-white text-[#00289E]',
    classroomIcon: 'text-blue-200',
    avatarRing: 'border-white/50',
    badgeBg: 'bg-white text-[#00238F]',
  },
};

export const AcademyPortalShell: React.FC<AcademyPortalShellProps> = ({
  portalTitle,
  role,
  navItems,
  activeSectionId,
  onSelectSection,
  headerAction,
  children,
}) => {
  const { user, identity, syncState, syncNow, signOutUser } = useFirebaseAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState<boolean>(loadSidebarCollapsed);

  const toggleDesktopSidebar = () => {
    playTabSwitch();
    setDesktopCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const displayName =
    (role === 'student' && identity?.studentProfile?.name) ||
    (role === 'teacher' && identity?.teacherProfile?.name) ||
    user?.displayName ||
    user?.email?.split('@')[0] ||
    'الحساب';

  const roleLabel = ACADEMY_ROLE_LABELS[role];
  const todayLabel = formatArabicTodayDate();
  const accent = ROLE_ACCENT_STYLES[role];

  const mainItems = navItems.filter((item) => item.group !== 'classroom');
  const classroomItems = navItems.filter((item) => item.group === 'classroom');

  const handleNavClick = (id: string) => {
    if (id !== activeSectionId) {
      playTabSwitch();
      onSelectSection(id);
    }
    setMobileOpen(false);
  };

  const renderSidebarBody = (compact: boolean) => (
    <div className="flex h-full flex-col bg-[#00155A]/92 text-white backdrop-blur-2xl lg:bg-[#00155A]/76">
      <nav
        className={`flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          compact ? 'px-2.5 py-4' : 'px-3.5 py-4'
        }`}
        aria-label="القائمة الجانبية"
      >
        <div className={compact ? 'space-y-1.5' : 'space-y-1'}>
          {mainItems.map((item) => {
            const Icon = item.icon;
            const active = activeSectionId === item.id;
            const hasBadge = typeof item.badge === 'number' && item.badge > 0;
            const tooltipText = hasBadge
              ? `${item.label} (${toArabicDigits(item.badge!)})`
              : item.label;

            if (compact) {
              return (
                <button
                  key={item.id}
                  type="button"
                  title={tooltipText}
                  aria-label={tooltipText}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleNavClick(item.id)}
                  className={`relative mx-auto flex h-11 w-11 items-center justify-center rounded-xl transition duration-150 ${
                    active
                      ? 'bg-white text-[#00238F] shadow-[0_10px_22px_-10px_rgba(0,12,64,0.5)]'
                      : 'text-blue-100/85 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-[19px] w-[19px] ${
                      active ? accent.activeIcon : 'text-blue-200/85'
                    }`}
                    strokeWidth={active ? 2.3 : 1.9}
                    aria-hidden="true"
                  />
                  {hasBadge && (
                    <span
                      className={`absolute -left-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold tabular-nums shadow-xs ${
                        active ? 'bg-[#0032C4] text-white' : accent.badgeBg
                      }`}
                    >
                      {toArabicDigits(item.badge!)}
                    </span>
                  )}
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNavClick(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-right text-[14px] font-bold transition duration-150 ${
                  active
                    ? 'bg-white text-[#00238F] shadow-[0_10px_22px_-10px_rgba(0,12,64,0.5)]'
                    : 'text-blue-50/88 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      active ? accent.activeIcon : 'text-blue-200/80'
                    }`}
                    strokeWidth={active ? 2.3 : 1.9}
                    aria-hidden="true"
                  />
                  <span className="truncate whitespace-nowrap">{item.label}</span>
                </span>
                {hasBadge && (
                  <span
                    className={`shrink-0 text-[12px] font-extrabold tabular-nums ${
                      active ? 'text-[#0032C4]' : accent.kickerText
                    }`}
                  >
                    {toArabicDigits(item.badge!)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {classroomItems.length > 0 && (
          <div className={`border-t border-white/12 ${compact ? 'mt-4 pt-3.5' : 'mt-5 pt-4'}`}>
            {!compact && (
              <div className="mb-2 px-3 text-[11.5px] font-bold text-blue-200/70">
                قاعة التعليم والبرامج
              </div>
            )}
            <div className={compact ? 'space-y-1.5' : 'space-y-1'}>
              {classroomItems.map((item) => {
                const Icon = item.icon;
                const active = activeSectionId === item.id;

                if (compact) {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.label}
                      aria-label={item.label}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => handleNavClick(item.id)}
                      className={`mx-auto flex h-11 w-11 items-center justify-center rounded-xl transition duration-150 ${
                        active
                          ? `${accent.classroomActiveBg} shadow-[0_10px_22px_-10px_rgba(0,12,64,0.5)]`
                          : 'border border-white/16 bg-white/10 text-white hover:border-white/28 hover:bg-white/16'
                      }`}
                    >
                      <Icon
                        className={`h-[19px] w-[19px] ${
                          active ? 'text-[#001868]' : accent.classroomIcon
                        }`}
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    </button>
                  );
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => handleNavClick(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-right text-[14px] font-extrabold transition duration-150 ${
                      active
                        ? `${accent.classroomActiveBg} shadow-[0_10px_22px_-10px_rgba(0,12,64,0.5)]`
                        : 'border border-white/14 bg-white/8 text-white hover:border-white/25 hover:bg-white/14'
                    }`}
                  >
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        active ? 'text-[#001868]' : accent.classroomIcon
                      }`}
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span className="truncate whitespace-nowrap">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Sidebar Bottom Account Footer */}
      <div
        className={`shrink-0 border-t border-white/12 ${
          compact ? 'flex flex-col items-center gap-2 px-2 py-3' : 'p-3.5'
        }`}
      >
        {compact ? (
          <>
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={displayName}
                title={`${displayName} — ${roleLabel}`}
                referrerPolicy="no-referrer"
                className={`h-9 w-9 rounded-full border-2 object-cover ${accent.avatarRing}`}
              />
            ) : (
              <div
                title={`${displayName} — ${roleLabel}`}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/15 text-xs font-extrabold text-white"
              >
                {displayName.slice(0, 1)}
              </div>
            )}

            <button
              type="button"
              onClick={() => void syncNow()}
              disabled={syncState === 'syncing'}
              title="تحديث البيانات السحابية"
              aria-label="تحديث البيانات السحابية"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-blue-100/85 transition hover:bg-white/12 hover:text-white disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${syncState === 'syncing' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => void signOutUser()}
              title="تسجيل الخروج"
              aria-label="تسجيل الخروج"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-rose-200 transition hover:bg-rose-500/20 hover:text-white"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 px-1">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  className={`h-9 w-9 shrink-0 rounded-full border-2 object-cover ${accent.avatarRing}`}
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/15 text-xs font-extrabold text-white">
                  {displayName.slice(0, 1)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-extrabold text-white">{displayName}</div>
                <div className={`truncate text-[11px] font-bold ${accent.kickerText}`}>
                  {roleLabel}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void syncNow()}
                disabled={syncState === 'syncing'}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-2.5 py-2 text-[12px] font-bold text-blue-50 transition hover:bg-white/16 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncState === 'syncing' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>تحديث</span>
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300/25 bg-rose-500/15 px-2.5 py-2 text-[12px] font-bold text-rose-100 transition hover:bg-rose-500/28"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>خروج</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const activeNav = navItems.find((n) => n.id === activeSectionId);
  const showSubPageHeading =
    activeSectionId !== 'overview' && activeSectionId !== 'programs' && Boolean(activeNav?.label);

  return (
    <div dir="rtl" className="fixed inset-0 z-30 flex flex-col bg-transparent text-[#0A192F]">
      {/* Original Top Bar with Brand Logo & Sidebar Toggle */}
      <header className="relative z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-white/12 bg-[#00155A]/76 pl-4 pr-3 text-white backdrop-blur-2xl sm:h-[68px] sm:pl-6 lg:pr-0">
        {/* Right: Sidebar Toggle + Official Brand Logo + Portal Title */}
        <div className="flex min-w-0 items-center">
          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white/90 transition hover:bg-white/12 hover:text-white lg:hidden"
            aria-label={mobileOpen ? 'إغلاق القائمة الجانبية' : 'فتح القائمة الجانبية'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {/* Desktop Collapse Rail Slot */}
          <div className="hidden h-full w-[72px] shrink-0 items-center justify-center border-l border-white/10 lg:flex">
            <button
              type="button"
              onClick={toggleDesktopSidebar}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-white/90 transition hover:bg-white/12 hover:text-white"
              title={desktopCollapsed ? 'توسيع القائمة الجانبية' : 'طيّ القائمة الجانبية'}
              aria-label={desktopCollapsed ? 'توسيع القائمة الجانبية' : 'طيّ القائمة الجانبية'}
            >
              {desktopCollapsed ? (
                <PanelRightOpen className="h-5 w-5" aria-hidden="true" />
              ) : (
                <PanelRightClose className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex min-w-0 items-center gap-3 lg:pr-5">
            <button
              type="button"
              onClick={() => handleNavClick(mainItems[0]?.id || 'overview')}
              className="inline-flex shrink-0 items-center transition hover:opacity-90"
              title="العودة إلى الرئيسية"
              aria-label={`${portalTitle} — العودة إلى الرئيسية`}
            >
              <SafaraTypographyLogo
                size="portal"
                showTagline={false}
                interactive={false}
                instanceId="portal-header-logo"
              />
            </button>

            <span className="hidden h-5 w-px shrink-0 bg-white/18 sm:inline-block" aria-hidden="true" />
            <span className={`hidden truncate text-[13px] font-extrabold sm:inline ${accent.kickerText}`}>
              {portalTitle}
            </span>
          </div>
        </div>

        {/* Left: Quiet Today's Date + Optional Action */}
        <div className="flex shrink-0 items-center gap-3">
          {todayLabel && (
            <span className="hidden whitespace-nowrap text-[12.5px] font-semibold text-blue-100/80 md:inline">
              {todayLabel}
            </span>
          )}
          {headerAction}
        </div>
      </header>

      {/* Body Below Top Bar: Collapsible Glass Sidebar + Scrollable Workspace */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Collapsible Right Glass Sidebar */}
        <aside
          className={`relative z-10 hidden shrink-0 border-l border-white/12 transition-[width] duration-200 ease-out lg:block ${
            desktopCollapsed ? 'w-[72px]' : 'w-[252px]'
          }`}
        >
          {renderSidebarBody(desktopCollapsed)}
        </aside>

        {/* Mobile Drawer Sidebar */}
        {mobileOpen && (
          <div className="absolute inset-0 z-40 flex lg:hidden">
            <button
              type="button"
              aria-label="إغلاق القائمة الجانبية"
              className="absolute inset-0 border-0 bg-[#00104A]/55 backdrop-blur-[2px] outline-none focus:outline-none"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 h-full w-[256px] max-w-[84vw] overflow-hidden border-l border-white/12 shadow-[-16px_0_40px_rgba(0,10,56,0.55)]">
              {renderSidebarBody(false)}
            </div>
          </div>
        )}

        {/* Scrollable Workspace Viewport */}
        <main className="min-w-0 flex-1 overflow-y-auto px-4 py-5 sm:px-7 sm:py-6">
          <div className="mx-auto w-full max-w-6xl">
            {showSubPageHeading && (
              <h1
                className="mb-5 px-1 text-[24px] font-extrabold text-white drop-shadow-[0_2px_12px_rgba(0,12,64,0.35)] sm:text-[26px]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {activeNav?.label}
              </h1>
            )}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AcademyPortalShell;
