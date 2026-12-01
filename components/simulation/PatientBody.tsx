import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { headPoseToQuaternion } from "../../lib/poseMath";
import type { CanalType, Pathology, Side } from "../../lib/types";
import { useAppStore } from "../../lib/store";
import { NystagmusEyes } from "./NystagmusEyes";
import { VestibularLabyrinth } from "./VestibularLabyrinth";

interface PatientBodyProps {
  side: Side;
  activeCanal: CanalType | null;
  pathology: Pathology | null;
  showCutaway?: boolean;
}

const SKIN = "#e8b4a0";
const SKIN_SHADOW = "#c98978";
const LIP = "#c97b7b";
const SCRUB = "#0f766e";
const SCRUB_LIGHT = "#14b8a6";
const PANTS = "#115e59";

const _headTarget = new THREE.Quaternion();

function degToRad(value: number) {
  return THREE.MathUtils.degToRad(value);
}

function dampAngle(
  current: number,
  target: number,
  lambda: number,
  delta: number,
) {
  return THREE.MathUtils.damp(current, target, lambda, delta);
}

/**
 * Patient faces +Z (toward camera). Anatomical right = −X, left = +X
 * (same as looking at a person facing you).
 */
function Ear({ side }: { side: "left" | "right" }) {
  const x = side === "right" ? -1 : 1;
  return (
    <group
      position={[x * 0.3, -0.02, 0.02]}
      rotation={[0, x * -0.15, x * -0.08]}
    >
      <mesh castShadow>
        <sphereGeometry args={[0.055, 20, 20]} />
        <meshPhysicalMaterial color={SKIN} roughness={0.55} clearcoat={0.15} />
      </mesh>
      <mesh position={[x * -0.01, 0.02, 0]} scale={[0.55, 0.9, 0.35]}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshPhysicalMaterial color={SKIN_SHADOW} roughness={0.6} />
      </mesh>
      <mesh position={[x * 0.01, -0.01, 0.01]} scale={[0.4, 0.55, 0.25]}>
        <sphereGeometry args={[0.04, 12, 12]} />
        <meshPhysicalMaterial color={SKIN} roughness={0.5} />
      </mesh>
    </group>
  );
}

function Arm({ side }: { side: "left" | "right" }) {
  const x = side === "right" ? -1 : 1;
  return (
    <group position={[x * 0.32, 0.9, 0]} rotation={[0.15, 0, x * -0.45]}>
      <mesh position={[0, -0.16, 0]} castShadow>
        <capsuleGeometry args={[0.085, 0.22, 6, 14]} />
        <meshPhysicalMaterial color={SCRUB} roughness={0.7} />
      </mesh>
      <group position={[0, -0.34, 0]} rotation={[0.35, 0, x * 0.1]}>
        <mesh castShadow>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshPhysicalMaterial color={SCRUB} roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.18, 0]} castShadow>
          <capsuleGeometry args={[0.065, 0.2, 6, 12]} />
          <meshPhysicalMaterial color={SKIN} roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.34, 0.02]} castShadow>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshPhysicalMaterial color={SKIN} roughness={0.48} />
        </mesh>
      </group>
    </group>
  );
}

function Leg({ side }: { side: "left" | "right" }) {
  const x = side === "right" ? -1 : 1;
  return (
    <group position={[x * 0.13, 0.02, 0]} rotation={[0.12, 0, x * 0.04]}>
      <mesh position={[0, -0.22, 0]} castShadow>
        <capsuleGeometry args={[0.1, 0.28, 6, 14]} />
        <meshPhysicalMaterial color={PANTS} roughness={0.75} />
      </mesh>
      <group position={[0, -0.44, 0]} rotation={[0.28, 0, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.085, 12, 12]} />
          <meshPhysicalMaterial color={PANTS} roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.22, 0]} castShadow>
          <capsuleGeometry args={[0.08, 0.26, 6, 12]} />
          <meshPhysicalMaterial color={PANTS} roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.42, 0.06]} rotation={[1.1, 0, 0]} castShadow>
          <capsuleGeometry args={[0.05, 0.14, 6, 10]} />
          <meshPhysicalMaterial color="#1e293b" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

export function PatientBody({
  side,
  activeCanal,
  pathology,
  showCutaway = true,
}: PatientBodyProps) {
  // Nested axes: pitch (X) inside, roll (Z) outside → after lie-back, roll is table log-roll (Z), not yaw (Y)
  const pitchRef = useRef<THREE.Group>(null);
  const yawRef = useRef<THREE.Group>(null);
  const rollRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const headPose = useAppStore((s) => s.headPose);
  const bodyPose = useAppStore((s) => s.bodyPose);
  // Anatomical: patient's right = −X when facing the camera (+Z)
  const affectedSign = side === "right" ? -1 : 1;

  const skullGeo = useMemo(() => {
    const geo = new THREE.SphereGeometry(0.33, 48, 48);
    geo.scale(0.92, 1.05, 1.0);
    return geo;
  }, []);

  const jawGeo = useMemo(() => {
    const geo = new THREE.SphereGeometry(0.2, 32, 32);
    geo.scale(0.95, 0.7, 0.85);
    return geo;
  }, []);

  useFrame((_, delta) => {
    if (pitchRef.current) {
      pitchRef.current.rotation.x = dampAngle(
        pitchRef.current.rotation.x,
        degToRad(bodyPose.pitch),
        5.5,
        delta,
      );
    }
    if (yawRef.current) {
      yawRef.current.rotation.y = dampAngle(
        yawRef.current.rotation.y,
        degToRad(bodyPose.yaw),
        5.5,
        delta,
      );
    }
    if (rollRef.current) {
      rollRef.current.rotation.z = dampAngle(
        rollRef.current.rotation.z,
        degToRad(bodyPose.roll),
        5.5,
        delta,
      );
    }

    if (headRef.current) {
      const t = 1 - Math.exp(-6 * delta);
      headPoseToQuaternion(headPose, _headTarget);
      headRef.current.quaternion.slerp(_headTarget, t);
    }
  });

  return (
    <group position={[0, -0.15, 0]}>
      {/* Exam table surface */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.02, 0.15]}
        receiveShadow
      >
        <planeGeometry args={[2.4, 3.2]} />
        <meshStandardMaterial color="#dbeafe" roughness={0.88} />
      </mesh>
      <mesh position={[0, -0.06, 0.15]} castShadow>
        <boxGeometry args={[2.2, 0.12, 3.0]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.7} />
      </mesh>

      {/* Hip pivot: roll(Z) → yaw(Y) → pitch(X). Roll outside pitch = side roll on table axis. */}
      <group position={[0, 0.28, 0]}>
        <group ref={rollRef}>
          <group ref={yawRef}>
            <group ref={pitchRef}>
              {/* Pelvis / hips */}
              <mesh position={[0, 0.08, 0]} castShadow>
                <capsuleGeometry args={[0.22, 0.12, 8, 16]} />
                <meshPhysicalMaterial color={PANTS} roughness={0.75} />
              </mesh>

              <Leg side="right" />
              <Leg side="left" />

              {/* Torso / scrub top */}
              <mesh position={[0, 0.55, 0]} castShadow>
                <capsuleGeometry args={[0.3, 0.55, 10, 24]} />
                <meshPhysicalMaterial
                  color={SCRUB}
                  roughness={0.7}
                  clearcoat={0.05}
                />
              </mesh>
              <mesh position={[0, 0.92, 0.02]} castShadow>
                <boxGeometry args={[0.48, 0.08, 0.26]} />
                <meshPhysicalMaterial color={SCRUB_LIGHT} roughness={0.65} />
              </mesh>

              {/* Shoulder bridge so arms read as attached */}
              <mesh position={[0, 0.92, 0]} castShadow>
                <capsuleGeometry args={[0.12, 0.42, 6, 12]} />
                <meshPhysicalMaterial color={SCRUB} roughness={0.7} />
              </mesh>

              <Arm side="right" />
              <Arm side="left" />

              {/* Collar / neck */}
              <mesh position={[0, 1.05, 0]} castShadow>
                <cylinderGeometry args={[0.15, 0.18, 0.08, 24]} />
                <meshPhysicalMaterial color={SCRUB_LIGHT} roughness={0.65} />
              </mesh>
              <mesh position={[0, 1.18, 0]} castShadow>
                <cylinderGeometry args={[0.11, 0.13, 0.2, 24]} />
                <meshPhysicalMaterial
                  color={SKIN}
                  roughness={0.45}
                  clearcoat={0.2}
                  sheen={0.3}
                  sheenColor={SKIN_SHADOW}
                />
              </mesh>

              {/* Head — cervical motion relative to torso */}
              <group ref={headRef} position={[0, 1.4, 0]}>
                <mesh geometry={skullGeo} castShadow>
                  <meshPhysicalMaterial
                    color={SKIN}
                    roughness={0.42}
                    clearcoat={0.25}
                    clearcoatRoughness={0.4}
                    sheen={0.4}
                    sheenColor="#f5d0c0"
                    transparent={showCutaway}
                    opacity={showCutaway ? 0.92 : 1}
                    transmission={showCutaway ? 0.08 : 0}
                    thickness={0.4}
                  />
                </mesh>

                {showCutaway && (
                  <mesh
                    position={[affectedSign * 0.18, 0.02, 0]}
                    scale={[0.55, 0.7, 0.7]}
                  >
                    <sphereGeometry args={[0.28, 32, 32]} />
                    <meshPhysicalMaterial
                      color="#99f6e4"
                      transparent
                      opacity={0.12}
                      transmission={0.85}
                      thickness={0.6}
                      roughness={0.05}
                      metalness={0}
                      depthWrite={false}
                    />
                  </mesh>
                )}

                <mesh geometry={jawGeo} position={[0, -0.18, 0.04]} castShadow>
                  <meshPhysicalMaterial
                    color={SKIN}
                    roughness={0.48}
                    clearcoat={0.15}
                  />
                </mesh>

                <mesh
                  position={[0.14, -0.04, 0.16]}
                  scale={[0.7, 0.65, 0.55]}
                  castShadow
                >
                  <sphereGeometry args={[0.1, 20, 20]} />
                  <meshPhysicalMaterial color={SKIN} roughness={0.5} />
                </mesh>
                <mesh
                  position={[-0.14, -0.04, 0.16]}
                  scale={[0.7, 0.65, 0.55]}
                  castShadow
                >
                  <sphereGeometry args={[0.1, 20, 20]} />
                  <meshPhysicalMaterial color={SKIN} roughness={0.5} />
                </mesh>

                <group position={[0, -0.02, 0.3]}>
                  <mesh rotation={[0.25, 0, 0]} castShadow>
                    <coneGeometry args={[0.035, 0.1, 12]} />
                    <meshPhysicalMaterial color={SKIN} roughness={0.45} />
                  </mesh>
                  <mesh position={[0, -0.04, 0.01]}>
                    <sphereGeometry args={[0.028, 14, 14]} />
                    <meshPhysicalMaterial color={SKIN_SHADOW} roughness={0.5} />
                  </mesh>
                </group>

                <mesh
                  position={[0, -0.14, 0.28]}
                  rotation={[0.15, 0, 0]}
                  scale={[1.2, 0.35, 0.5]}
                >
                  <sphereGeometry args={[0.04, 16, 12]} />
                  <meshPhysicalMaterial
                    color={LIP}
                    roughness={0.35}
                    clearcoat={0.3}
                  />
                </mesh>

                <mesh
                  position={[0.1, 0.1, 0.27]}
                  rotation={[0, 0, -0.12]}
                  scale={[1.2, 0.25, 0.4]}
                >
                  <sphereGeometry args={[0.035, 12, 8]} />
                  <meshStandardMaterial color="#4a3728" roughness={0.8} />
                </mesh>
                <mesh
                  position={[-0.1, 0.1, 0.27]}
                  rotation={[0, 0, 0.12]}
                  scale={[1.2, 0.25, 0.4]}
                >
                  <sphereGeometry args={[0.035, 12, 8]} />
                  <meshStandardMaterial color="#4a3728" roughness={0.8} />
                </mesh>

                <NystagmusEyes
                  side={side}
                  canal={activeCanal}
                  pathology={pathology}
                />
                <Ear side="right" />
                <Ear side="left" />

                <mesh
                  position={[0, 0.12, -0.04]}
                  scale={[0.95, 0.85, 0.95]}
                  castShadow
                >
                  <sphereGeometry
                    args={[0.3, 36, 36, 0, Math.PI * 2, 0, Math.PI * 0.58]}
                  />
                  <meshPhysicalMaterial color="#2c2118" roughness={0.85} />
                </mesh>

                <mesh
                  position={[affectedSign * 0.32, 0, 0.02]}
                  rotation={[0, affectedSign * Math.PI * 0.5, 0]}
                >
                  <torusGeometry args={[0.09, 0.008, 12, 40]} />
                  <meshStandardMaterial
                    color="#22d3ee"
                    emissive="#0891b2"
                    emissiveIntensity={0.8}
                    transparent
                    opacity={0.85}
                  />
                </mesh>

                <VestibularLabyrinth
                  side={side}
                  activeCanal={activeCanal}
                  pathology={pathology}
                  expanded={showCutaway}
                />
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
