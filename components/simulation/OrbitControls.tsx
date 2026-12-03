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

type PointerSample = {
  id: number;
  x: number;
  y: number;
};

/**
 * Lightweight orbit controls (no @react-three/drei).
 * Drei's latest esm.sh build pulls react-dom@19.3.1 and conflicts with
 * Webstorio's pinned react@19.2.8.
 *
 * 1-finger / left-drag: orbit
 * 2-finger: pan + pinch zoom
 * Right/middle-drag (or Ctrl+left): pan · Wheel: zoom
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
  const pointers = useRef<PointerSample[]>([]);
  const pointer = useRef({
    mode: "none" as "none" | "orbit" | "pan" | "dollyPan",
    x: 0,
    y: 0,
    midX: 0,
    midY: 0,
    distance: 0,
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
    if (!enabled) {
      pointers.current = [];
      pointer.current.mode = "none";
    }
  }, [enabled, enablePan, minDistance, maxDistance, maxPolarAngle]);

  useEffect(() => {
    const el = gl.domElement;
    // Required for pointer drag on touch: without this the browser treats the
    // gesture as scroll and fires pointercancel, killing orbit/canal drag.
    // Same approach as three.js OrbitControls.
    const previousTouchAction = el.style.touchAction;
    el.style.touchAction = "none";

    function pointerIndex(id: number) {
      return pointers.current.findIndex((p) => p.id === id);
    }

    function upsertPointer(event: PointerEvent) {
      const index = pointerIndex(event.pointerId);
      if (index === -1) {
        pointers.current.push({
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
        });
        return;
      }
      pointers.current[index].x = event.clientX;
      pointers.current[index].y = event.clientY;
    }

    function removePointer(event: PointerEvent) {
      const index = pointerIndex(event.pointerId);
      if (index !== -1) pointers.current.splice(index, 1);
    }

    function twoFingerState() {
      const [a, b] = pointers.current;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      return {
        midX: (a.x + b.x) * 0.5,
        midY: (a.y + b.y) * 0.5,
        distance: Math.hypot(dx, dy) || 1,
      };
    }

    function syncGestureFromPointers(event: PointerEvent) {
      const count = pointers.current.length;
      if (count === 0) {
        pointer.current.mode = "none";
        return;
      }

      if (count >= 2) {
        const state = twoFingerState();
        pointer.current.mode = "dollyPan";
        pointer.current.midX = state.midX;
        pointer.current.midY = state.midY;
        pointer.current.distance = state.distance;
        return;
      }

      // Single pointer: mouse middle/right/ctrl → pan, otherwise orbit.
      const isMousePan =
        event.pointerType !== "touch" &&
        enablePanRef.current &&
        (event.button === 1 || event.button === 2 || event.ctrlKey);
      const sample = pointers.current[0];
      pointer.current.mode = isMousePan ? "pan" : "orbit";
      pointer.current.x = sample.x;
      pointer.current.y = sample.y;
    }

    function applyPan(dx: number, dy: number) {
      if (!enablePanRef.current) return;
      const distance = spherical.current.radius;
      const panSpeed = distance * 0.0015;
      const { right, up } = scratch.current;

      right.setFromMatrixColumn(camera.matrix, 0).normalize();
      up.setFromMatrixColumn(camera.matrix, 1).normalize();

      panOffset.current.addScaledVector(right, -dx * panSpeed);
      panOffset.current.addScaledVector(up, dy * panSpeed);
    }

    function applyDollyAtClient(
      clientX: number,
      clientY: number,
      factor: number,
    ) {
      const prevRadius = spherical.current.radius;
      const nextRadius = THREE.MathUtils.clamp(
        prevRadius * factor,
        minDistanceRef.current,
        maxDistanceRef.current,
      );
      if (nextRadius === prevRadius) return;

      const dollyFactor = nextRadius / prevRadius;
      const { ndc, plane, raycaster, cursorWorld, oldTarget, offset } =
        scratch.current;

      const rect = el.getBoundingClientRect();
      ndc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );

      offset.copy(targetVec.current).sub(camera.position).normalize();
      plane.setFromNormalAndCoplanarPoint(offset, targetVec.current);
      raycaster.setFromCamera(ndc, camera);

      const hit = raycaster.ray.intersectPlane(plane, cursorWorld);
      spherical.current.radius = nextRadius;

      if (!hit) return;

      oldTarget.copy(targetVec.current);
      targetVec.current
        .copy(cursorWorld)
        .add(oldTarget.sub(cursorWorld).multiplyScalar(dollyFactor));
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

      upsertPointer(event);
      syncGestureFromPointers(event);
      el.setPointerCapture(event.pointerId);
    }

    function handlePointerMove(event: PointerEvent) {
      if (!enabledRef.current || pointers.current.length === 0) return;
      if (useAppStore.getState().isDraggingCanal) {
        pointers.current = [];
        pointer.current.mode = "none";
        return;
      }

      const index = pointerIndex(event.pointerId);
      if (index === -1) return;

      pointers.current[index].x = event.clientX;
      pointers.current[index].y = event.clientY;

      if (pointer.current.mode === "dollyPan" && pointers.current.length >= 2) {
        const state = twoFingerState();
        const dx = state.midX - pointer.current.midX;
        const dy = state.midY - pointer.current.midY;
        const pinch =
          state.distance > 0 && pointer.current.distance > 0
            ? pointer.current.distance / state.distance
            : 1;

        applyPan(dx, dy);
        if (Math.abs(1 - pinch) > 0.001) {
          applyDollyAtClient(state.midX, state.midY, pinch);
        }

        pointer.current.midX = state.midX;
        pointer.current.midY = state.midY;
        pointer.current.distance = state.distance;
        return;
      }

      if (pointer.current.mode === "pan") {
        const dx = event.clientX - pointer.current.x;
        const dy = event.clientY - pointer.current.y;
        pointer.current.x = event.clientX;
        pointer.current.y = event.clientY;
        applyPan(dx, dy);
        return;
      }

      if (pointer.current.mode !== "orbit") return;

      const dx = event.clientX - pointer.current.x;
      const dy = event.clientY - pointer.current.y;
      pointer.current.x = event.clientX;
      pointer.current.y = event.clientY;

      spherical.current.theta -= dx * 0.005;
      spherical.current.phi -= dy * 0.005;
      spherical.current.phi = THREE.MathUtils.clamp(
        spherical.current.phi,
        0.05,
        Math.min(maxPolarAngleRef.current, Math.PI - 0.05),
      );
    }

    function handlePointerUp(event: PointerEvent) {
      removePointer(event);
      if (el.hasPointerCapture(event.pointerId)) {
        el.releasePointerCapture(event.pointerId);
      }
      syncGestureFromPointers(event);
    }

    function handleWheel(event: WheelEvent) {
      if (!enabledRef.current) return;
      event.preventDefault();
      applyDollyAtClient(
        event.clientX,
        event.clientY,
        event.deltaY > 0 ? 1.08 : 0.92,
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
