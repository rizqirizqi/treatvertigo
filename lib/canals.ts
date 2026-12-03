import * as THREE from "three";
import type { CanalType, Pathology, Side } from "./types";

export interface CanalPath {
  type: CanalType;
  label: string;
  color: string;
  points: THREE.Vector3[];
  cupulaIndex: number;
  cupulaT: number;
}

export function utriclePosition(): THREE.Vector3 {
  return new THREE.Vector3(0, 0.01, 0.02);
}

export function commonCrusTop(side: Side): THREE.Vector3 {
  const xSign = side === "right" ? -1 : 1;
  return new THREE.Vector3(-xSign * 0.05, 0.21, -0.05);
}

/**
 * Anatomically aligned vestibular labyrinth in head-local coordinates:
 * +Y = superior, +Z = anterior (nose), xSign = lateral (-X right, +X left).
 *
 * - Posterior canal: ~45° vertical plane (LARP/RALP); ampulla sits inferiorly
 *   so upright gravity keeps debris near the cupula, Dix-Hallpike moves it
 *   posterolaterally, and Epley rolls it over the apex down the common crus.
 * - Anterior canal: ~45° vertical plane sharing the common crus with posterior.
 * - Lateral canal: pitched ~30° upward anteriorly so upright/supine debris
 *   settles in the posterior-lateral limb and BBQ/Gufoni rolls it medially
 *   into the utricle.
 */
export function createLabyrinthPaths(side: Side = "right"): CanalPath[] {
  const xSign = side === "right" ? -1 : 1;
  const s = Math.SQRT1_2;
  const vSup = new THREE.Vector3(0, 1, 0);
  const utricle = utriclePosition();
  const crusTop = commonCrusTop(side);

  // Posterior: anteromedial ↔ posterolateral (~45° to sagittal)
  const uAnteromedial = new THREE.Vector3(-xSign * s, 0, s);
  const postPt = (am: number, sup: number) =>
    new THREE.Vector3()
      .addScaledVector(uAnteromedial, am)
      .addScaledVector(vSup, sup);

  const posterior = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, -0.03, 0.01),
      postPt(-0.08, -0.14), // ampulla / cupula
      postPt(-0.19, -0.21), // upright resting trough
      postPt(-0.35, -0.13),
      postPt(-0.42, 0.04), // Dix-Hallpike dependent arc
      postPt(-0.34, 0.2),
      postPt(-0.18, 0.26), // superior apex
      crusTop.clone(), // common crus top
      utricle.clone(), // utricular exit
    ],
    false,
    "catmullrom",
    0.45,
  ).getSpacedPoints(100);

  // Anterior (superior): anterolateral ↔ posteromedial (~45° to sagittal)
  const uAnterolateral = new THREE.Vector3(xSign * s, 0, s);
  const antPt = (al: number, sup: number) =>
    new THREE.Vector3()
      .addScaledVector(uAnterolateral, al)
      .addScaledVector(vSup, sup);

  const anterior = new THREE.CatmullRomCurve3(
    [
      utricle.clone(),
      antPt(0.07, 0.04), // anterior ampulla / cupula
      antPt(0.13, 0.16),
      antPt(0.12, 0.27),
      antPt(0.02, 0.31), // superior apex (Deep Head Hang dependent)
      antPt(-0.04, 0.27),
      crusTop.clone(), // shared common crus top
      utricle.clone(), // utricular exit
    ],
    false,
    "catmullrom",
    0.45,
  ).getSpacedPoints(100);

  // Lateral (horizontal): pitched ~30° upward anteriorly
  const pitch30 = Math.PI / 6;
  const uLateral = new THREE.Vector3(xSign, 0, 0);
  const uAnterior30 = new THREE.Vector3(
    0,
    Math.sin(pitch30),
    Math.cos(pitch30),
  );
  const latPt = (lat: number, ant: number) =>
    new THREE.Vector3()
      .addScaledVector(uLateral, lat)
      .addScaledVector(uAnterior30, ant);

  const lateral = new THREE.CatmullRomCurve3(
    [
      utricle.clone(),
      latPt(0.1, 0.14), // anterior ampulla / cupula
      latPt(0.23, 0.11),
      latPt(0.28, 0.0), // lateralmost arc (affected-ear-down dependent)
      latPt(0.22, -0.14),
      latPt(0.09, -0.18), // posterior-lateral trough (upright/supine)
      latPt(-0.04, -0.11), // posterior-medial limb
      latPt(-0.02, -0.03),
      utricle.clone(), // posterior utricular exit
    ],
    false,
    "catmullrom",
    0.45,
  ).getSpacedPoints(100);

  return [
    {
      type: "lateral",
      label: "Lateral (horizontal) canal",
      color: "#38bdf8",
      points: lateral,
      cupulaIndex: 7,
      cupulaT: 0.07,
    },
    {
      type: "posterior",
      label: "Posterior canal",
      color: "#34d399",
      points: posterior,
      cupulaIndex: 7,
      cupulaT: 0.07,
    },
    {
      type: "anterior",
      label: "Anterior canal",
      color: "#fbbf24",
      points: anterior,
      cupulaIndex: 7,
      cupulaT: 0.07,
    },
  ];
}

export function restingCanalT(
  canal: CanalType | null | undefined,
  pathology: Pathology | null | undefined,
): number {
  if (pathology === "cupulolithiasis") return 0.07;
  if (canal === "lateral") return 0.58;
  if (canal === "anterior") return 0.09;
  return 0.16;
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

const _sampleA = new THREE.Vector3();
const _sampleB = new THREE.Vector3();

/**
 * Signed gravity projection along increasing `t` in world space.
 * Positive means increasing `t` goes downhill with `worldGravity`.
 */
export function gravityAlongPath(
  points: THREE.Vector3[],
  particleT: number,
  worldGravity: THREE.Vector3,
  labyrinthMatrix: THREE.Matrix4,
): number {
  const epsilon = 0.015;
  _sampleA
    .copy(samplePath(points, Math.max(0, particleT - epsilon)))
    .applyMatrix4(labyrinthMatrix);
  _sampleB
    .copy(samplePath(points, Math.min(1, particleT + epsilon)))
    .applyMatrix4(labyrinthMatrix);

  const tangentWorld = _sampleB.sub(_sampleA);
  if (tangentWorld.lengthSq() < 1e-10) return 0;
  tangentWorld.normalize();

  return worldGravity.dot(tangentWorld);
}

export const canalLabels: Record<CanalType, string> = {
  posterior: "Posterior canal",
  anterior: "Anterior canal",
  lateral: "Lateral canal",
};
