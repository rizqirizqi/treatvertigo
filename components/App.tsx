import { AssessmentFlow } from "./assessment/AssessmentFlow";
import { FollowupPanel } from "./followup/FollowupPanel";
import { HomeHero } from "./home/HomeHero";
import { SimulationPanel } from "./simulation/SimulationPanel";
import { useAppStore } from "../lib/store";

export function App() {
  const phase = useAppStore((s) => s.phase);

  return (
    <main
      className={
        phase === "assess" || phase === "pathology" || phase === "treatment"
          ? "flex min-h-0 flex-1 flex-col"
          : "flex-1"
      }
    >
      {phase === "home" && <HomeHero />}
      {phase === "assess" && <AssessmentFlow />}
      {(phase === "pathology" || phase === "treatment") && <SimulationPanel />}
      {phase === "followup" && <FollowupPanel />}
    </main>
  );
}
