import { useState, useRef, useEffect } from 'react';

interface RowMenuProps {
  onEdit?: () => void;
  onDelete?: () => void;
  editLabel?: string;
  deleteLabel?: string;
}

export function RowMenu({
  onEdit,
  onDelete,
  editLabel = 'Edit',
  deleteLabel = 'Delete',
}: RowMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="min-h-[36px] min-w-[36px] px-2 py-1 border border-hairline bg-milk rounded-[2px] font-mono text-sm hover:border-ink transition-colors cursor-pointer"
        aria-label="Row options"
      >
        ⋯
      </button>

      {open && (
        <div className="absolute right-0 mt-1 w-36 bg-milk border border-hairline rounded-[2px] shadow-lg z-30 py-1 font-sans text-xs">
          {onEdit && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onEdit();
              }}
              className="w-full text-left px-3 py-2 hover:bg-milk-2 transition-colors text-ink cursor-pointer flex items-center gap-2"
            >
              <span>{editLabel}</span>
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onDelete();
              }}
              className="w-full text-left px-3 py-2 hover:bg-dawn transition-colors text-alert-red cursor-pointer flex items-center gap-2"
            >
              <span>{deleteLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
