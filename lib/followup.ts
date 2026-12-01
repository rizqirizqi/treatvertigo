import { canalLabels } from "./canals";
import { formatFinding } from "./assessment";
import type { CanalType, Diagnosis, Side } from "./types";

export interface FollowupCheck {
  title: string;
  detail: string;
}

function sideLabel(side: Side): string {
  return side === "right" ? "right" : "left";
}

function retestLabel(canal: CanalType | null, side: Side): string {
  if (canal === "posterior")
    return `${sideLabel(side)} Dix-Hallpike`;
  if (canal === "anterior")
    return `deep head hang (${sideLabel(side)})`;
  if (canal === "lateral")
    return `${sideLabel(side)} supine roll`;
  return "the original provocative positional test";
}

/** What to check after CRP — chart step 8. */
export function getFollowupChecks(diagnosis: Diagnosis): FollowupCheck[] {
  const retest = retestLabel(diagnosis.canal, diagnosis.side);
  const checks: FollowupCheck[] = [
    {
      title: "Repeat the diagnostic position",
      detail: `Re-do ${retest}. Wait for latency, then watch eyes for ~60 sec.`,
    },
    {
      title: "Look for nystagmus",
      detail:
        "Success: no (or clearly weaker) nystagmus in that position. Still brisk / same pattern → repeat the CRP.",
    },
    {
      title: "Ask about spinning",
      detail:
        "Success: little or no vertigo on re-test. Persistent spinning with position change → repeat CRP or reconsider canal/side.",
    },
    {
      title: "Watch for canal conversion",
      detail:
        "New nystagmus pattern (e.g. posterior → horizontal) means debris moved canals — treat the new canal next.",
    },
  ];

  if (diagnosis.additionalFindings && diagnosis.additionalFindings.length > 0) {
    checks.push({
      title: "Re-check other positive positions",
      detail: `Also re-test: ${diagnosis.additionalFindings
        .map(formatFinding)
        .join(", ")}. Multi-canal BPPV needs each canal cleared.`,
    });
  }

  if (diagnosis.canal) {
    checks.push({
      title: `Confirm ${canalLabels[diagnosis.canal].toLowerCase()} cleared`,
      detail:
        diagnosis.canal === "lateral"
          ? "Both geotropic intensity and side rules should fit resolution before discharge teaching."
          : "Vertical ± torsional beat should be gone on the affected-side test.",
    });
  }

  checks.push(
    {
      title: "Screen red flags again",
      detail:
        "New headache, focal neuro signs, or inability to walk → stop CRP and escalate (HINTS / stroke pathway).",
    },
    {
      title: "Plan follow-up",
      detail:
        "If cleared: teach recurrence precautions and follow up in about 1 week–1 month. If not cleared after repeats: reassess diagnosis.",
    },
  );

  return checks;
}
