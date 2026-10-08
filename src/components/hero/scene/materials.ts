"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  createMarbleMaterial,
  createPlasterMaterial,
  createStoneMaterial,
  createWoodMaterial,
  woods,
} from "./textures";

const physical = (p: THREE.MeshPhysicalMaterialParameters) =>
  new THREE.MeshPhysicalMaterial(p);

const fabric = (color: string, sheen = "#ffffff", roughness = 0.95) =>
  physical({
    color,
    roughness,
    sheen: 1,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(sheen),
  });

const glow = (hex: string, k: number) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(hex).multiplyScalar(k),
    toneMapped: false,
  });

function createMaterials() {
  return {
    // Woods and stone
    walnut: createWoodMaterial({ ...woods.walnut, seed: 7 }),
    walnutH: createWoodMaterial({ ...woods.walnut, seed: 12 }, [1, 1], true),
    oakFloor: createWoodMaterial(
      { ...woods.oak, seed: 5, planks: 4 },
      [2.4, 1.8],
    ),
    stoneFloor: createStoneMaterial(3, [2.9, 2.3]),
    marble: createMarbleMaterial(9),
    marbleWall: createMarbleMaterial(17, [2, 1.4]),

    // Surfaces
    plasterBedroom: createPlasterMaterial("#d9cbb9", 4),
    plasterKitchen: createPlasterMaterial("#b6a693", 8),
    ceiling: new THREE.MeshStandardMaterial({
      color: "#efe8de",
      roughness: 0.95,
    }),
    slab: new THREE.MeshStandardMaterial({ color: "#2a1d15", roughness: 0.8 }),
    shadowGap: new THREE.MeshStandardMaterial({
      color: "#120c08",
      roughness: 0.9,
    }),

    // Textiles and leather
    linen: fabric("#f4efe8"),
    cream: fabric("#ecdfcd", "#fff3e2"),
    taupe: fabric("#a8927d", "#e8d6c2"),
    boucle: fabric("#cdbba6", "#f4e6d4", 1),
    velvet: fabric("#5e3f2c", "#c9926a", 0.8),
    drape: fabric("#8c7665", "#d9c3ad", 0.9),
    leather: physical({
      color: "#8a4b26",
      roughness: 0.42,
      clearcoat: 0.35,
      clearcoatRoughness: 0.4,
    }),
    leatherCream: physical({
      color: "#e4d4bf",
      roughness: 0.5,
      clearcoat: 0.25,
      clearcoatRoughness: 0.4,
    }),
    rugBorder: new THREE.MeshStandardMaterial({
      color: "#8f7a66",
      roughness: 1,
    }),
    rug: new THREE.MeshStandardMaterial({ color: "#d4c4b0", roughness: 1 }),
    sheer: physical({
      color: "#f6efe4",
      roughness: 1,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),

    // Metals and glass
    brass: new THREE.MeshStandardMaterial({
      color: "#c9a46c",
      metalness: 1,
      roughness: 0.2,
    }),
    blackMetal: new THREE.MeshStandardMaterial({
      color: "#1d1915",
      metalness: 0.7,
      roughness: 0.38,
    }),
    blackGlass: physical({
      color: "#0b0a09",
      roughness: 0.04,
      clearcoat: 1,
      metalness: 0.2,
    }),
    bronzeGlass: physical({
      color: "#4a3221",
      roughness: 0.06,
      metalness: 0.1,
      transparent: true,
      opacity: 0.38,
      clearcoat: 1,
    }),
    clearGlass: physical({
      color: "#f2f5f3",
      roughness: 0.02,
      transparent: true,
      opacity: 0.28,
      clearcoat: 1,
    }),
    bottleGreen: physical({
      color: "#1f3324",
      roughness: 0.08,
      clearcoat: 1,
      transparent: true,
      opacity: 0.9,
    }),
    bottleAmber: physical({
      color: "#5a2f12",
      roughness: 0.08,
      clearcoat: 1,
      transparent: true,
      opacity: 0.9,
    }),
    smokedGlobe: physical({
      color: "#c08a52",
      emissive: new THREE.Color("#ffb46a"),
      emissiveIntensity: 0.35,
      roughness: 0.06,
      transparent: true,
      opacity: 0.55,
      clearcoat: 1,
    }),
    frostedGlobe: physical({
      color: "#fff4e4",
      emissive: new THREE.Color("#ffc97f"),
      emissiveIntensity: 1.6,
      roughness: 0.4,
    }),

    // Objects
    ceramic: physical({ color: "#efe7dc", roughness: 0.45, clearcoat: 0.3 }),
    ceramicDark: physical({ color: "#4e423a", roughness: 0.5, clearcoat: 0.2 }),
    lemon: physical({ color: "#e2bd3f", roughness: 0.45, clearcoat: 0.4 }),
    foliage: new THREE.MeshStandardMaterial({
      color: "#56633f",
      roughness: 0.8,
    }),
    branch: new THREE.MeshStandardMaterial({
      color: "#5a4433",
      roughness: 0.9,
    }),
    books: ["#3d4a52", "#b9a58e", "#6e4a35", "#e8dccb"].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }),
    ),
    garments: [
      "#d9c8b4",
      "#8a7563",
      "#efe6da",
      "#4e423a",
      "#b29d8a",
      "#c9b29a",
      "#6e5b4c",
    ].map((c) => fabric(c)),

    // Light sources
    led: glow("#ffd49c", 3),
    cove: glow("#ffdcae", 2.2),
    bulb: glow("#ffd9a0", 4),
    window: new THREE.MeshBasicMaterial({ color: "#fff2df" }),
  };
}

export type Materials = ReturnType<typeof createMaterials>;

export function useMaterials() {
  const m = useMemo(() => createMaterials(), []);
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

export const MaterialsContext = createContext<Materials | null>(null);
export const useM = () => useContext(MaterialsContext)!;
