import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Check,
  ChevronDown,
  ClipboardPlus,
  Info,
  Loader2,
  X,
} from 'lucide-react';
import {
  toArabicDigits,
  type MushafDataset,
  type MushafSurahMeta,
} from '../utils/mushafData';
import { extractSurahAyahTexts } from '../utils/tafsirData';
import {
  MISTAKE_CATEGORY_LABELS,
  type ReportMistakeCategory,
} from './reports/reportStore';

export const MAX_REPORT_VISUAL_PAGES = 6;

export interface ReportRangeModalTarget {
  surahId: number;
  ayahNum: number;
  initialMode: 'range' | 'full_surah';
}

export interface ReportRangeSendRequest {
  surahId: number;
  startAyahNum: number;
  endAyahNum: number;
  isFullSurah: boolean;
  category: ReportMistakeCategory;
  note: string;
}

export interface ReportRangeCaptureProgress {
  current: number;
  total: number;
}

interface ReportRangeModalProps {
  target: ReportRangeModalTarget | null;
  mushafDataset: MushafDataset | null;
  surahMetaMap: Map<number, MushafSurahMeta>;
  currentPageNum: number;
  isCapturing: boolean;
  captureProgress: ReportRangeCaptureProgress | null;
  onSubmit: (request: ReportRangeSendRequest) => Promise<'added' | 'updated' | null>;
  onClose: () => void;
}

const CATEGORY_OPTIONS: readonly ReportMistakeCategory[] = [
  'recitation',
  'memorization',
  'tajweed',
];

export function findMushafPagesForAyahRange(
  dataset: MushafDataset | null,
  surahId: number,
  startAyahNum: number,
  endAyahNum: number
): number[] {
  if (!dataset) return [];
  const minA = Math.min(startAyahNum, endAyahNum);
  const maxA = Math.max(startAyahNum, endAyahNum);
  const pages: number[] = [];

  for (let i = 0; i < dataset.pages.length; i++) {
    const page = dataset.pages[i];
    if (!page) continue;
    let matched = false;
    for (const row of page.rows) {
      if (row.k !== 't' || !row.r) continue;
      for (const run of row.r) {
        if (run.s === surahId && run.a >= minA && run.a <= maxA) {
          matched = true;
          break;
        }
      }
      if (matched) break;
    }
    if (matched) {
      pages.push(i + 1);
    }
  }
  return pages;
}

function getSurahLastAyahOnPage(
  dataset: MushafDataset | null,
  pageNum: number,
  surahId: number
): number | null {
  const page = dataset?.pages[pageNum - 1];
  if (!page) return null;
  let lastAyah: number | null = null;
  for (const row of page.rows) {
    if (row.k !== 't' || !row.r) continue;
    for (const run of row.r) {
      if (run.s === surahId) {
        if (lastAyah === null || run.a > lastAyah) {
          lastAyah = run.a;
        }
      }
    }
  }
  return lastAyah;
}

function formatArabicSnippet(text: string, maxChars = 44): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars).trim()}…`;
}

function formatPageCountLabel(count: number): string {
  if (count <= 1) return 'صفحة واحدة';
  if (count === 2) return 'صفحتان';
  if (count <= 10) return `${toArabicDigits(count)} صفحات`;
  return `${toArabicDigits(count)} صفحة`;
}

function formatAyahCountLabel(count: number): string {
  if (count <= 1) return 'آية واحدة';
  if (count === 2) return 'آيتان';
  if (count <= 10) return `${toArabicDigits(count)} آيات`;
  return `${toArabicDigits(count)} آية`;
}

export const ReportRangeModal: React.FC<ReportRangeModalProps> = ({
  target,
  mushafDataset,
  surahMetaMap,
  currentPageNum,
  isCapturing,
  captureProgress,
  onSubmit,
  onClose,
}) => {
  const orderedSurahs = useMemo(() => {
    return Array.from(surahMetaMap.values()).sort((a, b) => a.id - b.id);
  }, [surahMetaMap]);

  const [mode, setMode] = useState<'range' | 'full_surah'>(target?.initialMode ?? 'range');
  const [surahId, setSurahId] = useState<number>(target?.surahId ?? 1);
  const [fromAyah, setFromAyah] = useState<number>(target?.ayahNum ?? 1);
  const [toAyah, setToAyah] = useState<number>(target?.ayahNum ?? 1);
  const [category, setCategory] = useState<ReportMistakeCategory>('recitation');
  const [note, setNote] = useState<string>('');
  const [sentResult, setSentResult] = useState<'added' | 'updated' | null>(null);

  useEffect(() => {
    if (!target) return;
    const meta = surahMetaMap.get(target.surahId);
    const total = meta?.totalAyat ?? 1;
    const clampedFrom = Math.max(1, Math.min(total, target.ayahNum));
    const pageLast = getSurahLastAyahOnPage(mushafDataset, currentPageNum, target.surahId);
    const defaultTo =
      pageLast && pageLast > clampedFrom
        ? Math.min(total, pageLast)
        : Math.min(total, clampedFrom + 2);

    setMode(target.initialMode);
    setSurahId(target.surahId);
    setFromAyah(clampedFrom);
    setToAyah(Math.max(clampedFrom, defaultTo));
    setCategory('recitation');
    setNote('');
    setSentResult(null);
  }, [target, surahMetaMap, mushafDataset, currentPageNum]);

  useEffect(() => {
    if (!target) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isCapturing) {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [target, isCapturing, onClose]);

  const surahMeta = surahMetaMap.get(surahId);
  const totalAyat = surahMeta?.totalAyat ?? 1;
  const surahName = surahMeta?.name ?? '';

  const ayahTextsMap = useMemo(() => {
    if (!mushafDataset) return new Map<number, string>();
    return extractSurahAyahTexts(mushafDataset, surahId);
  }, [mushafDataset, surahId]);

  const effectiveStartAyah = mode === 'full_surah' ? 1 : Math.max(1, Math.min(totalAyat, fromAyah));
  const effectiveEndAyah =
    mode === 'full_surah'
      ? totalAyat
      : Math.max(effectiveStartAyah, Math.min(totalAyat, toAyah));

  const effectiveIsFullSurah =
    mode === 'full_surah' || (effectiveStartAyah === 1 && effectiveEndAyah === totalAyat && totalAyat > 1);

  const selectedAyahCount = Math.max(1, effectiveEndAyah - effectiveStartAyah + 1);

  const spannedPages = useMemo(
    () =>
      findMushafPagesForAyahRange(
        mushafDataset,
        surahId,
        effectiveStartAyah,
        effectiveEndAyah
      ),
    [mushafDataset, surahId, effectiveStartAyah, effectiveEndAyah]
  );

  const lastAyahOfSurahOnCurrentPage = useMemo(
    () => getSurahLastAyahOnPage(mushafDataset, currentPageNum, surahId),
    [mushafDataset, currentPageNum, surahId]
  );

  const ayahOptions = useMemo(
    () => Array.from({ length: totalAyat }, (_, i) => i + 1),
    [totalAyat]
  );

  const toAyahOptions = useMemo(
    () => ayahOptions.filter((n) => n >= effectiveStartAyah),
    [ayahOptions, effectiveStartAyah]
  );

  if (!target || typeof document === 'undefined') return null;

  const isExceedingVisualCap = spannedPages.length > MAX_REPORT_VISUAL_PAGES;

  const handleSurahChange = (nextSurahId: number) => {
    const nextMeta = surahMetaMap.get(nextSurahId);
    const nextTotal = nextMeta?.totalAyat ?? 1;
    setSurahId(nextSurahId);
    setFromAyah(1);
    setToAyah(mode === 'full_surah' ? nextTotal : Math.min(nextTotal, 5));
  };

  const handleFromAyahChange = (nextFrom: number) => {
    setFromAyah(nextFrom);
    if (toAyah < nextFrom) {
      setToAyah(nextFrom);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCapturing) return;
    const res = await onSubmit({
      surahId,
      startAyahNum: effectiveStartAyah,
      endAyahNum: effectiveEndAyah,
      isFullSurah: effectiveIsFullSurah,
      category,
      note: note.trim(),
    });
    if (res) {
      setSentResult(res);
      window.setTimeout(() => {
        onClose();
      }, 650);
    }
  };

  return createPortal(
    <div
      className="audio-modal-backdrop report-range-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isCapturing) {
          onClose();
        }
      }}
      data-annotation-ui="true"
    >
      <form
        className="audio-modal-sheet report-range-modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="إرسال مقطع أو سورة كاملة إلى التقرير"
        dir="rtl"
        onSubmit={handleFormSubmit}
      >
        {/* Header */}
        <header className="audio-modal-header">
          <div className="audio-modal-header-right">
            <span className="audio-modal-title-icon is-report-icon" aria-hidden="true">
              <ClipboardPlus className="w-4 h-4" strokeWidth={2.1} />
            </span>
            <h2 className="audio-modal-heading">إرسال للتقرير</h2>
          </div>

          <button
            type="button"
            className="audio-modal-close-btn"
            onClick={onClose}
            disabled={isCapturing}
            aria-label="إغلاق النافذة"
            title="إغلاق (Esc)"
          >
            <X className="w-4 h-4" strokeWidth={2.2} />
          </button>
        </header>

        <div className="audio-modal-body">
          {/* 1. نطاق الإرسال (من آية إلى آية / السورة كاملة) */}
          <section className="audio-section" aria-labelledby="report-range-sec-scope">
            <div className="audio-section-head">
              <span id="report-range-sec-scope" className="audio-section-label">
                نطاق الإرسال لقسم التركيز
              </span>
              <span className="audio-range-summary is-report-summary">
                {formatAyahCountLabel(selectedAyahCount)}
                {spannedPages.length > 0 ? ` · ${formatPageCountLabel(spannedPages.length)}` : ''}
              </span>
            </div>

            <div className="audio-group-card is-range-card">
              <div
                className="audio-seg-track is-2 report-range-seg-track"
                role="tablist"
                aria-label="نوع النطاق"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'range'}
                  disabled={isCapturing}
                  className={`audio-seg-tab ${mode === 'range' ? 'is-active' : ''}`}
                  onClick={() => {
                    setMode('range');
                    if (toAyah < fromAyah) setToAyah(fromAyah);
                  }}
                >
                  من آية إلى آية
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'full_surah'}
                  disabled={isCapturing}
                  className={`audio-seg-tab ${mode === 'full_surah' ? 'is-active' : ''}`}
                  onClick={() => setMode('full_surah')}
                >
                  السورة كاملة
                </button>
              </div>

              {/* Surah Selector */}
              <div className="report-range-field">
                <label htmlFor="report-range-surah" className="report-range-field-label">
                  السورة
                </label>
                <div className="audio-select-wrap">
                  <select
                    id="report-range-surah"
                    className="audio-native-select"
                    value={surahId}
                    disabled={isCapturing}
                    onChange={(e) => handleSurahChange(Number(e.target.value))}
                  >
                    {orderedSurahs.map((s) => (
                      <option key={s.id} value={s.id}>
                        {toArabicDigits(s.id)}. سورة {s.name} ({toArabicDigits(s.totalAyat)} آية)
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="audio-select-chevron w-4 h-4" aria-hidden="true" />
                </div>
              </div>

              {mode === 'range' ? (
                <>
                  <div className="report-range-bounds-grid">
                    <div className="report-range-field">
                      <label htmlFor="report-range-from" className="report-range-field-label">
                        من آية
                      </label>
                      <div className="audio-select-wrap">
                        <select
                          id="report-range-from"
                          className="audio-native-select"
                          value={effectiveStartAyah}
                          disabled={isCapturing}
                          onChange={(e) => handleFromAyahChange(Number(e.target.value))}
                        >
                          {ayahOptions.map((n) => {
                            const snippet = ayahTextsMap.get(n);
                            return (
                              <option key={n} value={n}>
                                {toArabicDigits(n)}
                                {snippet ? ` — ${formatArabicSnippet(snippet, 30)}` : ''}
                              </option>
                            );
                          })}
                        </select>
                        <ChevronDown className="audio-select-chevron w-4 h-4" aria-hidden="true" />
                      </div>
                    </div>

                    <div className="report-range-field">
                      <label htmlFor="report-range-to" className="report-range-field-label">
                        إلى آية
                      </label>
                      <div className="audio-select-wrap">
                        <select
                          id="report-range-to"
                          className="audio-native-select"
                          value={effectiveEndAyah}
                          disabled={isCapturing}
                          onChange={(e) => setToAyah(Number(e.target.value))}
                        >
                          {toAyahOptions.map((n) => {
                            const snippet = ayahTextsMap.get(n);
                            return (
                              <option key={n} value={n}>
                                {toArabicDigits(n)}
                                {snippet ? ` — ${formatArabicSnippet(snippet, 30)}` : ''}
                              </option>
                            );
                          })}
                        </select>
                        <ChevronDown className="audio-select-chevron w-4 h-4" aria-hidden="true" />
                      </div>
                    </div>
                  </div>

                  {/* Quick Range Shortcuts */}
                  <div className="report-range-quick-row">
                    {lastAyahOfSurahOnCurrentPage !== null &&
                      lastAyahOfSurahOnCurrentPage > effectiveStartAyah &&
                      lastAyahOfSurahOnCurrentPage < totalAyat && (
                        <button
                          type="button"
                          className="report-range-quick-btn"
                          disabled={isCapturing}
                          onClick={() => setToAyah(lastAyahOfSurahOnCurrentPage)}
                        >
                          حتى نهاية الصفحة (آية {toArabicDigits(lastAyahOfSurahOnCurrentPage)})
                        </button>
                      )}
                    {totalAyat > 1 && (
                      <button
                        type="button"
                        className="report-range-quick-btn"
                        disabled={isCapturing}
                        onClick={() => setMode('full_surah')}
                      >
                        تحديد السورة كاملة ({toArabicDigits(totalAyat)} آية)
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div className="report-full-surah-summary-box">
                  <div className="report-full-surah-summary-main">
                    <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <div className="report-full-surah-summary-text">
                      <strong>سورة {surahName} كاملة</strong>
                      <span>
                        من الآية ١ إلى {toArabicDigits(totalAyat)}
                        {spannedPages.length > 0 && (
                          <>
                            {' · '}
                            {spannedPages.length === 1
                              ? `صفحة ${toArabicDigits(spannedPages[0])}`
                              : `ص ${toArabicDigits(spannedPages[0])} – ${toArabicDigits(
                                  spannedPages[spannedPages.length - 1]
                                )} (${formatPageCountLabel(spannedPages.length)})`}
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {isExceedingVisualCap && (
                <div className="report-range-cap-notice" role="note">
                  <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    النطاق يمتد على {formatPageCountLabel(spannedPages.length)}؛ سيتم التقاط أول{' '}
                    {toArabicDigits(MAX_REPORT_VISUAL_PAGES)} صفحات مصوّرة مع إدراج كامل{' '}
                    {effectiveIsFullSurah ? 'السورة' : 'المقطع'} في التقرير للحفاظ على سرعة التصدير.
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* 2. التصنيف والملاحظة الاختيارية */}
          <section className="audio-section" aria-labelledby="report-range-sec-meta">
            <div className="audio-section-head">
              <span id="report-range-sec-meta" className="audio-section-label">
                تصنيف الموضع وملاحظة اختيارية
              </span>
            </div>

            <div className="audio-group-card report-range-meta-card">
              <div
                className="audio-seg-track is-3 report-range-seg-track"
                role="radiogroup"
                aria-label="تصنيف الموضع"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="radio"
                    aria-checked={category === cat}
                    disabled={isCapturing}
                    className={`audio-seg-tab ${category === cat ? 'is-active' : ''}`}
                    onClick={() => setCategory(cat)}
                  >
                    {MISTAKE_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              <input
                type="text"
                className="report-range-note-input"
                value={note}
                disabled={isCapturing}
                onChange={(e) => setNote(e.target.value)}
                placeholder="ملاحظة اختيارية للمعلم (مثلاً: يحتاج تثبيت الربط ومراجعة الغنة)..."
                aria-label="ملاحظة اختيارية للمعلم"
                maxLength={300}
              />
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer className="audio-modal-footer report-range-modal-footer">
          <button
            type="button"
            className="report-range-cancel-btn"
            onClick={onClose}
            disabled={isCapturing}
          >
            إلغاء
          </button>

          <button
            type="submit"
            className={`report-range-submit-btn ${sentResult ? 'is-sent' : ''}`}
            disabled={isCapturing || spannedPages.length === 0}
          >
            {isCapturing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                <span>
                  {captureProgress && captureProgress.total > 1
                    ? `جاري الالتقاط (${toArabicDigits(captureProgress.current)} / ${toArabicDigits(
                        captureProgress.total
                      )})...`
                    : 'جاري الالتقاط والإرسال...'}
                </span>
              </>
            ) : sentResult ? (
              <>
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{sentResult === 'updated' ? 'تم التحديث في التقرير' : 'تم الإرسال للتقرير'}</span>
              </>
            ) : (
              <>
                <ClipboardPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {effectiveIsFullSurah
                    ? `إرسال سورة ${surahName} كاملة`
                    : effectiveEndAyah > effectiveStartAyah
                    ? `إرسال الآيات (${toArabicDigits(effectiveStartAyah)} – ${toArabicDigits(
                        effectiveEndAyah
                      )})`
                    : `إرسال الآية ${toArabicDigits(effectiveStartAyah)}`}
                </span>
              </>
            )}
          </button>
        </footer>
      </form>
    </div>,
    document.body
  );
};
