import { ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { createLabyrinthPaths, samplePath } from "../../lib/canals";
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
  color,
  active,
  selected,
  onSelect,
  onDragStart,
}: {
  type: CanalType;
  points: THREE.Vector3[];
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

  const ampullaPos = useMemo(() => samplePath(points, 0.06), [points]);
  const emphasized = active || selected || hovered;
  const outerRadius = emphasized ? 0.036 : 0.022;
  const innerRadius = emphasized ? 0.02 : 0.012;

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
        onSelect(type);
        onDragStart(e);
      }}
    >
      {/* Invisible fat hit tube for easier selection */}
      <mesh visible={false}>
        <tubeGeometry args={[curve, 64, 0.06, 8, false]} />
        <meshBasicMaterial />
      </mesh>

      <mesh>
        <tubeGeometry args={[curve, 96, outerRadius, 14, false]} />
        <meshPhysicalMaterial
          color={color}
          transparent
          opacity={emphasized ? 0.55 : 0.18}
          transmission={emphasized ? 0.5 : 0.25}
          thickness={0.35}
          roughness={0.12}
          metalness={0.05}
          emissive={color}
          emissiveIntensity={selected ? 0.7 : emphasized ? 0.45 : 0.06}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh>
        <tubeGeometry args={[curve, 96, innerRadius, 10, false]} />
        <meshPhysicalMaterial
          color={emphasized ? "#ecfeff" : color}
          transparent
          opacity={emphasized ? 0.4 : 0.08}
          roughness={0.2}
          emissive={color}
          emissiveIntensity={emphasized ? 0.25 : 0}
          depthWrite={false}
        />
      </mesh>

      <mesh position={ampullaPos}>
        <sphereGeometry args={[emphasized ? 0.05 : 0.034, 20, 20]} />
        <meshPhysicalMaterial
          color={color}
          transparent
          opacity={emphasized ? 0.8 : 0.25}
          transmission={0.35}
          thickness={0.4}
          roughness={0.15}
          emissive={color}
          emissiveIntensity={selected ? 0.55 : emphasized ? 0.35 : 0.05}
        />
      </mesh>

      {selected && (
        <mesh position={ampullaPos}>
          <ringGeometry args={[0.07, 0.085, 32]} />
          <meshBasicMaterial
            color="#ffffff"
            transparent
            opacity={0.85}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
}

function VestibuleCore({ pulse }: { pulse: boolean }) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!ref.current || !pulse) return;
    const s = 1 + Math.sin(clock.elapsedTime * 2.2) * 0.03;
    ref.current.scale.setScalar(s);
  });

  return (
    <group>
      <mesh ref={ref}>
        <sphereGeometry args={[0.1, 32, 32]} />
        <meshPhysicalMaterial
          color="#99f6e4"
          transparent
          opacity={0.4}
          transmission={0.5}
          thickness={0.5}
          roughness={0.18}
          emissive="#5eead4"
          emissiveIntensity={0.15}
        />
      </mesh>
      <mesh position={[0.02, 0.04, 0.03]}>
        <sphereGeometry args={[0.055, 20, 20]} />
        <meshPhysicalMaterial
          color="#5eead4"
          transparent
          opacity={0.55}
          roughness={0.3}
          emissive="#14b8a6"
          emissiveIntensity={0.2}
        />
      </mesh>
      <mesh position={[-0.02, -0.03, 0.02]}>
        <sphereGeometry args={[0.04, 18, 18]} />
        <meshPhysicalMaterial
          color="#2dd4bf"
          transparent
          opacity={0.5}
          roughness={0.35}
          emissive="#0d9488"
          emissiveIntensity={0.15}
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
  const paths = useMemo(() => createLabyrinthPaths(), []);
  const scale = expanded ? 1.35 : 0.6;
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

  return (
    <group
      ref={groupRef}
      position={[xSign * 0.2, 0.01, 0.01]}
      scale={[xSign * scale, scale, scale]}
      rotation={[0.1, xSign * 0.25, 0]}
    >
      <mesh position={[0.05, 0, -0.05]} rotation={[0, 0.4, 0]}>
        <circleGeometry args={[0.55, 32]} />
        <meshBasicMaterial
          color="#ecfeff"
          transparent
          opacity={0.35}
          depthWrite={false}
        />
      </mesh>

      <VestibuleCore pulse={Boolean(activeCanal || selectedCanal)} />

      {paths.map((canal) => (
        <group key={canal.type}>
          <CanalTube
            type={canal.type}
            points={canal.points}
            color={canal.color}
            active={activeCanal === canal.type}
            selected={selectedCanal === canal.type}
            onSelect={handleSelect}
            onDragStart={handleDragStart}
          />
          {activeCanal === canal.type && pathology && (
            <OtolithParticles
              canal={canal}
              pathology={pathology}
              labyrinthRef={groupRef}
              highlighted
            />
          )}
        </group>
      ))}
    </group>
  );
}
