interface ClockProps {
  time: string;
  size?: 'lg' | 'md' | 'sm';
  className?: string;
}

export function Clock({ time, size = 'lg', className = '' }: ClockProps) {
  const sizeClass =
    size === 'lg'
      ? 'text-display-lg font-medium'
      : size === 'md'
        ? 'text-display-md font-medium'
        : 'text-display-sm font-normal';

  return (
    <span
      className={`font-display font-display-num tabular-nums tracking-tight select-none ${sizeClass} ${className}`}
      style={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {time}
    </span>
  );
}
