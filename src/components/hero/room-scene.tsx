"use client";

import {
  ContactShadows,
  Environment,
  Lightformer,
  RoundedBox,
} from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import type { MotionValue } from "motion/react";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import * as THREE from "three";
import {
  createMarbleMaterial,
  createWoodMaterial,
  woods,
} from "./wood-texture";

type Vec = [number, number, number];

const { clamp, lerp } = THREE.MathUtils;

/*
  Scroll timeline (hero progress 0..1). The camera starts inside the bedroom,
  pulls out to a dollhouse view for the swap, then dives into the kitchen.
  0.00-0.30  inside the bedroom: wide, push to the bed, turn to the wardrobe
  0.30-0.42  camera pulls out of the room
  0.43-0.60  bedroom pieces lift out, one after another
  0.53-0.72  kitchen pieces drop in
  0.66-1.00  camera dives into the kitchen and drifts around the island
*/
const BEDROOM_LEAVE = 0.43;
const KITCHEN_ENTER = 0.53;
const STAGGER = 0.012;
const FLIGHT = 0.08;

type CameraKey = { t: number; pos: Vec; target: Vec; outside?: boolean };
const CAMERA_KEYS: CameraKey[] = [
  { t: 0, pos: [2.05, 1.65, 1.62], target: [-0.45, 0.75, -1.05] },
  { t: 0.16, pos: [1.15, 1.2, 0.85], target: [0.1, 0.7, -1.2] },
  { t: 0.3, pos: [-1.15, 1.4, 1.35], target: [0.9, 0.75, -1.2] },
  { t: 0.42, pos: [3.4, 4.3, 5.4], target: [0, 0.9, 0], outside: true },
  { t: 0.66, pos: [-1.2, 4.6, 6.2], target: [0, 0.9, 0], outside: true },
  { t: 0.82, pos: [-0.95, 1.6, 1.6], target: [0.6, 0.8, -0.8] },
  { t: 1, pos: [2.05, 1.75, 1.62], target: [-0.55, 0.85, -0.9] },
];

const ProgressContext = createContext<MotionValue<number> | null>(null);

function useMaterials() {
  const m = useMemo(() => {
    const emissive = (hex: string, k: number) =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(hex).multiplyScalar(k),
        toneMapped: false,
      });
    const physical = (p: THREE.MeshPhysicalMaterialParameters) =>
      new THREE.MeshPhysicalMaterial(p);
    return {
      walnut: createWoodMaterial({ ...woods.walnut, seed: 7 }),
      walnutH: createWoodMaterial({ ...woods.walnut, seed: 12 }, [1, 1], true),
      oakFloor: createWoodMaterial(
        { ...woods.oak, seed: 5, planks: 5 },
        [3, 2.2],
      ),
      marble: createMarbleMaterial(9),
      plaster: new THREE.MeshStandardMaterial({
        color: "#e4d7c7",
        roughness: 0.95,
      }),
      slab: new THREE.MeshStandardMaterial({
        color: "#2a1d15",
        roughness: 0.8,
      }),
      shadowGap: new THREE.MeshStandardMaterial({
        color: "#17100b",
        roughness: 0.9,
      }),
      linen: physical({
        color: "#f4efe8",
        roughness: 0.92,
        sheen: 1,
        sheenRoughness: 0.6,
        sheenColor: new THREE.Color("#ffffff"),
      }),
      cream: physical({
        color: "#ecdfcd",
        roughness: 0.95,
        sheen: 1,
        sheenRoughness: 0.7,
        sheenColor: new THREE.Color("#fff3e2"),
      }),
      taupe: physical({
        color: "#a8927d",
        roughness: 0.95,
        sheen: 1,
        sheenRoughness: 0.6,
        sheenColor: new THREE.Color("#e8d6c2"),
      }),
      boucle: physical({
        color: "#8c7665",
        roughness: 1,
        sheen: 1,
        sheenRoughness: 0.8,
        sheenColor: new THREE.Color("#d9c3ad"),
      }),
      rug: new THREE.MeshStandardMaterial({ color: "#cdbca8", roughness: 1 }),
      lacquer: physical({
        color: "#e9ddcd",
        roughness: 0.32,
        clearcoat: 0.7,
        clearcoatRoughness: 0.2,
      }),
      brass: new THREE.MeshStandardMaterial({
        color: "#c8a46e",
        metalness: 1,
        roughness: 0.22,
      }),
      blackMetal: new THREE.MeshStandardMaterial({
        color: "#1d1915",
        metalness: 0.7,
        roughness: 0.38,
      }),
      blackGlass: physical({
        color: "#0d0b0a",
        roughness: 0.05,
        clearcoat: 1,
        metalness: 0.2,
      }),
      ceramic: physical({ color: "#efe7dc", roughness: 0.45, clearcoat: 0.3 }),
      ceramicDark: physical({
        color: "#5b4e45",
        roughness: 0.5,
        clearcoat: 0.2,
      }),
      fruit: physical({ color: "#d9843a", roughness: 0.45, clearcoat: 0.4 }),
      globe: physical({
        color: "#fff4e4",
        emissive: new THREE.Color("#ffc97f"),
        emissiveIntensity: 1.8,
        roughness: 0.4,
      }),
      led: emissive("#ffd49c", 3),
      garments: [
        "#d9c8b4",
        "#8a7563",
        "#efe6da",
        "#5b4e45",
        "#b29d8a",
        "#c9b29a",
        "#6e5b4c",
      ].map((c) =>
        physical({
          color: c,
          roughness: 0.95,
          sheen: 1,
          sheenRoughness: 0.7,
          sheenColor: new THREE.Color("#ffffff"),
        }),
      ),
    };
  }, []);

  useEffect(
    () => () => {
      Object.values(m)
        .flat()
        .forEach((mat) => {
          if ("map" in mat) mat.map?.dispose();
          if ("bumpMap" in mat) mat.bumpMap?.dispose();
          mat.dispose();
        });
    },
    [m],
  );
  return m;
}

type Materials = ReturnType<typeof useMaterials>;
const MaterialsContext = createContext<Materials | null>(null);
const useM = () => useContext(MaterialsContext)!;

function Box({
  size,
  position,
  rotation,
  material,
  radius,
  shadow = true,
}: {
  size: Vec;
  position: Vec;
  rotation?: Vec;
  material: THREE.Material;
  radius?: number;
  shadow?: boolean;
}) {
  if (radius) {
    return (
      <RoundedBox
        args={size}
        radius={radius}
        smoothness={4}
        position={position}
        rotation={rotation}
        material={material}
        castShadow={shadow}
        receiveShadow
      />
    );
  }
  return (
    <mesh
      position={position}
      rotation={rotation}
      material={material}
      castShadow={shadow}
      receiveShadow
    >
      <boxGeometry args={size} />
    </mesh>
  );
}

function Cyl({
  r,
  h,
  position,
  material,
  rotation,
  r2,
  segments = 32,
}: {
  r: number;
  h: number;
  position: Vec;
  material: THREE.Material;
  rotation?: Vec;
  r2?: number;
  segments?: number;
}) {
  return (
    <mesh
      position={position}
      rotation={rotation}
      material={material}
      castShadow
      receiveShadow
    >
      <cylinderGeometry args={[r, r2 ?? r, h, segments]} />
    </mesh>
  );
}

function Sphere({
  r,
  position,
  material,
  scale,
}: {
  r: number;
  position: Vec;
  material: THREE.Material;
  scale?: Vec;
}) {
  return (
    <mesh
      position={position}
      material={material}
      scale={scale}
      castShadow
      receiveShadow
    >
      <sphereGeometry args={[r, 32, 24]} />
    </mesh>
  );
}

// A furniture group that drops in from above and/or lifts out, driven by scroll
function SetPiece({
  enter,
  leave,
  spin = 1,
  children,
}: {
  enter?: number;
  leave?: number;
  spin?: number;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const progress = useContext(ProgressContext)!;
  const lift = 5;
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const p = progress.get();
    let offset = 0;
    if (enter !== undefined) {
      const t = clamp((p - enter) / FLIGHT, 0, 1);
      offset += Math.pow(1 - t, 3) * lift;
    }
    if (leave !== undefined) {
      const t = clamp((p - leave) / FLIGHT, 0, 1);
      offset += t * t * t * lift;
    }
    g.position.y = offset;
    g.rotation.y = (offset / lift) * 0.35 * spin;
    g.visible = offset < lift * 0.97;
  });
  return <group ref={ref}>{children}</group>;
}

const leaveAt = (i: number) => BEDROOM_LEAVE + i * STAGGER;
const enterAt = (i: number) => KITCHEN_ENTER + i * STAGGER;

function Pendant({ position, length }: { position: Vec; length: number }) {
  const m = useM();
  const [x, y, z] = position;
  return (
    <>
      <Cyl
        r={0.004}
        h={length}
        position={[x, y + 0.12 + length / 2, z]}
        material={m.blackMetal}
        segments={8}
      />
      <Sphere r={0.12} position={position} material={m.globe} />
      <pointLight
        position={[x, y - 0.05, z]}
        intensity={1.4}
        distance={2.2}
        decay={2}
        color="#ffcf91"
      />
    </>
  );
}

// Last wardrobe door swings open early in the bedroom shot
function WardrobeDoor({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const progress = useContext(ProgressContext)!;
  useFrame(() => {
    if (!ref.current) return;
    const t = clamp((progress.get() - 0.18) / 0.12, 0, 1);
    ref.current.rotation.y = lerp(0, -1.25, 1 - Math.pow(1 - t, 3));
  });
  return (
    <group ref={ref} position={[-1.59, 0, 0.5]}>
      {children}
    </group>
  );
}

function Bedroom() {
  const m = useM();
  const bedX = 0.3;
  let i = 0;
  return (
    <>
      {/* Slatted walnut feature wall */}
      <SetPiece leave={leaveAt(i++)}>
        <Box
          size={[3.3, 2.55, 0.02]}
          position={[bedX, 1.275, -1.69]}
          material={m.slab}
          shadow={false}
        />
        {Array.from({ length: 30 }, (_, k) => (
          <Box
            key={k}
            size={[0.06, 2.55, 0.035]}
            position={[bedX - 1.6 + k * 0.11 + 0.03, 1.275, -1.66]}
            material={m.walnut}
          />
        ))}
      </SetPiece>

      {/* Channel-tufted headboard with hidden light */}
      <SetPiece leave={leaveAt(i++)} spin={-1}>
        {Array.from({ length: 6 }, (_, k) => (
          <Box
            key={k}
            size={[0.345, 1.05, 0.14]}
            position={[bedX + (k - 2.5) * 0.35, 0.95, -1.56]}
            material={m.boucle}
            radius={0.06}
          />
        ))}
        <Box
          size={[2.05, 0.012, 0.02]}
          position={[bedX, 1.49, -1.62]}
          material={m.led}
          shadow={false}
        />
        <pointLight
          position={[bedX, 1.55, -1.55]}
          intensity={1.6}
          distance={1.8}
          color="#ffcf91"
        />
      </SetPiece>

      {/* Floating bed */}
      <SetPiece leave={leaveAt(i++)}>
        <Box
          size={[1.8, 0.12, 1.95]}
          position={[bedX, 0.06, -0.45]}
          material={m.shadowGap}
        />
        <Box
          size={[1.86, 0.008, 0.01]}
          position={[bedX, 0.118, 0.53]}
          material={m.led}
          shadow={false}
        />
        <Box
          size={[2.0, 0.26, 2.15]}
          position={[bedX, 0.25, -0.45]}
          material={m.walnut}
          radius={0.02}
        />
        <Box
          size={[1.9, 0.22, 2.05]}
          position={[bedX, 0.49, -0.45]}
          material={m.linen}
          radius={0.07}
        />
      </SetPiece>

      {/* Bedding */}
      <SetPiece leave={leaveAt(i++)} spin={-1}>
        <Box
          size={[1.98, 0.09, 1.45]}
          position={[bedX, 0.63, -0.08]}
          material={m.cream}
          radius={0.044}
        />
        <Box
          size={[2.02, 0.05, 0.45]}
          position={[bedX, 0.69, 0.3]}
          material={m.taupe}
          radius={0.024}
        />
        {[-1, 1].map((s) => (
          <Box
            key={s}
            size={[0.74, 0.2, 0.46]}
            position={[bedX + s * 0.42, 0.72, -1.22]}
            rotation={[-0.4, 0, 0]}
            material={m.linen}
            radius={0.09}
          />
        ))}
        {[-1, 1].map((s) => (
          <Box
            key={s}
            size={[0.46, 0.14, 0.32]}
            position={[bedX + s * 0.26, 0.72, -0.98]}
            rotation={[-0.3, s * 0.08, 0]}
            material={m.taupe}
            radius={0.06}
          />
        ))}
      </SetPiece>

      {/* Floating nightstands, pendants and decor */}
      {[-1.0, 1.6].map((x, k) => (
        <SetPiece key={x} leave={leaveAt(i++)} spin={k ? 1 : -1}>
          <Box
            size={[0.55, 0.3, 0.42]}
            position={[x, 0.48, -1.47]}
            material={m.walnutH}
            radius={0.015}
          />
          <Box
            size={[0.5, 0.006, 0.004]}
            position={[x, 0.47, -1.258]}
            material={m.shadowGap}
            shadow={false}
          />
          <Box
            size={[0.16, 0.012, 0.02]}
            position={[x, 0.55, -1.25]}
            material={m.brass}
          />
          <Box
            size={[0.5, 0.006, 0.01]}
            position={[x, 0.328, -1.3]}
            material={m.led}
            shadow={false}
          />
          <Cyl
            r={0.05}
            r2={0.065}
            h={0.2}
            position={[x + 0.13, 0.73, -1.47]}
            material={m.ceramic}
          />
          <Box
            size={[0.2, 0.04, 0.15]}
            position={[x - 0.1, 0.65, -1.45]}
            material={m.taupe}
          />
          <Box
            size={[0.18, 0.03, 0.14]}
            position={[x - 0.1, 0.685, -1.45]}
            rotation={[0, 0.2, 0]}
            material={m.ceramicDark}
          />
          <Pendant position={[x, 1.25, -1.4]} length={1.3} />
        </SetPiece>
      ))}

      {/* Rug */}
      <SetPiece leave={leaveAt(i++)}>
        <Box
          size={[2.9, 0.012, 2.2]}
          position={[bedX, 0.006, -0.05]}
          material={m.rug}
          radius={0.005}
        />
      </SetPiece>

      {/* Wardrobe on the left wall, last door swings open on scroll */}
      <SetPiece leave={leaveAt(i++)} spin={-1}>
        <Box
          size={[0.6, 0.03, 2.2]}
          position={[-1.9, 2.485, -0.6]}
          material={m.walnut}
        />
        <Box
          size={[0.6, 0.08, 2.2]}
          position={[-1.9, 0.04, -0.6]}
          material={m.shadowGap}
        />
        <Box
          size={[0.02, 2.5, 2.2]}
          position={[-2.19, 1.25, -0.6]}
          material={m.walnut}
        />
        {[-1.685, -0.6, 0.485].map((z) => (
          <Box
            key={z}
            size={[0.6, 2.5, 0.03]}
            position={[-1.9, 1.25, z]}
            material={m.walnut}
          />
        ))}
        {/* Inside the open bay: rail, light and clothes */}
        <Cyl
          r={0.012}
          h={1.0}
          position={[-1.9, 2.1, -0.06]}
          rotation={[Math.PI / 2, 0, 0]}
          material={m.brass}
        />
        <Box
          size={[0.01, 2.3, 0.01]}
          position={[-1.63, 1.25, 0.46]}
          material={m.led}
          shadow={false}
        />
        <pointLight
          position={[-1.75, 1.8, -0.06]}
          intensity={1.2}
          distance={1.6}
          color="#ffd6a0"
        />
        {m.garments.map((mat, k) => (
          <Box
            key={k}
            size={[0.46, 0.85 + (k % 3) * 0.12, 0.03]}
            position={[-1.9, 1.62 - (k % 3) * 0.06, -0.48 + k * 0.13]}
            rotation={[0, (k % 2 ? 1 : -1) * 0.06, 0]}
            material={mat}
            radius={0.012}
          />
        ))}
        {[0, 1, 2].map((d) => (
          <Box
            key={d}
            size={[0.02, 2.46, 0.54]}
            position={[-1.59, 1.25, -1.7 + 0.275 + d * 0.55]}
            material={m.lacquer}
          />
        ))}
        {[0, 1, 2].map((d) => (
          <Box
            key={d}
            size={[0.014, 0.9, 0.02]}
            position={[-1.575, 1.2, -1.7 + 0.53 + d * 0.55]}
            material={m.brass}
          />
        ))}
        <WardrobeDoor>
          <Box
            size={[0.02, 2.46, 0.54]}
            position={[0, 1.25, -0.275]}
            material={m.lacquer}
          />
          <Box
            size={[0.014, 0.9, 0.02]}
            position={[0.015, 1.2, -0.52]}
            material={m.brass}
          />
        </WardrobeDoor>
      </SetPiece>
    </>
  );
}

function Kitchen() {
  const m = useM();
  let i = 0;
  const islandX = 0.35;
  const islandZ = 0.45;
  return (
    <>
      {/* Tall cabinet wall with built-in oven */}
      <SetPiece enter={enterAt(i++)}>
        <Box
          size={[0.6, 2.5, 1.8]}
          position={[-1.9, 1.25, -0.8]}
          material={m.walnut}
        />
        {[0, 1, 2].map((d) => (
          <Box
            key={d}
            size={[0.02, 2.44, 0.59]}
            position={[-1.59, 1.25, -1.7 + 0.3 + d * 0.6]}
            material={m.lacquer}
          />
        ))}
        <Box
          size={[0.025, 0.62, 0.56]}
          position={[-1.575, 1.22, -0.8]}
          material={m.blackGlass}
        />
        <Box
          size={[0.02, 0.02, 0.44]}
          position={[-1.55, 1.48, -0.8]}
          material={m.brass}
        />
        {[0, 1].map((d) => (
          <Box
            key={d}
            size={[0.022, 1.2, 0.02]}
            position={[-1.578, 1.1, -1.7 + 0.6 + d * 0.6]}
            material={m.shadowGap}
          />
        ))}
      </SetPiece>

      {/* Base run with walnut drawer fronts */}
      <SetPiece enter={enterAt(i++)} spin={-1}>
        <Box
          size={[3.5, 0.1, 0.52]}
          position={[0.15, 0.05, -1.44]}
          material={m.shadowGap}
        />
        <Box
          size={[3.5, 0.78, 0.6]}
          position={[0.15, 0.49, -1.4]}
          material={m.slab}
        />
        {Array.from({ length: 6 }, (_, k) => (
          <Box
            key={k}
            size={[0.575, 0.74, 0.02]}
            position={[0.15 - 1.75 + 0.2915 + k * 0.5835, 0.47, -1.09]}
            material={m.walnutH}
            radius={0.006}
          />
        ))}
        <Box
          size={[3.5, 0.03, 0.02]}
          position={[0.15, 0.86, -1.1]}
          material={m.shadowGap}
        />
      </SetPiece>

      {/* Marble worktop, cooktop and backsplash */}
      <SetPiece enter={enterAt(i++)}>
        <Box
          size={[3.52, 0.04, 0.64]}
          position={[0.15, 0.9, -1.38]}
          material={m.marble}
        />
        <Box
          size={[0.75, 0.01, 0.5]}
          position={[0.75, 0.925, -1.4]}
          material={m.blackGlass}
        />
        <Box
          size={[3.52, 0.75, 0.02]}
          position={[0.15, 1.295, -1.69]}
          material={m.marble}
        />
      </SetPiece>

      {/* Floating shelves with under-light and ceramics */}
      <SetPiece enter={enterAt(i++)} spin={-1}>
        {[-0.75, 1.15].map((x) => (
          <group key={x}>
            <Box
              size={[1.25, 0.05, 0.28]}
              position={[x, 1.95, -1.56]}
              material={m.walnutH}
            />
            <Box
              size={[1.15, 0.006, 0.01]}
              position={[x, 1.922, -1.47]}
              material={m.led}
              shadow={false}
            />
            <pointLight
              position={[x, 1.85, -1.5]}
              intensity={0.9}
              distance={1.3}
              color="#ffd29a"
            />
          </group>
        ))}
        <Cyl
          r={0.06}
          r2={0.07}
          h={0.24}
          position={[-1.1, 2.095, -1.56]}
          material={m.ceramic}
        />
        <Sphere
          r={0.08}
          position={[-0.85, 2.055, -1.56]}
          material={m.ceramicDark}
          scale={[1, 0.8, 1]}
        />
        <Cyl
          r={0.12}
          r2={0.07}
          h={0.08}
          position={[-0.45, 2.015, -1.55]}
          material={m.ceramic}
        />
        <Cyl
          r={0.045}
          h={0.32}
          position={[0.9, 2.135, -1.58]}
          material={m.ceramicDark}
        />
        <Cyl
          r={0.07}
          h={0.18}
          position={[1.15, 2.065, -1.55]}
          material={m.ceramic}
        />
        <Box
          size={[0.3, 0.2, 0.03]}
          position={[1.5, 2.08, -1.64]}
          rotation={[-0.1, 0, 0]}
          material={m.walnut}
        />
      </SetPiece>

      {/* Island: fluted walnut base with waterfall marble */}
      <SetPiece enter={enterAt(i++)}>
        <Box
          size={[1.9, 0.86, 0.75]}
          position={[islandX, 0.45, islandZ]}
          material={m.slab}
        />
        {Array.from({ length: 34 }, (_, k) => (
          <group key={k}>
            {[1, -1].map((s) => (
              <Cyl
                key={s}
                r={0.026}
                h={0.86}
                position={[
                  islandX - 0.92 + k * 0.0557,
                  0.45,
                  islandZ + s * 0.375,
                ]}
                material={m.walnut}
                segments={12}
              />
            ))}
          </group>
        ))}
      </SetPiece>
      <SetPiece enter={enterAt(i++)} spin={-1}>
        <Box
          size={[2.1, 0.05, 0.95]}
          position={[islandX, 0.905, islandZ]}
          material={m.marble}
        />
        {[-1, 1].map((s) => (
          <Box
            key={s}
            size={[0.05, 0.88, 0.95]}
            position={[islandX + s * 1.025, 0.44, islandZ]}
            material={m.marble}
          />
        ))}
        <Box
          size={[0.52, 0.006, 0.38]}
          position={[islandX - 0.45, 0.932, islandZ - 0.1]}
          material={m.blackGlass}
        />
        <Cyl
          r={0.016}
          h={0.32}
          position={[islandX - 0.45, 1.09, islandZ - 0.34]}
          material={m.brass}
        />
        <mesh
          position={[islandX - 0.45, 1.25, islandZ - 0.24]}
          rotation={[0, Math.PI / 2, 0]}
          material={m.brass}
          castShadow
        >
          <torusGeometry args={[0.1, 0.014, 12, 32, Math.PI]} />
        </mesh>
        {/* Fruit bowl */}
        <mesh
          position={[islandX + 0.5, 0.99, islandZ + 0.05]}
          material={m.ceramicDark}
          castShadow
        >
          <sphereGeometry
            args={[0.16, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]}
          />
        </mesh>
        {[
          [0.45, 0.99, 0.02],
          [0.56, 0.99, 0.09],
          [0.5, 1.05, 0.06],
        ].map(([x, y, z], k) => (
          <Sphere
            key={k}
            r={0.055}
            position={[islandX + x, y, islandZ + z]}
            material={m.fruit}
          />
        ))}
      </SetPiece>

      {/* Bar stools */}
      {[-0.6, 0, 0.6].map((dx, k) => (
        <SetPiece key={dx} enter={enterAt(i++)} spin={k % 2 ? 1 : -1}>
          <group position={[islandX + dx, 0, islandZ + 0.78]}>
            <Box
              size={[0.4, 0.07, 0.38]}
              position={[0, 0.68, 0]}
              material={m.boucle}
              radius={0.034}
            />
            <Box
              size={[0.4, 0.2, 0.05]}
              position={[0, 0.82, 0.18]}
              rotation={[0.18, 0, 0]}
              material={m.boucle}
              radius={0.024}
            />
            {[
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ].map(([sx, sz]) => (
              <Cyl
                key={`${sx}${sz}`}
                r={0.012}
                h={0.66}
                position={[sx * 0.15, 0.33, sz * 0.14]}
                rotation={[sz * 0.06, 0, -sx * 0.06]}
                material={m.blackMetal}
                segments={10}
              />
            ))}
            <mesh
              position={[0, 0.24, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              material={m.brass}
              castShadow
            >
              <torusGeometry args={[0.18, 0.008, 8, 40]} />
            </mesh>
          </group>
        </SetPiece>
      ))}

      {/* Linear pendant over the island */}
      <SetPiece enter={enterAt(i++)}>
        <Box
          size={[1.6, 0.04, 0.06]}
          position={[islandX, 1.95, islandZ]}
          material={m.blackMetal}
        />
        <Box
          size={[1.55, 0.006, 0.04]}
          position={[islandX, 1.928, islandZ]}
          material={m.led}
          shadow={false}
        />
        {[-0.7, 0.7].map((dx) => (
          <Cyl
            key={dx}
            r={0.003}
            h={0.75}
            position={[islandX + dx, 2.35, islandZ]}
            material={m.blackMetal}
            segments={6}
          />
        ))}
        <pointLight
          position={[islandX, 1.8, islandZ]}
          intensity={2.2}
          distance={2.6}
          color="#ffd29a"
        />
      </SetPiece>
    </>
  );
}

// Floor, walls and ceiling shared by both rooms. The back and left walls are solid;
// the ceiling, right and front walls are one-sided planes facing inwards, so they
// close the room around an inside camera and vanish when the camera is outside.
function Shell() {
  const m = useM();
  const progress = useContext(ProgressContext)!;
  const bedroomWall = useMemo(() => new THREE.Color("#e4d7c7"), []);
  const kitchenWall = useMemo(() => new THREE.Color("#6b5a4c"), []);
  useFrame(() => {
    const t = clamp((progress.get() - 0.5) / 0.12, 0, 1);
    m.plaster.color.copy(bedroomWall).lerp(kitchenWall, t * t * (3 - 2 * t));
  });
  return (
    <group>
      <Box
        size={[4.52, 0.14, 3.52]}
        position={[-0.06, -0.09, -0.06]}
        material={m.slab}
      />
      <Box
        size={[4.4, 0.02, 3.4]}
        position={[0, -0.01, 0]}
        material={m.oakFloor}
        shadow={false}
      />
      <Box
        size={[4.52, 2.75, 0.12]}
        position={[-0.06, 1.375, -1.76]}
        material={m.plaster}
      />
      <Box
        size={[0.12, 2.75, 3.4]}
        position={[-2.26, 1.375, 0]}
        material={m.plaster}
      />

      <mesh
        position={[0, 2.75, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={m.plaster}
        receiveShadow
      >
        <planeGeometry args={[4.4, 3.4]} />
      </mesh>
      <mesh
        position={[2.2, 1.375, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        material={m.plaster}
        receiveShadow
      >
        <planeGeometry args={[3.4, 2.75]} />
      </mesh>
      <mesh
        position={[0, 1.375, 1.7]}
        rotation={[0, Math.PI, 0]}
        material={m.plaster}
        receiveShadow
      >
        <planeGeometry args={[4.4, 2.75]} />
      </mesh>
      {/* Recessed downlights */}
      {[
        [-0.9, -0.7],
        [1.3, -0.7],
        [-0.9, 0.9],
        [1.3, 0.9],
      ].map(([x, z]) => (
        <mesh
          key={`${x}${z}`}
          position={[x, 2.745, z]}
          rotation={[Math.PI / 2, 0, 0]}
          material={m.led}
        >
          <circleGeometry args={[0.045, 24]} />
        </mesh>
      ))}
    </group>
  );
}

const sampleA = new THREE.Vector3();
const sampleB = new THREE.Vector3();
const goalPos = new THREE.Vector3();
const goalTarget = new THREE.Vector3();

// Interpolates the camera keyframes with an ease-in-out per segment, so the
// camera settles at each key while the copy for that moment is on screen.
function sampleCamera(
  p: number,
  aspect: number,
  fov: number,
  pos: THREE.Vector3,
  target: THREE.Vector3,
) {
  const keys = CAMERA_KEYS;
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1].t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const u = clamp((p - a.t) / (b.t - a.t), 0, 1);
  const s = u * u * (3 - 2 * u);

  // Outside views back off on narrow screens so the whole room stays in frame
  const hfov =
    2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov) / 2) * aspect);
  const place = (k: CameraKey, out: THREE.Vector3) => {
    out.set(...k.pos);
    if (!k.outside) return out;
    const t = new THREE.Vector3(...k.target);
    const dist = out.distanceTo(t);
    const needed = 3.1 / Math.tan(hfov / 2);
    return out
      .sub(t)
      .multiplyScalar(Math.max(1, needed / dist))
      .add(t);
  };
  pos.copy(place(a, sampleA)).lerp(place(b, sampleB), s);
  target.set(...a.target).lerp(sampleB.set(...b.target), s);
}

function CameraRig({
  reduced,
  pointer,
}: {
  reduced: boolean;
  pointer: RefObject<{ x: number; y: number }>;
}) {
  const progress = useContext(ProgressContext)!;
  const lookAt = useRef<THREE.Vector3 | null>(null);

  useFrame((state, dt) => {
    const camera = state.camera as THREE.PerspectiveCamera;
    const aspect = state.size.width / state.size.height;
    const fov = aspect < 1 ? 62 : 50;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    const p = reduced ? 0 : progress.get();
    sampleCamera(p, aspect, fov, goalPos, goalTarget);
    goalPos.x += pointer.current.x * 0.12;
    goalPos.y -= pointer.current.y * 0.08;

    if (!lookAt.current) {
      camera.position.copy(goalPos);
      lookAt.current = goalTarget.clone();
    }
    const k = 1 - Math.exp(-4 * dt);
    camera.position.lerp(goalPos, k);
    lookAt.current.lerp(goalTarget, k);
    camera.lookAt(lookAt.current);
  });
  return null;
}

function Scene({
  reduced,
  pointer,
}: {
  reduced: boolean;
  pointer: RefObject<{ x: number; y: number }>;
}) {
  const materials = useMaterials();
  return (
    <MaterialsContext.Provider value={materials}>
      <CameraRig reduced={reduced} pointer={pointer} />
      <Shell />
      <Bedroom />
      {!reduced && <Kitchen />}
      <ContactShadows
        position={[-0.06, -0.17, -0.06]}
        scale={7}
        resolution={512}
        blur={2.8}
        far={1}
        opacity={0.55}
        color="#24170e"
        frames={1}
      />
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
      camera={{ position: [1.75, 1.5, 1.5], fov: 44, near: 0.05, far: 60 }}
      gl={{ antialias: true, alpha: true }}
      onCreated={() => onReady?.()}
    >
      <ProgressContext.Provider value={progress}>
        <ambientLight intensity={0.35} />
        <directionalLight
          position={[4, 7, 6]}
          intensity={1.5}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0002}
          shadow-normalBias={0.02}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
        />
        <Environment resolution={256} frames={1}>
          <Lightformer
            form="rect"
            intensity={2}
            color="#fff4e6"
            position={[0, 5, 2]}
            rotation-x={Math.PI / 2}
            scale={[8, 4, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.4}
            color="#ffe2c2"
            position={[-5, 2, 2]}
            rotation-y={Math.PI / 2}
            scale={[5, 3, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1}
            color="#ffffff"
            position={[5, 2, 3]}
            rotation-y={-Math.PI / 2}
            scale={[4, 4, 1]}
          />
        </Environment>
        <Scene reduced={reduced} pointer={pointer} />
      </ProgressContext.Provider>
    </Canvas>
  );
}
