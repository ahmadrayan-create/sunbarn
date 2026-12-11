import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import { Clock } from '../components/Clock';
import { LanguageToggle } from '../components/LanguageToggle';
import { BellIcon, DropIcon, PlugIcon, SunBarnMark, SunIcon, TagIcon } from '../components/Pictograms';
import { PricingRegister } from '../components/PricingRegister';
import { RoiCalculator } from '../components/RoiCalculator';
import { SunArc } from '../components/SunArc';
import { useLanguage } from '../context/LanguageContext';
import { setDataMode, setDemoSession } from '../services/dataSource';

const CHAPTER_TIMES = ['05:00', '10:00', '13:00', '17:00', '21:00'] as const;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function lerpColor(a: string, b: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const bl = Math.round(b1 + (b2 - b1) * clamped);
  return `rgb(${r}, ${g}, ${bl})`;
}

function getDayColor(progress: number): string {
  // Dawn #F3E3D3 -> Noon #F7F4EC -> Dusk #EBD9C2 -> Night #1C2430
  if (progress <= 0.35) {
    return lerpColor('#F3E3D3', '#F7F4EC', progress / 0.35);
  }
  if (progress <= 0.65) {
    return lerpColor('#F7F4EC', '#EBD9C2', (progress - 0.35) / 0.3);
  }
  if (progress <= 0.76) {
    return lerpColor('#EBD9C2', '#1C2430', (progress - 0.65) / 0.11);
  }
  return '#1C2430';
}

export function LandingPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeChapter, setActiveChapter] = useState(0);

  useEffect(() => {
    if (searchParams.get('demo') === '1') {
      setDataMode('demo', true);
      setDemoSession('demo-farm-okara1', 'demo@sunbarn.pk');
      navigate('/app?demo=1', { replace: true });
    }
  }, [searchParams, navigate]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    setScrollProgress(latest);
    if (latest < 0.22) setActiveChapter(0);
    else if (latest < 0.42) setActiveChapter(1);
    else if (latest < 0.62) setActiveChapter(2);
    else if (latest < 0.78) setActiveChapter(3);
    else setActiveChapter(4);
  });

  useEffect(() => {
    if (prefersReducedMotion) {
      setScrollProgress(0);
    }
  }, [prefersReducedMotion]);

  const isNight = scrollProgress >= 0.71;
  const bgColor = prefersReducedMotion ? '#F3E3D3' : getDayColor(scrollProgress);

  const openLocalDemo = () => {
    setDataMode('demo', true);
    setDemoSession('demo-farm-okara1', 'demo@sunbarn.pk');
    navigate('/app?demo=1');
  };

  const handleEnterDemo = () => {
    openLocalDemo();
  };

  const textPrimary = isNight ? 'text-milk' : 'text-ink';
  const textSecondary = isNight ? 'text-milk-2' : 'text-muted';
  const ruleBorder = isNight ? 'border-muted' : 'border-hairline';
  const surfaceBox = isNight ? 'bg-ink border-muted' : 'bg-milk border-hairline';

  const ch = t.landing.chapters;

  return (
    <div
      ref={containerRef}
      data-night={isNight ? 'true' : 'false'}
      className={`min-h-screen ${textPrimary}`}
      style={{ backgroundColor: bgColor }}
    >
      {/* Top Bar Contract: Brand wordmark — concise nav — primary action */}
      <header
        className={`sticky top-0 z-40 border-b ${ruleBorder}`}
        style={{ backgroundColor: bgColor }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 font-display text-2xl font-medium tracking-tight whitespace-nowrap shrink-0"
          >
            <SunBarnMark className="w-6 h-6 shrink-0" />
            <span>{t.brand}</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm" aria-label="Landing chapters and pages">
            {CHAPTER_TIMES.map((time, idx) => (
              <a
                key={time}
                href={`#chapter-${time.replace(':', '')}`}
                className={`font-mono-tabular whitespace-nowrap shrink-0 transition-opacity duration-200 hover:opacity-100 py-2 ${
                  activeChapter === idx
                    ? `underline decoration-2 underline-offset-4 opacity-100 font-semibold ${
                        isNight ? 'decoration-butter-sun text-milk' : 'decoration-barn-blue text-barn-blue'
                      }`
                    : 'opacity-75'
                }`}
              >
                {time}
              </a>
            ))}
            <Link
              to="/how-it-works"
              className="whitespace-nowrap shrink-0 opacity-85 hover:opacity-100 hover:underline underline-offset-4 transition-opacity duration-200 py-2"
            >
              {t.nav.howItWorks}
            </Link>
            <Link
              to="/login"
              className="whitespace-nowrap shrink-0 opacity-85 hover:opacity-100 hover:underline underline-offset-4 transition-opacity duration-200 py-2"
            >
              {t.nav.signIn}
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <LanguageToggle nightMode={isNight} />
            <Link
              to="/signup"
              className={`inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-[2px] text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-200 ${
                isNight
                  ? 'bg-butter-sun text-ink hover:bg-milk'
                  : 'bg-ink text-milk hover:bg-barn-blue'
              }`}
            >
              {t.nav.startFree}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Hero Arrival Sequence (Only animated arrival on the first chapter, < 1.2s) */}
        <section className={`py-12 sm:py-20 border-b ${ruleBorder}`}>
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end"
          >
            <div className="lg:col-span-8">
              <p className={`font-mono-tabular text-xs mb-4 ${textSecondary}`}>
                {t.landing.kicker}
              </p>
              <h1 className="text-display-lg font-medium mb-6">
                {t.landing.headline}
              </h1>
              <p className={`text-lg max-w-2xl leading-relaxed mb-8 ${textSecondary}`}>
                {t.landing.subhead}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleEnterDemo}
                  className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 bg-ink text-milk rounded-[2px] text-base font-medium hover:bg-barn-blue transition-colors duration-200 cursor-pointer whitespace-nowrap"
                >
                  {t.landing.heroActions.enterDemo}
                </button>
                <Link
                  to="/m/OKARA1?demo=1"
                  className={`inline-flex items-center justify-center min-h-[44px] px-6 py-3 border ${ruleBorder} rounded-[2px] text-base font-medium hover:border-ink transition-colors duration-200 whitespace-nowrap`}
                >
                  {t.landing.heroActions.openMunshiApp}
                </Link>
                <a
                  href="#chapter-1300"
                  className="inline-flex items-center justify-center min-h-[44px] px-4 py-3 text-base font-medium underline underline-offset-4 hover:opacity-80 transition-opacity duration-200 whitespace-nowrap"
                >
                  {t.landing.heroActions.seeSolarDay}
                </a>
                <Link
                  to="/how-it-works"
                  className="md:hidden inline-flex items-center justify-center min-h-[44px] px-4 py-3 text-base font-medium underline underline-offset-4 hover:opacity-80 transition-opacity duration-200 whitespace-nowrap"
                >
                  {t.nav.howItWorks}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col items-start lg:items-end justify-end">
              <SunArc progress={0.04} nightMode={false} />
              <span className={`font-mono-tabular text-xs mt-2 ${textSecondary}`}>
                {t.landing.scrollPrompt}
              </span>
            </div>
          </motion.div>
        </section>

        {/* 12-Column Editorial Story with Sticky Clock & SunArc on Desktop */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 py-12 lg:py-20">
          {/* Left Sticky Clock + Solar Arc Column (Desktop) */}
          <aside className="hidden lg:block lg:col-span-4">
            <div className="sticky top-28 space-y-6">
              <div>
                <p className={`font-mono-tabular text-xs mb-2 ${textSecondary}`}>
                  {t.nav.story}
                </p>
                <Clock time={CHAPTER_TIMES[activeChapter]} size="lg" />
              </div>
              <SunArc progress={scrollProgress} nightMode={isNight} />
              <div className={`pt-4 border-t ${ruleBorder} space-y-2`}>
                {CHAPTER_TIMES.map((time, idx) => (
                  <a
                    key={time}
                    href={`#chapter-${time.replace(':', '')}`}
                    className={`flex items-center justify-between py-1 ps-2.5 border-s-2 text-xs font-mono-tabular transition-all ${
                      activeChapter === idx
                        ? `opacity-100 font-semibold ${
                            isNight ? 'border-butter-sun text-milk' : 'border-barn-blue text-barn-blue'
                          }`
                        : 'border-transparent opacity-50 hover:opacity-80'
                    }`}
                  >
                    <span>{time}</span>
                    <span>
                      {idx === 0 && ch.c05.period}
                      {idx === 1 && ch.c10.period}
                      {idx === 2 && ch.c13.period}
                      {idx === 3 && ch.c17.period}
                      {idx === 4 && ch.c21.period}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </aside>

          {/* Right Chapters Column */}
          <div className="lg:col-span-7 lg:col-start-6 space-y-20 sm:space-y-28">
            {/* Chapter 05:00 */}
            <article
              id="chapter-0500"
              className={`pt-6 pb-16 border-b ${ruleBorder} scroll-mt-24 space-y-5`}
            >
              <div className="flex items-baseline justify-between gap-4 mb-4 lg:hidden">
                <Clock time={ch.c05.time} size="md" />
                <span className={`font-mono-tabular text-xs ${textSecondary}`}>{ch.c05.period}</span>
              </div>
              <p className={`hidden lg:block font-mono-tabular text-xs mb-3 ${textSecondary}`}>
                {ch.c05.time} · {ch.c05.period}
              </p>
              <h2 className="text-display-sm font-medium mb-4">{ch.c05.title}</h2>
              <p className={`text-base leading-relaxed mb-6 ${textSecondary}`}>{ch.c05.body}</p>

              {/* Munshi Paper Register Demonstration Card */}
              <div
                className={`border ${
                  isNight ? 'border-muted bg-ink/70' : 'border-hairline bg-milk'
                } rounded-[2px] p-5 sm:p-6 shadow-sm my-6 transition-colors`}
              >
                {/* Ledger Top Ribbon */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-hairline">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 bg-alert-red shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-mono-tabular text-xs uppercase tracking-wider text-muted font-medium">
                        {ch.c05.registerHeader}
                      </p>
                      <p className="font-mono-tabular text-[11px] text-muted/80">
                        Okara Parlour · Handwritten Log
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-alert-red/10 border border-alert-red/30 rounded-[2px] text-alert-red font-mono-tabular text-xs font-semibold">
                    <BellIcon className="w-3.5 h-3.5 shrink-0" />
                    {ch.c05.missedCalls} · Owner in Lahore
                  </span>
                </div>

                {/* Ledger Entries Table */}
                <div className="mt-4 divide-y divide-hairline border-t border-b border-hairline bg-milk-2/30">
                  <div className="py-2.5 px-3 grid grid-cols-12 items-center gap-2 font-mono-tabular text-[11px] uppercase tracking-wider text-muted">
                    <span className="col-span-6 sm:col-span-5">Animal & Breed</span>
                    <span className="col-span-3 text-right">Yield</span>
                    <span className="col-span-3 sm:col-span-2 text-right">Time</span>
                    <span className="hidden sm:block sm:col-span-2 text-right">Status</span>
                  </div>

                  {/* Row 1 */}
                  <div className="py-3 px-3 grid grid-cols-12 items-center gap-2 font-mono-tabular text-sm">
                    <div className="col-span-6 sm:col-span-5 flex items-center gap-2 min-w-0">
                      <span className="inline-block px-1.5 py-0.5 bg-milk border border-hairline rounded-[2px] text-xs font-semibold text-muted shrink-0">
                        #01
                      </span>
                      <span className="font-medium text-ink truncate">
                        {ch.c05.registerLine1.split('—')[0]?.trim() || 'Noori (Nili-Ravi)'}
                      </span>
                    </div>
                    <div className="col-span-3 text-right font-semibold text-ink">
                      {ch.c05.registerLine1.split('—')[1]?.trim() || '11.5 L'}
                    </div>
                    <div className="col-span-3 sm:col-span-2 text-right text-xs text-muted">
                      05:14
                    </div>
                    <div className="hidden sm:block sm:col-span-2 text-right text-[11px] text-muted italic">
                      Trapped on paper
                    </div>
                  </div>

                  {/* Row 2 */}
                  <div className="py-3 px-3 grid grid-cols-12 items-center gap-2 font-mono-tabular text-sm">
                    <div className="col-span-6 sm:col-span-5 flex items-center gap-2 min-w-0">
                      <span className="inline-block px-1.5 py-0.5 bg-milk border border-hairline rounded-[2px] text-xs font-semibold text-muted shrink-0">
                        #07
                      </span>
                      <span className="font-medium text-ink truncate">
                        {ch.c05.registerLine2.split('—')[0]?.trim() || 'Chandni (Sahiwal)'}
                      </span>
                    </div>
                    <div className="col-span-3 text-right font-semibold text-ink">
                      {ch.c05.registerLine2.split('—')[1]?.trim() || '9.0 L'}
                    </div>
                    <div className="col-span-3 sm:col-span-2 text-right text-xs text-muted">
                      05:28
                    </div>
                    <div className="hidden sm:block sm:col-span-2 text-right text-[11px] text-muted italic">
                      Trapped on paper
                    </div>
                  </div>
                </div>

                {/* The Farm Reality Footnote */}
                <div className="mt-3.5 pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono-tabular text-muted">
                  <span className="flex items-center gap-1.5 text-alert-red font-medium">
                    <span>⚠</span> 38 animals still unmilked · Penicillin hold status unknown
                  </span>
                  <span className="text-[11px] text-muted">
                    Paper never syncs to Lahore
                  </span>
                </div>
              </div>
            </article>

            {/* Chapter 10:00 */}
            <article
              id="chapter-1000"
              className={`pt-4 pb-14 border-b ${ruleBorder} scroll-mt-24`}
            >
              <div className="flex items-baseline justify-between gap-4 mb-4 lg:hidden">
                <Clock time={ch.c10.time} size="md" />
                <span className={`font-mono-tabular text-xs ${textSecondary}`}>{ch.c10.period}</span>
              </div>
              <p className={`hidden lg:block font-mono-tabular text-xs mb-3 ${textSecondary}`}>
                {ch.c10.time} · {ch.c10.period}
              </p>
              <h2 className="text-display-sm font-medium mb-4">{ch.c10.title}</h2>
              <p className={`text-base leading-relaxed mb-8 ${textSecondary}`}>{ch.c10.body}</p>

              <div className="border border-alert-red bg-milk rounded-[2px] p-5 text-ink">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-hairline">
                  <div className="flex items-center gap-2.5">
                    <TagIcon className="w-5 h-5 text-alert-red shrink-0" />
                    <span className="font-medium text-base">{ch.c10.rowLabel}</span>
                  </div>
                  <span className="font-mono-tabular text-base font-semibold text-alert-red">
                    {ch.c10.rowDelta}
                  </span>
                </div>
                <p className="mt-3 font-mono-tabular text-xs text-muted">{ch.c10.rowNote}</p>
              </div>
            </article>

            {/* Chapter 13:00 */}
            <article
              id="chapter-1300"
              className={`pt-4 pb-14 border-b ${ruleBorder} scroll-mt-24`}
            >
              <div className="flex items-baseline justify-between gap-4 mb-4 lg:hidden">
                <Clock time={ch.c13.time} size="md" />
                <span className={`font-mono-tabular text-xs ${textSecondary}`}>{ch.c13.period}</span>
              </div>
              <p className={`hidden lg:block font-mono-tabular text-xs mb-3 ${textSecondary}`}>
                {ch.c13.time} · {ch.c13.period}
              </p>
              <h2 className="text-display-sm font-medium mb-4">{ch.c13.title}</h2>
              <p className={`text-base leading-relaxed mb-8 ${textSecondary}`}>{ch.c13.body}</p>

              <div className={`border ${surfaceBox} rounded-[2px] p-5 text-ink`}>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <span className="inline-flex items-center gap-2 font-mono-tabular text-xs text-ink">
                    <SunIcon className="w-4 h-4 text-barn-blue" />
                    {ch.c13.solarLabel}
                  </span>
                  <span className="inline-flex items-center gap-2 font-mono-tabular text-xs text-alert-red">
                    <PlugIcon className="w-4 h-4" />
                    {ch.c13.outageLabel}
                  </span>
                </div>
                <div className="relative h-10 border border-hairline bg-milk-2 rounded-[2px] overflow-hidden grid grid-cols-12">
                  <div className="col-span-4 border-r border-hairline flex items-center px-2 font-mono-tabular text-xs text-muted">
                    05:00
                  </div>
                  <div className="col-span-4 outage-hatch border-r border-alert-red flex items-center justify-center font-mono-tabular text-xs font-semibold text-ink bg-milk">
                    13:00 – 15:00
                  </div>
                  <div className="col-span-4 bg-butter-sun flex items-center justify-end px-2 font-mono-tabular text-xs text-ink">
                    21:00
                  </div>
                </div>
                <p className="mt-3 font-mono-tabular text-xs text-muted">{ch.c13.chillerNote}</p>
              </div>
            </article>

            {/* Chapter 17:00 */}
            <article
              id="chapter-1700"
              className={`pt-4 pb-14 border-b ${ruleBorder} scroll-mt-24`}
            >
              <div className="flex items-baseline justify-between gap-4 mb-4 lg:hidden">
                <Clock time={ch.c17.time} size="md" />
                <span className={`font-mono-tabular text-xs ${textSecondary}`}>{ch.c17.period}</span>
              </div>
              <p className={`hidden lg:block font-mono-tabular text-xs mb-3 ${textSecondary}`}>
                {ch.c17.time} · {ch.c17.period}
              </p>
              <h2 className="text-display-sm font-medium mb-4">{ch.c17.title}</h2>
              <p className={`text-base leading-relaxed mb-8 ${textSecondary}`}>{ch.c17.body}</p>

              <div className={`border ${surfaceBox} rounded-[2px] p-5 text-ink`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <DropIcon className="w-5 h-5 text-barn-blue shrink-0" />
                    <div>
                      <p className="font-medium text-base">{ch.c17.animalName}</p>
                      <p className="font-mono-tabular text-xs text-muted">{ch.c17.treatmentNote}</p>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs font-medium text-alert-red">
                    {ch.c17.holdStamp}
                  </span>
                </div>
              </div>
            </article>

            {/* Chapter 21:00 (Night) */}
            <article
              id="chapter-2100"
              className={`pt-4 pb-14 border-b ${ruleBorder} scroll-mt-24`}
            >
              <div className="flex items-baseline justify-between gap-4 mb-4 lg:hidden">
                <Clock time={ch.c21.time} size="md" />
                <span className={`font-mono-tabular text-xs ${textSecondary}`}>{ch.c21.period}</span>
              </div>
              <p className={`hidden lg:block font-mono-tabular text-xs mb-3 ${textSecondary}`}>
                {ch.c21.time} · {ch.c21.period}
              </p>
              <h2 className="text-display-sm font-medium mb-4">{ch.c21.title}</h2>
              <p className={`text-base leading-relaxed mb-8 ${textSecondary}`}>{ch.c21.body}</p>

              <div
                className={`border rounded-[2px] p-6 ${
                  isNight
                    ? 'border-muted bg-ink text-milk'
                    : 'border-hairline bg-milk text-ink'
                }`}
              >
                <div
                  className={`flex items-center justify-between gap-4 pb-3 mb-4 border-b ${
                    isNight ? 'border-muted' : 'border-hairline'
                  }`}
                >
                  <span className={`font-mono-tabular text-xs ${isNight ? 'text-milk-2' : 'text-muted'}`}>
                    {ch.c21.briefTitle}
                  </span>
                  <span className={`font-mono-tabular text-xs ${isNight ? 'text-milk-2' : 'text-muted'}`}>
                    {ch.c21.briefMeta}
                  </span>
                </div>
                <p className="text-base mb-2">{ch.c21.briefLine1}</p>
                <p className={`text-base font-medium ${isNight ? 'text-butter-sun' : 'text-barn-blue'}`}>
                  {ch.c21.briefLine2}
                </p>
              </div>
            </article>

            {/* Who pays · What hurts · Why pay · Why it's better */}
            <article className={`pt-4 pb-14 border-b ${ruleBorder}`}>
              <p className={`font-mono-tabular text-xs mb-4 ${textSecondary}`}>
                {t.landing.judgeSummary.kicker}
              </p>
              <dl className={`border-t border-b ${ruleBorder} divide-y ${isNight ? 'divide-muted' : 'divide-hairline'}`}>
                <div className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline">
                  <dt className={`sm:col-span-4 font-mono-tabular text-xs uppercase tracking-wide ${textSecondary}`}>
                    {t.landing.judgeSummary.whoPaysLabel}
                  </dt>
                  <dd className="sm:col-span-8 text-base font-medium">
                    {t.landing.judgeSummary.whoPaysValue}
                  </dd>
                </div>
                <div className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline">
                  <dt className={`sm:col-span-4 font-mono-tabular text-xs uppercase tracking-wide ${textSecondary}`}>
                    {t.landing.judgeSummary.whatHurtsLabel}
                  </dt>
                  <dd className="sm:col-span-8 text-base font-medium">
                    {t.landing.judgeSummary.whatHurtsValue}
                  </dd>
                </div>
                <div className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline">
                  <dt className={`sm:col-span-4 font-mono-tabular text-xs uppercase tracking-wide ${textSecondary}`}>
                    {t.landing.judgeSummary.whyPayLabel}
                  </dt>
                  <dd className="sm:col-span-8 text-base font-medium">
                    {t.landing.judgeSummary.whyPayValue}
                  </dd>
                </div>
                <div className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline">
                  <dt className={`sm:col-span-4 font-mono-tabular text-xs uppercase tracking-wide ${textSecondary}`}>
                    {t.landing.judgeSummary.whyBetterLabel}
                  </dt>
                  <dd className="sm:col-span-8 text-base font-medium">
                    {t.landing.judgeSummary.whyBetterValue}
                  </dd>
                </div>
              </dl>
            </article>

            {/* The Business Case & Venture Scale Ledger right before Pricing */}
            <article id="business-case" className={`pt-4 pb-14 border-b ${ruleBorder} scroll-mt-24`}>
              <RoiCalculator nightMode={isNight} />
            </article>

            {/* Pricing Register */}
            <article id="pricing" className={`pt-4 pb-14 border-b ${ruleBorder} scroll-mt-24`}>
              <p className={`font-mono-tabular text-xs mb-3 ${textSecondary}`}>
                {t.pricing.landingKicker}
              </p>
              <h2 className="text-display-sm font-medium mb-3">{t.pricing.landingHeading}</h2>
              <p className={`text-base leading-relaxed mb-8 ${textSecondary}`}>
                {t.pricing.landingSubtitle}
              </p>
              <PricingRegister mode="landing" nightMode={isNight} />
            </article>

            {/* Final Chapter: SunBarn Closing CTA */}
            <article className="pt-4 pb-20">
              <p className={`font-mono-tabular text-xs mb-3 ${textSecondary}`}>
                {t.landing.closing.eyebrow}
              </p>
              <h2 className="text-display-lg font-medium mb-4">{t.brand}</h2>
              <p className="text-xl max-w-xl leading-relaxed mb-8">{t.landing.closing.oneLiner}</p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleEnterDemo}
                  className={`inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-[2px] text-base font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                    isNight
                      ? 'bg-butter-sun text-ink hover:bg-milk'
                      : 'bg-ink text-milk hover:bg-barn-blue'
                  }`}
                >
                  {t.landing.closing.enterDemo}
                </button>
                <Link
                  to="/signup"
                  className={`inline-flex items-center justify-center min-h-[44px] px-6 py-3 border ${ruleBorder} rounded-[2px] text-base font-medium hover:opacity-80 transition-opacity duration-200 whitespace-nowrap`}
                >
                  {t.landing.closing.startFree}
                </Link>
                <Link
                  to="/m/OKARA1?demo=1"
                  className="inline-flex items-center justify-center min-h-[44px] px-4 py-3 text-base font-medium underline underline-offset-4 hover:opacity-80 transition-opacity duration-200 whitespace-nowrap"
                >
                  {t.nav.openMunshiDemo}
                </Link>
              </div>
            </article>
          </div>
        </section>
      </main>

      <footer className={`border-t ${ruleBorder} py-8`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-wrap items-center justify-between gap-4 text-xs font-mono-tabular">
          <span>{t.brand} · {t.landing.kicker}</span>
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <Link to="/how-it-works" className="min-h-[44px] inline-flex items-center hover:underline">
              {t.nav.howItWorks}
            </Link>
            <Link to="/m/OKARA1?demo=1" className="min-h-[44px] inline-flex items-center hover:underline">
              {t.nav.openMunshiDemo}
            </Link>
            <Link to="/login" className="min-h-[44px] inline-flex items-center hover:underline">
              {t.nav.signIn}
            </Link>
            <Link to="/signup" className="min-h-[44px] inline-flex items-center hover:underline">
              {t.nav.startFree}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
