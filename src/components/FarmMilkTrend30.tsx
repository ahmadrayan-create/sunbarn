import { useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { formatLitres, toLocalDateKey } from '../services/calc';
import type { FarmRecord } from '../types/farm';

interface FarmMilkTrend30Props {
  records: FarmRecord[];
}

export function FarmMilkTrend30({ records }: FarmMilkTrend30Props) {
  const { lang } = useLanguage();
  const today = useMemo(() => new Date(), []);

  const days30 = useMemo(() => {
    const list: {
      dateKey: string;
      label: string;
      morning: number;
      evening: number;
      total: number;
      avg7: number;
    }[] = [];

    // 30 days from 29 days ago up to today (0)
    for (let daysAgo = 29; daysAgo >= 0; daysAgo -= 1) {
      const d = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - daysAgo,
        12,
        0,
        0,
      );
      const key = toLocalDateKey(d);
      const label = d.toLocaleDateString(lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB', {
        day: 'numeric',
        month: 'short',
      });

      const dayRecs = records.filter(
        (r) => r.type === 'milk' && toLocalDateKey(r.created_at) === key,
      );

      const morning = dayRecs
        .filter((r) => r.session === 'morning' && r.litres !== null)
        .reduce((sum, r) => sum + Number(r.litres), 0);

      const evening = dayRecs
        .filter((r) => r.session === 'evening' && r.litres !== null)
        .reduce((sum, r) => sum + Number(r.litres), 0);

      const total = morning + evening;
      list.push({ dateKey: key, label, morning, evening, total, avg7: 0 });
    }

    // Calculate 7-day moving average
    for (let i = 0; i < list.length; i++) {
      const startIdx = Math.max(0, i - 6);
      const windowItems = list.slice(startIdx, i + 1);
      const sum = windowItems.reduce((acc, item) => acc + item.total, 0);
      list[i].avg7 = sum / windowItems.length;
    }

    return list;
  }, [records, today, lang]);

  const maxVal = useMemo(() => {
    const highest = Math.max(
      100,
      ...days30.map((d) => Math.max(d.morning + d.evening, d.avg7)),
    );
    return Math.ceil(highest / 50) * 50;
  }, [days30]);

  const width = 860;
  const height = 180;
  const paddingBottom = 26;
  const paddingTop = 20;
  const chartH = height - paddingBottom - paddingTop;
  const baselineY = height - paddingBottom;

  const barW = 14;
  const colW = width / 30;

  // Polyline for 7-day average line
  const avgPoints = days30
    .map((d, i) => {
      const x = i * colW + colW / 2;
      const y = baselineY - (d.avg7 / maxVal) * chartH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <section className="border border-hairline bg-milk rounded-[2px] p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular text-xs uppercase tracking-wider text-muted">
              30-Day Milk Trend
            </span>
            <span className="px-1.5 py-0.5 bg-milk-2 border border-hairline rounded-[2px] font-mono-tabular text-[10px] text-ink">
              30 Days
            </span>
          </div>
          <h2 className="text-lg font-medium text-ink mt-0.5">
            {lang === 'ur' ? '30 دن کی پیداواری تاریخ' : 'Daily Milk & 7-Day Rolling Trend'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-barn-blue inline-block rounded-[1px]" />
            Morning
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-butter-sun inline-block rounded-[1px]" />
            Evening
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-ink inline-block" />
            7-day avg
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[700px] h-48 block"
          role="img"
          aria-label="30-day farm milk trend chart"
        >
          {/* Grid lines */}
          <line x1="0" y1={baselineY} x2={width} y2={baselineY} stroke="#D6CFC0" strokeWidth="1" />
          <line
            x1="0"
            y1={baselineY - chartH / 2}
            x2={width}
            y2={baselineY - chartH / 2}
            stroke="#D6CFC0"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
          <line
            x1="0"
            y1={baselineY - chartH}
            x2={width}
            y2={baselineY - chartH}
            stroke="#D6CFC0"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          <text x="6" y={baselineY - chartH + 11} fontSize="10" fill="#6C6F68" fontFamily="IBM Plex Mono">
            {maxVal} L
          </text>
          <text x="6" y={baselineY - chartH / 2 + 11} fontSize="10" fill="#6C6F68" fontFamily="IBM Plex Mono">
            {Math.round(maxVal / 2)} L
          </text>

          {/* Stacked Bars for Morning and Evening */}
          {days30.map((d, i) => {
            const x = i * colW + (colW - barW) / 2;
            const mH = (d.morning / maxVal) * chartH;
            const eH = (d.evening / maxVal) * chartH;
            const mY = baselineY - mH;
            const eY = mY - eH;

            return (
              <g key={d.dateKey}>
                {/* Morning bar */}
                <rect
                  x={x}
                  y={mY}
                  width={barW}
                  height={Math.max(0, mH)}
                  fill="#2C4A6B"
                >
                  <title>{`${d.label} Morning: ${formatLitres(d.morning)}`}</title>
                </rect>
                {/* Evening bar (stacked on top of morning) */}
                <rect
                  x={x}
                  y={eY}
                  width={barW}
                  height={Math.max(0, eH)}
                  fill="#E8C25A"
                >
                  <title>{`${d.label} Evening: ${formatLitres(d.evening)}`}</title>
                </rect>

                {/* X-axis labels every 5 days or 3 days */}
                {i % 4 === 0 && (
                  <text
                    x={x + barW / 2}
                    y={height - 6}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill="#6C6F68"
                    fontFamily="IBM Plex Mono"
                  >
                    {d.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* 7-day rolling average line */}
          <polyline
            fill="none"
            stroke="#1F2A24"
            strokeWidth="2.5"
            strokeLinejoin="round"
            points={avgPoints}
          />
        </svg>
      </div>
    </section>
  );
}
