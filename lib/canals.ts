import * as THREE from "three";
import type { CanalType } from "./types";

export interface CanalPath {
  type: CanalType;
  label: string;
  color: string;
  points: THREE.Vector3[];
  cupulaIndex: number;
}

function ellipseArc(
  center: THREE.Vector3,
  radiusX: number,
  radiusY: number,
  axisA: THREE.Vector3,
  axisB: THREE.Vector3,
  startAngle: number,
  endAngle: number,
  segments = 64,
): THREE.Vector3[] {
  const a = axisA.clone().normalize();
  const b = axisB.clone().normalize();
  const points: THREE.Vector3[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = startAngle + (endAngle - startAngle) * t;
    points.push(
      center
        .clone()
        .addScaledVector(a, Math.cos(angle) * radiusX)
        .addScaledVector(b, Math.sin(angle) * radiusY),
    );
  }

  return points;
}

/**
 * Anatomically stylized right labyrinth (local space).
 * Lateral ~30° pitched; vertical canals ~45° to sagittal.
 */
export function createLabyrinthPaths(): CanalPath[] {
  const vestibule = new THREE.Vector3(0, 0, 0);

  const lateral = ellipseArc(
    vestibule.clone().add(new THREE.Vector3(0.02, 0.01, 0.01)),
    0.32,
    0.26,
    new THREE.Vector3(1, 0.15, 0).normalize(),
    new THREE.Vector3(0, 0.35, 1).normalize(),
    -0.2 * Math.PI,
    1.55 * Math.PI,
    72,
  );

  const posterior = ellipseArc(
    vestibule.clone().add(new THREE.Vector3(-0.06, 0.02, -0.08)),
    0.3,
    0.28,
    new THREE.Vector3(0.55, 0.1, -0.83).normalize(),
    new THREE.Vector3(0.05, 0.98, 0.18).normalize(),
    0.05 * Math.PI,
    1.78 * Math.PI,
    72,
  );

  const anterior = ellipseArc(
    vestibule.clone().add(new THREE.Vector3(0.08, 0.04, 0.04)),
    0.29,
    0.26,
    new THREE.Vector3(0.75, 0.12, 0.65).normalize(),
    new THREE.Vector3(-0.12, 0.97, -0.2).normalize(),
    -0.08 * Math.PI,
    1.68 * Math.PI,
    72,
  );

  return [
    {
      type: "lateral",
      label: "Lateral (horizontal) canal",
      color: "#38bdf8",
      points: lateral,
      cupulaIndex: 5,
    },
    {
      type: "posterior",
      label: "Posterior canal",
      color: "#34d399",
      points: posterior,
      cupulaIndex: 7,
    },
    {
      type: "anterior",
      label: "Anterior canal",
      color: "#fbbf24",
      points: anterior,
      cupulaIndex: 6,
    },
  ];
}

export function getPathLength(points: THREE.Vector3[]): number {
  let length = 0;
  for (let i = 1; i < points.length; i++)
    length += points[i].distanceTo(points[i - 1]);
  return length;
}

export function samplePath(points: THREE.Vector3[], t: number): THREE.Vector3 {
  const clamped = THREE.MathUtils.clamp(t, 0, 1);
  const total = getPathLength(points);
  let remaining = clamped * total;

  for (let i = 1; i < points.length; i++) {
    const segment = points[i].distanceTo(points[i - 1]);
    if (remaining <= segment) {
      const localT = segment === 0 ? 0 : remaining / segment;
      return points[i - 1].clone().lerp(points[i], localT);
    }
    remaining -= segment;
  }

  return points[points.length - 1].clone();
}

export function gravityAlongPath(
  points: THREE.Vector3[],
  particleT: number,
  worldGravity: THREE.Vector3,
  labyrinthMatrix: THREE.Matrix4,
): number {
  const epsilon = 0.02;
  const a = samplePath(points, Math.max(0, particleT - epsilon));
  const b = samplePath(points, Math.min(1, particleT + epsilon));
  const tangent = b.sub(a).normalize();

  const normalMatrix = new THREE.Matrix3().getNormalMatrix(labyrinthMatrix);
  const localGravity = worldGravity
    .clone()
    .applyMatrix3(normalMatrix)
    .normalize();

  return -localGravity.dot(tangent);
}

export const canalLabels: Record<CanalType, string> = {
  posterior: "Posterior canal",
  anterior: "Anterior canal",
  lateral: "Lateral canal",
};
