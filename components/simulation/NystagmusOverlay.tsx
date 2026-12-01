import { useEffect, useRef } from "react";
import type { Side } from "../../lib/types";
import { nystagmusOffsets, type NystagmusPattern } from "../../lib/nystagmus";
import { useAppStore } from "../../lib/store";

function EyeCloseup({
  active,
  pattern,
  side,
  intensity,
}: {
  active: boolean;
  pattern: NystagmusPattern | null;
  side: Side;
  intensity: number;
}) {
  const pupilRef = useRef<HTMLDivElement>(null);
  const irisRef = useRef<HTMLDivElement>(null);
  const startRef = useRef(performance.now());

  useEffect(() => {
    let frame = 0;

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      if (!pupilRef.current || !irisRef.current) return;

      if (!active || !pattern || intensity < 0.1) {
        pupilRef.current.style.transform = "translate(-50%, -50%)";
        irisRef.current.style.transform = "translate(-50%, -50%) rotate(0deg)";
        return;
      }

      const elapsed = (now - startRef.current) / 1000;
      const bps = 3 + intensity * 1.5;
      const offset = nystagmusOffsets(pattern, side, elapsed * bps, intensity);
      const px = offset.x * 1200;
      const py = offset.y * 1200;
      const deg = offset.torsion * 55;

      pupilRef.current.style.transform = `translate(calc(-50% + ${px}px), calc(-50% + ${py}px))`;
      irisRef.current.style.transform = `translate(calc(-50% + ${px * 0.85}px), calc(-50% + ${py * 0.85}px)) rotate(${deg}deg)`;
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, pattern, side, intensity]);

  return (
    <div
      className={`relative h-16 w-16 overflow-hidden rounded-full border-2 shadow-inner transition ${
        active ? "border-rose-400 bg-slate-50" : "border-teal-200 bg-white"
      }`}
      aria-hidden
    >
      <div
        ref={irisRef}
        className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, #6b8f7a 0%, #3d5a4c 55%, #1f2f28 100%)",
        }}
      />
      <div
        ref={pupilRef}
        className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-950"
      />
      <div className="pointer-events-none absolute left-[28%] top-[28%] h-2 w-2 rounded-full bg-white/70" />
    </div>
  );
}

export function NystagmusOverlay({ side }: { side: Side }) {
  const live = useAppStore((s) => s.nystagmusLive);
  const forceNystagmus = useAppStore((s) => s.forceNystagmus);
  const setForceNystagmus = useAppStore((s) => s.setForceNystagmus);

  return (
    <div className="pointer-events-auto absolute right-3 top-3 z-10 w-[210px] rounded-xl bg-white/90 p-3 text-xs text-teal-950 shadow-sm backdrop-blur">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-700">
            Nystagmus
          </p>
          <p className="mt-0.5 font-semibold text-teal-950">
            {live.active ? live.label : "Quiet"}
          </p>
        </div>
        <span
          className={`mt-0.5 inline-flex h-2.5 w-2.5 rounded-full ${
            live.active ? "animate-pulse bg-rose-500" : "bg-slate-300"
          }`}
          aria-hidden
        />
      </div>

      <div className="mb-2 flex justify-center gap-3">
        <EyeCloseup
          active={live.active}
          pattern={live.pattern}
          side={side}
          intensity={live.intensity}
        />
        <EyeCloseup
          active={live.active}
          pattern={live.pattern}
          side={side}
          intensity={live.intensity}
        />
      </div>

      <p className="leading-relaxed text-teal-900/75">{live.description}</p>

      <button
        type="button"
        onClick={() => setForceNystagmus(!forceNystagmus)}
        className={`mt-2 w-full cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
          forceNystagmus
            ? "bg-rose-600 text-white hover:bg-rose-700"
            : "border border-teal-200 bg-white text-teal-900 hover:bg-teal-50"
        }`}
        aria-pressed={forceNystagmus}
      >
        {forceNystagmus ? "Stop forced nystagmus" : "Simulate nystagmus now"}
      </button>
    </div>
  );
}
