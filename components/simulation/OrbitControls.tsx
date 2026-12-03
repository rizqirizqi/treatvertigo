import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useAppStore } from "../../lib/store";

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
  const targetPropRef = useRef(target);
  const panOffset = useRef(new THREE.Vector3());
  const scratch = useRef({
    right: new THREE.Vector3(),
    up: new THREE.Vector3(),
    offset: new THREE.Vector3(),
    ndc: new THREE.Vector2(),
    plane: new THREE.Plane(),
    raycaster: new THREE.Raycaster(),
    cursorWorld: new THREE.Vector3(),
    oldTarget: new THREE.Vector3(),
  });
  // Keep enabled/pan/limits in refs so toggling (e.g. canal drag) does not
  // tear down listeners or re-init orbit state mid-interaction.
  const enabledRef = useRef(enabled);
  const enablePanRef = useRef(enablePan);
  const minDistanceRef = useRef(minDistance);
  const maxDistanceRef = useRef(maxDistance);
  const maxPolarAngleRef = useRef(maxPolarAngle);

  useEffect(() => {
    const [x, y, z] = target;
    const prev = targetPropRef.current;
    // Compare previous prop values, not targetVec (which includes user pan).
    if (prev[0] === x && prev[1] === y && prev[2] === z) return;
    targetPropRef.current = target;
    targetVec.current.set(x, y, z);
    panOffset.current.set(0, 0, 0);
  }, [target]);

  useEffect(() => {
    enabledRef.current = enabled;
    enablePanRef.current = enablePan;
    minDistanceRef.current = minDistance;
    maxDistanceRef.current = maxDistance;
    maxPolarAngleRef.current = maxPolarAngle;
    if (!enabled) pointer.current.active = false;
  }, [enabled, enablePan, minDistance, maxDistance, maxPolarAngle]);

  useEffect(() => {
    const el = gl.domElement;
    // Required for pointer drag on touch: without this the browser treats the
    // gesture as scroll and fires pointercancel, killing orbit/canal drag.
    // Same approach as three.js OrbitControls.
    const previousTouchAction = el.style.touchAction;
    el.style.touchAction = "none";

    function getMode(event: PointerEvent): "orbit" | "pan" {
      if (!enablePanRef.current) return "orbit";
      if (event.button === 1 || event.button === 2 || event.ctrlKey)
        return "pan";
      return "orbit";
    }

    function handlePointerDown(event: PointerEvent) {
      if (!enabledRef.current) return;
      // Canal/head drag sets this synchronously; ignore so the view does not orbit.
      if (useAppStore.getState().isDraggingCanal) return;
      // Touch pointers report button 0; also accept primary touch with no buttons
      // quirk on some WebViews during the first frame.
      if (
        event.pointerType !== "touch" &&
        event.button !== 0 &&
        event.button !== 1 &&
        event.button !== 2
      ) {
        return;
      }
      if (event.button === 2 || event.button === 1) event.preventDefault();

      pointer.current.active = true;
      pointer.current.mode = getMode(event);
      pointer.current.x = event.clientX;
      pointer.current.y = event.clientY;
      el.setPointerCapture(event.pointerId);
    }

    function handlePointerMove(event: PointerEvent) {
      if (!pointer.current.active || !enabledRef.current) return;
      if (useAppStore.getState().isDraggingCanal) {
        pointer.current.active = false;
        return;
      }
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
        Math.min(maxPolarAngleRef.current, Math.PI - 0.05),
      );
    }

    function handlePointerUp(event: PointerEvent) {
      pointer.current.active = false;
      if (el.hasPointerCapture(event.pointerId)) {
        el.releasePointerCapture(event.pointerId);
      }
    }

    function handleWheel(event: WheelEvent) {
      if (!enabledRef.current) return;
      event.preventDefault();

      const prevRadius = spherical.current.radius;
      const nextRadius = THREE.MathUtils.clamp(
        prevRadius * (event.deltaY > 0 ? 1.08 : 0.92),
        minDistanceRef.current,
        maxDistanceRef.current,
      );
      if (nextRadius === prevRadius) return;

      const dollyFactor = nextRadius / prevRadius;
      const { ndc, plane, raycaster, cursorWorld, oldTarget, offset } =
        scratch.current;

      const rect = el.getBoundingClientRect();
      ndc.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );

      // World point under the cursor on the plane through the orbit target.
      offset.copy(targetVec.current).sub(camera.position).normalize();
      plane.setFromNormalAndCoplanarPoint(offset, targetVec.current);
      raycaster.setFromCamera(ndc, camera);

      const hit = raycaster.ray.intersectPlane(plane, cursorWorld);
      spherical.current.radius = nextRadius;

      if (!hit) return;

      // Keep that point under the cursor by sliding the orbit target.
      oldTarget.copy(targetVec.current);
      targetVec.current
        .copy(cursorWorld)
        .add(oldTarget.sub(cursorWorld).multiplyScalar(dollyFactor));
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
      el.style.touchAction = previousTouchAction;
      el.removeEventListener("pointerdown", handlePointerDown);
      el.removeEventListener("pointermove", handlePointerMove);
      el.removeEventListener("pointerup", handlePointerUp);
      el.removeEventListener("pointercancel", handlePointerUp);
      el.removeEventListener("wheel", handleWheel);
      el.removeEventListener("contextmenu", handleContextMenu);
    };
  }, [camera, gl]);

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
