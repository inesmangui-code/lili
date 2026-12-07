import { useEffect, useRef } from "react";
import type { MutableRefObject } from "react";
import { Mic, MicOff, Volume2 } from "lucide-react";
import type { LiveStatus } from "../hooks/useLiliLive";

interface AcousticOrbProps {
  status: LiveStatus;
  isMuted: boolean;
  isSpeaking: boolean;
  inputLevelRef: MutableRefObject<number>;
  outputLevelRef: MutableRefObject<number>;
  onPrimaryClick: () => void;
}

export function AcousticOrb({
  status,
  isMuted,
  isSpeaking,
  inputLevelRef,
  outputLevelRef,
  onPrimaryClick,
}: AcousticOrbProps) {
  const outerRingRef = useRef<HTMLDivElement | null>(null);
  const innerRingRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let frameId = 0;
    let smoothedLevel = 0;

    const tick = () => {
      const target =
        status === "connected"
          ? Math.max(inputLevelRef.current, outputLevelRef.current)
          : 0;
      smoothedLevel += (target - smoothedLevel) * 0.22;

      if (outerRingRef.current) {
        const outerScale = 1 + smoothedLevel * 0.26;
        const outerOpacity =
          status === "connected" ? 0.22 + smoothedLevel * 0.45 : 0.12;
        outerRingRef.current.style.transform = `scale(${outerScale.toFixed(3)})`;
        outerRingRef.current.style.opacity = outerOpacity.toFixed(3);
      }

      if (innerRingRef.current) {
        const innerScale = 1 + smoothedLevel * 0.14;
        const innerOpacity =
          status === "connected" ? 0.32 + smoothedLevel * 0.45 : 0.18;
        innerRingRef.current.style.transform = `scale(${innerScale.toFixed(3)})`;
        innerRingRef.current.style.opacity = innerOpacity.toFixed(3);
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [status, inputLevelRef, outputLevelRef]);

  const isConnected = status === "connected";
  const isConnecting = status === "connecting";

  const buttonLabel = isConnecting
    ? "Connecting to Lili"
    : isConnected
      ? isMuted
        ? "Unmute microphone"
        : "Mute microphone"
      : "Start voice conversation with Lili";

  return (
    <div className="relative flex flex-col items-center justify-center py-6">
      <div className="relative flex h-52 w-52 items-center justify-center">
        <div
          ref={outerRingRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full border border-[#8C5A3C]/40 transition-opacity duration-200 will-change-transform"
        />
        <div
          ref={innerRingRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-full border border-[#1E1B18]/25 transition-opacity duration-200 will-change-transform"
        />

        <button
          type="button"
          onClick={onPrimaryClick}
          disabled={isConnecting}
          aria-label={buttonLabel}
          className={`group relative flex h-36 w-36 cursor-pointer flex-col items-center justify-center rounded-full border transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E1B18] disabled:cursor-wait ${
            isConnected
              ? "border-[#1E1B18] bg-[#1E1B18] text-[#FAF6EE] shadow-[0_14px_40px_-14px_rgba(30,27,24,0.35)] hover:bg-[#2C2723]"
              : "border-[#1E1B18]/15 bg-[#F4EFE4] text-[#1E1B18] shadow-[0_10px_30px_-15px_rgba(30,27,24,0.18)] hover:border-[#1E1B18]/35 hover:bg-[#EFE8D9]"
          }`}
        >
          {isSpeaking ? (
            <Volume2 className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
          ) : isConnected && isMuted ? (
            <MicOff className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
          ) : (
            <Mic className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
          )}

          <span className="mt-2.5 text-xs font-medium tracking-wide whitespace-nowrap">
            {isConnecting
              ? "Connecting"
              : isConnected
                ? isSpeaking
                  ? "Lili Speaking"
                  : isMuted
                    ? "Muted"
                    : "Listening"
                : "Speak"}
          </span>
        </button>
      </div>
    </div>
  );
}
