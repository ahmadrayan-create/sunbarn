interface SunArcProps {
  progress: number; // 0 to 1 (05:00 -> 21:00)
  nightMode?: boolean;
  className?: string;
}

export function SunArc({ progress, nightMode = false, className = '' }: SunArcProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  // Semicircular arc from x=20,y=108 to x=260,y=108 with radius 120
  const cx = 140;
  const cy = 108;
  const rx = 120;
  const ry = 88;
  const theta = Math.PI * (1 - clamped); // PI (left) to 0 (right)
  const sunX = cx + rx * Math.cos(theta);
  const sunY = cy - ry * Math.sin(theta);

  // Arc area fill uses the sole allowed 25% translucent fill (#E8C25A at 25%)
  const arcPath = `M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`;
  const areaPath = `${arcPath} L ${cx + rx} ${cy} L ${cx - rx} ${cy} Z`;

  const horizonColor = nightMode ? '#6C6F68' : '#D6CFC0';
  const trackColor = nightMode ? '#6C6F68' : '#1F2A24';
  const textColor = nightMode ? '#EDE7DA' : '#6C6F68';

  return (
    <svg
      viewBox="0 0 280 128"
      className={`w-full max-w-[280px] h-auto ${className}`}
      role="img"
      aria-label={`Solar arc progress ${Math.round(clamped * 100)}%`}
    >
      <path d={areaPath} fill="#E8C25A" fillOpacity={nightMode ? 0.12 : 0.25} />
      <path
        d={arcPath}
        fill="none"
        stroke={trackColor}
        strokeOpacity={0.35}
        strokeWidth="1.25"
        strokeDasharray="3 4"
      />
      <line x1="12" y1={cy} x2="268" y2={cy} stroke={horizonColor} strokeWidth="1" />

      {/* Sun marker */}
      <g transform={`translate(${sunX.toFixed(2)}, ${sunY.toFixed(2)})`}>
        <circle
          cx="0"
          cy="0"
          r="9"
          fill="#E8C25A"
          stroke={nightMode ? '#F7F4EC' : '#1F2A24'}
          strokeWidth="1.5"
        />
      </g>

      <text
        x="20"
        y="123"
        fill={textColor}
        fontSize="10"
        fontFamily="IBM Plex Mono, monospace"
        textAnchor="middle"
      >
        05:00
      </text>
      <text
        x="140"
        y="123"
        fill={textColor}
        fontSize="10"
        fontFamily="IBM Plex Mono, monospace"
        textAnchor="middle"
      >
        13:00
      </text>
      <text
        x="260"
        y="123"
        fill={textColor}
        fontSize="10"
        fontFamily="IBM Plex Mono, monospace"
        textAnchor="middle"
      >
        21:00
      </text>
    </svg>
  );
}
