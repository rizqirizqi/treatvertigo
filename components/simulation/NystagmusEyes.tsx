import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import {
  composeWorldHeadPose,
  describeNystagmus,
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
  const irisRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (!pupilGroup.current) return;
    const offset = getOffset();
    pupilGroup.current.position.x = offset.x;
    pupilGroup.current.position.y = offset.y;
    pupilGroup.current.rotation.z = offset.torsion;
    if (irisRef.current) {
      irisRef.current.rotation.z = offset.torsion * 0.6;
    }
  });

  return (
    <group position={[x, 0.04, 0.255]}>
      <mesh>
        <sphereGeometry args={[0.038, 20, 20]} />
        <meshPhysicalMaterial
          color={EYE_WHITE}
          roughness={0.2}
          clearcoat={0.6}
        />
      </mesh>

      <group ref={pupilGroup} position={[0, 0, 0.028]}>
        <mesh ref={irisRef}>
          <sphereGeometry args={[0.018, 16, 16]} />
          <meshStandardMaterial color={IRIS} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.012]}>
          <sphereGeometry args={[0.008, 12, 12]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.006, 0.006, 0.014]}>
          <sphereGeometry args={[0.0035, 8, 8]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#ffffff"
            emissiveIntensity={0.4}
          />
        </mesh>
      </group>

      <mesh
        position={[0, 0.032, 0.01]}
        rotation={[0.2, 0, 0]}
        scale={[1.1, 0.35, 0.5]}
      >
        <sphereGeometry args={[0.03, 12, 8]} />
        <meshPhysicalMaterial color={SKIN_SHADOW} roughness={0.55} />
      </mesh>
    </group>
  );
}

export function NystagmusEyes({ side, pathology }: NystagmusEyesProps) {
  const setNystagmusLive = useAppStore((s) => s.setNystagmusLive);

  const clockRef = useRef(0);
  const boutStartRef = useRef<number | null>(null);
  const lastProvocationRef = useRef(0);
  const lastStepRef = useRef(-1);
  const lastBoutKeyRef = useRef(0);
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
    } = useAppStore.getState();

    const currentStep = maneuverSteps[maneuverStepIndex];
    const treatmentStepProvokes =
      phase === "treatment" &&
      Boolean(
        currentStep &&
        stepProvokesNystagmus(
          diagnosis?.canal ?? null,
          currentStep.body,
          currentStep.pose,
          side,
        ),
      );

    const worldHead = composeWorldHeadPose(bodyPose, headPose);
    const state = describeNystagmus(diagnosis, worldHead, {
      force: forceNystagmus,
      isTreatment: phase === "treatment" || isPlayingTreatment,
      treatmentStepProvokes,
    });

    const provocationJump =
      state.provocation - lastProvocationRef.current > 0.18;
    const stepChanged =
      phase === "treatment" && maneuverStepIndex !== lastStepRef.current;
    const boutKeyChanged = nystagmusBoutKey !== lastBoutKeyRef.current;

    const shouldRestartBout =
      (state.active && boutStartRef.current == null) ||
      (state.active && provocationJump) ||
      (state.active && stepChanged) ||
      (state.active && boutKeyChanged);

    if (shouldRestartBout) boutStartRef.current = clockRef.current;
    if (!state.active) boutStartRef.current = null;

    lastProvocationRef.current = state.provocation;
    lastStepRef.current = maneuverStepIndex;
    lastBoutKeyRef.current = nystagmusBoutKey;

    const elapsed =
      boutStartRef.current == null
        ? 0
        : clockRef.current - boutStartRef.current;
    const fatigue =
      forceNystagmus || treatmentStepProvokes
        ? 1
        : pathologyFatigueFactor(pathology, elapsed);
    const intensity = state.active ? state.intensity * fatigue : 0;

    setNystagmusLive({
      active: intensity > 0.18,
      label: state.label,
      description: state.description,
      intensity,
      pattern: state.pattern,
    });

    if (!state.pattern || intensity <= 0.08) {
      offsetRef.current.x = THREE.MathUtils.damp(
        offsetRef.current.x,
        0,
        10,
        delta,
      );
      offsetRef.current.y = THREE.MathUtils.damp(
        offsetRef.current.y,
        0,
        10,
        delta,
      );
      offsetRef.current.torsion = THREE.MathUtils.damp(
        offsetRef.current.torsion,
        0,
        10,
        delta,
      );
      return;
    }

    const beatPhase = clockRef.current * state.beatsPerSecond;
    const target = nystagmusOffsets(state.pattern, side, beatPhase, intensity);
    offsetRef.current.x = THREE.MathUtils.damp(
      offsetRef.current.x,
      target.x,
      22,
      delta,
    );
    offsetRef.current.y = THREE.MathUtils.damp(
      offsetRef.current.y,
      target.y,
      22,
      delta,
    );
    offsetRef.current.torsion = THREE.MathUtils.damp(
      offsetRef.current.torsion,
      target.torsion,
      22,
      delta,
    );
  });

  return (
    <group>
      <AnimatedEye x={0.1} getOffset={getOffset} />
      <AnimatedEye x={-0.1} getOffset={getOffset} />
    </group>
  );
}
