import React from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  PROGRAM_CATALOG,
  PROGRAM_CATEGORIES,
  type AcademyProgramView,
} from '../../data/programCatalog';
import { prefetchProgram } from '../../utils/programPrefetch';
import { ProgramEmblem } from '../ProgramEmblem';

interface PortalProgramsGridProps {
  allowedViews?: ReadonlyArray<AcademyProgramView>;
  subtitleMap?: Partial<Record<AcademyProgramView, string>>;
  onOpenProgram: (view: AcademyProgramView) => void;
  onPrewarmView?: (view: AcademyProgramView) => void;
}

const DEFAULT_CLASSROOM_VIEWS: ReadonlyArray<AcademyProgramView> = [
  'mushaf',
  'tajweed',
  'reading',
  'books',
  'whiteboard',
  'games',
  'reports',
];

export const PortalProgramsGrid: React.FC<PortalProgramsGridProps> = ({
  allowedViews = DEFAULT_CLASSROOM_VIEWS,
  subtitleMap,
  onOpenProgram,
  onPrewarmView,
}) => {
  const allowedSet = new Set(allowedViews);

  const prewarm = (view: AcademyProgramView) => {
    prefetchProgram(view);
    onPrewarmView?.(view);
  };

  const sections = React.useMemo(() => {
    const learningItems = PROGRAM_CATALOG.filter(
      (item) => item.category === 'learning' && allowedSet.has(item.id)
    );
    const spaceItems = PROGRAM_CATALOG.filter(
      (item) => item.category === 'spaces' && allowedSet.has(item.id)
    );
    const managementItems = PROGRAM_CATALOG.filter(
      (item) => item.category === 'management' && allowedSet.has(item.id)
    );

    const groups: Array<{
      id: string;
      label: string;
      description: string;
      items: typeof PROGRAM_CATALOG;
    }> = [];

    if (learningItems.length > 0) {
      const meta = PROGRAM_CATEGORIES.find((c) => c.id === 'learning');
      groups.push({
        id: 'learning',
        label: meta?.label || 'التعليم والمكتبة',
        description: meta?.description || 'القرآن الكريم والتجويد والتأسيس القرائي ومكتبة الكتب',
        items: learningItems,
      });
    }

    // Merge Spaces (Whiteboard, Games) + Reports into one balanced 3-card row instead of an orphan card
    const supportingItems = [...spaceItems, ...managementItems];
    if (supportingItems.length > 0) {
      const hasManagement = managementItems.length > 0;
      groups.push({
        id: 'supporting',
        label: hasManagement ? 'التفاعل والأدوات المساندة' : 'الأنشطة والألعاب التفاعلية',
        description: hasManagement
          ? 'السبورة التفاعلية والألعاب التعليمية وتوثيق تقارير الحصص'
          : 'ألعاب تعليمية تفاعلية لترسيخ القراءة والتجويد',
        items: supportingItems,
      });
    }

    return groups;
  }, [allowedViews]);

  return (
    <div className="space-y-6">
      {/* Compact Authentic Platform Header — keeps all 4 primary posters above the fold */}
      <div className="flex flex-col items-center text-center">
        <h2
          className="text-[22px] font-extrabold text-white drop-shadow-[0_2px_12px_rgba(0,12,64,0.4)] sm:text-[25px]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          اختر البرنامج للبدء
        </h2>
        <div className="lesson-title-deco-line mt-0.5" aria-hidden="true">
          <span className="deco-line-half" />
          <span className="deco-rosette">✦</span>
          <span className="deco-line-half deco-line-r" />
        </div>
      </div>

      {sections.map((category) => {
        const { items } = category;
        const gridColsClass =
          items.length >= 4
            ? 'sm:grid-cols-2 xl:grid-cols-4'
            : items.length === 3
              ? 'sm:grid-cols-2 lg:grid-cols-3'
              : items.length === 2
                ? 'sm:grid-cols-2'
                : 'sm:grid-cols-2 lg:grid-cols-3';

        return (
          <section key={category.id} aria-labelledby={`portal-cat-${category.id}`} className="space-y-3">
            <header className="flex flex-wrap items-baseline justify-between gap-2 px-1">
              <h3
                id={`portal-cat-${category.id}`}
                className="text-[17px] font-extrabold text-white drop-shadow-[0_1px_10px_rgba(0,12,64,0.35)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {category.label}
              </h3>
              <p className="text-[12.5px] font-medium text-blue-100/75">
                {category.description}
              </p>
            </header>

            <div className={`grid gap-4 ${gridColsClass}`}>
              {items.map((item) => {
                const customSub = subtitleMap?.[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    id={`portal-${item.cardDomId}`}
                    title={item.description}
                    aria-label={`${item.label} — ${customSub || item.description}`}
                    className={`home-card ${item.cardThemeClass} is-emblem-poster-card`}
                    onMouseEnter={() => prewarm(item.id)}
                    onFocus={() => prewarm(item.id)}
                    onPointerDown={() => prewarm(item.id)}
                    onClick={() => onOpenProgram(item.id)}
                  >
                    <div className="home-card-emblem-stage" aria-hidden="true">
                      <ProgramEmblem programId={item.id} size={94} variant="glyph" />
                    </div>

                    <div className="home-card-title-bar">
                      <div className="min-w-0 flex-1 text-right">
                        <span className="home-card-title block">{item.label}</span>
                        {customSub && (
                          <span className="mt-0.5 block truncate text-[11.5px] font-bold text-amber-200/95">
                            {customSub}
                          </span>
                        )}
                      </div>
                      <ArrowLeft
                        className="home-card-arrow"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
};

export default PortalProgramsGrid;
