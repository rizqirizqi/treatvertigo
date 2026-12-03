import { ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  commonCrusTop,
  createLabyrinthPaths,
  samplePath,
  utriclePosition,
} from "../../lib/canals";
import type { CanalType, Pathology, Side } from "../../lib/types";
import { useAppStore } from "../../lib/store";
import { OtolithParticles } from "./OtolithParticles";

interface VestibularLabyrinthProps {
  side: Side;
  activeCanal: CanalType | null;
  pathology: Pathology | null;
  expanded?: boolean;
}

function CanalTube({
  type,
  points,
  cupulaT,
  color,
  active,
  selected,
  onSelect,
  onDragStart,
}: {
  type: CanalType;
  points: THREE.Vector3[];
  cupulaT: number;
  color: string;
  active: boolean;
  selected: boolean;
  onSelect: (type: CanalType) => void;
  onDragStart: (event: ThreeEvent<PointerEvent>) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const { gl } = useThree();
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.4),
    [points],
  );

  const ampullaPos = useMemo(
    () => samplePath(points, cupulaT),
    [points, cupulaT],
  );
  const emphasized = active || selected || hovered;
  const outerRadius = emphasized ? 0.036 : 0.025;
  const lumenRadius = emphasized ? 0.016 : 0.01;
  const rimRadius = emphasized ? 0.041 : 0.028;

  return (
    <group
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        gl.domElement.style.cursor = "grab";
      }}
      onPointerOut={() => {
        setHovered(false);
        if (!useAppStore.getState().isDraggingCanal) {
          gl.domElement.style.cursor = "auto";
        }
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        // R3F stopPropagation alone does not block native canvas listeners
        // (OrbitControls). Stop them so head/canal drag does not orbit the camera.
        e.nativeEvent.stopImmediatePropagation();
        onSelect(type);
        onDragStart(e);
      }}
    >
      {/* Invisible fat hit tube for easier selection */}
      <mesh visible={false}>
        <tubeGeometry args={[curve, 64, 0.075, 8, false]} />
        <meshBasicMaterial />
      </mesh>

      {/* Soft outer rim for canal silhouette */}
      <mesh renderOrder={3}>
        <tubeGeometry args={[curve, 112, rimRadius, 16, false]} />
        <meshPhysicalMaterial
          color={color}
          transparent
          opacity={emphasized ? 0.22 : 0.14}
          roughness={0.35}
          metalness={0.05}
          emissive={color}
          emissiveIntensity={selected ? 0.4 : emphasized ? 0.22 : 0.1}
          depthWrite={false}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Translucent glass duct wall so particles remain crisp inside */}
      <mesh renderOrder={3}>
        <tubeGeometry args={[curve, 112, outerRadius, 16, false]} />
        <meshPhysicalMaterial
          color={color}
          transparent
          opacity={emphasized ? 0.34 : 0.38}
          roughness={0.18}
          metalness={0.05}
          clearcoat={0.6}
          clearcoatRoughness={0.2}
          emissive={color}
          emissiveIntensity={selected ? 0.38 : emphasized ? 0.24 : 0.12}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Subtle endolymph lumen core */}
      <mesh renderOrder={2}>
        <tubeGeometry args={[curve, 96, lumenRadius, 12, false]} />
        <meshPhysicalMaterial
          color={emphasized ? "#f0fdfa" : "#ccfbf1"}
          transparent
          opacity={emphasized ? 0.16 : 0.14}
          roughness={0.25}
          emissive={color}
          emissiveIntensity={emphasized ? 0.12 : 0.05}
          depthWrite={false}
        />
      </mesh>

      {/* Ampulla bulge */}
      <mesh
        position={[ampullaPos.x, ampullaPos.y, ampullaPos.z]}
        renderOrder={3}
      >
        <sphereGeometry args={[emphasized ? 0.055 : 0.04, 24, 24]} />
        <meshPhysicalMaterial
          color={color}
          transparent
          opacity={emphasized ? 0.42 : 0.45}
          roughness={0.18}
          clearcoat={0.5}
          emissive={color}
          emissiveIntensity={selected ? 0.45 : emphasized ? 0.28 : 0.14}
          depthWrite={false}
        />
      </mesh>

      {selected && (
        <mesh
          position={[ampullaPos.x, ampullaPos.y, ampullaPos.z]}
          renderOrder={4}
        >
          <ringGeometry args={[0.072, 0.088, 36]} />
          <meshBasicMaterial
            color="#ffffff"
            transparent
            opacity={0.85}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

function VestibuleCore({
  side,
  pulse,
  utricleResolved,
}: {
  side: Side;
  pulse: boolean;
  utricleResolved: boolean;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const utriclePos = useMemo(() => utriclePosition(), []);
  const crusPos = useMemo(() => {
    const top = commonCrusTop(side);
    return top.clone().lerp(utriclePos, 0.5);
  }, [side, utriclePos]);

  useFrame(({ clock }) => {
    if (!ref.current || !pulse) return;
    const s = 1 + Math.sin(clock.elapsedTime * 2.2) * 0.04;
    ref.current.scale.setScalar(s);
  });

  return (
    <group>
      {/* Vestibule chamber */}
      <mesh ref={ref} position={[0, 0, 0]} renderOrder={3}>
        <sphereGeometry args={[0.105, 32, 32]} />
        <meshPhysicalMaterial
          color="#5eead4"
          transparent
          opacity={0.32}
          roughness={0.22}
          clearcoat={0.35}
          emissive="#14b8a6"
          emissiveIntensity={0.2}
          depthWrite={false}
        />
      </mesh>
      {/* Utricle (target home for repositioned debris) */}
      <mesh
        position={[utriclePos.x, utriclePos.y, utriclePos.z]}
        renderOrder={3}
      >
        <sphereGeometry args={[0.068, 24, 24]} />
        <meshPhysicalMaterial
          color={utricleResolved ? "#4ade80" : "#99f6e4"}
          transparent
          opacity={utricleResolved ? 0.52 : 0.42}
          roughness={0.25}
          emissive={utricleResolved ? "#16a34a" : "#2dd4bf"}
          emissiveIntensity={utricleResolved ? 0.55 : 0.25}
          depthWrite={false}
        />
      </mesh>
      {/* Saccule */}
      <mesh position={[0, -0.055, 0.015]} renderOrder={3}>
        <sphereGeometry args={[0.042, 20, 20]} />
        <meshPhysicalMaterial
          color="#2dd4bf"
          transparent
          opacity={0.36}
          roughness={0.32}
          emissive="#0d9488"
          emissiveIntensity={0.18}
          depthWrite={false}
        />
      </mesh>
      {/* Common crus junction marker */}
      <mesh position={[crusPos.x, crusPos.y, crusPos.z]} renderOrder={3}>
        <sphereGeometry args={[0.032, 16, 16]} />
        <meshPhysicalMaterial
          color="#6ee7b7"
          transparent
          opacity={0.28}
          roughness={0.25}
          emissive="#34d399"
          emissiveIntensity={0.15}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export function VestibularLabyrinth({
  side,
  activeCanal,
  pathology,
  expanded = false,
}: VestibularLabyrinthProps) {
  const groupRef = useRef<THREE.Group>(null);
  const paths = useMemo(() => createLabyrinthPaths(side), [side]);
  const scale = expanded ? 0.95 : 0.5;
  const dragOrigin = useRef<{
    x: number;
    y: number;
    pitch: number;
    yaw: number;
    roll: number;
  } | null>(null);

  const selectedCanal = useAppStore((s) => s.selectedCanal);
  const setSelectedCanal = useAppStore((s) => s.setSelectedCanal);
  const setDraggingCanal = useAppStore((s) => s.setDraggingCanal);
  const setHeadPose = useAppStore((s) => s.setHeadPose);
  const canalParticleT = useAppStore((s) => s.canalParticleT);
  const phase = useAppStore((s) => s.phase);
  const { gl } = useThree();

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      if (!dragOrigin.current) return;

      const dx = event.clientX - dragOrigin.current.x;
      const dy = event.clientY - dragOrigin.current.y;
      const sensitivity = 0.35;

      // Vertical drag → nod (pitch), horizontal → turn (yaw)
      // Hold Shift → tilt (roll) from horizontal drag
      if (event.shiftKey) {
        setHeadPose({
          pitch: dragOrigin.current.pitch,
          yaw: dragOrigin.current.yaw,
          roll: THREE.MathUtils.clamp(
            dragOrigin.current.roll + dx * sensitivity,
            -180,
            180,
          ),
        });
        return;
      }

      setHeadPose({
        pitch: THREE.MathUtils.clamp(
          dragOrigin.current.pitch - dy * sensitivity,
          -150,
          40,
        ),
        yaw: THREE.MathUtils.clamp(
          dragOrigin.current.yaw + dx * sensitivity,
          -120,
          120,
        ),
        roll: dragOrigin.current.roll,
      });
    }

    function handlePointerUp() {
      if (!dragOrigin.current) return;
      dragOrigin.current = null;
      setDraggingCanal(false);
      gl.domElement.style.cursor = "auto";
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [gl, setDraggingCanal, setHeadPose]);

  function handleSelect(type: CanalType) {
    setSelectedCanal(type);
  }

  function handleDragStart(event: ThreeEvent<PointerEvent>) {
    const pose = useAppStore.getState().headPose;
    dragOrigin.current = {
      x: event.clientX,
      y: event.clientY,
      pitch: pose.pitch,
      yaw: pose.yaw,
      roll: pose.roll,
    };
    setDraggingCanal(true);
    gl.domElement.style.cursor = "grabbing";
  }

  // Patient faces +Z: anatomical right ear is on −X (viewer's left)
  const xSign = side === "right" ? -1 : 1;
  const particleCanal = activeCanal ?? selectedCanal;
  const effectivePathology: Pathology = pathology ?? "canalithiasis";
  const utricleResolved = phase === "treatment" && canalParticleT >= 0.91;

  return (
    <group
      ref={groupRef}
      position={[xSign * (expanded ? 0.48 : 0.26), 0.02, 0.04]}
      scale={[scale, scale, scale]}
    >
      <VestibuleCore
        side={side}
        pulse={Boolean(activeCanal || selectedCanal)}
        utricleResolved={utricleResolved}
      />

      {paths.map((canal) => (
        <group key={canal.type}>
          <CanalTube
            type={canal.type}
            points={canal.points}
            cupulaT={canal.cupulaT}
            color={canal.color}
            active={activeCanal === canal.type}
            selected={selectedCanal === canal.type}
            onSelect={handleSelect}
            onDragStart={handleDragStart}
          />
          {particleCanal === canal.type && (
            <OtolithParticles
              canal={canal}
              pathology={effectivePathology}
              labyrinthRef={groupRef}
              side={side}
              highlighted
            />
          )}
        </group>
      ))}
    </group>
  );
}
