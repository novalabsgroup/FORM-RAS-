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
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import * as THREE from "three";
import { createWoodMaterial, woods } from "./wood-texture";

type Vec = [number, number, number];
type Pose = { pos: Vec; rot?: Vec };

const { clamp, damp } = THREE.MathUtils;

function smoothstep(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

// 0 = assembled, 1 = fully exploded. Explodes in the first half of the hero scroll,
// holds, then reassembles.
function explodeAt(progress: number) {
  return (
    smoothstep(0.08, 0.34, progress) * (1 - smoothstep(0.58, 0.86, progress))
  );
}

// Curved backrest: an arc-shaped band extruded upwards
function createBackrestGeometry() {
  const R = 0.75;
  const thickness = 0.032;
  const span = 0.5;
  const steps = 48;
  const shape = new THREE.Shape();
  for (let i = 0; i <= steps; i++) {
    const a = -span + (2 * span * i) / steps;
    const [x, y] = [Math.sin(a) * R, Math.cos(a) * R];
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const a = -span + (2 * span * i) / steps;
    shape.lineTo(Math.sin(a) * (R - thickness), Math.cos(a) * (R - thickness));
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.17,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 4,
  });
  // Extrusion now points up; the arc's outer apex sits at z = -0.34
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, R - 0.34);
  return geo;
}

function Part({
  pose,
  offset,
  explode,
  children,
}: {
  pose: Pose;
  offset: Pose;
  explode: RefObject<number>;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const e = explode.current;
    const r = pose.rot ?? [0, 0, 0];
    const ro = offset.rot ?? [0, 0, 0];
    g.position.set(
      pose.pos[0] + offset.pos[0] * e,
      pose.pos[1] + offset.pos[1] * e,
      pose.pos[2] + offset.pos[2] * e,
    );
    g.rotation.set(r[0] + ro[0] * e, r[1] + ro[1] * e, r[2] + ro[2] * e);
  });
  return <group ref={ref}>{children}</group>;
}

const corners = [
  [-1, 1],
  [1, 1],
  [-1, -1],
  [1, -1],
] as const;

function Chair({
  progress,
  reduced,
  pointer,
}: {
  progress: MotionValue<number>;
  reduced: boolean;
  pointer: RefObject<{ x: number; y: number }>;
}) {
  const stage = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const explode = useRef(0);
  const spin = useRef(0);

  const m = useMemo(
    () => ({
      walnut: createWoodMaterial({ ...woods.walnut, seed: 7 }),
      oak: createWoodMaterial({ ...woods.oak, seed: 21 }, [1.2, 1]),
      oakBack: createWoodMaterial({ ...woods.oak, seed: 33 }, [1.4, 2.6], true),
      fabric: new THREE.MeshPhysicalMaterial({
        color: "#eddcc6",
        roughness: 0.95,
        sheen: 1,
        sheenRoughness: 0.7,
        sheenColor: new THREE.Color("#fff4e4"),
      }),
    }),
    [],
  );
  const g = useMemo(
    () => ({
      leg: new THREE.CylinderGeometry(0.03, 0.018, 0.47, 32),
      post: new THREE.CylinderGeometry(0.019, 0.023, 0.42, 24),
      backrest: createBackrestGeometry(),
    }),
    [],
  );

  useEffect(
    () => () => {
      Object.values(g).forEach((geo) => geo.dispose());
      Object.values(m).forEach((mat) => {
        mat.map?.dispose();
        mat.bumpMap?.dispose();
        mat.dispose();
      });
    },
    [g, m],
  );

  useFrame((state, dt) => {
    const p = reduced ? 0 : progress.get();
    explode.current = damp(explode.current, reduced ? 0 : explodeAt(p), 6, dt);
    if (!reduced) spin.current += dt * 0.1;

    const b = body.current;
    const s = stage.current;
    if (!b || !s) return;
    // One full turn across the hero, so the chair faces front again at the end
    b.rotation.y = damp(
      b.rotation.y,
      -0.55 + spin.current + p * Math.PI * 2,
      4,
      dt,
    );
    b.rotation.x = damp(b.rotation.x, pointer.current.y * 0.08, 3, dt);
    b.rotation.z = damp(b.rotation.z, -pointer.current.x * 0.04, 3, dt);

    // Desktop: chair sits right of the copy. Narrow screens: centered, lower, smaller.
    const { width, height } = state.viewport;
    const wide = width / height > 1.1;
    const e = explode.current;
    const scale = (wide ? 1 : clamp(width / 1.5, 0.5, 0.95)) * (1 - 0.2 * e);
    s.position.x = damp(s.position.x, wide ? width * 0.2 : 0, 4, dt);
    s.position.y = (wide ? -0.45 : -height * 0.36) + 0.06 * e;
    s.scale.setScalar(scale);
  });

  const legPose = (sx: number, sz: number): Pose => ({
    pos: [sx * 0.34, 0.235, sz * 0.31],
    rot: [-sz * 0.07, 0, sx * 0.07],
  });

  return (
    <group ref={stage} position={[0, -0.45, 0]}>
      <group ref={body}>
        {corners.map(([sx, sz]) => (
          <Part
            key={`leg${sx}${sz}`}
            explode={explode}
            pose={legPose(sx, sz)}
            offset={{
              pos: [sx * 0.42, -0.16, sz * 0.36],
              rot: [-sz * 0.6, 0, sx * 0.7],
            }}
          >
            <mesh
              geometry={g.leg}
              material={m.walnut}
              castShadow
              receiveShadow
            />
          </Part>
        ))}

        {/* Apron rails */}
        {[1, -1].map((sz) => (
          <Part
            key={`rail-z${sz}`}
            explode={explode}
            pose={{ pos: [0, 0.43, sz * 0.31] }}
            offset={{ pos: [0, -0.06, sz * 0.34], rot: [sz * 0.25, 0, 0] }}
          >
            <RoundedBox
              args={[0.62, 0.06, 0.025]}
              radius={0.008}
              material={m.walnut}
              castShadow
            />
          </Part>
        ))}
        {[1, -1].map((sx) => (
          <Part
            key={`rail-x${sx}`}
            explode={explode}
            pose={{ pos: [sx * 0.34, 0.43, 0] }}
            offset={{ pos: [sx * 0.36, -0.04, 0], rot: [0, 0, -sx * 0.3] }}
          >
            <RoundedBox
              args={[0.025, 0.06, 0.56]}
              radius={0.008}
              material={m.walnut}
              castShadow
            />
          </Part>
        ))}

        <Part
          explode={explode}
          pose={{ pos: [0, 0.495, 0] }}
          offset={{ pos: [0, 0.1, 0.04], rot: [0.12, 0.25, 0] }}
        >
          <RoundedBox
            args={[0.82, 0.05, 0.76]}
            radius={0.018}
            smoothness={4}
            material={m.oak}
            castShadow
            receiveShadow
          />
        </Part>

        <Part
          explode={explode}
          pose={{ pos: [0, 0.555, 0.01] }}
          offset={{ pos: [0, 0.3, 0.2], rot: [-0.25, 0.4, 0.06] }}
        >
          <RoundedBox
            args={[0.76, 0.075, 0.7]}
            radius={0.034}
            smoothness={5}
            material={m.fabric}
            castShadow
            receiveShadow
          />
        </Part>

        {[-1, 1].map((sx) => (
          <Part
            key={`post${sx}`}
            explode={explode}
            pose={{ pos: [sx * 0.3, 0.7, -0.262] }}
            offset={{ pos: [sx * 0.34, 0.2, -0.18], rot: [0, 0, -sx * 0.5] }}
          >
            <mesh geometry={g.post} material={m.walnut} castShadow />
          </Part>
        ))}

        <Part
          explode={explode}
          pose={{ pos: [0, 0.71, 0] }}
          offset={{ pos: [0, 0.3, -0.34], rot: [0.45, 0, 0] }}
        >
          <mesh
            geometry={g.backrest}
            material={m.oakBack}
            castShadow
            receiveShadow
          />
        </Part>
      </group>

      <ContactShadows
        position={[0, 0.001, 0]}
        scale={3}
        resolution={512}
        blur={2.6}
        far={1.4}
        opacity={0.55}
        color="#3b2414"
      />
    </group>
  );
}

export default function ChairScene({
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
      shadows
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.55, 3.6], fov: 30 }}
      gl={{ antialias: true, alpha: true }}
      onCreated={() => onReady?.()}
    >
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[2.5, 4, 3]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-camera-left={-2}
        shadow-camera-right={2}
        shadow-camera-top={2}
        shadow-camera-bottom={-2}
      />
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#fff4e6"
          position={[0, 4, 1]}
          rotation-x={Math.PI / 2}
          scale={[6, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#ffe2c2"
          position={[-4, 1.5, 1]}
          rotation-y={Math.PI / 2}
          scale={[4, 2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1}
          color="#ffffff"
          position={[4, 1, -1]}
          rotation-y={-Math.PI / 2}
          scale={[3, 3, 1]}
        />
        <Lightformer
          form="ring"
          intensity={0.8}
          color="#c59b71"
          position={[0, 1, -5]}
          scale={3}
        />
      </Environment>
      <Chair progress={progress} reduced={reduced} pointer={pointer} />
    </Canvas>
  );
}
