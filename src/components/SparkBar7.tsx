interface SparkBar7Props {
  values: number[];
  alert?: boolean;
  label?: string;
}

export function SparkBar7({ values, alert = false, label = '7-day milk yield' }: SparkBar7Props) {
  const max = Math.max(...values, 1);
  const barWidth = 6;
  const gap = 3;
  const height = 24;
  const totalWidth = values.length * barWidth + (values.length - 1) * gap;
  const fillColor = alert ? '#B9472F' : '#2C4A6B';

  return (
    <svg
      width={totalWidth}
      height={height}
      viewBox={`0 0 ${totalWidth} ${height}`}
      role="img"
      aria-label={label}
      className="block shrink-0"
    >
      {values.map((val, idx) => {
        const ratio = val / max;
        const barH = val > 0 ? Math.max(3, Math.round(ratio * (height - 2))) : 2;
        const x = idx * (barWidth + gap);
        const y = height - barH;
        return (
          <rect
            key={idx}
            x={x}
            y={y}
            width={barWidth}
            height={barH}
            rx="1"
            fill={val > 0 ? fillColor : '#D6CFC0'}
          />
        );
      })}
    </svg>
  );
}
