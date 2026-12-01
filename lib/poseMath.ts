import * as THREE from "three";
import type { BodyPose, HeadPose } from "./types";

function degToRad(value: number) {
  return THREE.MathUtils.degToRad(value);
}

const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

const _qx = new THREE.Quaternion();
const _qy = new THREE.Quaternion();
const _qz = new THREE.Quaternion();

/**
 * Intrinsic local rotations: pitch (X), then yaw (Y), then roll (Z).
 * After lying back (pitch ≈ -90°), local Y is the spine along the table (world ±Z),
 * so yaw becomes a log-roll onto the side — not a world-Y turntable spin.
 */
export function bodyPoseToQuaternion(
  pose: BodyPose,
  target = new THREE.Quaternion(),
) {
  _qx.setFromAxisAngle(AXIS_X, degToRad(pose.pitch));
  _qy.setFromAxisAngle(AXIS_Y, degToRad(pose.yaw));
  _qz.setFromAxisAngle(AXIS_Z, degToRad(pose.roll));
  // q = qx * qy * qz  → local pitch, then local yaw, then local roll
  return target.copy(_qx).multiply(_qy).multiply(_qz);
}

export function headPoseToQuaternion(
  pose: HeadPose,
  target = new THREE.Quaternion(),
) {
  _qx.setFromAxisAngle(AXIS_X, degToRad(pose.pitch));
  _qy.setFromAxisAngle(AXIS_Y, degToRad(pose.yaw));
  _qz.setFromAxisAngle(AXIS_Z, degToRad(pose.roll));
  return target.copy(_qx).multiply(_qy).multiply(_qz);
}
