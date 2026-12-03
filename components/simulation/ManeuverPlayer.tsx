import { useEffect, useRef } from "react";
import { neutralBody, neutralHead } from "../../lib/maneuvers";
import { provocativePoseFor } from "../../lib/nystagmus";
import { useAppStore } from "../../lib/store";

function posesMatch(
  a: { pitch: number; yaw: number; roll: number },
  b: { pitch: number; yaw: number; roll: number },
) {
  return (
    Math.abs(a.pitch - b.pitch) < 0.5 &&
    Math.abs(a.yaw - b.yaw) < 0.5 &&
    Math.abs(a.roll - b.roll) < 0.5
  );
}

export function ManeuverPlayer() {
  const isPlayingPathology = useAppStore((s) => s.isPlayingPathology);
  const isPlayingTreatment = useAppStore((s) => s.isPlayingTreatment);
  const diagnosis = useAppStore((s) => s.diagnosis);
  const maneuverSteps = useAppStore((s) => s.maneuverSteps);
  const maneuverStepIndex = useAppStore((s) => s.maneuverStepIndex);
  const setPatientPose = useAppStore((s) => s.setPatientPose);
  const setManeuverStepIndex = useAppStore((s) => s.setManeuverStepIndex);
  const setPlayingPathology = useAppStore((s) => s.setPlayingPathology);
  const setPlayingTreatment = useAppStore((s) => s.setPlayingTreatment);
  const bumpNystagmusBout = useAppStore((s) => s.bumpNystagmusBout);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathologyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Pathology playback: neutral → provocative diagnostic test → return neutral
  useEffect(() => {
    if (pathologyTimerRef.current) clearTimeout(pathologyTimerRef.current);
    if (!isPlayingPathology || !diagnosis?.canal) return;

    const canal = diagnosis.canal;
    const side = diagnosis.side;
    const provocative = provocativePoseFor(canal, side);
    let cancelled = false;

    const { headPose, bodyPose } = useAppStore.getState();
    const alreadyNeutral =
      posesMatch(headPose, neutralHead) && posesMatch(bodyPose, neutralBody);

    function runProvocative() {
      if (cancelled) return;
      setPatientPose({ head: provocative.head, body: provocative.body });
      bumpNystagmusBout();
      pathologyTimerRef.current = setTimeout(() => {
        if (cancelled) return;
        setPatientPose({ head: neutralHead, body: neutralBody });
        pathologyTimerRef.current = setTimeout(() => {
          if (!cancelled) setPlayingPathology(false);
        }, 2200);
      }, 4600);
    }

    if (alreadyNeutral) {
      runProvocative();
    } else {
      setPatientPose({ head: neutralHead, body: neutralBody });
      pathologyTimerRef.current = setTimeout(runProvocative, 1100);
    }

    return () => {
      cancelled = true;
      if (pathologyTimerRef.current) clearTimeout(pathologyTimerRef.current);
    };
  }, [
    bumpNystagmusBout,
    diagnosis?.canal,
    diagnosis?.side,
    isPlayingPathology,
    setPatientPose,
    setPlayingPathology,
  ]);

  useEffect(() => {
    if (!isPlayingTreatment || maneuverSteps.length === 0) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    const step = maneuverSteps[maneuverStepIndex];
    if (!step) {
      setPlayingTreatment(false);
      return;
    }

    const { headPose, bodyPose } = useAppStore.getState();
    const alreadyThere =
      posesMatch(headPose, step.pose) && posesMatch(bodyPose, step.body);

    setPatientPose({ head: step.pose, body: step.body });
    bumpNystagmusBout();

    // Upright/start holds that match the current pose feel like a dead Play —
    // shorten the dwell so the next visible move starts quickly.
    const waitSec = alreadyThere
      ? Math.min(step.duration, 0.55)
      : step.duration;

    timerRef.current = setTimeout(() => {
      if (maneuverStepIndex >= maneuverSteps.length - 1) {
        setPlayingTreatment(false);
        return;
      }
      setManeuverStepIndex(maneuverStepIndex + 1);
    }, waitSec * 1000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [
    bumpNystagmusBout,
    isPlayingTreatment,
    maneuverStepIndex,
    maneuverSteps,
    setPatientPose,
    setManeuverStepIndex,
    setPlayingTreatment,
  ]);

  return null;
}
