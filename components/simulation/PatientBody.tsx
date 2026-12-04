import { useFrame } from "@react-three/fiber";
import { type RefObject, useMemo, useRef } from "react";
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

/** Damp toward target along the shortest angular path (radians). */
function dampAngle(
  current: number,
  target: number,
  lambda: number,
  delta: number,
) {
  const diff = Math.atan2(
    Math.sin(target - current),
    Math.cos(target - current),
  );
  return current + diff * (1 - Math.exp(-lambda * delta));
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

function Hand({ side }: { side: "left" | "right" }) {
  const x = side === "right" ? -1 : 1;
  return (
    <group>
      {/* Wrist */}
      <mesh castShadow>
        <sphereGeometry args={[0.042, 12, 12]} />
        <meshPhysicalMaterial color={SKIN} roughness={0.5} />
      </mesh>
      {/* Palm oriented inward toward the body */}
      <mesh position={[0, -0.052, 0.004]} scale={[0.58, 1, 1.25]} castShadow>
        <capsuleGeometry args={[0.036, 0.052, 6, 12]} />
        <meshPhysicalMaterial color={SKIN} roughness={0.48} />
      </mesh>
      {/* Fingers gently curled inward */}
      <group position={[0, -0.095, 0.004]} rotation={[0, 0, x * -0.18]}>
        <mesh position={[0, -0.032, 0.028]} castShadow>
          <capsuleGeometry args={[0.0135, 0.048, 6, 10]} />
          <meshPhysicalMaterial color={SKIN} roughness={0.48} />
        </mesh>
        <mesh position={[0, -0.036, 0.009]} castShadow>
          <capsuleGeometry args={[0.014, 0.054, 6, 10]} />
          <meshPhysicalMaterial color={SKIN} roughness={0.48} />
        </mesh>
        <mesh position={[0, -0.033, -0.01]} castShadow>
          <capsuleGeometry args={[0.0135, 0.048, 6, 10]} />
          <meshPhysicalMaterial color={SKIN} roughness={0.48} />
        </mesh>
        <mesh position={[0, -0.027, -0.027]} castShadow>
          <capsuleGeometry args={[0.012, 0.036, 6, 10]} />
          <meshPhysicalMaterial color={SKIN} roughness={0.48} />
        </mesh>
      </group>
      {/* Thumb angled forward */}
      <group
        position={[x * -0.012, -0.042, 0.038]}
        rotation={[-0.52, 0, x * -0.18]}
      >
        <mesh position={[0, -0.026, 0]} castShadow>
          <capsuleGeometry args={[0.0145, 0.038, 6, 10]} />
          <meshPhysicalMaterial color={SKIN} roughness={0.48} />
        </mesh>
      </group>
    </group>
  );
}

interface ArmProps {
  side: "left" | "right";
  shoulderRef: RefObject<THREE.Group | null>;
  elbowRef: RefObject<THREE.Group | null>;
}

function Arm({ side, shoulderRef, elbowRef }: ArmProps) {
  const x = side === "right" ? -1 : 1;
  return (
    <group
      ref={shoulderRef}
      position={[x * 0.31, 0.9, 0]}
      rotation={[0.06, 0, x * 0.18]}
    >
      {/* Scrub short sleeve */}
      <mesh position={[0, -0.12, 0]} castShadow>
        <capsuleGeometry args={[0.082, 0.15, 8, 14]} />
        <meshPhysicalMaterial color={SCRUB} roughness={0.7} />
      </mesh>
      {/* Lower upper arm */}
      <mesh position={[0, -0.23, 0]} castShadow>
        <capsuleGeometry args={[0.06, 0.12, 8, 14]} />
        <meshPhysicalMaterial color={SKIN} roughness={0.5} />
      </mesh>
      <group
        ref={elbowRef}
        position={[0, -0.32, 0]}
        rotation={[-0.42, 0, x * -0.28]}
      >
        <mesh castShadow>
          <sphereGeometry args={[0.058, 14, 14]} />
          <meshPhysicalMaterial color={SKIN} roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.145, 0]} castShadow>
          <capsuleGeometry args={[0.054, 0.2, 8, 14]} />
          <meshPhysicalMaterial color={SKIN} roughness={0.5} />
        </mesh>
        <group position={[0, -0.285, 0]}>
          <Hand side={side} />
        </group>
      </group>
    </group>
  );
}

interface LegProps {
  side: "left" | "right";
  hipRef: RefObject<THREE.Group | null>;
  kneeRef: RefObject<THREE.Group | null>;
}

function Leg({ side, hipRef, kneeRef }: LegProps) {
  const x = side === "right" ? -1 : 1;
  return (
    <group
      ref={hipRef}
      position={[x * 0.145, 0.02, -0.02]}
      rotation={[-1.42, 0, x * 0.03]}
    >
      <mesh position={[0, -0.17, 0]} castShadow>
        <capsuleGeometry args={[0.095, 0.26, 8, 16]} />
        <meshPhysicalMaterial color={PANTS} roughness={0.75} />
      </mesh>
      <group ref={kneeRef} position={[0, -0.38, 0]} rotation={[0.22, 0, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.078, 14, 14]} />
          <meshPhysicalMaterial color={PANTS} roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.17, 0]} castShadow>
          <capsuleGeometry args={[0.072, 0.24, 8, 14]} />
          <meshPhysicalMaterial color={PANTS} roughness={0.75} />
        </mesh>
        {/* Ankle sock cuff */}
        <mesh position={[0, -0.345, 0]} castShadow>
          <cylinderGeometry args={[0.056, 0.052, 0.045, 14]} />
          <meshPhysicalMaterial color="#e2e8f0" roughness={0.85} />
        </mesh>
        {/* Sculpted shoe */}
        <group position={[0, -0.375, 0.005]}>
          <mesh castShadow>
            <sphereGeometry args={[0.056, 14, 14]} />
            <meshPhysicalMaterial color="#1e293b" roughness={0.8} />
          </mesh>
          <mesh
            position={[0, -0.01, 0.065]}
            rotation={[Math.PI / 2 - 0.1, 0, 0]}
            scale={[1.05, 1, 0.72]}
            castShadow
          >
            <capsuleGeometry args={[0.046, 0.085, 6, 12]} />
            <meshPhysicalMaterial color="#1e293b" roughness={0.8} />
          </mesh>
          <mesh
            position={[0, -0.032, 0.05]}
            rotation={[Math.PI / 2 + 0.06, 0, 0]}
            scale={[1.08, 1.1, 0.34]}
            castShadow
          >
            <capsuleGeometry args={[0.046, 0.06, 6, 12]} />
            <meshPhysicalMaterial color="#0f172a" roughness={0.9} />
          </mesh>
        </group>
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
  const rightHipRef = useRef<THREE.Group>(null);
  const leftHipRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightShoulderRef = useRef<THREE.Group>(null);
  const leftShoulderRef = useRef<THREE.Group>(null);
  const rightElbowRef = useRef<THREE.Group>(null);
  const leftElbowRef = useRef<THREE.Group>(null);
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

    const pitchRad = pitchRef.current?.rotation.x ?? 0;
    const rollRad = rollRef.current?.rotation.z ?? 0;
    const supineT = THREE.MathUtils.clamp(-pitchRad / (Math.PI / 2), 0, 1);

    const targetWorldLegX = THREE.MathUtils.lerp(-1.42, -1.39, supineT);
    const hipFlex = THREE.MathUtils.clamp(
      targetWorldLegX - pitchRad,
      -2.1,
      0.2,
    );
    const kneeFlex = THREE.MathUtils.lerp(0.22, 0.02, supineT);

    const legTargets: Array<{
      xSign: number;
      hip: THREE.Group | null;
      knee: THREE.Group | null;
    }> = [
      { xSign: -1, hip: rightHipRef.current, knee: rightKneeRef.current },
      { xSign: 1, hip: leftHipRef.current, knee: leftKneeRef.current },
    ];

    for (const { xSign, hip, knee } of legTargets) {
      const legUpFactor = THREE.MathUtils.clamp(
        xSign * Math.sin(rollRad),
        0,
        1,
      );
      if (hip) {
        hip.rotation.x = hipFlex;
        hip.rotation.z = xSign * (0.04 - 0.16 * legUpFactor);
      }
      if (knee) {
        knee.rotation.x = kneeFlex;
      }
    }

    const armTargets: Array<{
      xSign: number;
      shoulder: THREE.Group | null;
      elbow: THREE.Group | null;
    }> = [
      {
        xSign: -1,
        shoulder: rightShoulderRef.current,
        elbow: rightElbowRef.current,
      },
      {
        xSign: 1,
        shoulder: leftShoulderRef.current,
        elbow: leftElbowRef.current,
      },
    ];

    for (const { xSign, shoulder, elbow } of armTargets) {
      const downFactor = THREE.MathUtils.clamp(
        -xSign * Math.sin(rollRad),
        0,
        1,
      );
      const upFactor = THREE.MathUtils.clamp(xSign * Math.sin(rollRad), 0, 1);
      if (shoulder) {
        shoulder.rotation.x =
          THREE.MathUtils.lerp(0.06, 0.1, supineT) - 0.72 * downFactor;
        shoulder.rotation.z =
          xSign * (0.2 - 0.02 * supineT - 0.42 * downFactor - 0.12 * upFactor);
      }
      if (elbow) {
        elbow.rotation.x =
          THREE.MathUtils.lerp(-0.46, -0.16, supineT) - 0.25 * downFactor;
        elbow.rotation.z = xSign * (-0.12 + 0.06 * supineT - 0.1 * downFactor);
      }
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

              <Leg side="right" hipRef={rightHipRef} kneeRef={rightKneeRef} />
              <Leg side="left" hipRef={leftHipRef} kneeRef={leftKneeRef} />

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
              <mesh
                position={[0, 0.92, 0]}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <capsuleGeometry args={[0.1, 0.52, 6, 12]} />
                <meshPhysicalMaterial color={SCRUB} roughness={0.7} />
              </mesh>
              <mesh position={[-0.3, 0.9, 0]} castShadow>
                <sphereGeometry args={[0.105, 14, 14]} />
                <meshPhysicalMaterial color={SCRUB} roughness={0.7} />
              </mesh>
              <mesh position={[0.3, 0.9, 0]} castShadow>
                <sphereGeometry args={[0.105, 14, 14]} />
                <meshPhysicalMaterial color={SCRUB} roughness={0.7} />
              </mesh>

              <Arm
                side="right"
                shoulderRef={rightShoulderRef}
                elbowRef={rightElbowRef}
              />
              <Arm
                side="left"
                shoulderRef={leftShoulderRef}
                elbowRef={leftElbowRef}
              />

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
                <mesh geometry={skullGeo} castShadow receiveShadow>
                  <meshPhysicalMaterial
                    color={SKIN}
                    roughness={0.42}
                    clearcoat={0.25}
                    clearcoatRoughness={0.4}
                    sheen={0.4}
                    sheenColor="#f5d0c0"
                  />
                </mesh>

                {showCutaway && (
                  <mesh
                    position={[affectedSign * 0.33, 0.01, 0.03]}
                    rotation={[0, affectedSign * -Math.PI * 0.5, 0]}
                  >
                    <ringGeometry args={[0.08, 0.11, 40]} />
                    <meshStandardMaterial
                      color="#5eead4"
                      emissive="#0f766e"
                      emissiveIntensity={0.5}
                      roughness={0.35}
                      side={THREE.DoubleSide}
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
                  position={[0.14, -0.04, 0.175]}
                  scale={[0.7, 0.65, 0.55]}
                  castShadow
                >
                  <sphereGeometry args={[0.1, 20, 20]} />
                  <meshPhysicalMaterial color={SKIN} roughness={0.5} />
                </mesh>
                <mesh
                  position={[-0.14, -0.04, 0.175]}
                  scale={[0.7, 0.65, 0.55]}
                  castShadow
                >
                  <sphereGeometry args={[0.1, 20, 20]} />
                  <meshPhysicalMaterial color={SKIN} roughness={0.5} />
                </mesh>

                <group position={[0, -0.02, 0.312]}>
                  <mesh rotation={[0.25, 0, 0]} castShadow>
                    <coneGeometry args={[0.032, 0.095, 12]} />
                    <meshPhysicalMaterial color={SKIN} roughness={0.45} />
                  </mesh>
                  <mesh position={[0, -0.038, 0.008]}>
                    <sphereGeometry args={[0.024, 14, 14]} />
                    <meshPhysicalMaterial color={SKIN} roughness={0.48} />
                  </mesh>
                </group>

                <mesh
                  position={[0, -0.145, 0.3]}
                  rotation={[0.15, 0, 0]}
                  scale={[1.2, 0.3, 0.45]}
                >
                  <sphereGeometry args={[0.04, 16, 12]} />
                  <meshPhysicalMaterial
                    color={LIP}
                    roughness={0.35}
                    clearcoat={0.3}
                  />
                </mesh>

                <mesh
                  position={[0.105, 0.108, 0.295]}
                  rotation={[0, 0.12, -0.1]}
                  scale={[1.2, 0.24, 0.42]}
                >
                  <sphereGeometry args={[0.035, 12, 8]} />
                  <meshStandardMaterial color="#4a3728" roughness={0.8} />
                </mesh>
                <mesh
                  position={[-0.105, 0.108, 0.295]}
                  rotation={[0, -0.12, 0.1]}
                  scale={[1.2, 0.24, 0.42]}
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
                  position={[0, 0.14, -0.02]}
                  scale={[0.98, 0.72, 1.02]}
                  castShadow
                >
                  <sphereGeometry args={[0.3, 36, 36]} />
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
