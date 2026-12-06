import { useLanguage } from '../context/LanguageContext';
import type { FarmInsightResult } from '../services/ai';
import { buildWhatsAppUrl } from '../utils/whatsapp';

interface AiInsightCardProps {
  insight: FarmInsightResult | null;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onClose?: () => void;
  whatsappLabel?: string;
}

export function AiInsightCard({
  insight,
  loading = false,
  error = null,
  onRetry,
  onClose,
  whatsappLabel,
}: AiInsightCardProps) {
  const { t } = useLanguage();

  if (!loading && !error && !insight) return null;

  return (
    <div className="border border-ink bg-milk-2 rounded-[2px] p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-hairline">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-mono-tabular text-[11px] px-1.5 py-0.5 border border-hairline bg-milk text-ink rounded-[2px] whitespace-nowrap">
            {insight?.source === 'gemini' ? t.app.ai.sourceGemini : t.app.ai.sourceDevice}
          </span>
          {insight?.title && (
            <h3 className="text-sm sm:text-base font-medium text-ink truncate">
              {insight.title}
            </h3>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onRetry && !loading && (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[36px] px-2.5 py-1 border border-hairline bg-milk rounded-[2px] font-mono-tabular text-xs text-ink hover:border-ink cursor-pointer"
            >
              {t.app.ai.refresh}
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[36px] px-2.5 py-1 border border-hairline bg-milk rounded-[2px] font-mono-tabular text-xs text-muted hover:text-ink cursor-pointer"
            >
              {t.app.arrival.dismiss}
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="space-y-2 py-1" aria-busy="true">
          <div className="h-3.5 w-3/4 bg-milk rounded-[2px]" />
          <div className="h-3.5 w-2/3 bg-milk rounded-[2px]" />
          <div className="h-3.5 w-1/2 bg-milk rounded-[2px]" />
        </div>
      )}

      {error && !loading && (
        <p role="alert" className="text-sm text-alert-red font-medium">
          {error}
        </p>
      )}

      {insight && !loading && (
        <>
          <ul className="space-y-1.5">
            {insight.points.map((pt, idx) => (
              <li key={idx} className="flex items-baseline gap-2.5 text-sm text-ink">
                <span className="font-mono-tabular text-xs text-barn-blue shrink-0">
                  {idx + 1}.
                </span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          {insight.urdu_message && (
            <div className="pt-2 border-t border-hairline flex flex-wrap items-center justify-between gap-3">
              <p dir="rtl" className="text-sm text-muted flex-1 min-w-[200px]">
                “{insight.urdu_message}”
              </p>
              <a
                href={buildWhatsAppUrl(insight.urdu_message)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] text-xs font-medium hover:bg-barn-blue transition-colors whitespace-nowrap"
              >
                {whatsappLabel || t.app.ai.sendToMunshi}
              </a>
            </div>
          )}
        </>
      )}
    </div>
  );
}
