import { App } from "../components/App";
import { useAppStore } from "../lib/store";

export default function HomePage() {
  const phase = useAppStore((s) => s.phase);

  return (
    <div
      className={`flex flex-1 flex-col bg-[#f0fdfa] text-[#134e4a] antialiased ${
        phase === "assess" || phase === "pathology" || phase === "treatment"
          ? "min-h-0 overflow-hidden"
          : "min-h-[70vh]"
      }`}
    >
      <App />
    </div>
  );
}
