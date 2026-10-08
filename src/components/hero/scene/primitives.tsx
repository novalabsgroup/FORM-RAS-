"use client";

import { RoundedBox } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

export type Vec = [number, number, number];

export function Box({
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

export function Cyl({
  r,
  h,
  position,
  material,
  rotation,
  r2,
  segments = 32,
  open = false,
}: {
  r: number;
  h: number;
  position: Vec;
  material: THREE.Material;
  rotation?: Vec;
  r2?: number;
  segments?: number;
  open?: boolean;
}) {
  return (
    <mesh
      position={position}
      rotation={rotation}
      material={material}
      castShadow
      receiveShadow
    >
      <cylinderGeometry args={[r, r2 ?? r, h, segments, 1, open]} />
    </mesh>
  );
}

export function Sphere({
  r,
  position,
  material,
  scale,
  shadow = true,
}: {
  r: number;
  position: Vec;
  material: THREE.Material;
  scale?: Vec;
  shadow?: boolean;
}) {
  return (
    <mesh
      position={position}
      material={material}
      scale={scale}
      castShadow={shadow}
      receiveShadow
    >
      <sphereGeometry args={[r, 32, 24]} />
    </mesh>
  );
}

// Many identical slats or flutes in one draw call
export function Instances({
  shape,
  material,
  positions,
}: {
  shape: { box: Vec } | { cyl: [number, number, number] };
  material: THREE.Material;
  positions: Vec[];
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(
    () =>
      "box" in shape
        ? new THREE.BoxGeometry(...shape.box)
        : new THREE.CylinderGeometry(
            shape.cyl[0],
            shape.cyl[0],
            shape.cyl[1],
            shape.cyl[2],
          ),
    // Shapes are static literals per call site
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    positions.forEach((p, i) => {
      matrix.makeTranslation(...p);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [positions]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, positions.length]}
      castShadow
      receiveShadow
    />
  );
}

// Pleated fabric: a plane rippled along its width
export function Curtain({
  width,
  height,
  folds,
  depth,
  position,
  rotation,
  material,
}: {
  width: number;
  height: number;
  folds: number;
  depth: number;
  position: Vec;
  rotation?: Vec;
  material: THREE.Material;
}) {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(width, height, folds * 12, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, Math.sin((x / width) * folds * Math.PI * 2) * depth);
    }
    geo.computeVertexNormals();
    return geo;
  }, [width, height, folds, depth]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh
      geometry={geometry}
      position={position}
      rotation={rotation}
      material={material}
      receiveShadow
    />
  );
}

export const range = (n: number, f: (i: number) => Vec) =>
  Array.from({ length: n }, (_, i) => f(i));
