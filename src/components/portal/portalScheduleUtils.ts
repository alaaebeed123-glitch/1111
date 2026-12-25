import type {
  ScheduleDayId,
  ScheduleSessionStatus,
  ScheduleSubjectKind,
} from '../schedule/scheduleStore';
import type { AcademyScheduleRecord } from '../../firebase/academyStore';
import { toArabicDigits } from '../../utils/mushafData';

export const ORDERED_DAYS: ReadonlyArray<{ id: ScheduleDayId; label: string; jsDay: number }> = [
  { id: 'saturday', label: 'السبت', jsDay: 6 },
  { id: 'sunday', label: 'الأحد', jsDay: 0 },
  { id: 'monday', label: 'الإثنين', jsDay: 1 },
  { id: 'tuesday', label: 'الثلاثاء', jsDay: 2 },
  { id: 'wednesday', label: 'الأربعاء', jsDay: 3 },
  { id: 'thursday', label: 'الخميس', jsDay: 4 },
  { id: 'friday', label: 'الجمعة', jsDay: 5 },
];

export const DAY_LABEL_MAP: Record<ScheduleDayId, string> = {
  saturday: 'السبت',
  sunday: 'الأحد',
  monday: 'الإثنين',
  tuesday: 'الثلاثاء',
  wednesday: 'الأربعاء',
  thursday: 'الخميس',
  friday: 'الجمعة',
};

export const SUBJECT_LABEL_MAP: Record<ScheduleSubjectKind, string> = {
  mushaf: 'المصحف الشريف',
  tajweed: 'برنامج التجويد',
  reading: 'التدريب القرائي',
  books: 'المكتبة والكتب',
  whiteboard: 'السبورة التفاعلية',
  custom: 'حصة مخصصة',
};

export const STATUS_LABEL_MAP: Record<ScheduleSessionStatus, string> = {
  scheduled: 'مجدولة',
  done: 'تمت',
  postponed: 'مؤجلة',
  absent: 'غياب',
};

export function getTimeGreeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour >= 4 && hour < 12) return 'صباح الخير';
  if (hour >= 12 && hour < 17) return 'طاب يومك';
  return 'مساء الخير';
}

export function getTodayDayId(now = new Date()): ScheduleDayId {
  const jsDay = now.getDay();
  return ORDERED_DAYS.find((d) => d.jsDay === jsDay)?.id ?? 'saturday';
}

export function getDayIndexFromSaturday(day: ScheduleDayId): number {
  const idx = ORDERED_DAYS.findIndex((d) => d.id === day);
  return idx >= 0 ? idx : 0;
}

export function parseTimeToMinutes(hhmm: string): number {
  const parts = (hhmm || '17:00').split(':');
  const h = Math.max(0, Math.min(23, Number(parts[0]) || 0));
  const m = Math.max(0, Math.min(59, Number(parts[1]) || 0));
  return h * 60 + m;
}

export function formatTimeArabic12(hhmm: string): string {
  const parts = (hhmm || '17:00').split(':');
  const h24 = Math.max(0, Math.min(23, Number(parts[0]) || 0));
  const m = Math.max(0, Math.min(59, Number(parts[1]) || 0));
  const suffix = h24 >= 12 ? 'م' : 'ص';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const mm = String(m).padStart(2, '0');
  return `${toArabicDigits(`${h12}:${mm}`)} ${suffix}`;
}

export function formatArabicTodayDate(now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
  } catch {
    return '';
  }
}

export interface NextSessionMatch {
  session: AcademyScheduleRecord;
  daysAhead: number;
  relativeDayLabel: string;
  countdownLabel?: string;
}

function formatTodayCountdown(diffMinutes: number): string {
  if (diffMinutes <= 0) return 'جارية الآن';
  if (diffMinutes < 60) return `بعد ${toArabicDigits(diffMinutes)} دقيقة`;
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  const hourWord = hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتين' : `${toArabicDigits(hours)} ساعات`;
  if (mins === 0) return `بعد ${hourWord}`;
  return `بعد ${hourWord} و${toArabicDigits(mins)} دقيقة`;
}

export function findNextUpcomingSession(
  sessions: AcademyScheduleRecord[],
  now = new Date()
): NextSessionMatch | null {
  const active = sessions.filter((s) => s.status !== 'absent');
  if (active.length === 0) return null;

  const todayId = getTodayDayId(now);
  const todayIdx = getDayIndexFromSaturday(todayId);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  let best: {
    session: AcademyScheduleRecord;
    scoreMinutes: number;
    daysAhead: number;
    diffTodayMin: number;
  } | null = null;

  for (const session of active) {
    const targetIdx = getDayIndexFromSaturday(session.day);
    let daysAhead = (targetIdx - todayIdx + 7) % 7;
    const startMin = parseTimeToMinutes(session.startTime);
    const diffTodayMin = startMin - nowMinutes;

    if (daysAhead === 0 && startMin + session.durationMin < nowMinutes) {
      daysAhead = 7;
    }

    const scoreMinutes = daysAhead * 1440 + startMin;
    if (!best || scoreMinutes < best.scoreMinutes) {
      best = { session, scoreMinutes, daysAhead, diffTodayMin };
    }
  }

  if (!best) return null;
  const relativeDayLabel =
    best.daysAhead === 0
      ? 'اليوم'
      : best.daysAhead === 1
        ? 'غداً'
        : DAY_LABEL_MAP[best.session.day];

  return {
    session: best.session,
    daysAhead: best.daysAhead,
    relativeDayLabel,
    countdownLabel: best.daysAhead === 0 ? formatTodayCountdown(best.diffTodayMin) : undefined,
  };
}
