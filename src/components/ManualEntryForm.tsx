import { useState, type FormEvent } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { ParsedRecord } from '../services/ai';
import type { Animal, MilkSession, RecordType } from '../types/farm';

interface ManualEntryFormProps {
  animals: Animal[];
  notice: string;
  saving: boolean;
  error: string | null;
  onSubmitRecord: (record: ParsedRecord, summaryText: string) => void;
  onBackToMessage: () => void;
}

export function ManualEntryForm({
  animals,
  notice,
  saving,
  error,
  onSubmitRecord,
  onBackToMessage,
}: ManualEntryFormProps) {
  const { t } = useLanguage();

  const [animalId, setAnimalId] = useState<string>(animals[0]?.id ?? '');
  const [type, setType] = useState<RecordType>('milk');
  const [litres, setLitres] = useState<string>('');
  const [session, setSession] = useState<MilkSession>('morning');
  const [note, setNote] = useState<string>('');
  const [withdrawalDays, setWithdrawalDays] = useState<string>('');
  const [amountPkr, setAmountPkr] = useState<string>('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const selectedAnimal = animals.find((a) => a.id === animalId) ?? null;
    const parsedLitres = litres.trim() !== '' ? Number(litres) : null;
    const parsedAmount = amountPkr.trim() !== '' ? Number(amountPkr) : null;
    const parsedWithdrawal = withdrawalDays.trim() !== '' ? Number(withdrawalDays) : null;

    if (type === 'milk' && (!parsedLitres || parsedLitres <= 0)) {
      setLocalError(t.auth.errors.requiredFields);
      return;
    }

    if (type !== 'milk' && !note.trim() && !parsedAmount) {
      setLocalError(t.auth.errors.requiredFields);
      return;
    }

    const record: ParsedRecord = {
      type,
      animal_id: selectedAnimal?.id ?? null,
      animal_name: selectedAnimal?.name ?? null,
      litres: type === 'milk' ? parsedLitres : null,
      session: type === 'milk' ? session : null,
      symptom: type === 'health' ? note.trim() || null : null,
      medicine: type === 'treatment' ? note.trim() || null : null,
      withdrawal_days: type === 'treatment' ? parsedWithdrawal : null,
      item:
        type === 'feed' ||
        type === 'expense' ||
        type === 'sale' ||
        type === 'payment' ||
        type === 'vaccination' ||
        type === 'breeding'
          ? note.trim() || null
          : null,
      quantity: null,
      unit: null,
      amount_pkr: parsedAmount,
      assumption: null,
      matched_phrase: null,
    };

    const summary =
      type === 'milk'
        ? `${selectedAnimal?.name ?? 'Animal'} ${parsedLitres} L (${session})`
        : `${selectedAnimal ? `${selectedAnimal.name} ` : ''}${note.trim() || type}${
            parsedAmount ? ` Rs ${parsedAmount}` : ''
          }`;

    onSubmitRecord(record, summary);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border border-hairline bg-milk rounded-[2px] p-5 sm:p-6 space-y-4"
    >
      <div>
        <h3 className="text-base font-medium text-ink">{t.composer.manualTitle}</h3>
        <p className="text-sm text-muted mt-1">{notice}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="manual-type" className="block text-xs font-medium mb-1">
            {t.composer.typeLabel}
          </label>
          <select
            id="manual-type"
            value={type}
            onChange={(e) => setType(e.target.value as RecordType)}
            className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm"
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
        </div>

        <div>
          <label htmlFor="manual-animal" className="block text-xs font-medium mb-1">
            {t.composer.animalSelect}
          </label>
          <select
            id="manual-animal"
            value={animalId}
            onChange={(e) => setAnimalId(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm"
          >
            <option value="">{t.composer.farmWideOption}</option>
            {animals.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} (#{a.tag})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {type === 'milk' ? (
          <>
            <div>
              <label htmlFor="manual-litres" className="block text-xs font-medium mb-1">
                {t.composer.litresLabel}
              </label>
              <input
                id="manual-litres"
                type="number"
                min="0"
                step="0.5"
                value={litres}
                onChange={(e) => setLitres(e.target.value)}
                placeholder="9"
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm"
              />
            </div>

            <div>
              <label htmlFor="manual-session" className="block text-xs font-medium mb-1">
                {t.composer.sessionLabel}
              </label>
              <select
                id="manual-session"
                value={session}
                onChange={(e) => setSession(e.target.value as MilkSession)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm"
              >
                <option value="morning">{t.composer.morning}</option>
                <option value="evening">{t.composer.evening}</option>
              </select>
            </div>
          </>
        ) : (
          <div className="sm:col-span-2">
            <label htmlFor="manual-note" className="block text-xs font-medium mb-1">
              {t.composer.noteLabel}
            </label>
            <input
              id="manual-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm"
            />
          </div>
        )}

        {type === 'treatment' ? (
          <div>
            <label htmlFor="manual-withdrawal" className="block text-xs font-medium mb-1">
              {t.composer.withdrawalLabel}
            </label>
            <input
              id="manual-withdrawal"
              type="number"
              min="0"
              step="1"
              value={withdrawalDays}
              onChange={(e) => setWithdrawalDays(e.target.value)}
              placeholder="3"
              className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm"
            />
          </div>
        ) : (
          <div>
            <label htmlFor="manual-amount" className="block text-xs font-medium mb-1">
              {t.composer.amountLabel}
            </label>
            <input
              id="manual-amount"
              type="number"
              min="0"
              step="1"
              value={amountPkr}
              onChange={(e) => setAmountPkr(e.target.value)}
              placeholder="4200"
              className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm"
            />
          </div>
        )}
      </div>

      {(localError || error) && (
        <p className="text-sm text-alert-red font-medium" role="alert">
          {localError || error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving ? t.composer.savingBtn : t.composer.saveManualBtn}
        </button>
        <button
          type="button"
          onClick={onBackToMessage}
          disabled={saving}
          className="min-h-[44px] px-4 py-2.5 border border-hairline rounded-[2px] text-sm text-ink hover:border-ink cursor-pointer"
        >
          {t.composer.backToMessageBtn}
        </button>
      </div>
    </form>
  );
}
