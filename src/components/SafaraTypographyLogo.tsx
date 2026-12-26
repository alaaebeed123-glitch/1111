import React, { useId } from 'react';
import { RIBBON_ANIM_FIRST_D, RIBBON_ANIM_VALUES } from './haqqRibbonAnim';

export type SafaraLogoVariant = 'modern' | 'original' | 'onLight';

/**
 * الشعار الرسمي النهائي المعتمد لمنصة «حَقَّ تِلَاوَتِهِ» (اللوجو_النهائي 2C)
 * - خط Zain 800 الحيّ (ClearType ناعم بدون شرشرة) + التشكيل القرآني الأبيض الكامل
 * - المصحف المفتوح بسُمك متوازن (strokeWidth=6.5) + شريط حريري ذهبي متموّج (#F59E0B) يخرج من قلب المصحف
 * - عند animateEntrance={true} (صفحة تسجيل الدخول): يشغّل الحركة الأصلية الكاملة من logo-login-line.svg
 *   (خط العمود الرأسي ← انفتاح المصحف من المنتصف ← انسياب وتموّج الشريط الذهبي بـ 43 إطاراً ← خروج الاسم من خلف المصحف)
 */
export const ACTIVE_LOGO_VARIANT: SafaraLogoVariant = 'original';

const BOOK_OUTLINE_PATH =
  'M48 11C33 3 17 5 7 11C4.5 12.5 4 15.2 4 18.5V49.5C4 52.8 6.5 55 9.5 53.5C19.5 48.5 33 47 48 52C63 47 76.5 48.5 86.5 53.5C89.5 55 92 52.8 92 49.5V18.5C92 15.2 91.5 12.5 89 11C79 5 63 3 48 11Z';

const BOOK_TOP_ARC_PATH = 'M7 11C17 5 33 3 48 11C63 3 79 5 89 11';

const FLOWING_RIBBON_PATH =
  'M45.60 10.04L45.60 10.80L45.63 11.60L45.68 12.39L45.76 13.19L45.86 13.99L46.00 14.79L46.15 15.58L46.34 16.36L46.56 17.14L46.79 17.91L47.06 18.67L47.34 19.41L47.64 20.14L47.96 20.86L48.29 21.57L48.64 22.26L48.99 22.93L49.35 23.60L49.71 24.25L50.07 24.89L50.43 25.52L50.78 26.14L51.11 26.75L51.44 27.35L51.74 27.95L52.03 28.53L52.29 29.11L52.53 29.69L52.73 30.26L52.91 30.82L53.05 31.37L53.15 31.93L53.23 32.49L53.27 33.04L53.28 33.59L53.25 34.15L53.19 34.72L53.10 35.30L52.98 35.89L52.84 36.47L52.67 37.05L52.48 37.64L52.26 38.22L52.02 38.81L51.76 39.40L51.48 40.00L51.18 40.61L50.87 41.22L50.55 41.84L50.22 42.48L49.88 43.12L49.54 43.78L49.20 44.45L48.86 45.13L48.53 45.82L48.21 46.53L47.90 47.25L47.60 47.99L47.32 48.73L47.05 49.49L46.81 50.25L46.58 51.03L46.38 51.80L46.19 52.59L46.03 53.38L45.89 54.18L45.77 54.97L45.67 55.76L45.59 56.56L45.53 57.36L45.49 58.15L45.46 58.94L45.46 59.73L45.46 60.52L45.49 61.30L45.53 62.08L45.58 62.86L45.65 63.64L45.72 64.38L48.54 60.03L52.28 63.62L52.19 62.93L52.11 62.27L52.04 61.60L51.99 60.94L51.95 60.28L51.92 59.63L51.90 58.97L51.90 58.32L51.91 57.67L51.94 57.03L51.99 56.39L52.05 55.75L52.12 55.11L52.21 54.48L52.32 53.85L52.45 53.22L52.59 52.60L52.75 51.98L52.93 51.37L53.12 50.75L53.33 50.14L53.55 49.53L53.80 48.91L54.05 48.30L54.32 47.68L54.61 47.06L54.90 46.43L55.21 45.80L55.52 45.15L55.84 44.49L56.16 43.82L56.48 43.14L56.80 42.44L57.11 41.72L57.40 40.98L57.68 40.22L57.95 39.44L58.18 38.65L58.39 37.84L58.56 37.01L58.70 36.18L58.80 35.33L58.86 34.46L58.88 33.57L58.83 32.68L58.74 31.80L58.59 30.92L58.40 30.07L58.15 29.23L57.87 28.42L57.56 27.64L57.23 26.89L56.87 26.16L56.50 25.46L56.13 24.78L55.75 24.13L55.36 23.48L54.98 22.86L54.61 22.24L54.24 21.63L53.88 21.03L53.54 20.44L53.20 19.84L52.88 19.25L52.58 18.66L52.30 18.07L52.03 17.47L51.78 16.88L51.55 16.27L51.34 15.67L51.15 15.06L50.98 14.44L50.84 13.83L50.71 13.20L50.61 12.57L50.53 11.93L50.46 11.29L50.42 10.64L50.40 9.96Z';

interface SafaraLogoProps {
  className?: string;
  size?: 'sm' | 'portal' | 'md' | 'lg';
  variant?: SafaraLogoVariant;
  showTagline?: boolean;
  taglineText?: string;
  showBadge?: boolean;
  interactive?: boolean;
  /** تشغيل الحركة الأصلية الكاملة لصفحة تسجيل الدخول من logo-login-line.svg */
  animateEntrance?: boolean;
  instanceId?: string;
}

const FathaMark: React.FC<{
  className?: string;
  strokeWidth?: string;
  color: string;
  style?: React.CSSProperties;
}> = ({ className = '', strokeWidth = '7.0', color, style }) => (
  <svg
    className={`haqq-mark haqq-mark-fatha ${className}`.trim()}
    style={style}
    viewBox="0 0 34 14"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M 5.8 10.3 L 28.2 3.7"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);

const ShaddaFathaMark: React.FC<{
  className?: string;
  strokeWidth?: string;
  color: string;
}> = ({ className = '', strokeWidth = '6.2', color }) => (
  <svg
    className={`haqq-mark haqq-mark-shadda ${className}`.trim()}
    viewBox="0 0 42 34"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M 5.0 14.2 L 36.2 4.8"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      fill={color}
      d="M 13.7 19.0
         C 15.6 18.6, 17.3 19.8, 17.6 21.8
         L 17.9 23.6
         C 18.0 24.4, 18.9 24.5, 19.6 23.8
         L 21.0 22.3
         C 21.8 21.4, 22.2 20.1, 22.6 18.8
         C 23.2 17.1, 24.7 16.3, 26.5 16.8
         C 28.0 17.2, 28.6 18.6, 28.6 20.3
         C 28.6 21.2, 29.5 21.4, 30.3 20.8
         L 31.6 19.7
         C 32.4 19.0, 32.6 17.9, 32.5 16.5
         C 32.4 14.5, 33.7 13.0, 35.7 13.0
         C 37.6 13.0, 38.9 14.6, 38.8 16.9
         C 38.6 22.5, 35.9 27.6, 31.5 28.9
         C 28.6 29.8, 26.3 28.9, 25.0 26.8
         C 23.9 29.8, 21.3 31.9, 17.7 32.1
         C 12.8 32.3, 10.0 28.4, 10.2 23.0
         C 10.3 20.7, 11.7 19.4, 13.7 19.0 Z"
    />
  </svg>
);

export const SafaraLogo: React.FC<SafaraLogoProps> = ({
  className = '',
  size = 'md',
  variant = ACTIVE_LOGO_VARIANT,
  showTagline = false,
  taglineText = 'الَّذِينَ آتَيْنَاهُمُ الْكِتَابَ يَتْلُونَهُ حَقَّ تِلَاوَتِهِ',
  showBadge = false,
  interactive = true,
  animateEntrance = false,
  instanceId = 'safara-header-brand-logo',
}) => {
  const uid = useId().replace(/:/g, '');
  const maskId = `haqq-ribbon-gap-${uid}`;
  const clipLeftId = `haqq-half-l-${uid}`;
  const clipRightId = `haqq-half-r-${uid}`;
  const isLight = variant === 'onLight';
  const inkColor = isLight ? '#003BE0' : '#FFFFFF';
  const fathaStroke = '7.0';
  const shaddaStroke = '6.2';

  return (
    <div
      className={`safara-brand-container haqq-brand-container size-${size} is-original-preset ${interactive ? 'is-interactive' : ''} ${className}`.trim()}
      id={instanceId}
      title="منصة حَقَّ تِلَاوَتِهِ التعليمية"
      dir="rtl"
    >
      {animateEntrance && (
        <style>{`
          .haqq-anim-ln {
            transform-box: fill-box;
            transform-origin: center;
            animation: haqqLine 0.3s cubic-bezier(0.2, 0, 0, 1) both, haqqGone 0.2s 0.42s both;
          }
          @keyframes haqqLine { from { transform: scaleY(0); } }
          @keyframes haqqGone { to { opacity: 0; } }
          .haqq-anim-pg {
            animation: haqqOpen 0.65s 0.28s cubic-bezier(0.2, 0, 0, 1) both;
          }
          @keyframes haqqOpen { from { transform: scaleX(0); opacity: 0; } 12% { opacity: 1; } }
          .haqq-anim-w {
            animation: haqqName 0.75s 0.85s cubic-bezier(0.2, 0, 0, 1) both;
          }
          @keyframes haqqName { from { transform: translateX(36px); opacity: 0; } }
          @media (prefers-reduced-motion: reduce) {
            .haqq-anim-w { animation: none !important; }
            .haqq-anim-mv { display: none; }
            .haqq-anim-st { display: inline !important; }
          }
        `}</style>
      )}

      <div className="safara-brand-column">
        <div className="safara-brand-inner haqq-tilawat-lockup" style={{ filter: 'none' }}>
          <svg
            className="haqq-tilawat-book"
            viewBox="0 0 96 66"
            overflow="visible"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {animateEntrance ? (
              <>
                <defs>
                  <clipPath id={clipLeftId}>
                    <rect x="-10" y="-10" width="58.15" height="110" />
                  </clipPath>
                  <clipPath id={clipRightId}>
                    <rect x="47.85" y="-10" width="60" height="110" />
                  </clipPath>
                  <mask id={maskId} maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="110">
                    <rect x="-10" y="-10" width="120" height="110" fill="#FFFFFF" />
                    <path
                      d={RIBBON_ANIM_FIRST_D}
                      fill="#000000"
                      stroke="#000000"
                      strokeWidth="3"
                      opacity="0"
                    >
                      <animate
                        attributeName="d"
                        dur="1.15s"
                        begin="0.6s"
                        fill="freeze"
                        values={RIBBON_ANIM_VALUES}
                      />
                      <set attributeName="opacity" to="1" begin="0.6s" fill="freeze" />
                    </path>
                  </mask>
                  <mask id={`${maskId}-st`} maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="110">
                    <rect x="-10" y="-10" width="120" height="110" fill="#FFFFFF" />
                    <path
                      d={FLOWING_RIBBON_PATH}
                      fill="#000000"
                      stroke="#000000"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                  </mask>
                </defs>

                {/* الحركة الأصلية: خط رأسي ← انفتاح الصفحتين من المنتصف ← انسياب وتموّج الشريط الحريري الذهبي */}
                <g className="haqq-anim-mv">
                  <rect
                    className="haqq-anim-ln"
                    x="46.5"
                    y="8"
                    width="3"
                    height="54"
                    rx="1.5"
                    fill={inkColor}
                  />

                  <g mask={`url(#${maskId})`}>
                    <g transform="translate(48 0)">
                      <g className="haqq-anim-pg">
                        <g transform="translate(-48 0)">
                          <g clipPath={`url(#${clipLeftId})`}>
                            <path
                              d={BOOK_OUTLINE_PATH}
                              fill="none"
                              stroke={inkColor}
                              strokeWidth="6.5"
                              strokeLinejoin="round"
                              strokeLinecap="round"
                            />
                          </g>
                        </g>
                      </g>
                    </g>
                    <g transform="translate(48 0)">
                      <g className="haqq-anim-pg">
                        <g transform="translate(-48 0)">
                          <g clipPath={`url(#${clipRightId})`}>
                            <path
                              d={BOOK_OUTLINE_PATH}
                              fill="none"
                              stroke={inkColor}
                              strokeWidth="6.5"
                              strokeLinejoin="round"
                              strokeLinecap="round"
                            />
                          </g>
                        </g>
                      </g>
                    </g>
                  </g>

                  <path
                    d={RIBBON_ANIM_FIRST_D}
                    fill="#F59E0B"
                    stroke="#F59E0B"
                    strokeWidth="0.6"
                    strokeLinejoin="round"
                    opacity="0"
                  >
                    <animate
                      attributeName="d"
                      dur="1.15s"
                      begin="0.6s"
                      fill="freeze"
                      values={RIBBON_ANIM_VALUES}
                    />
                    <set attributeName="opacity" to="1" begin="0.6s" fill="freeze" />
                  </path>

                  <g transform="translate(48 0)">
                    <g className="haqq-anim-pg">
                      <g transform="translate(-48 0)">
                        <g clipPath={`url(#${clipLeftId})`}>
                          <path
                            d={BOOK_TOP_ARC_PATH}
                            fill="none"
                            stroke={inkColor}
                            strokeWidth="6.5"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                          />
                        </g>
                      </g>
                    </g>
                  </g>
                  <g transform="translate(48 0)">
                    <g className="haqq-anim-pg">
                      <g transform="translate(-48 0)">
                        <g clipPath={`url(#${clipRightId})`}>
                          <path
                            d={BOOK_TOP_ARC_PATH}
                            fill="none"
                            stroke={inkColor}
                            strokeWidth="6.5"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                          />
                        </g>
                      </g>
                    </g>
                  </g>
                </g>

                {/* بديل ثابت لمن يفعّل تقليل الحركة */}
                <g className="haqq-anim-st" style={{ display: 'none' }}>
                  <path
                    d={BOOK_OUTLINE_PATH}
                    fill="none"
                    stroke={inkColor}
                    strokeWidth="6.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    mask={`url(#${maskId}-st)`}
                  />
                  <path
                    d={FLOWING_RIBBON_PATH}
                    fill="#F59E0B"
                    stroke="#F59E0B"
                    strokeWidth="0.6"
                    strokeLinejoin="round"
                  />
                  <path
                    d={BOOK_TOP_ARC_PATH}
                    fill="none"
                    stroke={inkColor}
                    strokeWidth="6.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </g>
              </>
            ) : (
              <>
                <defs>
                  <mask id={maskId} maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="100">
                    <rect x="-10" y="-10" width="120" height="100" fill="#FFFFFF" />
                    <path
                      d={FLOWING_RIBBON_PATH}
                      fill="#000000"
                      stroke="#000000"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                  </mask>
                </defs>
                <path
                  d={BOOK_OUTLINE_PATH}
                  stroke={inkColor}
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  mask={`url(#${maskId})`}
                />
                <path
                  d={FLOWING_RIBBON_PATH}
                  fill="#F59E0B"
                  stroke="#F59E0B"
                  strokeWidth="0.6"
                  strokeLinejoin="round"
                />
                <path
                  d={BOOK_TOP_ARC_PATH}
                  stroke={inkColor}
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
          </svg>

          <span
            style={
              animateEntrance
                ? {
                    display: 'inline-flex',
                    overflow: 'hidden',
                    paddingTop: '0.42em',
                    paddingBottom: '0.26em',
                    marginTop: '-0.42em',
                    marginBottom: '-0.26em',
                  }
                : { display: 'inline-flex' }
            }
          >
            <span
              className={`haqq-tilawat-words ${animateEntrance ? 'haqq-anim-w' : ''}`.trim()}
              style={isLight ? { color: '#003BE0' } : undefined}
              aria-label="حَقَّ تِلَاوَتِهِ"
            >
              <span className="haqq-tilawat-word is-haqq">
                حق
                <FathaMark className="is-haqq-ha" strokeWidth={fathaStroke} color={inkColor} />
                <ShaddaFathaMark className="is-haqq-qaf" strokeWidth={shaddaStroke} color={inkColor} />
              </span>
              <span className="haqq-tilawat-word is-tilawat">
                تلاوته
                <FathaMark className="is-tilawat-ta1" strokeWidth={fathaStroke} color={inkColor} />
                <FathaMark
                  strokeWidth={fathaStroke}
                  color={inkColor}
                  style={{ top: '-0.11em', left: '1.86em' }}
                />
                <FathaMark className="is-tilawat-waw" strokeWidth={fathaStroke} color={inkColor} />
                <FathaMark
                  strokeWidth={fathaStroke}
                  color={inkColor}
                  style={{ bottom: '0.06em', left: '0.58em' }}
                />
                <FathaMark className="is-tilawat-ha" strokeWidth={fathaStroke} color={inkColor} />
              </span>
            </span>
          </span>

          {/* Optional Verified Quality Badge */}
          {showBadge && (
            <span className="safara-brand-badge" title="الإصدار الرسمي المعتمد">
              الْمُعْتَمَدَة
            </span>
          )}
        </div>

        {/* Sub-brand Tagline (if enabled) */}
        {showTagline && (
          <div className="safara-brand-tagline" aria-hidden="true">
            <span className="tagline-bullet">✦</span>
            <span className="tagline-text">{taglineText}</span>
            <span className="tagline-bullet">✦</span>
          </div>
        )}
      </div>
    </div>
  );
};

export const SafaraTypographyLogo = SafaraLogo;
export const TalaqaTypographyLogo = SafaraLogo;
export default SafaraLogo;
