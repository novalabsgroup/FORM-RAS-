"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import type { MotionValue } from "motion/react";
import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Bedroom } from "./scene/bedroom";
import { Kitchen } from "./scene/kitchen";
import { MaterialsContext, useMaterials } from "./scene/materials";
import type { Vec } from "./scene/primitives";

const { clamp } = THREE.MathUtils;

/*
  Scroll timeline (hero progress 0..1). The camera never leaves the room, so the
  render always fills the screen. The rooms swap on a cut hidden inside a close-up
  of walnut: the camera pushes into the bedroom's fluted wall and pulls back out of
  the kitchen island's fluted base.
*/
export const SWAP = 0.46;

type CameraKey = { t: number; pos: Vec; target: Vec };

const BEDROOM_KEYS: CameraKey[] = [
  { t: 0, pos: [2.35, 1.7, 1.9], target: [-0.6, 0.9, -1.25] },
  { t: 0.14, pos: [1.0, 1.3, 1.35], target: [0.2, 1.0, -2.0] },
  { t: 0.3, pos: [-1.5, 1.45, 1.6], target: [1.6, 1.0, -0.6] },
  { t: SWAP, pos: [0.2, 2.3, -1.68], target: [0.2, 2.3, -2.1] },
];

const KITCHEN_KEYS: CameraKey[] = [
  { t: SWAP, pos: [0.3, 0.5, 0.9], target: [0.3, 0.5, 0] },
  { t: 0.62, pos: [1.7, 1.35, 1.95], target: [-0.2, 0.95, -0.8] },
  { t: 0.8, pos: [-1.55, 1.55, 1.85], target: [1.0, 1.0, -1.4] },
  { t: 1, pos: [2.35, 1.75, 1.9], target: [-0.6, 1.0, -1.1] },
];

const scratch = new THREE.Vector3();
const goalPos = new THREE.Vector3();
const goalTarget = new THREE.Vector3();

// Ease in-out per segment, so the camera settles at each key while its copy is on screen
function sampleCamera(p: number, pos: THREE.Vector3, target: THREE.Vector3) {
  const keys = p < SWAP ? BEDROOM_KEYS : KITCHEN_KEYS;
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1].t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const u = clamp((p - a.t) / (b.t - a.t), 0, 1);
  const s = u * u * (3 - 2 * u);
  pos.set(...a.pos).lerp(scratch.set(...b.pos), s);
  target.set(...a.target).lerp(scratch.set(...b.target), s);
}

type LightSpec = {
  pos: Vec;
  intensity: number;
  distance: number;
  color: string;
};

// Same number of lights in both rooms, so swapping never recompiles shaders
const BEDROOM_LIGHTS: LightSpec[] = [
  { pos: [0.2, 1.85, -1.95], intensity: 1.6, distance: 2.4, color: "#ffcf91" },
  { pos: [-0.7, 2.75, -1.85], intensity: 1.5, distance: 2.8, color: "#ffd29a" },
  { pos: [1.1, 2.75, -1.85], intensity: 1.5, distance: 2.8, color: "#ffd29a" },
  { pos: [-1.3, 1.45, -1.7], intensity: 1.3, distance: 2.4, color: "#ffc98a" },
  { pos: [1.7, 1.45, -1.7], intensity: 1.3, distance: 2.4, color: "#ffc98a" },
  { pos: [-2.2, 2.2, -0.55], intensity: 2.2, distance: 2.6, color: "#ffd6a0" },
  { pos: [2.2, 1.8, -0.35], intensity: 4, distance: 6, color: "#ffeed8" },
  { pos: [2.32, 1.5, 1.75], intensity: 1.4, distance: 2.6, color: "#ffc98a" },
];

const KITCHEN_LIGHTS: LightSpec[] = [
  { pos: [-0.55, 1.85, 0.05], intensity: 1.8, distance: 3.2, color: "#ffc27e" },
  { pos: [0.3, 1.85, 0.05], intensity: 1.8, distance: 3.2, color: "#ffc27e" },
  { pos: [1.15, 1.85, 0.05], intensity: 1.8, distance: 3.2, color: "#ffc27e" },
  { pos: [-1.0, 1.45, -1.85], intensity: 1.1, distance: 1.8, color: "#ffd29a" },
  { pos: [-2.2, 2.0, -0.2], intensity: 2.2, distance: 2.4, color: "#ffd6a0" },
  { pos: [2.2, 1.8, -0.35], intensity: 4, distance: 6, color: "#ffeed8" },
  { pos: [1.3, 1.5, -1.8], intensity: 1.0, distance: 2.4, color: "#ffd29a" },
  { pos: [-1.0, 1.95, -1.85], intensity: 0.9, distance: 1.6, color: "#ffd29a" },
];

function Stage({
  progress,
  reduced,
  pointer,
}: {
  progress: MotionValue<number>;
  reduced: boolean;
  pointer: RefObject<{ x: number; y: number }>;
}) {
  const bedroom = useRef<THREE.Group>(null);
  const kitchen = useRef<THREE.Group>(null);
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  const lookAt = useRef<THREE.Vector3 | null>(null);
  const room = useRef<"bedroom" | "kitchen" | null>(null);

  useFrame((state, dt) => {
    const camera = state.camera as THREE.PerspectiveCamera;
    const aspect = state.size.width / state.size.height;
    const fov = aspect < 1 ? 64 : 52;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    const p = reduced ? 0 : progress.get();
    const current = p < SWAP ? "bedroom" : "kitchen";
    const cut = room.current !== current;
    if (cut) {
      room.current = current;
      if (bedroom.current) bedroom.current.visible = current === "bedroom";
      if (kitchen.current) kitchen.current.visible = current === "kitchen";
      const specs = current === "bedroom" ? BEDROOM_LIGHTS : KITCHEN_LIGHTS;
      specs.forEach((spec, i) => {
        const light = lights.current[i];
        if (!light) return;
        light.position.set(...spec.pos);
        light.intensity = spec.intensity;
        light.distance = spec.distance;
        light.color.set(spec.color);
      });
    }

    sampleCamera(p, goalPos, goalTarget);
    goalPos.x += pointer.current.x * 0.1;
    goalPos.y -= pointer.current.y * 0.06;

    // Snap on the first frame and on the cut; glide everywhere else
    if (!lookAt.current || cut) {
      camera.position.copy(goalPos);
      lookAt.current = goalTarget.clone();
    }
    const k = 1 - Math.exp(-4 * dt);
    camera.position.lerp(goalPos, k);
    lookAt.current.lerp(goalTarget, k);
    camera.lookAt(lookAt.current);
  });

  return (
    <>
      {BEDROOM_LIGHTS.map((_, i) => (
        <pointLight
          key={i}
          ref={(el) => {
            lights.current[i] = el;
          }}
          decay={2}
        />
      ))}
      <group ref={bedroom}>
        <Bedroom />
      </group>
      <group ref={kitchen} visible={false}>
        {!reduced && <Kitchen />}
      </group>
    </>
  );
}

function Scene(props: {
  progress: MotionValue<number>;
  reduced: boolean;
  pointer: RefObject<{ x: number; y: number }>;
}) {
  const materials = useMaterials();
  return (
    <MaterialsContext.Provider value={materials}>
      <Stage {...props} />
    </MaterialsContext.Provider>
  );
}

export default function RoomScene({
  progress,
  reduced,
  active,
  onReady,
}: {
  progress: MotionValue<number>;
  reduced: boolean;
  active: boolean;
  onReady?: () => void;
}) {
  // The copy overlays the canvas, so track the pointer on the window
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (reduced) return;
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [reduced]);

  return (
    <Canvas
      shadows="soft"
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ position: [2.35, 1.7, 1.9], fov: 52, near: 0.03, far: 30 }}
      gl={{ antialias: true, toneMappingExposure: 1.05 }}
      onCreated={() => onReady?.()}
    >
      <color attach="background" args={["#120c08"]} />
      <ambientLight intensity={0.22} />
      {/* Low evening sun through the window wall */}
      <directionalLight
        position={[7, 4.2, -1.2]}
        intensity={1.6}
        color="#ffe2bf"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-far={20}
      />
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#fff4e6"
          position={[0, 5, 0]}
          rotation-x={Math.PI / 2}
          scale={[8, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#ffeed8"
          position={[5, 1.5, 0]}
          rotation-y={-Math.PI / 2}
          scale={[6, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.8}
          color="#ffe2c2"
          position={[-5, 2, 0]}
          rotation-y={Math.PI / 2}
          scale={[6, 3, 1]}
        />
      </Environment>
      <Scene progress={progress} reduced={reduced} pointer={pointer} />
    </Canvas>
  );
}
