interface RegisterSkeletonProps {
  rows?: number;
  dark?: boolean;
  label?: string;
}

export function RegisterSkeleton({
  rows = 4,
  dark = false,
  label,
}: RegisterSkeletonProps) {
  const borderClass = dark ? 'border-muted divide-muted' : 'border-hairline divide-hairline';
  const barClass = dark ? 'bg-night border border-muted' : 'bg-milk-2';
  const subBarClass = dark ? 'bg-night' : 'bg-milk-2';

  return (
    <div role="status" aria-label={label || 'Loading register'}>
      {label && <span className="sr-only">{label}</span>}
      <div className={`border-t border-b ${borderClass} divide-y`}>
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="py-3.5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className={`h-3.5 w-12 rounded-[2px] shrink-0 ${barClass}`} />
              <div
                className={`h-4 rounded-[2px] ${barClass}`}
                style={{ width: `${55 + ((idx * 17) % 30)}%` }}
              />
            </div>
            <div className={`h-3.5 w-16 rounded-[2px] shrink-0 ${subBarClass}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
