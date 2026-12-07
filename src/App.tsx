import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Trash2,
} from "lucide-react";
import { AcousticOrb } from "./components/AcousticOrb";
import { DossierSection } from "./components/DossierSection";
import { QrCodeSection } from "./components/QrCodeSection";
import { useLiliLive } from "./hooks/useLiliLive";

interface VoiceOption {
  id: string;
  display_name?: string;
  description?: string;
}

interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  greeting: string;
  prompt: string;
}

const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: "auto",
    label: "Auto-detect",
    nativeLabel: "Auto",
    greeting: "Speak naturally in any of Lili's four languages.",
    prompt: "Hello Lili, please introduce yourself briefly.",
  },
  {
    code: "en",
    label: "English",
    nativeLabel: "English",
    greeting: "“Good morning, Won. How may I assist you today?”",
    prompt:
      "Hello Lili, please introduce yourself in English as Won's voice assistant.",
  },
  {
    code: "es",
    label: "Spanish",
    nativeLabel: "Español",
    greeting: "“Buenos días, Won. ¿En qué puedo ayudarte hoy?”",
    prompt:
      "Hola Lili, preséntate brevemente en español como la asistente de voz de Won.",
  },
  {
    code: "pt",
    label: "Portuguese",
    nativeLabel: "Português",
    greeting: "“Bom dia, Won. Como posso ajudar você hoje?”",
    prompt:
      "Olá Lili, apresente-se brevemente em português como a assistente de voz do Won.",
  },
  {
    code: "ko",
    label: "Korean",
    nativeLabel: "한국어",
    greeting: "“안녕하세요, 원. 오늘 무엇을 도와드릴까요?”",
    prompt:
      "안녕하세요 릴리, 원의 음성 비서로서 한국어로 간단히 자기소개를 해 주세요.",
  },
];

export default function App() {
  const {
    status,
    error,
    isMuted,
    isSpeaking,
    transcripts,
    inputLevelRef,
    outputLevelRef,
    connect,
    disconnect,
    toggleMute,
    sendText,
    updateLanguage,
    clearTranscripts,
  } = useLiliLive();

  const [selectedLanguage, setSelectedLanguage] = useState<string>("auto");
  const [selectedVoice, setSelectedVoice] = useState<string>("Kore");
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [voicesError, setVoicesError] = useState<string | null>(null);
  const [voicesLoading, setVoicesLoading] = useState<boolean>(true);
  const [textInput, setTextInput] = useState<string>("");

  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const pendingPromptRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadVoices() {
      setVoicesLoading(true);
      setVoicesError(null);
      try {
        const res = await fetch("/api/voices");
        const data = (await res.json()) as {
          voices?: VoiceOption[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || "Unable to load voices.");
        }
        if (!cancelled) {
          const list = data.voices ?? [];
          setVoices(list);
          if (list.length > 0) {
            const hasKore = list.some((v) => v.id === "Kore");
            setSelectedVoice(hasKore ? "Kore" : list[0].id);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setVoicesError(
            err instanceof Error ? err.message : "Unable to load female voices."
          );
        }
      } finally {
        if (!cancelled) {
          setVoicesLoading(false);
        }
      }
    }
    loadVoices();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (status === "connected" && pendingPromptRef.current) {
      const prompt = pendingPromptRef.current;
      pendingPromptRef.current = null;
      sendText(prompt);
    }
  }, [status, sendText]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcripts]);

  const handleToggleSession = () => {
    if (status === "connected" || status === "connecting") {
      disconnect();
    } else {
      connect(selectedVoice, selectedLanguage);
    }
  };

  const handleOrbClick = () => {
    if (status === "connected") {
      toggleMute();
    } else if (status === "idle" || status === "error") {
      connect(selectedVoice, selectedLanguage);
    }
  };

  const handleLanguageChange = (code: string) => {
    setSelectedLanguage(code);
    if (status === "connected") {
      updateLanguage(code);
    }
  };

  const handleCuePrompt = async (prompt: string, languageCode?: string) => {
    const targetLang = languageCode || selectedLanguage;
    if (languageCode) {
      setSelectedLanguage(languageCode);
    }
    if (status === "connected") {
      if (languageCode) {
        updateLanguage(targetLang);
      }
      sendText(prompt);
    } else {
      pendingPromptRef.current = prompt;
      await connect(selectedVoice, targetLang);
    }
    document.getElementById("voice")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSendText = (e: FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    sendText(textInput);
    setTextInput("");
  };

  const fluentLanguages = LANGUAGE_OPTIONS.filter((l) => l.code !== "auto");

  return (
    <div id="top" className="min-h-screen bg-[#FAF6EE] text-[#1E1B18]">
      <header className="sticky top-0 z-40 border-b border-[#1E1B18]/10 bg-[#FAF6EE]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-serif text-2xl font-medium tracking-tight text-[#1E1B18] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E1B18]"
          >
            Lili
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 text-sm text-[#574F48] md:flex"
          >
            <a
              href="#voice"
              className="transition-colors hover:text-[#1E1B18] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
            >
              Voice
            </a>
            <a
              href="#languages"
              className="transition-colors hover:text-[#1E1B18] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
            >
              Languages
            </a>
            <a
              href="#dossier"
              className="transition-colors hover:text-[#1E1B18] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
            >
              Dossier
            </a>
            <a
              href="#overview"
              className="transition-colors hover:text-[#1E1B18] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#qr-code"
              className="transition-colors hover:text-[#1E1B18] hover:underline hover:underline-offset-4 whitespace-nowrap shrink-0"
            >
              QR Code
            </a>
          </nav>

          <button
            type="button"
            onClick={handleToggleSession}
            className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E1B18] ${
              status === "connected" || status === "connecting"
                ? "border border-[#1E1B18]/20 bg-[#EFE8D9] text-[#1E1B18] hover:bg-[#E5DCC9]"
                : "bg-[#1E1B18] text-[#FAF6EE] hover:bg-[#342F2A]"
            }`}
          >
            {status === "connected"
              ? "End Session"
              : status === "connecting"
                ? "Connecting..."
                : "Start Conversation"}
          </button>
        </div>
      </header>

      <main>
        <section id="voice" className="py-16 md:py-24">
          <div className="mx-auto max-w-4xl px-6 text-center">
            <p className="text-xs tracking-[0.2em] text-[#6B625A] uppercase">
              Won&apos;s Personal Voice Assistant
            </p>
            <h1 className="mx-auto mt-4 max-w-2xl font-serif text-4xl font-medium tracking-tight text-[#1E1B18] sm:text-5xl md:text-6xl [text-wrap:balance]">
              Speak naturally, in four languages.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#574F48]">
              Lili converses effortlessly in English, Spanish, Portuguese, and
              Korean with a calm, articulate female voice.
            </p>
            <p className="mt-3 text-xs tracking-wide text-[#6B625A]">
              English · Español · Português · 한국어
            </p>

            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <div
                role="group"
                aria-label="Language mode"
                className="inline-flex flex-wrap items-center justify-center gap-1 rounded-lg border border-[#1E1B18]/10 bg-[#F2ECE0] p-1"
              >
                {LANGUAGE_OPTIONS.map((lang) => {
                  const active = selectedLanguage === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleLanguageChange(lang.code)}
                      className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E1B18] ${
                        active
                          ? "bg-[#FAF6EE] text-[#1E1B18] shadow-xs"
                          : "text-[#6B625A] hover:text-[#1E1B18]"
                      }`}
                    >
                      {lang.nativeLabel}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-[#1E1B18]/10 bg-[#F2ECE0] px-3 py-1.5">
                <label
                  htmlFor="voice-select"
                  className="text-xs text-[#6B625A] whitespace-nowrap"
                >
                  Voice
                </label>
                <select
                  id="voice-select"
                  value={selectedVoice}
                  disabled={status === "connected" || status === "connecting" || voicesLoading}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                  className="cursor-pointer bg-transparent text-xs font-medium text-[#1E1B18] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {voicesLoading && <option value="Kore">Loading voices...</option>}
                  {!voicesLoading && voices.length === 0 && (
                    <option value="Kore">Kore (Female)</option>
                  )}
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.display_name || v.id}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {voicesError && (
              <p className="mt-3 text-xs text-[#8C3B2B]">
                Voice directory note: {voicesError}
              </p>
            )}

            <div className="mt-6">
              <AcousticOrb
                status={status}
                isMuted={isMuted}
                isSpeaking={isSpeaking}
                inputLevelRef={inputLevelRef}
                outputLevelRef={outputLevelRef}
                onPrimaryClick={handleOrbClick}
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              {status === "connected" ? (
                <>
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#1E1B18]/15 bg-[#F2ECE0] px-4 py-2 text-xs font-medium text-[#1E1B18] transition-colors hover:bg-[#EAE1CE] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1E1B18]"
                  >
                    {isMuted ? (
                      <>
                        <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Unmute Microphone
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                        Mute Microphone
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={disconnect}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1E1B18] px-4 py-2 text-xs font-medium text-[#FAF6EE] transition-colors hover:bg-[#342F2A] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1E1B18]"
                  >
                    <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                    End Session
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleToggleSession}
                  disabled={status === "connecting"}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1E1B18] px-6 py-3 text-sm font-medium text-[#FAF6EE] transition-colors hover:bg-[#342F2A] disabled:cursor-wait disabled:opacity-75 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E1B18]"
                >
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  {status === "connecting"
                    ? "Connecting to Lili..."
                    : "Begin Voice Session"}
                </button>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="mx-auto mt-6 flex max-w-lg items-start gap-2.5 rounded-lg border border-[#8C3B2B]/25 bg-[#F6EAE5] px-4 py-3 text-left text-xs text-[#6E281B]"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{error}</span>
              </div>
            )}

            {(status === "connected" || transcripts.length > 0) && (
              <div className="mx-auto mt-12 max-w-2xl border-t border-[#1E1B18]/10 pt-8 text-left">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl font-medium text-[#1E1B18]">
                    Conversation Transcript
                  </h2>
                  {transcripts.length > 0 && (
                    <button
                      type="button"
                      onClick={clearTranscripts}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#6B625A] transition-colors hover:text-[#1E1B18]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Clear
                    </button>
                  )}
                </div>

                <div className="mt-5 max-h-80 space-y-5 overflow-y-auto pr-1">
                  {transcripts.length === 0 ? (
                    <p className="text-sm italic text-[#6B625A]">
                      Lili is listening. Say hello in English, Spanish,
                      Portuguese, or Korean—or type a note below.
                    </p>
                  ) : (
                    transcripts.map((entry) => (
                      <div
                        key={entry.id}
                        className="border-b border-[#1E1B18]/8 pb-4 last:border-b-0"
                      >
                        <p className="text-xs tracking-wider text-[#6B625A] uppercase">
                          {entry.role === "lili" ? "Lili" : "You"}
                        </p>
                        <p
                          className={`mt-1.5 text-sm leading-relaxed ${
                            entry.role === "lili"
                              ? "font-serif text-lg text-[#1E1B18]"
                              : "text-[#46403A]"
                          }`}
                        >
                          {entry.text}
                        </p>
                      </div>
                    ))
                  )}
                  <div ref={transcriptEndRef} />
                </div>

                {status === "connected" && (
                  <form
                    onSubmit={handleSendText}
                    className="mt-6 flex items-center gap-2 border-t border-[#1E1B18]/10 pt-4"
                  >
                    <label htmlFor="live-text-input" className="sr-only">
                      Send a written message to Lili
                    </label>
                    <input
                      id="live-text-input"
                      type="text"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="Write a prompt for Lili to answer aloud..."
                      className="flex-1 rounded-lg border border-[#1E1B18]/15 bg-[#F4EFE4] px-3.5 py-2.5 text-sm text-[#1E1B18] placeholder:text-[#7B7167] focus:border-[#1E1B18]/40 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!textInput.trim()}
                      aria-label="Send message"
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1E1B18] px-4 py-2.5 text-xs font-medium text-[#FAF6EE] transition-colors hover:bg-[#342F2A] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      Send
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </section>

        <section
          id="languages"
          className="border-t border-[#1E1B18]/10 py-20 md:py-24"
        >
          <div className="mx-auto max-w-5xl px-6">
            <div className="max-w-xl">
              <p className="text-xs tracking-[0.18em] text-[#6B625A] uppercase">
                Quadrilingual Fluency
              </p>
              <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight text-[#1E1B18] sm:text-4xl [text-wrap:balance]">
                One conversation, four native cadences.
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {fluentLanguages.map((lang, idx) => (
                <div
                  key={lang.code}
                  className="flex flex-col justify-between border-t border-[#1E1B18]/15 pt-5"
                >
                  <div>
                    <span className="text-xs text-[#6B625A] tabular-nums">
                      0{idx + 1}. {lang.label}
                    </span>
                    <h3 className="mt-2 font-serif text-2xl font-medium text-[#1E1B18]">
                      {lang.nativeLabel}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#574F48]">
                      {lang.greeting}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCuePrompt(lang.prompt, lang.code)}
                    className="mt-6 w-fit cursor-pointer text-xs font-medium text-[#8C5A3C] underline-offset-4 transition-colors hover:text-[#1E1B18] hover:underline focus-visible:outline-2 focus-visible:outline-[#1E1B18]"
                  >
                    Speak in {lang.label}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        <DossierSection onAskLili={handleCuePrompt} />

        <section
          id="overview"
          className="border-t border-[#1E1B18]/10 py-20 md:py-24"
        >
          <div className="mx-auto max-w-5xl px-6">
            <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
              <div>
                <p className="text-xs tracking-wider text-[#6B625A] uppercase">
                  01. Real-Time Voice
                </p>
                <h3 className="mt-2 font-serif text-2xl font-medium text-[#1E1B18]">
                  Natural Interruption & Cadence
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#574F48]">
                  Streamed bidirectionally at low latency so you can speak
                  naturally, pause, or interrupt mid-sentence just as in person.
                </p>
              </div>
              <div>
                <p className="text-xs tracking-wider text-[#6B625A] uppercase">
                  02. Seamless Switching
                </p>
                <h3 className="mt-2 font-serif text-2xl font-medium text-[#1E1B18]">
                  Effortless Language Fluidity
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#574F48]">
                  Move between English, Spanish, Portuguese, and Korean mid-session
                  without reconnecting or losing context.
                </p>
              </div>
              <div>
                <p className="text-xs tracking-wider text-[#6B625A] uppercase">
                  03. Curated Context
                </p>
                <h3 className="mt-2 font-serif text-2xl font-medium text-[#1E1B18]">
                  Ready for Client & Career Briefings
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#574F48]">
                  Grounded in Ines Mangui&apos;s Monaco yachting and real estate
                  dossier for multilingual introductions and interview preparation.
                </p>
              </div>
            </div>
          </div>
        </section>

        <QrCodeSection />
      </main>

      <footer className="border-t border-[#1E1B18]/10 py-10">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-4 px-6 text-xs text-[#6B625A] sm:flex-row sm:items-center">
          <p>Lili · Won&apos;s Voice Assistant</p>
          <p>English · Español · Português · 한국어</p>
        </div>
      </footer>
    </div>
  );
}
