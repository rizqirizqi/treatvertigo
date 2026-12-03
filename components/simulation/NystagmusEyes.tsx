import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import {
  composeWorldHeadPose,
  debrisAfterglowIntensity,
  debrisMotionIntensity,
  describeNystagmus,
  diagnosisFromPreview,
  nystagmusOffsets,
  pathologyFatigueFactor,
  stepProvokesNystagmus,
} from "../../lib/nystagmus";
import type { CanalType, Pathology, Side } from "../../lib/types";
import { useAppStore } from "../../lib/store";

const EYE_WHITE = "#f8fafc";
const IRIS = "#3d5a4c";
const SKIN_SHADOW = "#c98978";

interface NystagmusEyesProps {
  side: Side;
  canal: CanalType | null;
  pathology: Pathology | null;
}

function AnimatedEye({
  x,
  getOffset,
}: {
  x: number;
  getOffset: () => { x: number; y: number; torsion: number };
}) {
  const pupilGroup = useRef<THREE.Group>(null);
  const irisRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!pupilGroup.current) return;
    const offset = getOffset();
    pupilGroup.current.position.x = offset.x;
    pupilGroup.current.position.y = offset.y;
    pupilGroup.current.rotation.z = offset.torsion;
    if (irisRef.current) {
      irisRef.current.rotation.z = offset.torsion * 0.4;
    }
  });

  return (
    <group position={[x, 0.045, 0.286]}>
      <mesh>
        <sphereGeometry args={[0.042, 24, 24]} />
        <meshPhysicalMaterial
          color={EYE_WHITE}
          roughness={0.2}
          clearcoat={0.6}
        />
      </mesh>

      <group ref={pupilGroup} position={[0, 0, 0.029]}>
        <group ref={irisRef}>
          <mesh scale={[1, 1, 0.7]}>
            <sphereGeometry args={[0.019, 18, 18]} />
            <meshStandardMaterial color={IRIS} roughness={0.35} />
          </mesh>
          {/* Subtle iris radial landmark so torsional nystagmus reads clearly */}
          <mesh position={[0, 0.011, 0.008]} scale={[0.25, 0.9, 0.4]}>
            <boxGeometry args={[0.006, 0.008, 0.006]} />
            <meshStandardMaterial color="#253b31" roughness={0.4} />
          </mesh>
        </group>
        <mesh position={[0, 0, 0.011]} scale={[1, 1, 0.7]}>
          <sphereGeometry args={[0.0095, 12, 12]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.0055, 0.0055, 0.016]}>
          <sphereGeometry args={[0.0038, 8, 8]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#ffffff"
            emissiveIntensity={0.4}
          />
        </mesh>
      </group>

      <mesh
        position={[0, 0.038, 0.014]}
        rotation={[0.35, 0, 0]}
        scale={[1.02, 0.12, 0.55]}
      >
        <sphereGeometry args={[0.034, 16, 10]} />
        <meshPhysicalMaterial color={SKIN_SHADOW} roughness={0.55} />
      </mesh>
    </group>
  );
}

export function NystagmusEyes({ side, pathology }: NystagmusEyesProps) {
  const setNystagmusLive = useAppStore((s) => s.setNystagmusLive);

  const clockRef = useRef(0);
  const beatPhaseRef = useRef(0);
  const blendRef = useRef(0);
  const boutStartRef = useRef<number | null>(null);
  const lastProvocationRef = useRef(0);
  const lastStepRef = useRef(-1);
  const lastBoutKeyRef = useRef(0);
  const lastMotionClockRef = useRef<number | null>(null);
  const peakDebrisRef = useRef(0);
  const wasDebrisMovingRef = useRef(false);
  const offsetRef = useRef({ x: 0, y: 0, torsion: 0 });

  const getOffset = useMemo(() => () => offsetRef.current, []);

  useFrame((_, delta) => {
    clockRef.current += delta;

    const {
      diagnosis,
      headPose,
      bodyPose,
      phase,
      forceNystagmus,
      isPlayingTreatment,
      maneuverStepIndex,
      maneuverSteps,
      nystagmusBoutKey,
      nystagmusPreview,
      debrisSpeed,
    } = useAppStore.getState();

    const effectiveDiagnosis =
      diagnosis ??
      (nystagmusPreview ? diagnosisFromPreview(nystagmusPreview) : null);
    const effectiveSide = effectiveDiagnosis?.side ?? side;
    const effectivePathology =
      pathology ?? effectiveDiagnosis?.pathology ?? null;
    const isCanalithiasis = effectivePathology === "canalithiasis";

    // New preview canal/side (e.g. Hang R → Hang L) barely moves settled debris,
    // so seed a fatigable bout; otherwise clear peak from the previous bout.
    if (nystagmusBoutKey !== lastBoutKeyRef.current) {
      if (nystagmusPreview && isCanalithiasis) {
        peakDebrisRef.current = 0.88;
        lastMotionClockRef.current = clockRef.current;
        wasDebrisMovingRef.current = false;
      } else {
        peakDebrisRef.current = 0;
        lastMotionClockRef.current = null;
        wasDebrisMovingRef.current = false;
      }
    }

    const currentStep = maneuverSteps[maneuverStepIndex];
    const treatmentStepProvokes =
      !isCanalithiasis &&
      phase === "treatment" &&
      Boolean(
        currentStep &&
        stepProvokesNystagmus(
          effectiveDiagnosis?.canal ?? null,
          currentStep.body,
          currentStep.pose,
          effectiveSide,
        ),
      );

    const motionNow = debrisMotionIntensity(debrisSpeed);
    const debrisJustStarted = motionNow >= 0.2 && !wasDebrisMovingRef.current;
    if (motionNow >= 0.2) {
      if (debrisJustStarted || motionNow > peakDebrisRef.current) {
        peakDebrisRef.current = Math.max(peakDebrisRef.current, motionNow);
      } else {
        peakDebrisRef.current = THREE.MathUtils.damp(
          peakDebrisRef.current,
          motionNow,
          6,
          delta,
        );
      }
      lastMotionClockRef.current = clockRef.current;
      wasDebrisMovingRef.current = true;
    } else if (wasDebrisMovingRef.current) {
      wasDebrisMovingRef.current = false;
      lastMotionClockRef.current = clockRef.current;
    }

    const secondsSinceMotion =
      lastMotionClockRef.current == null
        ? Number.POSITIVE_INFINITY
        : wasDebrisMovingRef.current
          ? 0
          : clockRef.current - lastMotionClockRef.current;

    const debrisIntensity = wasDebrisMovingRef.current
      ? Math.max(motionNow, peakDebrisRef.current)
      : debrisAfterglowIntensity(peakDebrisRef.current, secondsSinceMotion);

    if (debrisIntensity < 0.05) {
      peakDebrisRef.current = 0;
      lastMotionClockRef.current = null;
    }

    const worldHead = composeWorldHeadPose(bodyPose, headPose);
    const state = describeNystagmus(effectiveDiagnosis, worldHead, {
      force: forceNystagmus,
      isTreatment: phase === "treatment" || isPlayingTreatment,
      treatmentStepProvokes,
      debrisIntensity,
    });

    const provocationJump =
      state.provocation - lastProvocationRef.current > 0.18;
    const stepChanged =
      phase === "treatment" && maneuverStepIndex !== lastStepRef.current;
    const boutKeyChanged = nystagmusBoutKey !== lastBoutKeyRef.current;

    const shouldRestartBout =
      (state.active && boutStartRef.current == null) ||
      (state.active && provocationJump && !isCanalithiasis) ||
      (state.active && stepChanged && !isCanalithiasis) ||
      (state.active && boutKeyChanged) ||
      (state.active && debrisJustStarted);

    if (shouldRestartBout) {
      boutStartRef.current = clockRef.current;
      beatPhaseRef.current = 0;
    }
    if (!state.active) boutStartRef.current = null;

    lastProvocationRef.current = state.provocation;
    lastStepRef.current = maneuverStepIndex;
    lastBoutKeyRef.current = nystagmusBoutKey;

    const elapsed =
      boutStartRef.current == null
        ? 0
        : clockRef.current - boutStartRef.current;
    // Canalithiasis decay is owned by debris afterglow; cupulo stays pose-persistent.
    const fatigue =
      forceNystagmus || treatmentStepProvokes || isCanalithiasis
        ? 1
        : pathologyFatigueFactor(effectivePathology, elapsed);
    const intensity = state.active ? state.intensity * fatigue : 0;
    const isBeating = Boolean(state.pattern) && intensity > 0.18;

    setNystagmusLive({
      active: isBeating,
      label: state.label,
      description: state.description,
      intensity,
      beatsPerSecond: state.beatsPerSecond,
      pattern: state.pattern,
    });

    if (!isBeating || !state.pattern) {
      blendRef.current = THREE.MathUtils.damp(blendRef.current, 0, 12, delta);
      offsetRef.current.x = THREE.MathUtils.damp(
        offsetRef.current.x,
        0,
        12,
        delta,
      );
      offsetRef.current.y = THREE.MathUtils.damp(
        offsetRef.current.y,
        0,
        12,
        delta,
      );
      offsetRef.current.torsion = THREE.MathUtils.damp(
        offsetRef.current.torsion,
        0,
        12,
        delta,
      );
      if (Math.abs(offsetRef.current.x) < 1e-4) offsetRef.current.x = 0;
      if (Math.abs(offsetRef.current.y) < 1e-4) offsetRef.current.y = 0;
      if (Math.abs(offsetRef.current.torsion) < 1e-4)
        offsetRef.current.torsion = 0;
      return;
    }

    blendRef.current = THREE.MathUtils.damp(blendRef.current, 1, 14, delta);
    beatPhaseRef.current += delta * state.beatsPerSecond;
    const target = nystagmusOffsets(
      state.pattern,
      effectiveSide,
      beatPhaseRef.current,
      intensity,
    );
    offsetRef.current.x = target.x * blendRef.current;
    offsetRef.current.y = target.y * blendRef.current;
    offsetRef.current.torsion = target.torsion * blendRef.current;
  });

  return (
    <group>
      <AnimatedEye x={0.105} getOffset={getOffset} />
      <AnimatedEye x={-0.105} getOffset={getOffset} />
    </group>
  );
}
