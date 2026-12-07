import { useCallback, useEffect, useRef, useState } from "react";
import {
  base64Pcm16ToFloat32,
  computeRms,
  downsampleTo16k,
  float32ToPcm16Base64,
} from "../utils/pcmAudio";

export type LiveStatus = "idle" | "connecting" | "connected" | "error";

export interface TranscriptEntry {
  id: string;
  role: "user" | "lili";
  text: string;
  final: boolean;
}

export function useLiliLive() {
  const [status, setStatus] = useState<LiveStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isMutedRef = useRef<boolean>(false);
  const inputLevelRef = useRef<number>(0);
  const outputLevelRef = useRef<number>(0);
  const speakingTimerRef = useRef<number | null>(null);

  const stopPlayback = useCallback(() => {
    for (const source of activeSourcesRef.current) {
      try {
        source.stop();
      } catch {
        // Ignore already stopped source nodes
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    outputLevelRef.current = 0;
    setIsSpeaking(false);
  }, []);

  const cleanupAudioAndSocket = useCallback(() => {
    stopPlayback();

    if (speakingTimerRef.current !== null) {
      window.clearTimeout(speakingTimerRef.current);
      speakingTimerRef.current = null;
    }

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }

    inputLevelRef.current = 0;
    outputLevelRef.current = 0;
  }, [stopPlayback]);

  const appendTranscript = useCallback(
    (role: "user" | "lili", text: string, markFinal = false) => {
      const cleaned = text;
      if (!cleaned) return;
      setTranscripts((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === role && !last.final) {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...last,
            text: last.text + cleaned,
            final: markFinal,
          };
          return updated;
        }
        return [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            role,
            text: cleaned.trimStart(),
            final: markFinal,
          },
        ];
      });
    },
    []
  );

  const finalizeTurns = useCallback(() => {
    setTranscripts((prev) =>
      prev.map((entry) => (entry.final ? entry : { ...entry, final: true }))
    );
  }, []);

  const playPcmChunk = useCallback((base64Data: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const float32 = base64Pcm16ToFloat32(base64Data);
    if (float32.length === 0) return;

    outputLevelRef.current = computeRms(float32);
    setIsSpeaking(true);

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    if (nextStartTimeRef.current < now) {
      nextStartTimeRef.current = now + 0.025;
    }
    const startAt = nextStartTimeRef.current;
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        if (speakingTimerRef.current !== null) {
          window.clearTimeout(speakingTimerRef.current);
        }
        speakingTimerRef.current = window.setTimeout(() => {
          if (activeSourcesRef.current.size === 0) {
            outputLevelRef.current = 0;
            setIsSpeaking(false);
          }
        }, 120);
      }
    };
  }, []);

  const connect = useCallback(
    async (voice: string, language: string) => {
      cleanupAudioAndSocket();
      setError(null);
      setStatus("connecting");
      isMutedRef.current = false;
      setIsMuted(false);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        streamRef.current = stream;

        const inputCtx = new AudioContext({ sampleRate: 16000 });
        const outputCtx = new AudioContext({ sampleRate: 24000 });
        inputCtxRef.current = inputCtx;
        outputCtxRef.current = outputCtx;

        if (inputCtx.state === "suspended") await inputCtx.resume();
        if (outputCtx.state === "suspended") await outputCtx.resume();

        const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${wsProtocol}//${window.location.host}/api/live?voice=${encodeURIComponent(
          voice
        )}&language=${encodeURIComponent(language)}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onmessage = (event) => {
          let msg: {
            type?: string;
            data?: string;
            text?: string;
            message?: string;
          };
          try {
            msg = JSON.parse(event.data);
          } catch {
            return;
          }

          if (msg.type === "ready") {
            setStatus("connected");
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            const silentGain = inputCtx.createGain();
            silentGain.gain.value = 0;

            processor.onaudioprocess = (audioEvent) => {
              if (ws.readyState !== WebSocket.OPEN) return;
              if (isMutedRef.current) {
                inputLevelRef.current = 0;
                return;
              }
              const rawChannel = audioEvent.inputBuffer.getChannelData(0);
              const resampled = downsampleTo16k(
                rawChannel,
                inputCtx.sampleRate
              );
              inputLevelRef.current = computeRms(resampled);
              const base64 = float32ToPcm16Base64(resampled);
              ws.send(JSON.stringify({ type: "audio", data: base64 }));
            };

            source.connect(processor);
            processor.connect(silentGain);
            silentGain.connect(inputCtx.destination);
            processorRef.current = processor;
          } else if (msg.type === "audio" && msg.data) {
            playPcmChunk(msg.data);
          } else if (msg.type === "inputTranscript" && msg.text) {
            appendTranscript("user", msg.text);
          } else if (msg.type === "outputTranscript" && msg.text) {
            appendTranscript("lili", msg.text);
          } else if (msg.type === "interrupted") {
            stopPlayback();
            finalizeTurns();
          } else if (msg.type === "turnComplete") {
            finalizeTurns();
          } else if (msg.type === "error") {
            setError(msg.message || "Voice connection encountered an error.");
            setStatus("error");
            cleanupAudioAndSocket();
          } else if (msg.type === "closed") {
            cleanupAudioAndSocket();
            setStatus((prev) => (prev === "error" ? prev : "idle"));
          }
        };

        ws.onerror = () => {
          setError("Unable to reach the live voice server.");
          setStatus("error");
          cleanupAudioAndSocket();
        };

        ws.onclose = () => {
          setStatus((prev) =>
            prev === "error" || prev === "idle" ? prev : "idle"
          );
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Microphone permission is required for voice conversations.";
        setError(message);
        setStatus("error");
        cleanupAudioAndSocket();
      }
    },
    [
      appendTranscript,
      cleanupAudioAndSocket,
      finalizeTurns,
      playPcmChunk,
      stopPlayback,
    ]
  );

  const disconnect = useCallback(() => {
    cleanupAudioAndSocket();
    finalizeTurns();
    setStatus("idle");
  }, [cleanupAudioAndSocket, finalizeTurns]);

  const toggleMute = useCallback(() => {
    const next = !isMutedRef.current;
    isMutedRef.current = next;
    setIsMuted(next);
    if (next) {
      inputLevelRef.current = 0;
    }
  }, []);

  const sendText = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    setTranscripts((prev) => [
      ...prev.map((t) => (t.final ? t : { ...t, final: true })),
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        role: "user",
        text: trimmed,
        final: true,
      },
    ]);
    ws.send(JSON.stringify({ type: "text", text: trimmed }));
  }, []);

  const updateLanguage = useCallback((language: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "language", language }));
    }
  }, []);

  const clearTranscripts = useCallback(() => {
    setTranscripts([]);
  }, []);

  useEffect(() => {
    return () => {
      cleanupAudioAndSocket();
    };
  }, [cleanupAudioAndSocket]);

  return {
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
  };
}
