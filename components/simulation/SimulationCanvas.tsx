import { Canvas } from "@react-three/fiber";
import type { CanalType, Pathology, Side } from "../../lib/types";
import { useAppStore } from "../../lib/store";
import { ManeuverPlayer } from "./ManeuverPlayer";
import { NystagmusOverlay } from "./NystagmusOverlay";
import { OrbitControls } from "./OrbitControls";
import { PatientBody } from "./PatientBody";

interface SimulationCanvasProps {
  side: Side;
  activeCanal: CanalType | null;
  pathology: Pathology | null;
  /** Fill parent height instead of using a fixed min-height. */
  fillHeight?: boolean;
  /** Smaller overlays for tight mobile layouts. */
  compact?: boolean;
}

const ORBIT_TARGET: [number, number, number] = [0, 0.45, 0.1];

function SceneControls() {
  const isDraggingCanal = useAppStore((s) => s.isDraggingCanal);

  return (
    <OrbitControls
      enabled={!isDraggingCanal}
      enablePan
      minDistance={0.8}
      maxDistance={14}
      maxPolarAngle={Math.PI}
      target={ORBIT_TARGET}
    />
  );
}

export function SimulationCanvas({
  side,
  activeCanal,
  pathology,
  fillHeight = false,
  compact = false,
}: SimulationCanvasProps) {
  const selectedCanal = useAppStore((s) => s.selectedCanal);
  const headPose = useAppStore((s) => s.headPose);
  const bodyPose = useAppStore((s) => s.bodyPose);
  const nystagmusPreview = useAppStore((s) => s.nystagmusPreview);
  const effectivePathology = pathology ?? nystagmusPreview?.pathology ?? null;
  const overlaySide = nystagmusPreview?.side ?? side;
  const showNystagmusOverlay = Boolean(pathology || nystagmusPreview);

  return (
    <div
      className={`relative w-full touch-none overflow-hidden rounded-2xl bg-gradient-to-b from-slate-100 via-cyan-50 to-teal-50 ${
        fillHeight ? "h-full min-h-0" : "h-full min-h-[280px] sm:min-h-[420px]"
      }`}
    >
      <ManeuverPlayer />
      <div
        className={`pointer-events-none absolute left-2 top-2 z-10 rounded-lg bg-white/85 text-teal-900 shadow-sm backdrop-blur sm:left-3 sm:top-3 sm:rounded-xl ${
          compact ? "px-2 py-1.5 text-[10px]" : "px-3 py-2 text-xs"
        }`}
      >
        <p className="font-semibold">
          {side === "right" ? "Right" : "Left"}
          <span className={compact ? "hidden sm:inline" : ""}> labyrinth</span>
        </p>
        <ul className={`mt-1 space-y-0.5 ${compact ? "hidden sm:block" : ""}`}>
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Posterior
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Anterior
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sky-400" /> Lateral
          </li>
          {(effectivePathology || activeCanal || selectedCanal) && (
            <li className="flex items-center gap-1.5 pt-0.5">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Otoconia
            </li>
          )}
        </ul>
        {activeCanal && (
          <p
            className={`font-medium capitalize text-teal-700 ${
              compact ? "mt-0.5 text-[10px] sm:mt-1.5 sm:text-xs" : "mt-1.5"
            }`}
          >
            {pathology ? "Pathology" : "Suspected"}: {activeCanal}
          </p>
        )}
        {selectedCanal && (
          <p className="mt-0.5 hidden font-medium capitalize text-cyan-700 sm:mt-1 sm:block">
            Selected: {selectedCanal}
          </p>
        )}
      </div>

      {showNystagmusOverlay && (
        <NystagmusOverlay side={overlaySide} compact={compact} />
      )}

      <div className="pointer-events-none absolute bottom-2 left-2 right-2 z-10 flex flex-wrap gap-1.5 sm:bottom-3 sm:left-3 sm:right-3 sm:gap-2">
        <span className="rounded-md bg-teal-900/75 px-2 py-1 text-[10px] font-medium text-white backdrop-blur sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-[11px]">
          <span className="sm:hidden">Drag canal · 2-finger pan/zoom</span>
          <span className="hidden sm:inline">
            Click canal → drag: nod / turn
          </span>
        </span>
        <span className="hidden rounded-lg bg-teal-900/75 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur sm:inline">
          Shift + drag: tilt
        </span>
        <span className="hidden rounded-lg bg-slate-800/75 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur md:inline">
          Right-drag: pan · Scroll: zoom · 2-finger: pan/zoom
        </span>
        <span className="hidden rounded-lg bg-amber-700/80 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur md:inline">
          Debris follows gravity
        </span>
        <span className="rounded-md bg-white/80 px-2 py-1 text-[10px] font-medium text-teal-900 backdrop-blur sm:rounded-lg sm:px-2.5 sm:py-1.5 sm:text-[11px]">
          {Math.round(bodyPose.pitch)}/{Math.round(bodyPose.roll)} ·{" "}
          {Math.round(headPose.pitch)}/{Math.round(headPose.yaw)}/
          {Math.round(headPose.roll)}
        </span>
      </div>

      <Canvas
        camera={{ position: [2.4, 1.5, 2.8], fov: compact ? 44 : 40 }}
        shadows={!compact}
        dpr={compact ? [1, 1.5] : [1, 2]}
        gl={{ antialias: true, toneMappingExposure: 1.05 }}
        aria-label="3D vertigo simulation of patient head and vestibular canals"
      >
        <color attach="background" args={["#eef7f8"]} />
        <fog attach="fog" args={["#eef7f8", 6, 14]} />

        <ambientLight intensity={0.55} />
        <hemisphereLight args={["#e0f2fe", "#64748b", 0.7]} />
        <directionalLight
          castShadow
          position={[3.5, 5.5, 2.5]}
          intensity={1.45}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-far={16}
          shadow-camera-left={-4}
          shadow-camera-right={4}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
        />
        <directionalLight
          position={[-3, 2, -2]}
          intensity={0.45}
          color="#67e8f9"
        />
        <spotLight
          position={[side === "right" ? 1.2 : -1.2, 2.2, 1.4]}
          angle={0.45}
          penumbra={0.6}
          intensity={0.9}
          color="#ecfeff"
          castShadow
        />

        <PatientBody
          side={side}
          activeCanal={activeCanal ?? nystagmusPreview?.canal ?? null}
          pathology={effectivePathology}
        />
        <SceneControls />
      </Canvas>
    </div>
  );
}
