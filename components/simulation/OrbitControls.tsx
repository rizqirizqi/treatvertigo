import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";

interface OrbitControlsProps {
  enabled?: boolean;
  enablePan?: boolean;
  minDistance?: number;
  maxDistance?: number;
  maxPolarAngle?: number;
  target?: [number, number, number];
}

/**
 * Lightweight orbit controls (no @react-three/drei).
 * Drei's latest esm.sh build pulls react-dom@19.3.1 and conflicts with
 * Webstorio's pinned react@19.2.8.
 */
export function OrbitControls({
  enabled = true,
  minDistance = 1.5,
  maxDistance = 8,
  maxPolarAngle = Math.PI,
  target = [0, 0, 0],
}: OrbitControlsProps) {
  const { camera, gl } = useThree();
  const spherical = useRef(
    new THREE.Spherical().setFromVector3(
      camera.position.clone().sub(new THREE.Vector3(...target)),
    ),
  );
  const pointer = useRef({
    active: false,
    x: 0,
    y: 0,
  });
  const targetVec = useRef(new THREE.Vector3(...target));

  useEffect(() => {
    targetVec.current.set(target[0], target[1], target[2]);
  }, [target]);

  useEffect(() => {
    const el = gl.domElement;

    function handlePointerDown(event: PointerEvent) {
      if (!enabled || event.button !== 0) return;
      pointer.current.active = true;
      pointer.current.x = event.clientX;
      pointer.current.y = event.clientY;
      el.setPointerCapture(event.pointerId);
    }

    function handlePointerMove(event: PointerEvent) {
      if (!pointer.current.active || !enabled) return;
      const dx = event.clientX - pointer.current.x;
      const dy = event.clientY - pointer.current.y;
      pointer.current.x = event.clientX;
      pointer.current.y = event.clientY;

      spherical.current.theta -= dx * 0.005;
      spherical.current.phi -= dy * 0.005;
      spherical.current.phi = THREE.MathUtils.clamp(
        spherical.current.phi,
        0.05,
        Math.min(maxPolarAngle, Math.PI - 0.05),
      );
    }

    function handlePointerUp(event: PointerEvent) {
      pointer.current.active = false;
      if (el.hasPointerCapture(event.pointerId)) {
        el.releasePointerCapture(event.pointerId);
      }
    }

    function handleWheel(event: WheelEvent) {
      if (!enabled) return;
      event.preventDefault();
      spherical.current.radius *= event.deltaY > 0 ? 1.08 : 0.92;
      spherical.current.radius = THREE.MathUtils.clamp(
        spherical.current.radius,
        minDistance,
        maxDistance,
      );
    }

    el.addEventListener("pointerdown", handlePointerDown);
    el.addEventListener("pointermove", handlePointerMove);
    el.addEventListener("pointerup", handlePointerUp);
    el.addEventListener("pointercancel", handlePointerUp);
    el.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      el.removeEventListener("pointerdown", handlePointerDown);
      el.removeEventListener("pointermove", handlePointerMove);
      el.removeEventListener("pointerup", handlePointerUp);
      el.removeEventListener("pointercancel", handlePointerUp);
      el.removeEventListener("wheel", handleWheel);
    };
  }, [enabled, gl, maxDistance, maxPolarAngle, minDistance]);

  useFrame(() => {
    const offset = new THREE.Vector3()
      .setFromSpherical(spherical.current)
      .add(targetVec.current);
    camera.position.copy(offset);
    camera.lookAt(targetVec.current);
  });

  return null;
}
