import { Link, useNavigate } from 'react-router-dom';
import { LanguageToggle } from '../components/LanguageToggle';
import { SunBarnMark } from '../components/Pictograms';
import { useLanguage } from '../context/LanguageContext';

const SVG_PIPELINE_LABELS = [
  { step: '01', top: 'Urdu Voice', bottom: '/ Text Input', accent: '#E8C25A' },
  { step: '02', top: 'Schema Parse', bottom: '+ Regex Fallback', accent: '#2C4A6B' },
  { step: '03', top: 'Atomic Ledger', bottom: '& Hold Triggers', accent: '#B9472F' },
  { step: '04', top: 'Offline Outbox', bottom: '(localStorage)', accent: '#6C6F68' },
  { step: '05', top: 'Owner Profit', bottom: '& Solar View', accent: '#3E7D4F' },
] as const;

export function HowItWorksPage() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const hw = t.howItWorks;

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-milk text-ink flex flex-col">
      {/* Top Bar Contract: Brand wordmark — concise nav — primary action */}
      <header className="sticky top-0 z-40 bg-milk border-b border-hairline">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-4 min-w-0 shrink-0">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center min-h-[44px] px-3 py-1.5 border border-hairline bg-milk-2 text-ink rounded-[2px] font-mono-tabular text-xs font-medium hover:border-ink transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {hw.back}
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-display text-xl sm:text-2xl font-medium tracking-tight text-ink whitespace-nowrap shrink-0"
            >
              <SunBarnMark className="w-6 h-6 shrink-0" />
              <span>{t.brand}</span>
            </Link>
          </div>

          <nav
            aria-label="Broadsheet sections"
            className="hidden md:flex items-center gap-6 text-sm text-muted"
          >
            <a href="#impact" className="hover:text-ink hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              {hw.jump.impact}
            </a>
            <a href="#architecture" className="hover:text-ink hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              {hw.jump.architecture}
            </a>
            <a href="#algorithms" className="hover:text-ink hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              {hw.jump.algorithms}
            </a>
            <a href="#inclusion" className="hover:text-ink hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              {hw.jump.inclusion}
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <LanguageToggle />
            <Link
              to="/app?demo=1"
              className="hidden sm:inline-flex items-center justify-center min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.enterDemo}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-16 space-y-16 sm:space-y-20 flex-1">
        {/* Broadsheet Masthead */}
        <section className="pb-10 border-b border-hairline grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-4">
            <p className="font-mono-tabular text-xs text-muted uppercase tracking-wider">
              {hw.kicker}
            </p>
            <h1 className="text-display-lg font-medium text-ink">{hw.title}</h1>
            <p className="text-base sm:text-lg leading-relaxed text-muted max-w-2xl">
              {hw.subtitle}
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
            <Link
              to="/app?demo=1"
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors whitespace-nowrap"
            >
              {t.nav.enterDemo}
            </Link>
            <Link
              to="/m/OKARA1?demo=1"
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 border border-ink bg-milk-2 text-ink rounded-[2px] text-sm font-medium hover:bg-butter-sun transition-colors whitespace-nowrap"
            >
              {t.nav.openMunshiDemo}
            </Link>
          </div>
        </section>

        {/* Section 01: The Real-World Problem & Impact */}
        <section id="impact" className="scroll-mt-24 space-y-6 pb-12 border-b border-hairline">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-baseline">
            <div className="lg:col-span-4">
              <p className="font-mono-tabular text-xs text-barn-blue font-semibold mb-1">
                {hw.impact.index}
              </p>
              <h2 className="text-display-sm font-medium text-ink">{hw.impact.title}</h2>
            </div>
            <p className="lg:col-span-8 text-base leading-relaxed text-muted">{hw.impact.lead}</p>
          </div>

          <div className="border-t border-b border-hairline bg-milk">
            {/* Desktop Column Header */}
            <div className="hidden md:grid md:grid-cols-12 gap-6 py-3 px-4 bg-milk-2 border-b border-hairline font-mono-tabular text-xs uppercase tracking-wider text-muted">
              <div className="md:col-span-3">{hw.impact.colMetric}</div>
              <div className="md:col-span-4">{hw.impact.colPaper}</div>
              <div className="md:col-span-5 text-ink font-semibold">{hw.impact.colSunBarn}</div>
            </div>

            <div className="divide-y divide-hairline">
              {hw.impact.rows.map((row) => (
                <div
                  key={row.metric}
                  className="py-4 px-3 sm:px-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-start"
                >
                  <div className="md:col-span-3 font-medium text-base text-ink">{row.metric}</div>
                  <div className="md:col-span-4 text-sm text-muted">
                    <span className="md:hidden font-mono-tabular text-[11px] uppercase tracking-wider block text-muted mb-0.5">
                      {hw.impact.colPaper}
                    </span>
                    {row.paper}
                  </div>
                  <div className="md:col-span-5 text-sm sm:text-base font-medium text-grass">
                    <span className="md:hidden font-mono-tabular text-[11px] uppercase tracking-wider block text-ink mb-0.5">
                      {hw.impact.colSunBarn}
                    </span>
                    {row.sunbarn}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 02: System Architecture & Data Pipeline */}
        <section id="architecture" className="scroll-mt-24 space-y-8 pb-12 border-b border-hairline">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-baseline">
            <div className="lg:col-span-4">
              <p className="font-mono-tabular text-xs text-barn-blue font-semibold mb-1">
                {hw.architecture.index}
              </p>
              <h2 className="text-display-sm font-medium text-ink">{hw.architecture.title}</h2>
            </div>
            <p className="lg:col-span-8 text-base leading-relaxed text-muted">
              {hw.architecture.lead}
            </p>
          </div>

          {/* Custom Inline SVG 5-Stage Pipeline Diagram */}
          <div
            className="border border-hairline bg-milk-2 rounded-[2px] p-4 sm:p-6"
            dir="ltr"
          >
            {/* Desktop / Tablet Horizontal SVG Diagram */}
            <svg
              viewBox="0 0 960 156"
              className="hidden md:block w-full h-auto"
              role="img"
              aria-label={hw.architecture.diagramAriaLabel}
            >
              {SVG_PIPELINE_LABELS.map((stage, idx) => {
                const x = 10 + idx * 192;
                const boxW = 164;
                const boxH = 112;
                const boxY = 22;
                const arrowStartX = x + boxW;
                const arrowEndX = x + 190;
                const arrowY = boxY + boxH / 2;
                return (
                  <g key={stage.step}>
                    <rect
                      x={x}
                      y={boxY}
                      width={boxW}
                      height={boxH}
                      rx={2}
                      fill="#F7F4EC"
                      stroke="#1F2A24"
                      strokeWidth="1.5"
                    />
                    <rect
                      x={x}
                      y={boxY}
                      width={boxW}
                      height={8}
                      fill={stage.accent}
                    />
                    <text
                      x={x + 14}
                      y={boxY + 34}
                      fill="#6C6F68"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize="12"
                      fontWeight="600"
                    >
                      STAGE {stage.step}
                    </text>
                    <text
                      x={x + 14}
                      y={boxY + 62}
                      fill="#1F2A24"
                      fontFamily="Hanken Grotesk, sans-serif"
                      fontSize="15"
                      fontWeight="600"
                    >
                      {stage.top}
                    </text>
                    <text
                      x={x + 14}
                      y={boxY + 84}
                      fill="#2C4A6B"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize="12"
                    >
                      {stage.bottom}
                    </text>
                    {idx < SVG_PIPELINE_LABELS.length - 1 && (
                      <g>
                        <line
                          x1={arrowStartX}
                          y1={arrowY}
                          x2={arrowEndX - 5}
                          y2={arrowY}
                          stroke="#1F2A24"
                          strokeWidth="1.5"
                          strokeLinecap="square"
                        />
                        <polyline
                          points={`${arrowEndX - 10},${arrowY - 5} ${arrowEndX - 3},${arrowY} ${arrowEndX - 10},${arrowY + 5}`}
                          fill="none"
                          stroke="#1F2A24"
                          strokeWidth="1.5"
                          strokeLinecap="square"
                        />
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Mobile Vertical SVG Diagram (360px safe) */}
            <svg
              viewBox="0 0 320 460"
              className="block md:hidden w-full h-auto"
              role="img"
              aria-label={hw.architecture.diagramAriaLabel}
            >
              {SVG_PIPELINE_LABELS.map((stage, idx) => {
                const y = 8 + idx * 92;
                const boxW = 300;
                const boxH = 66;
                const x = 10;
                const cx = x + boxW / 2;
                const arrowStartY = y + boxH;
                const arrowEndY = y + 90;
                return (
                  <g key={stage.step}>
                    <rect
                      x={x}
                      y={y}
                      width={boxW}
                      height={boxH}
                      rx={2}
                      fill="#F7F4EC"
                      stroke="#1F2A24"
                      strokeWidth="1.5"
                    />
                    <rect
                      x={x}
                      y={y}
                      width={8}
                      height={boxH}
                      fill={stage.accent}
                    />
                    <text
                      x={x + 22}
                      y={y + 26}
                      fill="#6C6F68"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize="12"
                      fontWeight="600"
                    >
                      {stage.step} · {stage.top}
                    </text>
                    <text
                      x={x + 22}
                      y={y + 48}
                      fill="#2C4A6B"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize="12"
                    >
                      {stage.bottom}
                    </text>
                    {idx < SVG_PIPELINE_LABELS.length - 1 && (
                      <g>
                        <line
                          x1={cx}
                          y1={arrowStartY}
                          x2={cx}
                          y2={arrowEndY - 4}
                          stroke="#1F2A24"
                          strokeWidth="1.5"
                          strokeLinecap="square"
                        />
                        <polyline
                          points={`${cx - 5},${arrowEndY - 9} ${cx},${arrowEndY - 2} ${cx + 5},${arrowEndY - 9}`}
                          fill="none"
                          stroke="#1F2A24"
                          strokeWidth="1.5"
                          strokeLinecap="square"
                        />
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Ruled 5-Stage Index (localized EN / Urdu) */}
          <ol className="grid grid-cols-1 md:grid-cols-5 border-t border-b border-hairline divide-y md:divide-y-0 md:divide-x divide-hairline">
            {hw.architecture.stages.map((stage) => (
              <li key={stage.step} className="py-4 md:px-4 first:md:ps-0 last:md:pe-0 space-y-1.5">
                <span className="font-mono-tabular text-xs font-semibold text-barn-blue block">
                  {stage.step}
                </span>
                <h3 className="text-base font-medium text-ink">{stage.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{stage.detail}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Section 03: Algorithms Under the Hood */}
        <section id="algorithms" className="scroll-mt-24 space-y-10 pb-12 border-b border-hairline">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-baseline">
            <div className="lg:col-span-4">
              <p className="font-mono-tabular text-xs text-barn-blue font-semibold mb-1">
                {hw.algorithms.index}
              </p>
              <h2 className="text-display-sm font-medium text-ink">{hw.algorithms.title}</h2>
            </div>
            <p className="lg:col-span-8 text-base leading-relaxed text-muted">{hw.algorithms.lead}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Unit Economics Formula */}
            <div className="lg:col-span-5 border border-hairline bg-milk rounded-[2px] p-5 sm:p-6 space-y-4">
              <h3 className="text-lg font-medium text-ink">{hw.algorithms.unitTitle}</h3>
              <div
                dir="ltr"
                className="p-3.5 bg-milk-2 border border-hairline rounded-[2px] overflow-x-auto"
              >
                <code className="font-mono-tabular text-xs sm:text-sm text-ink whitespace-pre-wrap break-words">
                  {hw.algorithms.unitFormula}
                </code>
              </div>
              <p className="text-sm leading-relaxed text-muted">{hw.algorithms.unitNote}</p>
            </div>

            {/* Solar 15-Min Greedy Scheduler */}
            <div className="lg:col-span-7 border border-hairline bg-milk rounded-[2px] p-5 sm:p-6 space-y-4">
              <h3 className="text-lg font-medium text-ink">{hw.algorithms.solarTitle}</h3>
              <div
                dir="ltr"
                className="p-3.5 bg-milk-2 border border-hairline rounded-[2px] overflow-x-auto"
              >
                <code className="font-mono-tabular text-xs sm:text-sm text-ink whitespace-pre-wrap break-words">
                  {hw.algorithms.solarFormula}
                </code>
              </div>

              {/* Concise Half-Sine + Outage Pre-Cool Inline SVG Schematic */}
              <div dir="ltr" className="border border-hairline bg-milk-2 rounded-[2px] p-3">
                <svg
                  viewBox="0 0 460 110"
                  className="w-full h-auto"
                  role="img"
                  aria-label="Solar generation half-sine curve and pre-cool scheduling prior to outage window"
                >
                  {/* Baseline axis */}
                  <line x1="20" y1="88" x2="440" y2="88" stroke="#D6CFC0" strokeWidth="1.5" />
                  {/* Load-shedding outage block 17:00-19:00 */}
                  <rect x="305" y="24" width="52" height="64" fill="#B9472F" fillOpacity="0.14" stroke="#B9472F" strokeWidth="1.2" />
                  <text x="310" y="18" fill="#B9472F" fontFamily="IBM Plex Mono, monospace" fontSize="10">
                    OUTAGE
                  </text>
                  {/* Pre-cool 1h block directly before outage */}
                  <rect x="275" y="42" width="30" height="46" fill="#2C4A6B" fillOpacity="0.18" stroke="#2C4A6B" strokeWidth="1.5" />
                  <text x="242" y="18" fill="#2C4A6B" fontFamily="IBM Plex Mono, monospace" fontSize="10">
                    PRE-COOL
                  </text>
                  {/* Half-sine solar curve t in [6, 18] -> x from 60 to 330 */}
                  <path
                    d="M 60 88 Q 195 6 330 88"
                    fill="#E8C25A"
                    fillOpacity="0.25"
                    stroke="#1F2A24"
                    strokeWidth="1.5"
                  />
                  {/* Shifted machine load under peak sun */}
                  <rect x="145" y="48" width="90" height="40" fill="#3E7D4F" fillOpacity="0.22" stroke="#3E7D4F" strokeWidth="1.5" />
                  <text x="155" y="72" fill="#1F2A24" fontFamily="IBM Plex Mono, monospace" fontSize="10">
                    SOLAR SLOTS
                  </text>
                  {/* Time ticks */}
                  <text x="52" y="103" fill="#6C6F68" fontFamily="IBM Plex Mono, monospace" fontSize="10">06:00</text>
                  <text x="182" y="103" fill="#6C6F68" fontFamily="IBM Plex Mono, monospace" fontSize="10">12:00</text>
                  <text x="315" y="103" fill="#6C6F68" fontFamily="IBM Plex Mono, monospace" fontSize="10">18:00</text>
                </svg>
              </div>

              <ol className="space-y-2.5 text-sm leading-relaxed text-muted">
                {hw.algorithms.solarSteps.map((stepText, idx) => (
                  <li key={idx} className="flex items-baseline gap-2.5">
                    <span className="font-mono-tabular text-xs font-semibold text-barn-blue shrink-0">
                      {idx + 1}.
                    </span>
                    <span>{stepText}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Section 04: Accessibility & Inclusion by Design */}
        <section id="inclusion" className="scroll-mt-24 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-baseline">
            <div className="lg:col-span-4">
              <p className="font-mono-tabular text-xs text-barn-blue font-semibold mb-1">
                {hw.inclusion.index}
              </p>
              <h2 className="text-display-sm font-medium text-ink">{hw.inclusion.title}</h2>
            </div>
            <p className="lg:col-span-8 text-base leading-relaxed text-muted">{hw.inclusion.lead}</p>
          </div>

          <dl className="border-t border-b border-hairline divide-y divide-hairline">
            {hw.inclusion.items.map((item) => (
              <div
                key={item.label}
                className="py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-baseline"
              >
                <dt className="md:col-span-4 font-medium text-base text-ink">{item.label}</dt>
                <dd className="md:col-span-8 text-sm sm:text-base text-muted leading-relaxed">
                  {item.detail}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="border-t border-hairline py-8 bg-milk">
        <div
          dir={lang === 'ur' ? 'rtl' : 'ltr'}
          className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-wrap items-center justify-between gap-4 text-xs font-mono-tabular text-muted"
        >
          <span>
            {t.brand} · {t.landing.kicker}
          </span>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/" className="hover:text-ink hover:underline py-2">
              {t.nav.backHome}
            </Link>
            <Link to="/app?demo=1" className="hover:text-ink hover:underline py-2">
              {t.nav.enterDemo}
            </Link>
            <Link to="/m/OKARA1?demo=1" className="hover:text-ink hover:underline py-2">
              {t.nav.openMunshiDemo}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
