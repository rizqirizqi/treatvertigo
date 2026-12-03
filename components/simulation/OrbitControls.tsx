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
 *
 * Left-drag: orbit · Right/middle-drag (or Ctrl+left): pan · Wheel: zoom
 */
export function OrbitControls({
  enabled = true,
  enablePan = true,
  minDistance = 0.5,
  maxDistance = 20,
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
    mode: "orbit" as "orbit" | "pan",
    x: 0,
    y: 0,
  });
  const targetVec = useRef(new THREE.Vector3(...target));
  const panOffset = useRef(new THREE.Vector3());
  const scratch = useRef({
    right: new THREE.Vector3(),
    up: new THREE.Vector3(),
    offset: new THREE.Vector3(),
  });

  useEffect(() => {
    targetVec.current.set(target[0], target[1], target[2]);
  }, [target]);

  useEffect(() => {
    const el = gl.domElement;

    function getMode(event: PointerEvent): "orbit" | "pan" {
      if (!enablePan) return "orbit";
      if (event.button === 1 || event.button === 2 || event.ctrlKey)
        return "pan";
      return "orbit";
    }

    function handlePointerDown(event: PointerEvent) {
      if (!enabled) return;
      if (event.button !== 0 && event.button !== 1 && event.button !== 2) return;
      if (event.button === 2 || event.button === 1) event.preventDefault();

      pointer.current.active = true;
      pointer.current.mode = getMode(event);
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

      if (pointer.current.mode === "pan") {
        const distance = spherical.current.radius;
        const panSpeed = distance * 0.0015;
        const { right, up } = scratch.current;

        right.setFromMatrixColumn(camera.matrix, 0).normalize();
        up.setFromMatrixColumn(camera.matrix, 1).normalize();

        panOffset.current.addScaledVector(right, -dx * panSpeed);
        panOffset.current.addScaledVector(up, dy * panSpeed);
        return;
      }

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

    function handleContextMenu(event: Event) {
      event.preventDefault();
    }

    el.addEventListener("pointerdown", handlePointerDown);
    el.addEventListener("pointermove", handlePointerMove);
    el.addEventListener("pointerup", handlePointerUp);
    el.addEventListener("pointercancel", handlePointerUp);
    el.addEventListener("wheel", handleWheel, { passive: false });
    el.addEventListener("contextmenu", handleContextMenu);

    return () => {
      el.removeEventListener("pointerdown", handlePointerDown);
      el.removeEventListener("pointermove", handlePointerMove);
      el.removeEventListener("pointerup", handlePointerUp);
      el.removeEventListener("pointercancel", handlePointerUp);
      el.removeEventListener("wheel", handleWheel);
      el.removeEventListener("contextmenu", handleContextMenu);
    };
  }, [camera, enabled, enablePan, gl, maxDistance, maxPolarAngle, minDistance]);

  useFrame(() => {
    if (panOffset.current.lengthSq() > 0) {
      targetVec.current.add(panOffset.current);
      panOffset.current.set(0, 0, 0);
    }

    const { offset } = scratch.current;
    offset.setFromSpherical(spherical.current).add(targetVec.current);
    camera.position.copy(offset);
    camera.lookAt(targetVec.current);
  });

  return null;
}
