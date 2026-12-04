import type {
  BodyPose,
  HeadPose,
  ManeuverStep,
  Side,
  TreatmentId,
} from "./types";

function head(pitch: number, yaw: number, roll: number): HeadPose {
  return { pitch, yaw, roll };
}

function body(pitch: number, yaw: number, roll: number): BodyPose {
  return { pitch, yaw, roll };
}

/**
 * Head yaw: positive Y turns the face toward +X (patient's left when facing the camera).
 * Toward the right (affected) ear therefore uses a negative yaw.
 */
function flipYaw(value: number, side: Side): number {
  return side === "right" ? -value : value;
}

function flipRoll(value: number, side: Side): number {
  return side === "right" ? value : -value;
}

export const neutralBody: BodyPose = { pitch: 0, yaw: 0, roll: 0 };
export const neutralHead: HeadPose = { pitch: 0, yaw: 0, roll: 0 };

/** Debris path: ~0.08 ampulla → ~0.95 utricle exit */
function step(
  partial: Omit<ManeuverStep, "debrisT"> & { debrisT: number },
): ManeuverStep {
  return partial;
}

export function getManeuverSteps(
  treatment: TreatmentId,
  side: Side,
): ManeuverStep[] {
  switch (treatment) {
    case "epley":
      return [
        step({
          id: "epley-1",
          label: "Upright start",
          duration: 2.2,
          body: body(0, 0, 0),
          pose: head(0, 0, 0),
          debrisT: 0.1,
          narration:
            "Patient sits upright on the table. Otoconia rest in the posterior canal ampulla.",
        }),
        step({
          id: "epley-2",
          label: "Head turn to affected side",
          duration: 2.4,
          body: body(0, 0, 0),
          pose: head(0, flipYaw(45, side), 0),
          debrisT: 0.14,
          narration:
            "Turn the head 45° toward the affected ear while still sitting.",
        }),
        step({
          id: "epley-3",
          label: "Dix-Hallpike lie-back",
          duration: 3.4,
          body: body(-90, 0, 0),
          pose: head(-30, flipYaw(45, side), 0),
          debrisT: 0.38,
          narration:
            "Lie the whole body back quickly; keep the head turned and extended. Watch debris slide away from the ampulla.",
        }),
        step({
          id: "epley-4",
          label: "Roll head to opposite side",
          duration: 3.2,
          body: body(-90, 0, 0),
          pose: head(-30, flipYaw(-45, side), 0),
          debrisT: 0.58,
          narration:
            "Rotate the head toward the healthy ear — otoconia continue around the canal arc.",
        }),
        step({
          id: "epley-5",
          label: "Roll body onto side",
          duration: 3.2,
          body: body(-90, 0, flipRoll(-90, side)),
          pose: head(25, flipYaw(-45, side), 0),
          debrisT: 0.78,
          narration:
            "Roll onto the healthy side. Debris approaches the common crus / utricular opening.",
        }),
        step({
          id: "epley-6",
          label: "Sit up",
          duration: 2.8,
          body: body(0, 0, 0),
          pose: head(0, flipYaw(-45, side), 0),
          debrisT: 0.94,
          narration:
            "Sit up slowly. Debris exits into the utricle and symptoms should settle.",
        }),
      ];

    case "semont":
      return [
        step({
          id: "semont-1",
          label: "Upright start",
          duration: 2.0,
          body: body(0, 0, 0),
          pose: head(0, 0, 0),
          debrisT: 0.08,
          narration:
            "Patient sits on the edge of the table. Debris is adhered near the cupula.",
        }),
        step({
          id: "semont-2",
          label: "Head away from affected side",
          duration: 2.2,
          body: body(0, 0, 0),
          pose: head(0, flipYaw(-45, side), 0),
          debrisT: 0.1,
          narration: "Turn the head 45° away from the affected ear.",
        }),
        step({
          id: "semont-3",
          label: "Side-lying affected",
          duration: 3.2,
          body: body(0, 0, flipRoll(90, side)),
          pose: head(0, flipYaw(-45, side), 0),
          debrisT: 0.28,
          narration:
            "Quickly drop onto the affected side. The liberatory jolt starts to detach debris.",
        }),
        step({
          id: "semont-4",
          label: "Flip to opposite side",
          duration: 3.6,
          body: body(0, 0, flipRoll(-90, side)),
          pose: head(0, flipYaw(-45, side), 0),
          debrisT: 0.72,
          narration:
            "Swing through to the opposite side — freed debris races along the canal.",
        }),
        step({
          id: "semont-5",
          label: "Sit up",
          duration: 2.6,
          body: body(0, 0, 0),
          pose: head(0, 0, 0),
          debrisT: 0.94,
          narration: "Return upright as debris settles into the utricle.",
        }),
      ];

    case "deep_head_hang":
      return [
        step({
          id: "dhh-1",
          label: "Upright start",
          duration: 2.0,
          body: body(0, 0, 0),
          pose: head(0, 0, 0),
          debrisT: 0.1,
          narration:
            "Patient sits upright before deep extension for anterior canal debris.",
        }),
        step({
          id: "dhh-2",
          label: "Deep head hang",
          duration: 3.4,
          body: body(-90, 0, 0),
          pose: head(-55, 0, 0),
          debrisT: 0.55,
          narration:
            "Deep head-hang — gravity pulls debris through the anterior canal.",
        }),
        step({
          id: "dhh-3",
          label: "Elevate to supine",
          duration: 2.8,
          body: body(-90, 0, 0),
          pose: head(0, 0, 0),
          debrisT: 0.78,
          narration:
            "Raise the head to neutral supine while debris continues toward the utricle.",
        }),
        step({
          id: "dhh-4",
          label: "Sit up",
          duration: 2.6,
          body: body(0, 0, 0),
          pose: head(0, 0, 0),
          debrisT: 0.94,
          narration: "Sit up as debris exits into the utricle.",
        }),
      ];

    case "bbq_lempert":
      return [
        step({
          id: "bbq-1",
          label: "Supine start",
          duration: 2.2,
          body: body(-90, 0, 0),
          pose: head(0, 0, 0),
          debrisT: 0.12,
          narration:
            "Begin supine. Lateral canal debris sits near the ampulla.",
        }),
        step({
          id: "bbq-2",
          label: "Roll toward healthy side",
          duration: 2.8,
          body: body(-90, 0, flipRoll(-90, side)),
          pose: head(0, 0, 0),
          debrisT: 0.35,
          narration:
            "Roll 90° toward the healthy ear — debris advances along the lateral canal.",
        }),
        step({
          id: "bbq-3",
          label: "Prone",
          duration: 2.8,
          body: body(-90, 0, flipRoll(-180, side)),
          pose: head(0, 0, 0),
          debrisT: 0.58,
          narration:
            "Prone roll — otoconia continue around the canal circumference.",
        }),
        step({
          id: "bbq-4",
          label: "Roll onto affected side",
          duration: 2.8,
          body: body(-90, 0, flipRoll(-270, side)),
          pose: head(0, 0, 0),
          debrisT: 0.78,
          narration: "Onto the affected side — debris nears the canal opening.",
        }),
        step({
          id: "bbq-5",
          label: "Return supine",
          duration: 2.6,
          // Continue the log-roll (±360) instead of unwinding back through ±270→0.
          body: body(-90, 0, flipRoll(-360, side)),
          pose: head(0, 0, 0),
          debrisT: 0.88,
          narration:
            "Complete the last 90° back to supine — debris clears toward the utricle.",
        }),
        step({
          id: "bbq-6",
          label: "Sit up",
          duration: 2.6,
          body: body(0, 0, 0),
          pose: head(0, 0, 0),
          debrisT: 0.94,
          narration: "Sit up from supine. Debris should exit into the utricle.",
        }),
      ];

    case "gufoni":
    case "modified_gufoni":
      return [
        step({
          id: "gufoni-1",
          label: "Upright start",
          duration: 2.0,
          body: body(0, 0, 0),
          pose: head(0, 0, 0),
          debrisT: 0.1,
          narration:
            treatment === "modified_gufoni"
              ? "After gentle detachment (shake/vibrate), prepare for Modified Gufoni."
              : "Patient sits upright for the Gufoni side-lying sequence.",
        }),
        step({
          id: "gufoni-2",
          label: "Side-lie to healthy ear",
          duration: 3.2,
          body: body(0, 0, flipRoll(-90, side)),
          pose: head(0, 0, 0),
          debrisT: 0.45,
          narration:
            "Lie onto the healthy side — debris begins migrating along the lateral canal.",
        }),
        step({
          id: "gufoni-3",
          label: "Nose turn down",
          duration: 3.0,
          body: body(0, 0, flipRoll(-90, side)),
          pose: head(20, flipYaw(-45, side), 0),
          debrisT: 0.78,
          narration:
            "Nose toward the table — debris clears toward the utricle.",
        }),
        step({
          id: "gufoni-4",
          label: "Sit up",
          duration: 2.6,
          body: body(0, 0, 0),
          pose: head(0, 0, 0),
          debrisT: 0.94,
          narration: "Return upright as debris exits into the utricle.",
        }),
      ];

    default:
      return [
        step({
          id: "neutral",
          label: "Neutral posture",
          duration: 2.0,
          body: body(0, 0, 0),
          pose: head(0, 0, 0),
          debrisT: 0.12,
          narration: "No canalith repositioning is indicated for this pathway.",
        }),
      ];
  }
}

export const treatmentLabels: Record<TreatmentId, string> = {
  epley: "Epley Maneuver",
  semont: "Semont Liberatory Maneuver",
  deep_head_hang: "Deep Head Hang Maneuver",
  bbq_lempert: "BBQ (Lempert) Maneuver",
  gufoni: "Gufoni Maneuver",
  modified_gufoni: "Modified Gufoni / Appiani / Casani",
  hints_workup: "HINTS Exam & Stroke Workup",
  other_causes: "Evaluate Other Causes",
  rule_out_bppv: "Rule Out BPPV — Reassess Later",
};

export function debrisStageLabel(t: number): string {
  if (t < 0.2) return "Near ampulla";
  if (t < 0.45) return "Leaving ampulla";
  if (t < 0.7) return "Mid-canal";
  if (t < 0.9) return "Approaching utricle";
  return "Exiting into utricle";
}
