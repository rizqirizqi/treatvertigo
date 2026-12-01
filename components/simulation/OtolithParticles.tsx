import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { gravityAlongPath, samplePath, type CanalPath } from "../../lib/canals";
import type { Pathology } from "../../lib/types";
import { useAppStore } from "../../lib/store";

interface OtolithParticlesProps {
  canal: CanalPath;
  pathology: Pathology;
  labyrinthRef: React.RefObject<THREE.Group | null>;
  highlighted: boolean;
}

const PARTICLE_COUNT = 9;
const SIZES = [0.014, 0.02, 0.016, 0.022, 0.015, 0.019, 0.017, 0.021, 0.014];

function spreadAround(mean: number): number[] {
  return Array.from(
    { length: PARTICLE_COUNT },
    (_, i) => mean + (i - 4) * 0.016,
  );
}

export function OtolithParticles({
  canal,
  pathology,
  labyrinthRef,
  highlighted,
}: OtolithParticlesProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const trailRefs = useRef<(THREE.Mesh | null)[]>([]);
  const particleTs = useRef<number[]>(spreadAround(0.12));
  const velocityRef = useRef(0);
  const lightRef = useRef<THREE.PointLight>(null);
  const wasPlayingTreatment = useRef(false);

  const canalParticleT = useAppStore((s) => s.canalParticleT);
  const setCanalParticleT = useAppStore((s) => s.setCanalParticleT);
  const manualControl = useAppStore((s) => s.manualControl);
  const isPlayingTreatment = useAppStore((s) => s.isPlayingTreatment);
  const phase = useAppStore((s) => s.phase);
  const maneuverSteps = useAppStore((s) => s.maneuverSteps);
  const maneuverStepIndex = useAppStore((s) => s.maneuverStepIndex);

  useEffect(() => {
    if (isPlayingTreatment && !wasPlayingTreatment.current) {
      particleTs.current = spreadAround(canalParticleT);
      velocityRef.current = 0;
    }
    wasPlayingTreatment.current = isPlayingTreatment;
  }, [isPlayingTreatment, canalParticleT]);

  const cupulaPosition = useMemo(
    () => samplePath(canal.points, canal.cupulaIndex / canal.points.length),
    [canal],
  );

  const cupulaTangent = useMemo(() => {
    const t = canal.cupulaIndex / canal.points.length;
    const a = samplePath(canal.points, Math.max(0, t - 0.02));
    const b = samplePath(canal.points, Math.min(1, t + 0.02));
    return b.sub(a).normalize();
  }, [canal]);

  useFrame((_, delta) => {
    if (!highlighted || !groupRef.current) return;

    const worldGravity = new THREE.Vector3(0, -1, 0);
    const matrix = labyrinthRef.current?.matrixWorld ?? new THREE.Matrix4();
    const isTreatment = phase === "treatment" || isPlayingTreatment;
    const isAdhered = pathology === "cupulolithiasis" && !isTreatment;
    const isScrubbingDebris = manualControl === "canal" && !isTreatment;
    const step = maneuverSteps[maneuverStepIndex];
    const treatmentTarget = step?.debrisT;

    if (isAdhered) {
      velocityRef.current = 0;
      particleTs.current = particleTs.current.map(
        (_, i) => canal.cupulaIndex / canal.points.length + i * 0.006,
      );
    } else if (isScrubbingDebris) {
      velocityRef.current = 0;
      particleTs.current = particleTs.current.map(
        (_, i) => canalParticleT + (i - 4) * 0.018,
      );
    } else if (isTreatment && typeof treatmentTarget === "number") {
      const mean =
        particleTs.current.reduce((sum, t) => sum + t, 0) /
        particleTs.current.length;
      const drive = gravityAlongPath(canal.points, mean, worldGravity, matrix);
      // Faster when playing so each CRP step visibly carries debris forward
      const dampRate = isPlayingTreatment ? 2.4 : 1.4;
      const guided = THREE.MathUtils.damp(
        mean,
        treatmentTarget,
        dampRate,
        delta,
      );
      const gravityNudge = drive * 0.4 * delta;
      const nextMean = THREE.MathUtils.clamp(guided + gravityNudge, 0.02, 0.98);

      particleTs.current = spreadAround(nextMean);
      velocityRef.current = (nextMean - mean) / Math.max(delta, 0.001);

      if (Math.abs(nextMean - canalParticleT) > 0.008) {
        setCanalParticleT(nextMean);
      }
    } else {
      const drive = gravityAlongPath(
        canal.points,
        particleTs.current[4] ?? 0.2,
        worldGravity,
        matrix,
      );

      const gravityStrength = 1.35;
      const damping = 0.88;
      velocityRef.current =
        velocityRef.current * damping + drive * gravityStrength * delta;
      velocityRef.current = THREE.MathUtils.clamp(
        velocityRef.current,
        -0.55,
        0.55,
      );

      particleTs.current = particleTs.current.map((t) =>
        THREE.MathUtils.clamp(
          t + velocityRef.current * delta * 1.8,
          0.02,
          0.98,
        ),
      );

      const mean =
        particleTs.current.reduce((sum, t) => sum + t, 0) /
        particleTs.current.length;
      if (Math.abs(mean - canalParticleT) > 0.012) {
        setCanalParticleT(mean);
      }
    }

    const speed = Math.abs(velocityRef.current);
    if (lightRef.current) {
      lightRef.current.intensity = isTreatment ? 0.7 + speed * 0.15 : 0.45;
    }

    particleTs.current.forEach((t, i) => {
      const mesh = meshRefs.current[i];
      if (!mesh) return;
      const clamped = THREE.MathUtils.clamp(t, 0, 1);
      const pos = samplePath(canal.points, clamped);
      mesh.position.copy(pos);
      mesh.rotation.x += delta * (0.8 + i * 0.1 + speed * 0.5);
      mesh.rotation.y += delta * (0.5 + i * 0.07);

      const trail = trailRefs.current[i];
      if (trail) {
        const trailT = THREE.MathUtils.clamp(clamped - 0.035 - i * 0.004, 0, 1);
        trail.position.copy(samplePath(canal.points, trailT));
        trail.visible = isTreatment;
        const mat = trail.material as THREE.MeshBasicMaterial;
        mat.opacity = isTreatment ? 0.35 : 0;
      }
    });
  });

  if (!highlighted) return null;

  const cupulaQuat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    cupulaTangent,
  );

  return (
    <group ref={groupRef}>
      {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
        <group key={i}>
          <mesh
            ref={(el) => {
              trailRefs.current[i] = el;
            }}
            visible={false}
          >
            <sphereGeometry args={[SIZES[i] * 0.7, 8, 8]} />
            <meshBasicMaterial
              color="#fbbf24"
              transparent
              opacity={0.3}
              depthWrite={false}
            />
          </mesh>
          <mesh
            ref={(el) => {
              meshRefs.current[i] = el;
            }}
            castShadow
          >
            <icosahedronGeometry args={[SIZES[i], 0]} />
            <meshPhysicalMaterial
              color={i % 2 === 0 ? "#f59e0b" : "#fbbf24"}
              emissive="#b45309"
              emissiveIntensity={0.55}
              roughness={0.35}
              metalness={0.15}
              clearcoat={0.4}
            />
          </mesh>
        </group>
      ))}

      {pathology === "cupulolithiasis" && (
        <group position={cupulaPosition} quaternion={cupulaQuat}>
          <mesh>
            <cylinderGeometry args={[0.04, 0.04, 0.012, 20]} />
            <meshPhysicalMaterial
              color="#fb7185"
              transparent
              opacity={0.65}
              emissive="#e11d48"
              emissiveIntensity={0.35}
              roughness={0.25}
              transmission={0.2}
            />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <sphereGeometry args={[0.02, 12, 12]} />
            <meshStandardMaterial
              color="#fda4af"
              emissive="#f43f5e"
              emissiveIntensity={0.3}
            />
          </mesh>
        </group>
      )}

      <pointLight
        ref={lightRef}
        color="#f59e0b"
        intensity={0.45}
        distance={0.7}
        decay={2}
      />
    </group>
  );
}
