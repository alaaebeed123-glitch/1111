import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpenCheck,
  Check,
  Copy,
  GraduationCap,
  Lock,
  LogOut,
  Play,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ProgramEmblem } from '../ProgramEmblem';
import { SafaraTypographyLogo } from '../SafaraTypographyLogo';
import { SilkWaveBackground } from '../SilkWaveBackground';
import { useFirebaseAuth } from '../../firebase/FirebaseProvider';

/** Official platform royal cobalt & gold palette (harmonized with original logo & interior) */
const BRAND_BLUE = '#003BE0';
const BRAND_BLUE_DARK = '#002294';
const BRAND_AMBER = '#F59E0B';
const BRAND_NAVY_TEXT = '#0F172A';
const BRAND_FONT = "'Cairo', 'Almarai', sans-serif";

const AUDIO_WAVE_HEIGHTS = [
  34, 62, 88, 50, 96, 70, 44, 82, 100, 66, 48, 90, 74, 42, 84, 58, 40, 72, 54, 36,
];

const TAJWEED_SLIDES = [
  {
    letter: 'نّ',
    bar1Label: 'الغنّة والإدغام',
    bar1Pct: '٩٦٪',
    bar1Width: '94%',
    bar1Color: '#34D399',
    bar2Label: 'القلقلة واللثوية',
    bar2Pct: '٩٤٪',
    bar2Width: '90%',
  },
  {
    letter: 'قْ',
    bar1Label: 'القلقلة الكبرى والصغرى',
    bar1Pct: '٩٧٪',
    bar1Width: '96%',
    bar1Color: '#38BDF8',
    bar2Label: 'التفخيم والمخارج',
    bar2Pct: '٩٥٪',
    bar2Width: '92%',
  },
] as const;

const REPORT_SLIDES = [
  {
    rating: 'ممتاز · ٩٨٪',
    caption: 'إتقان الورد',
    dashOffset: 9,
    bars: [16, 20, 25, 32, 40],
  },
  {
    rating: 'مكتمل · ١٠٠٪',
    caption: 'حفظ ومراجعة',
    dashOffset: 4,
    bars: [20, 26, 22, 35, 40],
  },
] as const;

function GoogleMark() {
  return (
    <svg className="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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

/**
 * Seamless Full-Viewport Brand Blue Backdrop (Zero dividing walls)
 */
function SeamlessBrandCanvas() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden select-none" aria-hidden="true">
      <SilkWaveBackground />
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 75% 68% at 58% 45%, ${BRAND_BLUE}BF 0%, ${BRAND_BLUE_DARK}E0 66%, #052278 100%)`,
        }}
      />

      {/* Subtle Architectural Geometric Star Pattern */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.045]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="bento-islamic-geo" width="88" height="88" patternUnits="userSpaceOnUse">
            <path
              d="M44 8 L54 34 L80 44 L54 54 L44 80 L34 54 L8 44 L34 34 Z"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="0.9"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bento-islamic-geo)" />
      </svg>

      {/* Soft Ambient Light Blooms */}
      <div className="absolute right-[15%] top-[22%] h-[340px] w-[520px] rounded-full bg-[#3B7BFF]/25 blur-[120px]" />
      <div className="absolute left-[12%] bottom-[18%] h-[300px] w-[420px] rounded-full bg-[#1E60FF]/22 blur-[115px]" />
    </div>
  );
}

/**
 * Cohesive 4-Tile Bento Visual Showcase Grid with Calm Staggered Micro-Transitions:
 * Only ONE card transitions every 4.2s in an alternating sequence so the stage
 * feels genuinely alive without ever distracting from the Sign-In button.
 */
function BentoPlatformShowcase() {
  const [mushafIdx, setMushafIdx] = useState(0);
  const [tajweedIdx, setTajweedIdx] = useState(0);
  const [whiteboardIdx, setWhiteboardIdx] = useState(0);
  const [reportIdx, setReportIdx] = useState(0);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (hovered) return;
    let step = 0;
    const timer = window.setInterval(() => {
      const target = step % 4;
      step += 1;
      if (target === 0) {
        setMushafIdx((prev) => (prev + 1) % 3);
      } else if (target === 1) {
        setWhiteboardIdx((prev) => (prev + 1) % 2);
      } else if (target === 2) {
        setTajweedIdx((prev) => (prev + 1) % TAJWEED_SLIDES.length);
      } else {
        setReportIdx((prev) => (prev + 1) % REPORT_SLIDES.length);
      }
    }, 4000);

    return () => window.clearInterval(timer);
  }, [hovered]);

  const tajweedSlide = TAJWEED_SLIDES[tajweedIdx];
  const reportSlide = REPORT_SLIDES[reportIdx];

  const tileBase =
    'group relative flex h-[186px] flex-col justify-between overflow-hidden rounded-[22px] border border-white/18 bg-[#06268E]/60 p-4 text-right text-white shadow-[0_22px_50px_-16px_rgba(2,14,72,0.55),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-xl transition-all duration-300 cursor-pointer select-none hover:-translate-y-1 hover:border-white/38 hover:bg-[#082EA6]/72 hover:shadow-[0_28px_60px_-14px_rgba(2,14,72,0.72),inset_0_1px_0_rgba(255,255,255,0.34)]';

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="grid grid-cols-12 gap-3.5"
    >
      {/* =====================================================================
          TILE 1 (7 Cols): Illuminated Mushaf + Gentle Verse Crossfade + Waveform
         ===================================================================== */}
      <motion.div
        role="button"
        tabIndex={0}
        title="انقر لمعاينة آية أخرى"
        onClick={() => setMushafIdx((prev) => (prev + 1) % 3)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setMushafIdx((prev) => (prev + 1) % 3);
          }
        }}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
        className={`${tileBase} col-span-12 sm:col-span-7`}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-20 opacity-90"
          style={{
            background:
              'linear-gradient(180deg, rgba(245, 158, 11, 0.22) 0%, rgba(245, 158, 11, 0) 100%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <ProgramEmblem programId="mushaf" size={40} className="shrink-0 drop-shadow-md" />
            <div className="min-w-0">
              <div className="truncate text-[14px] font-bold text-white">مصحف المدينة التفاعلي</div>
              <div className="text-[11px] font-medium text-blue-100/80">
                تلاوة الحصري وتلوين أحكام التجويد
              </div>
            </div>
          </div>
          <span
            className="shrink-0 rounded-full border border-amber-300/30 bg-amber-400/15 px-2.5 py-0.5 text-[10.5px] font-bold"
            style={{ color: '#FDE68A' }}
          >
            ٦٠٤ صفحة
          </span>
        </div>

        {/* Fixed-Height Illuminated Verse Frame (Zero Layout Shift During Crossfade) */}
        <div className="relative z-10 mt-2.5 flex h-[48px] items-center justify-center overflow-hidden rounded-xl border border-white/12 bg-[#041968]/70 px-3.5 text-center">

          <AnimatePresence mode="wait">
            <motion.div
              key={mushafIdx}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              className="truncate text-[18px] font-bold tracking-wide text-white"
              style={{ fontFamily: 'var(--font-quran)' }}
            >
              {mushafIdx === 0 && (
                <>
                  <span>وَرَتِّلِ </span>
                  <span className="text-sky-300">الْقُرْ</span>
                  <span className="text-rose-300">آنَ</span>
                  <span> تَرْ</span>
                  <span className="text-emerald-300">تِيلًا</span>
                  <span className="mr-1.5 text-[14px]" style={{ color: BRAND_AMBER }}>
                    ﴿٤﴾
                  </span>
                </>
              )}
              {mushafIdx === 1 && (
                <>
                  <span className="text-emerald-300">إِنَّا</span>
                  <span> نَحْنُ نَزَّلْنَا </span>
                  <span className="text-sky-300">الذِّكْرَ</span>
                  <span className="mr-1.5 text-[14px]" style={{ color: BRAND_AMBER }}>
                    ﴿٩﴾
                  </span>
                </>
              )}
              {mushafIdx === 2 && (
                <>
                  <span>وَلَقَ</span>
                  <span className="text-sky-300">دْ</span>
                  <span> يَسَّرْنَا </span>
                  <span className="text-sky-300">الْقُرْ</span>
                  <span className="text-rose-300">آنَ</span>
                  <span className="text-emerald-300"> لِلذِّكْرِ</span>
                  <span className="mr-1.5 text-[13.5px]" style={{ color: BRAND_AMBER }}>
                    ﴿١٧﴾
                  </span>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Live Animated Audio Waveform Player */}
        <div className="relative z-10 mt-2.5 flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.06] px-2.5 py-1.5">
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white shadow-xs"
            style={{ background: BRAND_AMBER }}
          >
            <Play className="h-3 w-3 fill-current" />
          </span>
          <div className="flex h-4 flex-1 items-center justify-between gap-[2px]">
            {AUDIO_WAVE_HEIGHTS.map((h, idx) => {
              const active = idx < 13;
              return (
                <motion.span
                  key={idx}
                  animate={
                    active
                      ? {
                          scaleY: [1, idx % 2 === 0 ? 0.62 : 1.18, 1],
                        }
                      : undefined
                  }
                  transition={
                    active
                      ? {
                          duration: 1.6 + (idx % 4) * 0.25,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }
                      : undefined
                  }
                  style={{
                    height: `${h}%`,
                    background: active ? BRAND_AMBER : 'rgba(255,255,255,0.22)',
                  }}
                  className="w-[2.5px] origin-center rounded-full"
                />
              );
            })}
          </div>
          <span className="text-[10.5px] font-semibold text-blue-100/85">الشيخ الحصري</span>
        </div>
      </motion.div>

      {/* =====================================================================
          TILE 2 (5 Cols): Tajweed & Makhraj Acoustic Lab (Smooth Phonetic Shift)
         ===================================================================== */}
      <motion.div
        role="button"
        tabIndex={0}
        title="انقر لمعاينة حكم تجويدي آخر"
        onClick={() => setTajweedIdx((prev) => (prev + 1) % TAJWEED_SLIDES.length)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setTajweedIdx((prev) => (prev + 1) % TAJWEED_SLIDES.length);
          }
        }}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className={`${tileBase} col-span-12 sm:col-span-5`}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-20 opacity-90"
          style={{
            background:
              'linear-gradient(180deg, rgba(56, 189, 248, 0.24) 0%, rgba(56, 189, 248, 0) 100%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <ProgramEmblem programId="tajweed" size={40} className="shrink-0 drop-shadow-md" />
            <div className="min-w-0">
              <div className="truncate text-[14px] font-bold text-white">مختبر التجويد</div>
              <div className="text-[11px] font-medium text-blue-100/80">محاكاة المخارج والصوت</div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
            {TAJWEED_SLIDES.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === tajweedIdx ? 'w-3.5 bg-sky-300' : 'w-1.5 bg-white/25'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Fixed-Height Makhraj Resonance Orb + Smoothly Morphing Spectrum Bars */}
        <div className="relative z-10 mt-3 flex h-[96px] items-center rounded-xl border border-white/12 bg-[#041968]/70 px-3">
          <div className="flex w-full items-center gap-3">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-400/15 ring-1 ring-sky-300/35">
              <motion.span
                animate={{ scale: [1, 1.14, 1], opacity: [0.45, 0.15, 0.45] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-xl border border-sky-300"
              />
              <AnimatePresence mode="wait">
                <motion.span
                  key={tajweedSlide.letter}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.3 }}
                  className="text-[23px] font-bold"
                  style={{ fontFamily: 'var(--font-quran)', color: BRAND_AMBER }}
                >
                  {tajweedSlide.letter}
                </motion.span>
              </AnimatePresence>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <div className="mb-0.5 flex justify-between gap-1 text-[10.5px] font-bold">
                  <span className="truncate" style={{ color: tajweedSlide.bar1Color }}>
                    {tajweedSlide.bar1Label}
                  </span>
                  <span className="shrink-0 text-white/85">{tajweedSlide.bar1Pct}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/14">
                  <motion.div
                    animate={{
                      width: tajweedSlide.bar1Width,
                      backgroundColor: tajweedSlide.bar1Color,
                    }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                    className="h-full rounded-full"
                  />
                </div>
              </div>

              <div>
                <div className="mb-0.5 flex justify-between gap-1 text-[10.5px] font-bold">
                  <span className="truncate text-amber-200">{tajweedSlide.bar2Label}</span>
                  <span className="shrink-0 text-white/85">{tajweedSlide.bar2Pct}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/14">
                  <motion.div
                    animate={{ width: tajweedSlide.bar2Width }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                    className="h-full rounded-full"
                    style={{ background: BRAND_AMBER }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* =====================================================================
          TILE 3 (7 Cols): Live Optical Whiteboard (Self-Drawing Stroke & Gliding Laser)
         ===================================================================== */}
      <motion.div
        role="button"
        tabIndex={0}
        title="انقر لمعاينة شريحة سبورة أخرى"
        onClick={() => setWhiteboardIdx((prev) => (prev + 1) % 2)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setWhiteboardIdx((prev) => (prev + 1) % 2);
          }
        }}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className={`${tileBase} col-span-12 sm:col-span-7`}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-20 opacity-90"
          style={{
            background:
              'linear-gradient(180deg, rgba(167, 139, 250, 0.26) 0%, rgba(167, 139, 250, 0) 100%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <ProgramEmblem programId="whiteboard" size={40} className="shrink-0 drop-shadow-md" />
            <div className="min-w-0">
              <div className="truncate text-[14px] font-bold text-white">
                السبورة الضوئية
              </div>
              <div className="truncate text-[11px] font-medium text-blue-100/80">
                شرح حي بالمؤشر الضوئي وأدوات الحصة
              </div>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-purple-300/30 bg-purple-400/15 px-2.5 py-0.5 text-[10.5px] font-bold text-purple-100">
            أستوديو حي
          </span>
        </div>

        {/* Live Illustrated Whiteboard Canvas with Self-Drawing Annotation & Gliding Laser */}
        <div className="relative z-10 mt-3 h-[96px] overflow-hidden rounded-xl border border-white/12 bg-[#041968]/75">
          <svg className="h-full w-full" viewBox="0 0 340 84" fill="none">
            <defs>
              <linearGradient id="bento-laser-beam" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.12" />
                <stop offset="50%" stopColor="#A855F7" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#F7A31C" stopOpacity="1" />
              </linearGradient>
            </defs>

            {/* Classroom Board Dot Grid */}
            {[36, 86, 136, 186, 236, 286].map((x) => (
              <React.Fragment key={x}>
                <circle cx={x} cy="20" r="1.1" fill="#FFFFFF" fillOpacity="0.16" />
                <circle cx={x} cy="42" r="1.1" fill="#FFFFFF" fillOpacity="0.16" />
                <circle cx={x} cy="64" r="1.1" fill="#FFFFFF" fillOpacity="0.16" />
              </React.Fragment>
            ))}

            <AnimatePresence mode="wait">
              {whiteboardIdx === 0 ? (
                <motion.g
                  key="wb-lesson-0"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                >
                  <text
                    x="162"
                    y="46"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fillOpacity="0.93"
                    fontSize="24"
                    fontWeight="700"
                    style={{ fontFamily: 'var(--font-quran)' }}
                  >
                    نُورٌ عَلَىٰ نُورٍ
                  </text>
                  <motion.path
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    d="M 52 62 C 98 52, 140 68, 190 58 C 226 51, 252 34, 280 26"
                    stroke="url(#bento-laser-beam)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </motion.g>
              ) : (
                <motion.g
                  key="wb-lesson-1"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                >
                  <motion.ellipse
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    cx="196"
                    cy="32"
                    rx="44"
                    ry="20"
                    stroke="#34D399"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                    fill="rgba(52, 211, 153, 0.08)"
                  />
                  <text
                    x="196"
                    y="39"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fillOpacity="0.95"
                    fontSize="21"
                    fontWeight="700"
                    style={{ fontFamily: 'var(--font-quran)' }}
                  >
                    مِن نِّعْمَةٍ
                  </text>
                  <rect
                    x="40"
                    y="20"
                    width="94"
                    height="24"
                    rx="8"
                    fill="rgba(247, 163, 28, 0.16)"
                    stroke="rgba(247, 163, 28, 0.45)"
                  />
                  <text
                    x="87"
                    y="36"
                    textAnchor="middle"
                    fill="#FDE68A"
                    fontSize="11"
                    fontWeight="700"
                  >
                    إدغام بغنّة
                  </text>
                </motion.g>
              )}
            </AnimatePresence>

            {/* Gently Gliding Live Optical Laser Pointer */}
            <motion.g
              animate={{
                x: whiteboardIdx === 0 ? [0, -10, 4, 0] : [-26, -16, -28, -26],
                y: whiteboardIdx === 0 ? [0, 4, -2, 0] : [2, -3, 3, 2],
              }}
              transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
            >
              <circle cx="280" cy="26" r="8.5" fill="#F7A31C" fillOpacity="0.28" />
              <circle cx="280" cy="26" r="3.6" fill="#FEF08A" />
            </motion.g>
          </svg>

          {/* Compact Floating Color Dots Palette (Never overlaps the illuminated beam) */}
          <div className="absolute bottom-2 left-2.5 flex items-center gap-1.5 rounded-full border border-white/14 bg-white/10 px-2 py-1 backdrop-blur-md">
            <span
              className="h-2 w-2 rounded-full ring-1 ring-white/60"
              style={{ background: BRAND_AMBER }}
            />
            <span className="h-2 w-2 rounded-full bg-purple-400" />
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
          </div>
        </div>
      </motion.div>

      {/* =====================================================================
          TILE 4 (5 Cols): Halqah Schedule & Smoothly Updating Mastery Reports
         ===================================================================== */}
      <motion.div
        role="button"
        tabIndex={0}
        title="انقر لمعاينة تقرير آخر"
        onClick={() => setReportIdx((prev) => (prev + 1) % REPORT_SLIDES.length)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setReportIdx((prev) => (prev + 1) % REPORT_SLIDES.length);
          }
        }}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className={`${tileBase} col-span-12 sm:col-span-5`}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-20 opacity-90"
          style={{
            background:
              'linear-gradient(180deg, rgba(45, 212, 191, 0.24) 0%, rgba(45, 212, 191, 0) 100%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <ProgramEmblem programId="reports" size={40} className="shrink-0 drop-shadow-md" />
            <div className="min-w-0">
              <div className="truncate text-[14px] font-bold text-white">الحلقات والتقارير</div>
              <div className="truncate text-[11px] font-medium text-blue-100/80">متابعة ومزامنة فورية</div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
            {REPORT_SLIDES.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === reportIdx ? 'w-3.5 bg-teal-300' : 'w-1.5 bg-white/25'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Visual Mastery Ring + Smoothly Animating 5-Session Bar Chart */}
        <div className="relative z-10 mt-3 flex h-[96px] items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#041968]/75 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5">
            <svg className="h-12 w-12 shrink-0 -rotate-90" viewBox="0 0 36 36">
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="3.5"
              />
              <motion.circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke={BRAND_AMBER}
                strokeWidth="3.5"
                strokeDasharray="88"
                animate={{ strokeDashoffset: reportSlide.dashOffset }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                strokeLinecap="round"
              />
            </svg>
            <AnimatePresence mode="wait">
              <motion.div
                key={reportSlide.rating}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.3 }}
              >
                <div className="whitespace-nowrap text-[12.5px] font-bold" style={{ color: BRAND_AMBER }}>
                  {reportSlide.rating}
                </div>
                <div className="text-[10.5px] font-medium text-blue-100/80">
                  {reportSlide.caption}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex h-10 items-end gap-1.5">
            {reportSlide.bars.map((barH, idx) => (
              <motion.span
                key={idx}
                animate={{ height: barH }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                style={idx === 4 ? { background: BRAND_AMBER } : undefined}
                className={`w-2 rounded-t-sm ${
                  idx === 0
                    ? 'bg-white/25'
                    : idx === 1
                      ? 'bg-white/40'
                      : idx === 2
                        ? 'bg-teal-300/65'
                        : idx === 3
                          ? 'bg-emerald-400/85'
                          : ''
                }`}
              />
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

const BRAND_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-2xl text-white transition duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:pointer-events-none disabled:opacity-65 cursor-pointer';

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

  const [signingIn, setSigningIn] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [logoReplayKey, setLogoReplayKey] = useState(0);

  // Prevent host-page scrollbar gutter strip while the full-viewport auth gate is mounted
  useEffect(() => {
    const html = document.documentElement;
    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlGutter = html.style.scrollbarGutter;
    const prevBodyOverflow = document.body.style.overflow;
    html.style.overflow = 'hidden';
    html.style.scrollbarGutter = 'auto';
    document.body.style.overflow = 'hidden';
    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.scrollbarGutter = prevHtmlGutter;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  // 1. Loading State
  if (!authReady || (user && roleLoading)) {
    return (
      <div
        id="academy-auth-gate"
        dir="rtl"
        className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden px-4"
        style={{ background: BRAND_BLUE, fontFamily: BRAND_FONT }}
      >
        <SeamlessBrandCanvas />
        <div className="relative z-10 flex flex-col items-center gap-6 text-center">
          <SafaraTypographyLogo size="lg" showTagline={false} interactive={false} />
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[13.5px] font-bold text-white backdrop-blur-md">
            <RefreshCw className="h-4 w-4 animate-spin" style={{ color: BRAND_AMBER }} aria-hidden="true" />
            <span>جاري التحقق من الحساب وتجهيز البوابة...</span>
          </div>
        </div>
      </div>
    );
  }

  // 2. Signed-in user awaiting role activation
  if (user) {
    const email = user.email || '';
    const isDisabledTeacher = Boolean(identity?.isDisabledTeacher);
    const isArchivedStudent = Boolean(identity?.isArchivedStudent);

    const statusTitle = isDisabledTeacher
      ? 'حساب المعلم موقوف مؤقتاً'
      : isArchivedStudent
        ? 'ملف الطالب مؤرشف حالياً'
        : 'حسابك بانتظار التفعيل';

    const statusBody = isDisabledTeacher
      ? 'تم إيقاف صلاحية الدخول لهذا الحساب مؤقتاً. يرجى التواصل مع إدارة المنصة لإعادة تفعيله.'
      : isArchivedStudent
        ? 'ملفك الدراسي مؤرشف حالياً. يرجى التواصل مع معلمك أو الإدارة لإعادة تفعيل الحساب.'
        : 'تم تسجيل دخولك بنجاح عبر Google، وبقي فقط اعتماد بريدك في المنصة. انسخ بريدك وأرسله للإدارة أو لمعلمك لتفعيله فوراً.';

    const handleCopyEmail = async () => {
      if (!email) return;
      try {
        await navigator.clipboard.writeText(email);
        setCopiedEmail(true);
        window.setTimeout(() => setCopiedEmail(false), 2200);
      } catch {
        // Ignore clipboard fallback
      }
    };

    return (
      <div
        id="academy-auth-gate"
        dir="rtl"
        className="fixed inset-0 z-40 overflow-y-auto text-white"
        style={{ background: BRAND_BLUE, fontFamily: BRAND_FONT }}
      >
        <SeamlessBrandCanvas />

        <div className="relative z-10 flex min-h-dvh w-full flex-col items-center justify-center px-4 py-8">
          <div className="mb-6">
            <SafaraTypographyLogo size="sm" showTagline={false} interactive={false} />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
            className="w-full max-w-[440px] rounded-[30px] border border-white/24 bg-white/[0.12] p-1.5 shadow-[0_30px_80px_-18px_rgba(2,18,90,0.6)] backdrop-blur-xl"
          >
            <div className="rounded-[24px] bg-white p-7 text-center text-slate-900">
              <div
                className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 text-lg font-extrabold"
                style={{ borderColor: BRAND_AMBER, color: BRAND_BLUE }}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  (user.displayName || email || '؟').slice(0, 1)
                )}
              </div>

              <h1 className="text-[21px] font-bold" style={{ color: BRAND_NAVY_TEXT }}>
                {statusTitle}
              </h1>
              <p className="mt-2 text-[13.5px] font-medium leading-relaxed text-slate-500">
                {statusBody}
              </p>

              {email && (
                <div className="mt-5 flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                  <code dir="ltr" className="truncate font-mono text-[13px] font-semibold text-slate-800">
                    {email}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-bold transition hover:bg-blue-50 cursor-pointer"
                    style={{ color: BRAND_BLUE }}
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        <span className="text-emerald-700">تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>نسخ</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              <div className="mt-6 flex items-center gap-2.5">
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
                  className={`${BRAND_BUTTON_CLASS} flex-1 px-4 py-3 text-[13.5px] font-bold shadow-[0_12px_26px_-10px_rgba(11,71,224,0.7)]`}
                  style={{
                    background: `linear-gradient(to left, ${BRAND_BLUE_DARK}, ${BRAND_BLUE})`,
                  }}
                >
                  <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{refreshing ? 'جاري التحقق...' : 'تحديث الحالة'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-[13.5px] font-bold text-slate-600 transition hover:bg-slate-50 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>خروج</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // 3. Unified Open-Canvas Bento Showcase with Calm Staggered Live Micro-Transitions
  return (
    <div
      id="academy-auth-gate"
      dir="rtl"
      className="fixed inset-0 z-40 overflow-x-hidden overflow-y-auto text-white selection:bg-[#F59E0B]/30 selection:text-white"
      style={{ background: BRAND_BLUE, fontFamily: BRAND_FONT }}
    >
      <SeamlessBrandCanvas />

      <div className="relative z-10 flex min-h-dvh flex-col">
        <main className="mx-auto flex w-full max-w-[1260px] flex-1 items-center px-5 py-7 sm:px-8 lg:px-10">
          <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-11">
          {/* =================================================================
              RIGHT SHOWCASE (7 Cols): Large Brand Logo + Cohesive Bento Grid
             ================================================================= */}
          <section className="flex flex-col items-center text-center lg:col-span-7 lg:items-start lg:text-right">
            <div className="flex flex-col items-center lg:items-start">
              <button
                type="button"
                onClick={() => setLogoReplayKey((k) => k + 1)}
                title="انقر لإعادة حركة الشعار"
                className="cursor-pointer bg-transparent p-0 text-right focus:outline-none"
              >
                <SafaraTypographyLogo
                  key={logoReplayKey}
                  size="lg"
                  showTagline={false}
                  interactive={false}
                  animateEntrance={true}
                  className="[&_.haqq-tilawat-lockup]:!text-[clamp(48px,4.8vw,66px)]"
                  instanceId="auth-gate-brand-logo"
                />
              </button>
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 1.05, ease: [0.22, 1, 0.36, 1] }}
                className="mt-2.5 max-w-lg text-[14.5px] font-semibold leading-relaxed text-blue-100/85 sm:text-[15.5px]"
              >
                المنصة القرآنية التفاعلية المتكاملة لإتقان التلاوة والتجويد وإدارة الحلقات
              </motion.p>
            </div>

            {/* Desktop/Tablet Full Graphical Bento Grid */}
            <div className="mt-7 hidden w-full sm:block">
              <BentoPlatformShowcase />
            </div>
          </section>

          {/* =================================================================
              LEFT AUTH PEDESTAL (5 Cols): Floating Seamlessly on Same Stage
             ================================================================= */}
          <section className="relative flex flex-col items-center justify-center lg:col-span-5">
            {/* Soft Ambient Depth Glow behind Auth Card */}
            <div
              className="pointer-events-none absolute -inset-6 rounded-[48px] opacity-80 blur-3xl"
              style={{
                background:
                  'radial-gradient(ellipse 70% 60% at 50% 45%, rgba(96, 165, 250, 0.32) 0%, rgba(245, 158, 11, 0.09) 52%, transparent 78%)',
              }}
              aria-hidden="true"
            />
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full max-w-[424px] rounded-[30px] border border-white/24 bg-white/[0.12] p-1.5 shadow-[0_34px_90px_-18px_rgba(2,14,72,0.68)] backdrop-blur-2xl"
            >
              <div className="rounded-[24px] bg-white px-6 py-8 text-center text-slate-900 shadow-[0_10px_28px_rgba(4,20,86,0.16)] sm:px-8 sm:py-9">
                <h1
                  className="text-[25px] font-extrabold tracking-tight sm:text-[27px]"
                  style={{ color: BRAND_NAVY_TEXT }}
                >
                  تسجيل الدخول إلى المنصة
                </h1>
                <p className="mt-2 text-[13.5px] font-medium leading-relaxed text-slate-500">
                  سجّل دخولك بحساب Google للانتقال مباشرةً لبوابتك
                </p>

                <AnimatePresence>
                  {authError && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      role="alert"
                      className="mt-4 flex items-start justify-between gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-right text-[13px] font-semibold text-rose-900"
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                        <span>{authError}</span>
                      </div>
                      <button
                        type="button"
                        onClick={clearAuthError}
                        className="rounded-lg p-0.5 text-rose-500 transition hover:bg-rose-100 hover:text-rose-800"
                        aria-label="إغلاق التنبيه"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Primary Google Sign-In CTA */}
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
                  className={`${BRAND_BUTTON_CLASS} group mt-7 h-[56px] w-full gap-3 px-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_18px_36px_-10px_rgba(0,34,148,0.75)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0`}
                  style={{
                    background: `linear-gradient(to left, ${BRAND_BLUE_DARK}, ${BRAND_BLUE})`,
                  }}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white shadow-2xs">
                    {signingIn ? (
                      <RefreshCw className="h-4 w-4 animate-spin" style={{ color: BRAND_BLUE }} aria-hidden="true" />
                    ) : (
                      <GoogleMark />
                    )}
                  </span>
                  <span className="text-[15.5px] font-bold tracking-tight">
                    {signingIn ? 'جاري فتح نافذة Google...' : 'المتابعة باستخدام حساب Google'}
                  </span>
                  <ArrowLeft
                    className="h-4 w-4 text-white/75 transition-transform duration-200 group-hover:-translate-x-1 group-hover:text-white"
                    aria-hidden="true"
                  />
                </button>

                {/* Clean Supported Portals Strip */}
                <div className="mt-7 border-t border-slate-100 pt-5">
                  <div
                    className="flex flex-wrap items-center justify-center gap-2.5"
                    aria-label="البوابات المدعومة"
                  >
                    {[
                      { label: 'الطالب', Icon: BookOpenCheck },
                      { label: 'المعلم', Icon: GraduationCap },
                      { label: 'الإدارة', Icon: ShieldCheck },
                    ].map(({ label, Icon }) => (
                      <span
                        key={label}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#003BE0]/[0.06] px-3.5 py-1 text-[12px] font-bold"
                        style={{ color: BRAND_BLUE }}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{label}</span>
                      </span>
                    ))}
                  </div>
                  <p className="mt-3.5 text-[11.5px] font-medium text-slate-400">
                    الدخول متاح للحسابات المفعّلة من إدارة الأكاديمية
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 px-4 py-2.5 text-[11.5px] font-semibold text-white/90">
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-65" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                <Lock className="h-3.5 w-3.5" style={{ color: BRAND_AMBER }} aria-hidden="true" />
                <span>دخول مشفّر وآمن · حفظ ومزامنة سحابية فورية</span>
              </div>
            </motion.div>

            {/* Compact Program Emblems Strip for Small Phones (< 640px) */}
            <div className="mt-5 flex items-center justify-center gap-2.5 rounded-2xl border border-white/20 bg-white/10 px-4 py-2 backdrop-blur-md sm:hidden">
              <ProgramEmblem programId="mushaf" size={28} />
              <ProgramEmblem programId="tajweed" size={28} />
              <ProgramEmblem programId="whiteboard" size={28} />
              <ProgramEmblem programId="reports" size={28} />
              <span className="mr-1 text-[11.5px] font-bold text-white/90">
                ٩ برامج تعليمية متكاملة
              </span>
            </div>
          </section>
        </div>
      </main>

      {/* Quiet Institutional Footer Bar grounding the bottom viewport */}
      <footer className="mx-auto flex w-full max-w-[1260px] flex-wrap items-center justify-between gap-2 border-t border-white/10 px-5 py-3.5 text-[11.5px] font-medium text-blue-100/65 sm:px-8 lg:px-10">
        <span>منصة حَقَّ تِلَاوَتِهِ لتعليم القرآن الكريم والتجويد</span>
        <span className="hidden sm:inline">يعمل مباشرة من المتصفح · متوافق مع الجوال والكمبيوتر</span>
      </footer>
      </div>
    </div>
  );
};

export default AcademyAuthGate;
