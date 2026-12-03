import { useEffect, useRef } from "react";
import type { Side } from "../../lib/types";
import { nystagmusOffsets, type NystagmusPattern } from "../../lib/nystagmus";
import { useAppStore } from "../../lib/store";

function EyeCloseup({
  active,
  pattern,
  side,
  intensity,
  beatsPerSecond,
  compact = false,
}: {
  active: boolean;
  pattern: NystagmusPattern | null;
  side: Side;
  intensity: number;
  beatsPerSecond: number;
  compact?: boolean;
}) {
  const pupilRef = useRef<HTMLDivElement>(null);
  const irisRef = useRef<HTMLDivElement>(null);
  const startRef = useRef(performance.now());
  const motionScale = compact ? 480 : 750;

  useEffect(() => {
    startRef.current = performance.now();
    let frame = 0;

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      if (!pupilRef.current || !irisRef.current) return;

      if (!active || !pattern || intensity < 0.18) {
        pupilRef.current.style.transform = "translate(-50%, -50%)";
        irisRef.current.style.transform = "translate(-50%, -50%) rotate(0deg)";
        return;
      }

      const elapsed = (now - startRef.current) / 1000;
      const bps = beatsPerSecond > 0 ? beatsPerSecond : 1.5 + intensity * 0.7;
      const offset = nystagmusOffsets(pattern, side, elapsed * bps, intensity);
      const px = offset.x * motionScale;
      const py = -offset.y * motionScale;
      const deg = -offset.torsion * 55;

      pupilRef.current.style.transform = `translate(calc(-50% + ${px}px), calc(-50% + ${py}px))`;
      irisRef.current.style.transform = `translate(calc(-50% + ${px * 0.85}px), calc(-50% + ${py * 0.85}px)) rotate(${deg}deg)`;
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, pattern, side, intensity, beatsPerSecond, motionScale]);

  return (
    <div
      className={`relative overflow-hidden rounded-full border-2 shadow-inner transition ${
        compact ? "h-10 w-10 sm:h-14 sm:w-14" : "h-16 w-16"
      } ${active ? "border-rose-400 bg-slate-50" : "border-teal-200 bg-white"}`}
      aria-hidden
    >
      <div
        ref={irisRef}
        className={`absolute left-1/2 top-1/2 rounded-full ${
          compact ? "h-5 w-5 sm:h-7 sm:w-7" : "h-8 w-8"
        }`}
        style={{
          transform: "translate(-50%, -50%)",
          background:
            "radial-gradient(circle at 35% 35%, #6b8f7a 0%, #3d5a4c 55%, #1f2f28 100%)",
        }}
      >
        <span
          className={`absolute left-1/2 top-0.5 -translate-x-1/2 rounded-full bg-emerald-950/60 ${
            compact ? "h-1.5 w-px sm:h-2 sm:w-0.5" : "h-2.5 w-0.5"
          }`}
        />
        <span
          className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 rounded-full bg-emerald-950/45 ${
            compact ? "h-1 w-px sm:h-1.5 sm:w-0.5" : "h-2 w-0.5"
          }`}
        />
      </div>
      <div
        ref={pupilRef}
        className={`absolute left-1/2 top-1/2 rounded-full bg-slate-950 ${
          compact ? "h-2 w-2 sm:h-3 sm:w-3" : "h-3.5 w-3.5"
        }`}
        style={{ transform: "translate(-50%, -50%)" }}
      />
      <div
        className={`pointer-events-none absolute left-[28%] top-[28%] rounded-full bg-white/70 ${
          compact ? "h-1 w-1 sm:h-1.5 sm:w-1.5" : "h-2 w-2"
        }`}
      />
    </div>
  );
}

export function NystagmusOverlay({
  side,
  compact = false,
}: {
  side: Side;
  compact?: boolean;
}) {
  const live = useAppStore((s) => s.nystagmusLive);

  return (
    <div
      className={`pointer-events-auto absolute right-2 top-2 z-10 rounded-lg bg-white/90 text-teal-950 shadow-sm backdrop-blur sm:right-3 sm:top-3 sm:rounded-xl ${
        compact
          ? "w-[112px] p-1.5 text-[9px] sm:w-[190px] sm:p-2.5 sm:text-xs"
          : "w-[168px] p-2 text-[10px] sm:w-[210px] sm:p-3 sm:text-xs"
      }`}
    >
      <div className="mb-1.5 flex items-start justify-between gap-1.5 sm:mb-2 sm:gap-2">
        <div className="min-w-0">
          <p
            className={`font-semibold uppercase text-cyan-700 ${
              compact
                ? "text-[8px] tracking-[0.1em] sm:text-[10px] sm:tracking-[0.14em]"
                : "text-[9px] tracking-[0.12em] sm:text-[10px] sm:tracking-[0.14em]"
            }`}
          >
            Nystagmus
          </p>
          <p
            className={`mt-0.5 truncate font-semibold text-teal-950 ${
              compact
                ? "text-[10px] leading-tight sm:text-xs"
                : "text-xs sm:text-sm"
            }`}
          >
            {live.active ? live.label : "Quiet"}
          </p>
        </div>
        <span
          className={`mt-0.5 inline-flex shrink-0 rounded-full ${
            compact
              ? "h-1.5 w-1.5 sm:h-2.5 sm:w-2.5"
              : "h-2 w-2 sm:h-2.5 sm:w-2.5"
          } ${live.active ? "animate-pulse bg-rose-500" : "bg-slate-300"}`}
          aria-hidden
        />
      </div>

      <div
        className={`flex justify-center ${
          compact ? "gap-1.5 sm:gap-2" : "gap-2 sm:gap-3"
        }`}
      >
        <EyeCloseup
          active={live.active}
          pattern={live.pattern}
          side={side}
          intensity={live.intensity}
          beatsPerSecond={live.beatsPerSecond}
          compact={compact}
        />
        <EyeCloseup
          active={live.active}
          pattern={live.pattern}
          side={side}
          intensity={live.intensity}
          beatsPerSecond={live.beatsPerSecond}
          compact={compact}
        />
      </div>

      {live.description ? (
        <p
          className={`mt-2 leading-relaxed text-teal-900/75 ${
            compact ? "hidden sm:block" : ""
          }`}
        >
          {live.description}
        </p>
      ) : null}
    </div>
  );
}
