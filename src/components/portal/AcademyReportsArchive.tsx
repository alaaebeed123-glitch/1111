import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  FilePlus2,
  Search,
  UserCheck,
} from 'lucide-react';
import { useFirebaseAuth } from '../../firebase/FirebaseProvider';
import { RATING_LABELS, requestJumpToMushafAyah } from '../reports/reportStore';
import { toArabicDigits } from '../../utils/mushafData';

interface AcademyReportsArchiveProps {
  mode: 'admin' | 'teacher' | 'student';
  onOpenMushaf?: () => void;
  onCreateNewReport?: () => void;
}

export const AcademyReportsArchive: React.FC<AcademyReportsArchiveProps> = ({
  mode,
  onOpenMushaf,
  onCreateNewReport,
}) => {
  const { academyReports } = useFirebaseAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return academyReports;
    return academyReports.filter(
      (r) =>
        r.studentName.toLowerCase().includes(q) ||
        r.surahSummary.toLowerCase().includes(q) ||
        r.teacherName.toLowerCase().includes(q) ||
        r.sessionDate.toLowerCase().includes(q) ||
        r.teacherNote.toLowerCase().includes(q)
    );
  }, [academyReports, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Search & Action Toolbar */}
      <div className="flex flex-col gap-3 rounded-[22px] bg-white p-4 shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)] sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              mode === 'student'
                ? 'بحث في تقاريرك بالسورة أو التاريخ...'
                : 'بحث باسم الطالب أو السورة أو المعلم...'
            }
            className="w-full rounded-xl border border-[#C9DBFA] bg-[#F7FAFF] py-2.5 pl-3 pr-10 text-[13px] font-semibold text-[#0A192F] focus:border-[#0047FF] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3.5">
          <span className="text-[13px] font-bold tabular-nums text-slate-600">
            إجمالي التقارير: <strong className="text-[#0032C4]">{toArabicDigits(filteredReports.length)}</strong>
          </span>
          {onCreateNewReport && mode !== 'student' && (
            <button
              type="button"
              onClick={onCreateNewReport}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-l from-[#0032C4] to-[#0047FF] px-4 py-2.5 text-[13px] font-extrabold text-white shadow-sm transition hover:brightness-110"
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              <span>إنشاء تقرير حصة</span>
            </button>
          )}
        </div>
      </div>

      {/* Reports List */}
      {filteredReports.length === 0 ? (
        <div className="rounded-[22px] bg-white px-6 py-14 text-center shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]">
          <ClipboardCheck className="mx-auto mb-3 h-10 w-10 text-[#0047FF]/35" aria-hidden="true" />
          <div
            className="text-[18px] font-extrabold text-[#00238F]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {searchQuery
              ? 'لا توجد تقارير مطابقة للبحث'
              : mode === 'student'
                ? 'لا توجد تقارير منشورة لك حتى الآن'
                : 'لا توجد تقارير مشتركة مع الطلاب بعد'}
          </div>
          <p className="mx-auto mt-1.5 max-w-md text-[13.5px] text-slate-600">
            {mode === 'student'
              ? 'عندما يحفظ معلمك تقرير الحصة سيظهر هنا فوراً بالتقييم والواجب ومواضع التركيز في المصحف.'
              : 'عند حفظ أي تقرير في برنامج «تقارير الحصص» لطالب مسجّل ببريد Google، يُنشر هنا تلقائياً ويصل فوراً لحساب الطالب.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReports.map((rep) => (
            <article
              key={rep.id}
              className="overflow-hidden rounded-[22px] bg-white shadow-[0_14px_34px_-14px_rgba(0,16,74,0.36)]"
            >
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8F0FC] bg-[#F8FBFF] px-5 py-4">
                <div>
                  <h3
                    className="text-[17px] font-extrabold text-[#00238F]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {mode === 'student'
                      ? rep.surahSummary || 'تقرير حصة دراسية'
                      : `${rep.studentName} — ${rep.surahSummary || 'تقرير حصة'}`}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12.5px] font-semibold text-slate-500">
                    <span className="tabular-nums">{toArabicDigits(rep.sessionDate)}</span>
                    {rep.teacherName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          المعلم: {rep.teacherName}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <span className="text-[13px] font-extrabold text-[#0032C4]">
                  {RATING_LABELS[rep.overallRating] || 'ممتاز'}
                </span>
              </header>

              <div className="space-y-4 p-5">
                {(rep.newHifzToday ||
                  rep.reviewToday ||
                  rep.tajweedLesson ||
                  rep.readingLesson ||
                  rep.nextHifz ||
                  rep.nextReview) && (
                  <div className="grid gap-3 text-[13.5px] sm:grid-cols-2">
                    {rep.newHifzToday && (
                      <div className="border-b border-[#EDF3FC] pb-2.5">
                        <div className="text-[12px] font-bold text-slate-500">الحفظ الجديد</div>
                        <div
                          className="mt-0.5 text-[15px] font-bold text-[#0A192F]"
                          style={{ fontFamily: 'var(--font-quran)' }}
                        >
                          {rep.newHifzToday}
                        </div>
                      </div>
                    )}
                    {rep.reviewToday && (
                      <div className="border-b border-[#EDF3FC] pb-2.5">
                        <div className="text-[12px] font-bold text-slate-500">المراجعة</div>
                        <div
                          className="mt-0.5 text-[15px] font-bold text-[#0A192F]"
                          style={{ fontFamily: 'var(--font-quran)' }}
                        >
                          {rep.reviewToday}
                        </div>
                      </div>
                    )}
                    {rep.tajweedLesson && (
                      <div className="border-b border-[#EDF3FC] pb-2.5">
                        <div className="text-[12px] font-bold text-slate-500">درس التجويد</div>
                        <div className="mt-0.5 font-bold text-[#0A192F]">{rep.tajweedLesson}</div>
                      </div>
                    )}
                    {rep.readingLesson && (
                      <div className="border-b border-[#EDF3FC] pb-2.5">
                        <div className="text-[12px] font-bold text-slate-500">التدريب القرائي</div>
                        <div className="mt-0.5 font-bold text-[#0A192F]">{rep.readingLesson}</div>
                      </div>
                    )}
                    {rep.nextHifz && (
                      <div className="rounded-xl bg-amber-50/85 px-3.5 py-2.5">
                        <div className="text-[12px] font-extrabold text-amber-800">
                          واجب الحفظ القادم
                        </div>
                        <div
                          className="mt-0.5 text-[15px] font-bold text-[#0A192F]"
                          style={{ fontFamily: 'var(--font-quran)' }}
                        >
                          {rep.nextHifz}
                        </div>
                      </div>
                    )}
                    {rep.nextReview && (
                      <div className="rounded-xl bg-amber-50/85 px-3.5 py-2.5">
                        <div className="text-[12px] font-extrabold text-amber-800">
                          واجب المراجعة القادم
                        </div>
                        <div
                          className="mt-0.5 text-[15px] font-bold text-[#0A192F]"
                          style={{ fontFamily: 'var(--font-quran)' }}
                        >
                          {rep.nextReview}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {rep.teacherNote && (
                  <p className="rounded-xl bg-[#F6FAFF] px-4 py-3 text-[13.5px] leading-relaxed text-slate-700">
                    <span className="font-extrabold text-[#00238F]">ملاحظة المعلم: </span>
                    {rep.teacherNote}
                  </p>
                )}

                {rep.mistakesMeta.length > 0 && (
                  <div className="border-t border-[#E6EFFC] pt-3.5">
                    <div className="mb-2.5 text-[12.5px] font-extrabold text-slate-600">
                      مواضع التركيز في المصحف ({toArabicDigits(rep.mistakesMeta.length)})
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {rep.mistakesMeta.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            requestJumpToMushafAyah(m.pageNum || 1, m.surahId, m.ayahNum);
                            onOpenMushaf?.();
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#C6DAFA] bg-[#F5F9FF] px-3 py-1.5 text-[13px] font-bold text-[#0032C4] transition hover:border-[#0047FF] hover:bg-[#E7F0FF]"
                        >
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          <span style={{ fontFamily: 'var(--font-quran)' }}>
                            سورة {m.surahName}
                            {m.ayahNum ? ` — آية ${toArabicDigits(m.ayahNum)}` : ''}
                            {m.note ? ` · ${m.note}` : ''}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default AcademyReportsArchive;
