import { useEffect, useRef, useState } from 'react';
import { ConfirmationCard } from './ConfirmationCard';
import { ManualEntryForm } from './ManualEntryForm';
import { CheckIcon, MicIcon } from './Pictograms';
import { useLanguage } from '../context/LanguageContext';
import { parseFarmMessage, type AiSource, type ParsedRecord } from '../services/ai';
import type { Animal } from '../types/farm';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

interface MessageComposerProps {
  animals: Animal[];
  prominentMic?: boolean;
  onSaveRecords: (sourceText: string, records: ParsedRecord[]) => Promise<number>;
}

type ComposerStage = 'compose' | 'confirm' | 'manual';

export function MessageComposer({
  animals,
  prominentMic = false,
  onSaveRecords,
}: MessageComposerProps) {
  const { t } = useLanguage();

  const [text, setText] = useState('');
  const [stage, setStage] = useState<ComposerStage>('compose');
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parsedRecords, setParsedRecords] = useState<ParsedRecord[]>([]);
  const [unmatchedPhrases, setUnmatchedPhrases] = useState<string[]>([]);
  const [parseSource, setParseSource] = useState<AiSource>('gemini');
  const [manualNotice, setManualNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState<number | null>(null);

  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextRef = useRef<string>('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const speechSupported = Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const startRecognition = (langCode: 'ur-PK' | 'en-US') => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = langCode;
    rec.continuous = true;
    rec.interimResults = true;
    baseTextRef.current = text.trim();

    rec.onresult = (event) => {
      const pieces: string[] = [];
      for (let i = 0; i < event.results.length; i += 1) {
        pieces.push(event.results[i][0].transcript);
      }
      const spoken = pieces.join(' ').trim();
      setText(baseTextRef.current ? `${baseTextRef.current} ${spoken}` : spoken);
    };

    rec.onerror = (ev) => {
      if (langCode === 'ur-PK' && ev.error === 'language-not-supported') {
        rec.stop();
        startRecognition('en-US');
        return;
      }
      setListening(false);
      setMicError(t.composer.micError);
    };

    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setMicError(null);
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
      setMicError(t.composer.micError);
    }
  };

  const handleToggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    startRecognition('ur-PK');
  };

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }

    setErrorMsg(null);
    setSavedCount(null);
    setParsing(true);

    try {
      const result = await parseFarmMessage(trimmed, animals);
      if (result.records.length === 0) {
        setManualNotice(t.composer.noRecordsNote);
        setStage('manual');
      } else {
        setParsedRecords(result.records);
        setUnmatchedPhrases(result.unmatched_phrases);
        setParseSource(result.source);
        setStage('confirm');
      }
    } catch (err) {
      const reason = err instanceof Error ? err.message : t.composer.parseFailedNote;
      setManualNotice(`${t.composer.parseFailedNote} (${reason})`);
      setStage('manual');
    } finally {
      setParsing(false);
    }
  };

  const handleConfirm = async () => {
    if (parsedRecords.length === 0) return;
    setErrorMsg(null);
    setSaving(true);
    try {
      const count = await onSaveRecords(text.trim(), parsedRecords);
      setSavedCount(count);
      setText('');
      setParsedRecords([]);
      setUnmatchedPhrases([]);
      setStage('compose');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setSaving(false);
    }
  };

  const handleManualSave = async (record: ParsedRecord, summaryText: string) => {
    setErrorMsg(null);
    setSaving(true);
    try {
      const count = await onSaveRecords(text.trim() || summaryText, [record]);
      setSavedCount(count);
      setText('');
      setStage('compose');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setSaving(false);
    }
  };

  const handleEditMessage = () => {
    setStage('compose');
    setErrorMsg(null);
    window.setTimeout(() => textareaRef.current?.focus(), 20);
  };

  return (
    <div className="space-y-4">
      {savedCount !== null && (
        <div
          className="border border-grass bg-milk-2 rounded-[2px] px-4 py-3 flex items-center gap-2 text-sm font-medium text-grass"
          role="status"
        >
          <CheckIcon className="w-4 h-4 shrink-0" />
          <span>
            {t.munshi.savedPrefix} {savedCount} {t.munshi.savedSuffix}
          </span>
        </div>
      )}

      {stage === 'compose' && (
        <div className="space-y-3">
          <textarea
            ref={textareaRef}
            rows={prominentMic ? 4 : 3}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (savedCount !== null) setSavedCount(null);
            }}
            placeholder={t.composer.placeholder}
            className="w-full p-4 bg-milk border border-hairline rounded-[2px] text-base leading-relaxed text-ink placeholder:text-muted focus:outline-none focus:border-ink resize-y"
          />

          {micError && (
            <p className="text-xs text-alert-red font-medium" role="alert">
              {micError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {speechSupported && (
                <button
                  type="button"
                  onClick={handleToggleMic}
                  aria-label={listening ? t.composer.micStop : t.composer.micStart}
                  className={`inline-flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                    prominentMic ? 'w-16 h-16 rounded-full' : 'w-11 h-11 rounded-[2px]'
                  } ${
                    listening
                      ? 'bg-alert-red border-alert-red text-milk'
                      : 'bg-milk-2 border-ink text-ink hover:bg-butter-sun'
                  }`}
                >
                  <MicIcon className={prominentMic ? 'w-7 h-7' : 'w-5 h-5'} />
                </button>
              )}
              {listening && (
                <span className="font-mono-tabular text-xs text-alert-red font-medium">
                  {t.composer.micListening}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={parsing || !text.trim()}
              className="min-h-[48px] px-6 py-3 bg-ink text-milk rounded-[2px] text-base font-medium hover:bg-barn-blue transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {parsing ? t.composer.reading : t.composer.send}
            </button>
          </div>
        </div>
      )}

      {stage === 'confirm' && (
        <ConfirmationCard
          sourceText={text}
          records={parsedRecords}
          unmatchedPhrases={unmatchedPhrases}
          source={parseSource}
          animals={animals}
          saving={saving}
          error={errorMsg}
          onChangeRecords={setParsedRecords}
          onConfirm={() => void handleConfirm()}
          onEditMessage={handleEditMessage}
        />
      )}

      {stage === 'manual' && (
        <ManualEntryForm
          animals={animals}
          notice={manualNotice}
          saving={saving}
          error={errorMsg}
          onSubmitRecord={(rec, summary) => void handleManualSave(rec, summary)}
          onBackToMessage={handleEditMessage}
        />
      )}
    </div>
  );
}
