import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  gravityAlongPath,
  restingCanalT,
  samplePath,
  type CanalPath,
} from "../../lib/canals";
import type { Pathology, Side } from "../../lib/types";
import { useAppStore } from "../../lib/store";

interface OtolithParticlesProps {
  canal: CanalPath;
  pathology: Pathology;
  labyrinthRef: React.RefObject<THREE.Group | null>;
  highlighted: boolean;
  /** Labyrinth ear; changing side must re-trigger debris motion. */
  side?: Side;
}

const PARTICLE_COUNT = 9;
const SIZES = [0.013, 0.018, 0.015, 0.02, 0.014, 0.017, 0.016, 0.019, 0.013];
const RADIAL_ANGLES = [0, 1.1, 2.2, 3.3, 4.4, 5.5, 0.6, 2.8, 4.9];
const RADIAL_RADII = [
  0.005, 0.007, 0.004, 0.008, 0.003, 0.006, 0.007, 0.005, 0.006,
];

function spreadAround(mean: number, minT: number, maxT: number): number[] {
  return Array.from({ length: PARTICLE_COUNT }, (_, i) =>
    THREE.MathUtils.clamp(mean + (i - 4) * 0.011, minT, maxT),
  );
}

const _worldGravity = new THREE.Vector3(0, -1, 0);
const _tangent = new THREE.Vector3();
const _normalA = new THREE.Vector3();
const _normalB = new THREE.Vector3();
const _upFallback = new THREE.Vector3(0, 1, 0);
const _sideFallback = new THREE.Vector3(1, 0, 0);

export function OtolithParticles({
  canal,
  pathology,
  labyrinthRef,
  highlighted,
  side,
}: OtolithParticlesProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const trailRefs = useRef<(THREE.Mesh | null)[]>([]);

  const initialT = restingCanalT(canal.type, pathology);
  const particleTs = useRef<number[]>(spreadAround(initialT, 0.02, 0.98));
  const velocityRef = useRef(0);
  const motionImpulseRef = useRef(0);
  const lightRef = useRef<THREE.PointLight>(null);
  const detachedRef = useRef(false);
  const settledInUtricleRef = useRef(false);
  const prevStepIdRef = useRef<string | null>(null);
  const prevManualRef = useRef<string | null>(null);
  const lastReportedTRef = useRef(initialT);
  const prevScrubTRef = useRef(initialT);

  const setCanalParticleT = useAppStore((s) => s.setCanalParticleT);
  const setDebrisSpeed = useAppStore((s) => s.setDebrisSpeed);
  const phase = useAppStore((s) => s.phase);
  const simulationResetKey = useAppStore((s) => s.simulationResetKey);
  const maneuverSeekKey = useAppStore((s) => s.maneuverSeekKey);

  useEffect(() => {
    const startT = restingCanalT(canal.type, pathology);
    particleTs.current = spreadAround(startT, 0.02, 0.98);
    velocityRef.current = 0;
    // Side/canal re-entry (e.g. Hang R ↔ Hang L) needs a brief impulse —
    // settled debris won't move enough on a small yaw change alone.
    motionImpulseRef.current = 0.28;
    detachedRef.current = false;
    settledInUtricleRef.current = false;
    prevStepIdRef.current = null;
    lastReportedTRef.current = startT;
    prevScrubTRef.current = startT;
    setDebrisSpeed(0.28);
  }, [canal.type, pathology, side, simulationResetKey, setDebrisSpeed]);

  useEffect(() => () => setDebrisSpeed(0), [setDebrisSpeed]);

  useEffect(() => {
    if (maneuverSeekKey === 0) return;
    const {
      canalParticleT: seekT,
      diagnosis: liveDiagnosis,
      maneuverStepIndex: seekIndex,
      maneuverSteps: seekSteps,
    } = useAppStore.getState();
    const seekStep = seekSteps[seekIndex];
    const t = seekStep?.debrisT ?? seekT;
    const jump = Math.abs(t - lastReportedTRef.current);
    particleTs.current = spreadAround(t, 0.02, 0.98);
    velocityRef.current = 0;
    // Large debris teleports (step seek) count as a brief motion bout
    motionImpulseRef.current = jump > 0.06 ? Math.min(0.42, jump * 1.8) : 0;
    lastReportedTRef.current = t;
    prevScrubTRef.current = t;
    settledInUtricleRef.current = t >= 0.93;
    prevStepIdRef.current = seekStep?.id ?? null;
    if (pathology === "cupulolithiasis") {
      const treatment = liveDiagnosis?.treatment;
      if (treatment === "semont") detachedRef.current = seekIndex >= 2;
      else if (treatment === "modified_gufoni")
        detachedRef.current = seekIndex >= 1;
      else detachedRef.current = seekIndex >= 1;
    } else {
      detachedRef.current = true;
    }
  }, [maneuverSeekKey, pathology]);

  const cupulaPosition = useMemo(
    () => samplePath(canal.points, canal.cupulaT),
    [canal],
  );

  const cupulaTangent = useMemo(() => {
    const a = samplePath(canal.points, Math.max(0, canal.cupulaT - 0.02));
    const b = samplePath(canal.points, Math.min(1, canal.cupulaT + 0.02));
    return b.sub(a).normalize();
  }, [canal]);

  useFrame((_, rawDelta) => {
    if (!highlighted || !groupRef.current) return;

    const delta = Math.min(rawDelta, 0.05);
    const {
      diagnosis,
      isPlayingTreatment,
      maneuverSteps,
      maneuverStepIndex,
      manualControl: liveManual,
      canalParticleT: storeT,
    } = useAppStore.getState();

    labyrinthRef.current?.updateWorldMatrix(true, false);
    const matrix = labyrinthRef.current?.matrixWorld ?? new THREE.Matrix4();

    const isTreatment = phase === "treatment" || isPlayingTreatment;
    const step = maneuverSteps[maneuverStepIndex];
    const stepId = step?.id ?? null;
    const isCupulolithiasis = pathology === "cupulolithiasis";
    const cupulaBarrierT = canal.cupulaT + 0.015;
    const isScrubbingDebris = liveManual === "canal";

    // Sync particle positions if user just resumed gravity after manual scrub
    if (prevManualRef.current === "canal" && liveManual !== "canal") {
      particleTs.current = spreadAround(storeT, 0.02, 0.98);
      velocityRef.current = 0;
      if (storeT < 0.9) settledInUtricleRef.current = false;
      if (isCupulolithiasis && storeT > canal.cupulaT + 0.04) {
        detachedRef.current = true;
      }
    }
    prevManualRef.current = liveManual;

    // Handle cupulolithiasis detachment & Semont brisk swing momentum
    if (isTreatment && isCupulolithiasis && step) {
      if (
        diagnosis?.treatment === "semont" &&
        maneuverStepIndex >= 2 &&
        !detachedRef.current
      ) {
        detachedRef.current = true;
        velocityRef.current = 0.22;
      }
      if (
        diagnosis?.treatment === "semont" &&
        stepId === "semont-4" &&
        prevStepIdRef.current !== "semont-4"
      ) {
        // Brisk 180° flip imparts tangential momentum over the posterolateral crest
        const currentMean =
          particleTs.current.reduce((s, v) => s + v, 0) / PARTICLE_COUNT;
        if (currentMean < 0.58) {
          particleTs.current = spreadAround(
            Math.max(currentMean, 0.54),
            cupulaBarrierT,
            0.98,
          );
        }
        velocityRef.current = 0.38;
      }
      if (
        diagnosis?.treatment === "modified_gufoni" &&
        maneuverStepIndex >= 1 &&
        !detachedRef.current
      ) {
        detachedRef.current = true;
        // Detached lateral cupular debris moves into the posterior-lateral arm
        particleTs.current = spreadAround(0.62, cupulaBarrierT, 0.98);
        velocityRef.current = 0.18;
      }
    }
    prevStepIdRef.current = stepId;

    const isAdhered =
      isCupulolithiasis && (!isTreatment || !detachedRef.current);

    let scrubSpeed = 0;
    if (isScrubbingDebris) {
      scrubSpeed =
        Math.abs(storeT - prevScrubTRef.current) / Math.max(delta, 1e-4);
      velocityRef.current = 0;
      settledInUtricleRef.current = storeT >= 0.93 && isTreatment;
      particleTs.current = spreadAround(storeT, 0.02, 0.98);
    } else if (isAdhered) {
      const drive = gravityAlongPath(
        canal.points,
        canal.cupulaT,
        _worldGravity,
        matrix,
      );
      velocityRef.current = 0;
      const cupulaFlex = canal.cupulaT + drive * 0.012;
      particleTs.current = Array.from({ length: PARTICLE_COUNT }, (_, i) =>
        THREE.MathUtils.clamp(cupulaFlex + (i - 4) * 0.004, 0.02, 0.98),
      );
    } else if (settledInUtricleRef.current && isTreatment) {
      velocityRef.current = 0;
      const mean =
        particleTs.current.reduce((sum, t) => sum + t, 0) / PARTICLE_COUNT;
      const settledMean = THREE.MathUtils.damp(mean, 0.97, 3.2, delta);
      particleTs.current = spreadAround(settledMean, 0.92, 0.99);
      if (Math.abs(settledMean - lastReportedTRef.current) > 0.012) {
        lastReportedTRef.current = settledMean;
        setCanalParticleT(settledMean);
      }
    } else {
      // Pure 3D gravity along the canal path
      const mean =
        particleTs.current.reduce((sum, t) => sum + t, 0) / PARTICLE_COUNT;
      const drive = gravityAlongPath(canal.points, mean, _worldGravity, matrix);

      const gravityAccel = 1.65;
      const damp = Math.exp(-5.0 * delta);
      velocityRef.current =
        velocityRef.current * damp + drive * gravityAccel * delta;
      velocityRef.current = THREE.MathUtils.clamp(
        velocityRef.current,
        -0.45,
        0.45,
      );

      const minT = cupulaBarrierT;
      const maxT = 0.98;
      particleTs.current = particleTs.current.map((t) =>
        THREE.MathUtils.clamp(t + velocityRef.current * delta, minT, maxT),
      );

      const nextMean =
        particleTs.current.reduce((sum, t) => sum + t, 0) / PARTICLE_COUNT;

      // Once debris exits through the common crus / canal opening into the utricle
      // during treatment, it settles onto the utricular macula floor.
      if (isTreatment && nextMean >= 0.92) {
        settledInUtricleRef.current = true;
      }

      if (Math.abs(nextMean - lastReportedTRef.current) > 0.012) {
        lastReportedTRef.current = nextMean;
        setCanalParticleT(nextMean);
      }
    }

    prevScrubTRef.current = isScrubbingDebris ? storeT : prevScrubTRef.current;
    motionImpulseRef.current = Math.max(
      0,
      motionImpulseRef.current - delta * 0.55,
    );
    const speed = Math.max(
      Math.abs(velocityRef.current),
      scrubSpeed * 0.45,
      motionImpulseRef.current,
    );
    setDebrisSpeed(speed);
    if (lightRef.current) {
      const meanPos = samplePath(
        canal.points,
        particleTs.current[4] ?? initialT,
      );
      lightRef.current.position.copy(meanPos);
      lightRef.current.intensity = isTreatment ? 0.65 + speed * 0.4 : 0.45;
    }

    // Position each otolith particle with a subtle radial lumen offset
    particleTs.current.forEach((t, i) => {
      const mesh = meshRefs.current[i];
      if (!mesh) return;
      const clamped = THREE.MathUtils.clamp(t, 0, 1);
      const centerPos = samplePath(canal.points, clamped);

      const pA = samplePath(canal.points, Math.max(0, clamped - 0.015));
      const pB = samplePath(canal.points, Math.min(1, clamped + 0.015));
      _tangent.copy(pB).sub(pA);
      if (_tangent.lengthSq() > 1e-8) {
        _tangent.normalize();
        const refAxis =
          Math.abs(_tangent.dot(_upFallback)) < 0.9
            ? _upFallback
            : _sideFallback;
        _normalA.crossVectors(_tangent, refAxis).normalize();
        _normalB.crossVectors(_tangent, _normalA).normalize();
        const angle = RADIAL_ANGLES[i];
        const radius = RADIAL_RADII[i];
        centerPos
          .addScaledVector(_normalA, Math.cos(angle) * radius)
          .addScaledVector(_normalB, Math.sin(angle) * radius);
      }

      mesh.position.copy(centerPos);
      mesh.rotation.x += delta * (0.6 + i * 0.1 + speed * 3.2);
      mesh.rotation.y += delta * (0.4 + i * 0.07 + speed * 2.1);

      const trail = trailRefs.current[i];
      if (trail) {
        const showTrail = speed > 0.04 && !isAdhered;
        const trailDir = velocityRef.current >= 0 ? -1 : 1;
        const trailT = THREE.MathUtils.clamp(
          clamped + trailDir * (0.028 + i * 0.003),
          0,
          1,
        );
        trail.position.copy(samplePath(canal.points, trailT));
        trail.visible = showTrail;
        const mat = trail.material as THREE.MeshBasicMaterial;
        mat.opacity = showTrail ? Math.min(0.42, speed * 1.4) : 0;
      }
    });
  });

  if (!highlighted) return null;

  // Prefer arrays over THREE class instances for R3F props — esm.sh can
  // resolve a different three for fiber than for app imports.
  const cupulaQuat = new THREE.Quaternion()
    .setFromUnitVectors(new THREE.Vector3(0, 1, 0), cupulaTangent)
    .toArray() as [number, number, number, number];
  const isCupulolithiasis = pathology === "cupulolithiasis";

  return (
    <group ref={groupRef}>
      {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
        <group key={i}>
          <mesh
            ref={(el) => {
              trailRefs.current[i] = el;
            }}
            visible={false}
            renderOrder={1}
          >
            <sphereGeometry args={[SIZES[i] * 0.65, 8, 8]} />
            <meshBasicMaterial
              color="#fbbf24"
              transparent
              opacity={0.35}
              depthWrite={false}
            />
          </mesh>
          <mesh
            ref={(el) => {
              meshRefs.current[i] = el;
            }}
            renderOrder={1}
          >
            <icosahedronGeometry args={[SIZES[i], 0]} />
            <meshPhysicalMaterial
              color={i % 2 === 0 ? "#f59e0b" : "#fde047"}
              emissive="#d97706"
              emissiveIntensity={0.85}
              roughness={0.28}
              metalness={0.15}
              clearcoat={0.5}
            />
          </mesh>
        </group>
      ))}

      {/* Cupula barrier inside the ampulla */}
      <group
        position={[cupulaPosition.x, cupulaPosition.y, cupulaPosition.z]}
        quaternion={cupulaQuat}
      >
        <mesh renderOrder={2}>
          <cylinderGeometry args={[0.032, 0.032, 0.01, 20]} />
          <meshPhysicalMaterial
            color={isCupulolithiasis ? "#fb7185" : "#99f6e4"}
            transparent
            opacity={isCupulolithiasis ? 0.65 : 0.35}
            emissive={isCupulolithiasis ? "#e11d48" : "#14b8a6"}
            emissiveIntensity={isCupulolithiasis ? 0.45 : 0.2}
            roughness={0.25}
            depthWrite={false}
          />
        </mesh>
        {isCupulolithiasis && (
          <mesh position={[0, 0.008, 0]} renderOrder={1}>
            <sphereGeometry args={[0.018, 12, 12]} />
            <meshStandardMaterial
              color="#fda4af"
              emissive="#f43f5e"
              emissiveIntensity={0.4}
            />
          </mesh>
        )}
      </group>

      <pointLight
        ref={lightRef}
        color="#f59e0b"
        intensity={0.45}
        distance={0.65}
        decay={2}
      />
    </group>
  );
}
