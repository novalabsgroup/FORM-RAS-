"use client";

import type * as THREE from "three";
import { useM } from "./materials";
import { Box, Curtain } from "./primitives";

// Room interior: x -2.6..2.6, z -2.1..2.1, y 0..3. Window on the right wall (+x).
export const ROOM = { w: 2.6, d: 2.1, h: 3 };

export function Shell({
  wall,
  floor,
  drapes = true,
}: {
  wall: THREE.Material;
  floor: THREE.Material;
  drapes?: boolean;
}) {
  const m = useM();
  const { w, d, h } = ROOM;
  const cove = 0.42;
  return (
    <group>
      {/* Envelope. Walls and ceiling never cast shadows so window light can enter */}
      <Box
        size={[w * 2, 0.04, d * 2]}
        position={[0, -0.02, 0]}
        material={floor}
        shadow={false}
      />
      <Box
        size={[w * 2, 0.04, d * 2]}
        position={[0, h + 0.02, 0]}
        material={m.ceiling}
        shadow={false}
      />
      <Box
        size={[w * 2, h, 0.1]}
        position={[0, h / 2, -d - 0.05]}
        material={wall}
        shadow={false}
      />
      <Box
        size={[w * 2, h, 0.1]}
        position={[0, h / 2, d + 0.05]}
        material={wall}
        shadow={false}
      />
      <Box
        size={[0.1, h, d * 2]}
        position={[-w - 0.05, h / 2, 0]}
        material={wall}
        shadow={false}
      />
      <Box
        size={[0.1, h, d * 2]}
        position={[w + 0.05, h / 2, 0]}
        material={wall}
        shadow={false}
      />

      {/* Tray ceiling: a dropped perimeter band with a glowing cove on its inner edge */}
      <Box
        size={[w * 2, 0.14, cove]}
        position={[0, h - 0.07, -d + cove / 2]}
        material={m.ceiling}
        shadow={false}
      />
      <Box
        size={[w * 2, 0.14, cove]}
        position={[0, h - 0.07, d - cove / 2]}
        material={m.ceiling}
        shadow={false}
      />
      <Box
        size={[cove, 0.14, d * 2]}
        position={[-w + cove / 2, h - 0.07, 0]}
        material={m.ceiling}
        shadow={false}
      />
      <Box
        size={[cove, 0.14, d * 2]}
        position={[w - cove / 2, h - 0.07, 0]}
        material={m.ceiling}
        shadow={false}
      />
      <Box
        size={[w * 2 - cove * 2, 0.012, 0.012]}
        position={[0, h - 0.13, -d + cove]}
        material={m.cove}
        shadow={false}
      />
      <Box
        size={[w * 2 - cove * 2, 0.012, 0.012]}
        position={[0, h - 0.13, d - cove]}
        material={m.cove}
        shadow={false}
      />
      <Box
        size={[0.012, 0.012, d * 2 - cove * 2]}
        position={[-w + cove, h - 0.13, 0]}
        material={m.cove}
        shadow={false}
      />
      <Box
        size={[0.012, 0.012, d * 2 - cove * 2]}
        position={[w - cove, h - 0.13, 0]}
        material={m.cove}
        shadow={false}
      />

      {/* Skirting */}
      <Box
        size={[w * 2, 0.08, 0.015]}
        position={[0, 0.04, -d + 0.008]}
        material={m.shadowGap}
        shadow={false}
      />
      <Box
        size={[0.015, 0.08, d * 2]}
        position={[w - 0.008, 0.04, 0]}
        material={m.shadowGap}
        shadow={false}
      />

      {/* Window wall: daylight panel behind sheers, bronze mullions, velvet side drapes */}
      <mesh
        position={[w - 0.004, 1.45, -0.35]}
        rotation={[0, -Math.PI / 2, 0]}
        material={m.window}
      >
        <planeGeometry args={[3.0, 2.5]} />
      </mesh>
      {[-1.85, -0.85, 0.15, 1.15].map((z) => (
        <Box
          key={z}
          size={[0.03, 2.5, 0.035]}
          position={[w - 0.02, 1.45, z]}
          material={m.blackMetal}
          shadow={false}
        />
      ))}
      <Box
        size={[0.03, 0.035, 3.0]}
        position={[w - 0.02, 1.45, -0.35]}
        material={m.blackMetal}
        shadow={false}
      />
      <Curtain
        width={3.6}
        height={h - 0.16}
        folds={14}
        depth={0.035}
        position={[w - 0.16, (h - 0.16) / 2, -0.35]}
        rotation={[0, -Math.PI / 2, 0]}
        material={m.sheer}
      />
      {drapes &&
        [-1.85, 1.15].map((z) => (
          <Curtain
            key={z}
            width={0.6}
            height={h - 0.16}
            folds={3}
            depth={0.05}
            position={[w - 0.26, (h - 0.16) / 2, z]}
            rotation={[0, -Math.PI / 2, 0]}
            material={m.drape}
          />
        ))}
    </group>
  );
}
