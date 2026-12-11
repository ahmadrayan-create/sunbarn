import { useEffect, useRef, useState } from 'react';
import { ConfirmationCard } from './ConfirmationCard';
import { ManualEntryForm } from './ManualEntryForm';
import { CheckIcon, MicIcon } from './Pictograms';
import { useLanguage } from '../context/LanguageContext';
import { parseFarmMessage, readSlip, type AiSource, type ParsedRecord } from '../services/ai';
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
  const { t, lang } = useLanguage();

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

  const [slipThumbnail, setSlipThumbnail] = useState<string | null>(null);
  const [slipText, setSlipText] = useState<string | null>(null);
  const [slipIsDemo, setSlipIsDemo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleSlipFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setParsing(true);
    setErrorMsg(null);
    try {
      const result = await readSlip(file, animals);
      setSlipThumbnail(result.thumbnail_url || null);
      setSlipText(result.slip_text || '');
      setSlipIsDemo(Boolean(result.isDemoSample));
      setParsedRecords(result.records);
      setUnmatchedPhrases(result.unmatched_phrases);
      setParseSource('gemini');
      setText(result.slip_text || '');
      setStage('confirm');
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Couldn't read this photo. Type it or try a clearer photo.";
      setManualNotice(msg);
      setErrorMsg(msg);
      setStage('manual');
    } finally {
      setParsing(false);
    }
  };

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
      setSlipThumbnail(null);
      setSlipText(null);
      setSlipIsDemo(false);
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
      setSlipThumbnail(null);
      setSlipText(null);
      setSlipIsDemo(false);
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
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono-tabular text-muted">
              <span>{lang === 'ur' ? 'آزمائشی پیغامات (ایک ٹیپ):' : 'Tap sample message to test:'}</span>
              <span className="hidden sm:inline">1-tap Urdu demo</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                'صبح رانی نے 9 لیٹر دودھ دیا، بادل نے 6۔ رانی کو بخار ہے، ونڈا 2 بوری 4200',
                'رانی کو انجکشن لگایا، 3 دن دودھ نہیں بیچنا',
                'شام کو چاندنی نے 11 لیٹر دودھ دیا، بجلی 2 گھنٹے بند رہی',
              ].map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setText(sample);
                    if (savedCount !== null) setSavedCount(null);
                    textareaRef.current?.focus();
                  }}
                  className="min-h-[44px] inline-flex items-center px-3 py-2 border border-hairline bg-milk-2 text-ink hover:border-ink hover:bg-butter-sun rounded-[2px] text-xs font-urdu text-right transition-colors cursor-pointer"
                  dir="rtl"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          <textarea
            ref={textareaRef}
            rows={prominentMic ? 4 : 3}
            value={text}
            aria-label={t.composer.placeholder}
            onChange={(e) => {
              setText(e.target.value);
              if (savedCount !== null) setSavedCount(null);
            }}
            placeholder={t.composer.placeholder}
            className="w-full p-4 bg-milk border border-hairline rounded-[2px] text-base leading-relaxed text-ink placeholder:text-muted focus:border-ink resize-y"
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

                  <div
                    className="inline-flex border border-hairline rounded-[2px] overflow-hidden text-xs font-mono-tabular"
                    role="group"
                    aria-label="Voice recognition language"
                  >
                    <button
                      type="button"
                      aria-pressed={voiceLang === 'en-IN'}
                      onClick={() => handleVoiceLangToggle('en-IN')}
                      className={`min-h-[44px] px-3 py-2 cursor-pointer transition-colors ${
                        voiceLang === 'en-IN' ? 'bg-ink text-milk' : 'bg-milk text-muted hover:text-ink'
                      }`}
                    >
                      Roman
                    </button>
                    <button
                      type="button"
                      aria-pressed={voiceLang === 'ur-PK'}
                      onClick={() => handleVoiceLangToggle('ur-PK')}
                      className={`min-h-[44px] px-3 py-2 cursor-pointer transition-colors ${
                        voiceLang === 'ur-PK' ? 'bg-ink text-milk' : 'bg-milk text-muted hover:text-ink'
                      }`}
                    >
                      اردو
                    </button>
                  </div>
                </div>
              )}

              {/* Photo of slip button */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => void handleSlipFile(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={parsing}
                className="min-h-[44px] px-3.5 py-2 border border-ink bg-milk-2 text-ink hover:bg-butter-sun rounded-[2px] font-mono-tabular text-xs font-medium cursor-pointer transition-colors flex items-center gap-2 shrink-0 disabled:opacity-50"
                title="Photo of slip"
              >
                <svg
                  className="w-4 h-4 text-barn-blue"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="square"
                    d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
                  />
                  <circle cx="12" cy="13" r="4" />
                </svg>
                <span>Photo of slip</span>
              </button>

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
        <div className="space-y-4">
          {slipThumbnail && (
            <div className="border border-hairline bg-milk-2 p-4 rounded-[2px] space-y-3">
              <div className="flex items-center justify-between text-xs font-mono-tabular text-barn-blue">
                <span className="font-medium">
                  Read from photo by Gemini · check before saving
                </span>
                {slipIsDemo && (
                  <span className="px-2 py-0.5 bg-butter-sun text-ink rounded-[2px] font-medium text-[11px]">
                    Demo sample
                  </span>
                )}
              </div>
              <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                <img
                  src={slipThumbnail}
                  alt="Slip thumbnail"
                  className="w-20 h-20 object-cover border border-hairline rounded-[2px] shrink-0 bg-milk"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-mono-tabular text-xs text-muted mb-1">Slip text:</p>
                  <p className="font-mono-tabular text-xs text-ink whitespace-pre-wrap bg-milk border border-hairline p-2 rounded-[2px]">
                    {slipText}
                  </p>
                </div>
              </div>
            </div>
          )}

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
        </div>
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
