import { useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { isOnMilkHold } from '../services/calc';
import type { AiSource, ParsedRecord } from '../services/ai';
import type { Animal, MilkSession, RecordType } from '../types/farm';

interface ConfirmationCardProps {
  sourceText: string;
  records: ParsedRecord[];
  unmatchedPhrases: string[];
  source?: AiSource;
  animals: Animal[];
  saving: boolean;
  error: string | null;
  onChangeRecords: (next: ParsedRecord[]) => void;
  onConfirm: () => void;
  onEditMessage: () => void;
}

interface TextSegment {
  text: string;
  highlighted: boolean;
}

function segmentHighlightedText(sourceText: string, phrases: string[]): TextSegment[] {
  const cleanPhrases = Array.from(
    new Set(phrases.map((p) => p.trim()).filter((p) => p.length > 0)),
  );
  if (!sourceText || cleanPhrases.length === 0) {
    return [{ text: sourceText, highlighted: false }];
  }

  const lowerSource = sourceText.toLowerCase();
  const ranges: { start: number; end: number }[] = [];

  for (const phrase of cleanPhrases) {
    const target = phrase.toLowerCase();
    let searchFrom = 0;
    while (searchFrom < lowerSource.length) {
      const idx = lowerSource.indexOf(target, searchFrom);
      if (idx === -1) break;
      ranges.push({ start: idx, end: idx + target.length });
      searchFrom = idx + target.length;
    }
  }

  if (ranges.length === 0) {
    return [{ text: sourceText, highlighted: false }];
  }

  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: { start: number; end: number }[] = [];
  for (const r of ranges) {
    const prev = merged[merged.length - 1];
    if (!prev || r.start >= prev.end) {
      merged.push({ ...r });
    } else if (r.end > prev.end) {
      prev.end = r.end;
    }
  }

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const range of merged) {
    if (range.start > cursor) {
      segments.push({ text: sourceText.slice(cursor, range.start), highlighted: false });
    }
    segments.push({ text: sourceText.slice(range.start, range.end), highlighted: true });
    cursor = range.end;
  }
  if (cursor < sourceText.length) {
    segments.push({ text: sourceText.slice(cursor), highlighted: false });
  }
  return segments;
}

function formatHoldDay(dateStr: string, lang: 'en' | 'ur'): string {
  const parsed = new Date(`${dateStr.slice(0, 10)}T12:00:00`);
  return parsed.toLocaleDateString(lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB', {
    weekday: 'short',
  });
}

export function ConfirmationCard({
  sourceText,
  records,
  unmatchedPhrases,
  source = 'gemini',
  animals,
  saving,
  error,
  onChangeRecords,
  onConfirm,
  onEditMessage,
}: ConfirmationCardProps) {
  const { lang, t } = useLanguage();

  const segments = useMemo(() => {
    const phrases = records
      .map((r) => r.matched_phrase)
      .filter((p): p is string => Boolean(p));
    return segmentHighlightedText(sourceText, phrases);
  }, [sourceText, records]);

  const heldWarnings = useMemo(() => {
    const today = new Date();
    const seen = new Set<string>();
    const warnings: { animal: Animal; holdDay: string }[] = [];

    for (const rec of records) {
      if (rec.type !== 'milk' || !rec.animal_id) continue;
      if (seen.has(rec.animal_id)) continue;
      const animal = animals.find((a) => a.id === rec.animal_id);
      if (animal && isOnMilkHold(animal, today) && animal.milk_hold_until) {
        seen.add(animal.id);
        warnings.push({
          animal,
          holdDay: formatHoldDay(animal.milk_hold_until, lang),
        });
      }
    }
    return warnings;
  }, [records, animals, lang]);

  const updateLine = (index: number, patch: Partial<ParsedRecord>) => {
    const next = [...records];
    next[index] = { ...next[index], ...patch };
    onChangeRecords(next);
  };

  const removeLine = (index: number) => {
    onChangeRecords(records.filter((_, idx) => idx !== index));
  };

  return (
    <div className="border border-ink bg-milk rounded-[2px] p-5 sm:p-6 space-y-5">
      <div>
        <p className="font-mono-tabular text-xs text-muted mb-2">
          {t.composer.highlightedLabel}
        </p>
        <p className="text-base leading-relaxed bg-milk-2 border border-hairline rounded-[2px] p-4">
          {segments.map((seg, i) =>
            seg.highlighted ? (
              <mark
                key={i}
                className="bg-transparent underline decoration-butter-sun decoration-2 underline-offset-4 text-barn-blue font-medium"
              >
                {seg.text}
              </mark>
            ) : (
              <span key={i}>{seg.text}</span>
            ),
          )}
        </p>
      </div>

      {heldWarnings.length > 0 && (
        <div
          className="border border-alert-red bg-dawn rounded-[2px] p-4 text-sm text-alert-red font-medium space-y-1"
          role="alert"
        >
          {heldWarnings.map(({ animal, holdDay }) => (
            <p key={animal.id}>
              {animal.name}
              {t.composer.milkHoldWarningBefore} {holdDay}
              {t.composer.milkHoldWarningAfter}
            </p>
          ))}
        </div>
      )}

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h3 className="text-sm font-medium text-ink">{t.composer.confirmHeading}</h3>
          <span className="font-mono-tabular text-xs text-muted">
            {source === 'device' ? t.composer.sourceDevice : t.composer.sourceGemini}
          </span>
        </div>
        <div className="border-t border-hairline divide-y divide-hairline">
          {records.map((rec, idx) => (
            <div key={idx} className="py-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={t.composer.typeLabel}
                    value={rec.type}
                    onChange={(e) => updateLine(idx, { type: e.target.value as RecordType })}
                    className="min-h-[38px] px-2 py-1 border border-hairline bg-milk-2 rounded-[2px] font-mono-tabular text-xs font-medium text-ink"
                  >
                    {(
                      [
                        'milk',
                        'health',
                        'treatment',
                        'feed',
                        'expense',
                        'sale',
                        'payment',
                        'vaccination',
                        'breeding',
                      ] as RecordType[]
                    ).map((tp) => (
                      <option key={tp} value={tp}>
                        {t.composer.types[tp]}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={t.composer.animalSelect}
                    value={rec.animal_id ?? ''}
                    onChange={(e) => {
                      const nextId = e.target.value || null;
                      const found = nextId ? animals.find((a) => a.id === nextId) : null;
                      updateLine(idx, {
                        animal_id: nextId,
                        animal_name: found?.name ?? null,
                      });
                    }}
                    className="min-h-[38px] px-2 py-1 border border-hairline bg-milk rounded-[2px] text-sm font-medium text-ink"
                  >
                    <option value="">{t.composer.farmWideOption}</option>
                    {animals.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} (#{a.tag})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => removeLine(idx)}
                  className="min-h-[38px] px-2.5 py-1 text-xs font-mono-tabular text-alert-red hover:underline cursor-pointer"
                >
                  {t.composer.removeLine}
                </button>
              </div>

              {/* Inline editable fields per type */}
              <div className="flex flex-wrap items-center gap-3 text-sm">
                {rec.type === 'milk' && (
                  <>
                    <label className="inline-flex items-center gap-1.5 font-mono-tabular text-xs text-muted">
                      <span>{t.composer.litresLabel}:</span>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={rec.litres ?? ''}
                        onChange={(e) =>
                          updateLine(idx, {
                            litres: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="w-20 min-h-[38px] px-2 py-1 border border-hairline bg-milk rounded-[2px] font-mono-tabular text-sm text-ink"
                      />
                    </label>
                    <select
                      aria-label={t.composer.sessionLabel}
                      value={rec.session ?? 'morning'}
                      onChange={(e) =>
                        updateLine(idx, { session: e.target.value as MilkSession })
                      }
                      className="min-h-[38px] px-2 py-1 border border-hairline bg-milk rounded-[2px] font-mono-tabular text-xs text-ink"
                    >
                      <option value="morning">{t.composer.morning}</option>
                      <option value="evening">{t.composer.evening}</option>
                    </select>
                  </>
                )}

                {rec.type === 'health' && (
                  <input
                    type="text"
                    aria-label={t.composer.noteLabel}
                    value={rec.symptom ?? ''}
                    onChange={(e) => updateLine(idx, { symptom: e.target.value || null })}
                    placeholder={t.composer.noteLabel}
                    className="flex-1 min-w-[160px] min-h-[38px] px-2.5 py-1 border border-hairline bg-milk rounded-[2px] text-sm text-ink"
                  />
                )}

                {rec.type === 'treatment' && (
                  <>
                    <input
                      type="text"
                      aria-label={t.composer.noteLabel}
                      value={rec.medicine ?? ''}
                      onChange={(e) => updateLine(idx, { medicine: e.target.value || null })}
                      placeholder={t.composer.noteLabel}
                      className="flex-1 min-w-[140px] min-h-[38px] px-2.5 py-1 border border-hairline bg-milk rounded-[2px] text-sm text-ink"
                    />
                    <label className="inline-flex items-center gap-1.5 font-mono-tabular text-xs text-alert-red">
                      <span>{t.composer.milkHoldDaysPrefix}</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={rec.withdrawal_days ?? ''}
                        onChange={(e) =>
                          updateLine(idx, {
                            withdrawal_days:
                              e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="w-16 min-h-[38px] px-2 py-1 border border-hairline bg-milk rounded-[2px] font-mono-tabular text-sm text-ink"
                      />
                      <span>{t.composer.milkHoldDaysSuffix}</span>
                    </label>
                  </>
                )}

                {(rec.type === 'feed' || rec.type === 'expense') && (
                  <>
                    <input
                      type="text"
                      aria-label={t.composer.noteLabel}
                      value={rec.item ?? ''}
                      onChange={(e) => updateLine(idx, { item: e.target.value || null })}
                      placeholder={t.composer.noteLabel}
                      className="flex-1 min-w-[120px] min-h-[38px] px-2.5 py-1 border border-hairline bg-milk rounded-[2px] text-sm text-ink"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      aria-label="Quantity"
                      value={rec.quantity ?? ''}
                      onChange={(e) =>
                        updateLine(idx, {
                          quantity: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="w-20 min-h-[38px] px-2 py-1 border border-hairline bg-milk rounded-[2px] font-mono-tabular text-sm text-ink"
                    />
                    {rec.unit && (
                      <span className="font-mono-tabular text-xs text-muted">{rec.unit}</span>
                    )}
                  </>
                )}

                {rec.type === 'sale' && (
                  <>
                    <label className="inline-flex items-center gap-1.5 font-mono-tabular text-xs text-muted">
                      <span>{t.composer.litresLabel}:</span>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={rec.litres ?? ''}
                        onChange={(e) =>
                          updateLine(idx, {
                            litres: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="w-20 min-h-[38px] px-2 py-1 border border-hairline bg-milk rounded-[2px] font-mono-tabular text-sm text-ink"
                      />
                    </label>
                    <input
                      type="text"
                      aria-label={t.composer.noteLabel}
                      value={rec.item ?? ''}
                      onChange={(e) => updateLine(idx, { item: e.target.value || null })}
                      placeholder={t.composer.noteLabel}
                      className="flex-1 min-w-[120px] min-h-[38px] px-2.5 py-1 border border-hairline bg-milk rounded-[2px] text-sm text-ink"
                    />
                  </>
                )}

                {(rec.type === 'payment' || rec.type === 'vaccination' || rec.type === 'breeding') && (
                  <input
                    type="text"
                    aria-label={t.composer.noteLabel}
                    value={rec.item ?? ''}
                    onChange={(e) => updateLine(idx, { item: e.target.value || null })}
                    placeholder={t.composer.noteLabel}
                    className="flex-1 min-w-[160px] min-h-[38px] px-2.5 py-1 border border-hairline bg-milk rounded-[2px] text-sm text-ink"
                  />
                )}

                {(rec.type === 'feed' ||
                  rec.type === 'expense' ||
                  rec.type === 'sale' ||
                  rec.type === 'payment' ||
                  rec.amount_pkr !== null) && (
                  <label className="inline-flex items-center gap-1.5 font-mono-tabular text-xs text-muted">
                    <span>Rs</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={rec.amount_pkr ?? ''}
                      onChange={(e) =>
                        updateLine(idx, {
                          amount_pkr: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="w-24 min-h-[38px] px-2 py-1 border border-hairline bg-milk rounded-[2px] font-mono-tabular text-sm text-ink"
                    />
                  </label>
                )}
              </div>

              {rec.assumption && (
                <p className="text-xs text-muted italic">{rec.assumption}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {unmatchedPhrases.length > 0 && (
        <div className="pt-2 border-t border-hairline text-xs text-muted">
          <span>{t.composer.unmatchedLabel}: </span>
          <span className="italic">{unmatchedPhrases.join(' · ')}</span>
        </div>
      )}

      {error && (
        <p className="text-sm text-alert-red font-medium" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onConfirm}
          disabled={saving || records.length === 0}
          className="min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors cursor-pointer disabled:opacity-50"
        >
          {saving ? t.composer.savingBtn : t.composer.confirmBtn}
        </button>
        <button
          type="button"
          onClick={onEditMessage}
          disabled={saving}
          className="min-h-[44px] px-4 py-2.5 border border-hairline bg-milk rounded-[2px] text-sm font-medium text-ink hover:border-ink transition-colors cursor-pointer"
        >
          {t.composer.editMessageBtn}
        </button>
      </div>
    </div>
  );
}
