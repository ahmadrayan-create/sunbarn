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
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onspeechend: (() => void) | null;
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

function collapseRepeats(str: string): string {
  const words = str.trim().split(/\s+/);
  const cleaned: string[] = [];
  for (const w of words) {
    if (cleaned.length === 0 || cleaned[cleaned.length - 1].toLowerCase() !== w.toLowerCase()) {
      cleaned.push(w);
    }
  }
  return cleaned.join(' ');
}

interface MessageComposerProps {
  animals: Animal[];
  prominentMic?: boolean;
  onSaveRecords: (sourceText: string, records: ParsedRecord[]) => Promise<number>;
}

type ComposerStage = 'compose' | 'confirm' | 'manual';

const VOICE_LANG_KEY = 'sunbarn_voice_lang';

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
  const [voiceLang, setVoiceLang] = useState<'ur-PK' | 'en-IN'>(() => {
    try {
      const saved = window.localStorage.getItem(VOICE_LANG_KEY);
      return saved === 'ur-PK' ? 'ur-PK' : 'en-IN';
    } catch {
      return 'en-IN';
    }
  });

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextRef = useRef<string>('');
  const safetyTimerRef = useRef<number | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const speechSupported = Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
      if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
    };
  }, []);

  const handleVoiceLangToggle = (lang: 'ur-PK' | 'en-IN') => {
    setVoiceLang(lang);
    try {
      window.localStorage.setItem(VOICE_LANG_KEY, lang);
    } catch {}
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
    }
  };

  const startRecognition = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }

    const rec = new Ctor();
    rec.lang = voiceLang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    baseTextRef.current = text.trim();

    rec.onresult = (event) => {
      let finalText = '';
      let interimText = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = res[0].transcript;
        if (res.isFinal) {
          finalText += (finalText ? ' ' : '') + transcript;
        } else {
          interimText = transcript;
        }
      }

      const base = baseTextRef.current;
      const combined = (finalText ? finalText : '') + (interimText ? ' ' + interimText : '');
      const full = base ? `${base} ${combined}` : combined;
      setText(full.trim());
    };

    rec.onspeechend = () => {
      if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = window.setTimeout(() => {
        try {
          rec.stop();
        } catch {}
      }, 1500);
    };

    rec.onerror = (ev) => {
      setListening(false);
      if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
      if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
      const err = ev.error;
      if (err === 'not-allowed') {
        setMicError('Microphone permission denied.');
      } else if (err === 'no-speech') {
        setMicError('No speech detected. Please try again.');
      } else {
        setMicError(t.composer.micError);
      }
    };

    rec.onend = () => {
      setListening(false);
      if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
      if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
      recognitionRef.current = null;

      // Commit baseText + finalText only, with repeat collapse
      setText((prev) => collapseRepeats(prev));
    };

    recognitionRef.current = rec;
    setMicError(null);
    setListening(true);

    // 12s safety stop
    safetyTimerRef.current = window.setTimeout(() => {
      try {
        rec.stop();
      } catch {}
    }, 12000);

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
    startRecognition();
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
            <div className="flex flex-wrap items-center gap-3">
              {speechSupported && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    aria-label={listening ? t.composer.micStop : t.composer.micStart}
                    className={`inline-flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                      prominentMic ? 'w-16 h-16 rounded-full' : 'w-11 h-11 rounded-[2px]'
                    } ${
                      listening
                        ? 'bg-alert-red border-alert-red text-milk animate-pulse'
                        : 'bg-milk-2 border-ink text-ink hover:bg-butter-sun'
                    }`}
                  >
                    <MicIcon className={prominentMic ? 'w-7 h-7' : 'w-5 h-5'} />
                  </button>

                  <div className="inline-flex border border-hairline rounded-[2px] overflow-hidden text-xs font-mono-tabular">
                    <button
                      type="button"
                      onClick={() => handleVoiceLangToggle('en-IN')}
                      className={`px-2.5 py-1.5 cursor-pointer transition-colors ${
                        voiceLang === 'en-IN' ? 'bg-ink text-milk' : 'bg-milk text-muted hover:text-ink'
                      }`}
                    >
                      Roman
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVoiceLangToggle('ur-PK')}
                      className={`px-2.5 py-1.5 cursor-pointer transition-colors ${
                        voiceLang === 'ur-PK' ? 'bg-ink text-milk' : 'bg-milk text-muted hover:text-ink'
                      }`}
                    >
                      اردو
                    </button>
                  </div>
                </div>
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

          {/* Example Messages Chips */}
          <div className="pt-2 border-t border-hairline space-y-2">
            <p className="font-mono-tabular text-xs text-muted">
              {t.composer.examplesLabel}
            </p>
            <div className="flex flex-wrap gap-2">
              {t.composer.examples.map((example, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setText(example)}
                  className="text-left px-3 py-1.5 border border-hairline bg-milk hover:border-ink rounded-[2px] font-mono-tabular text-xs text-ink cursor-pointer transition-colors max-w-full truncate"
                >
                  {example}
                </button>
              ))}
            </div>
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
