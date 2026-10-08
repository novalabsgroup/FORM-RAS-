"use client";

import type * as THREE from "three";
import { useM } from "./materials";
import { Box, Cyl, Instances, range, Sphere } from "./primitives";
import { ROOM, Shell } from "./shell";

const ISLAND = { x: 0.3, z: 0.05, len: 2.8, depth: 1.1 };

// Book-matched marble from floor to ceiling, base run in walnut, slim lit shelves
function BackWall() {
  const m = useM();
  const { d, h } = ROOM;
  const x0 = -1.95;
  const x1 = 2.45;
  const len = x1 - x0;
  const cx = (x0 + x1) / 2;
  const depth = 0.66;
  const zc = -d + depth / 2;
  const cols = 6;
  const colW = len / cols;
  return (
    <group>
      <Box
        size={[ROOM.w - x0, h, 0.03]}
        position={[(x0 + ROOM.w) / 2, h / 2, -d + 0.015]}
        material={m.marbleWall}
        shadow={false}
      />

      <Box
        size={[len, 0.1, depth - 0.08]}
        position={[cx, 0.05, zc - 0.04]}
        material={m.shadowGap}
      />
      <Box
        size={[len, 0.8, depth - 0.04]}
        position={[cx, 0.5, zc - 0.02]}
        material={m.slab}
      />
      {range(cols, (i) => [x0 + colW / 2 + i * colW, 0, 0]).map(([x], i) => (
        <group key={i}>
          {[0.3, 0.69].map((y) => (
            <group key={y}>
              <Box
                size={[colW - 0.008, 0.38, 0.022]}
                position={[x, y, -d + depth - 0.01]}
                material={m.walnutH}
                radius={0.005}
              />
              <Box
                size={[colW - 0.12, 0.01, 0.014]}
                position={[x, y + 0.17, -d + depth + 0.006]}
                material={m.brass}
              />
            </group>
          ))}
        </group>
      ))}
      <Box
        size={[len + 0.02, 0.06, depth + 0.02]}
        position={[cx, 0.93, zc]}
        material={m.marble}
      />

      {/* Induction hob and brass pot filler */}
      <Box
        size={[0.9, 0.008, 0.52]}
        position={[0.65, 0.964, zc]}
        material={m.blackGlass}
      />
      <Cyl
        r={0.012}
        h={0.3}
        position={[0.65, 1.42, -d + 0.05]}
        rotation={[Math.PI / 2, 0, 0]}
        material={m.brass}
      />

      {/* Counter styling */}
      <Box
        size={[0.42, 0.58, 0.03]}
        position={[-1.25, 1.26, -d + 0.07]}
        rotation={[-0.1, 0, 0]}
        material={m.walnut}
        radius={0.012}
      />
      <Box
        size={[0.3, 0.4, 0.025]}
        position={[-0.95, 1.16, -d + 0.09]}
        rotation={[-0.12, 0, 0]}
        material={m.walnutH}
        radius={0.01}
      />
      {[
        [-0.5, 0.16, 0.07],
        [-0.33, 0.22, 0.055],
        [-0.2, 0.12, 0.05],
      ].map(([x, hgt, r]) => (
        <Cyl
          key={x}
          r={r}
          h={hgt}
          position={[x, 0.96 + hgt / 2, zc - 0.08]}
          material={x === -0.33 ? m.ceramicDark : m.ceramic}
        />
      ))}
      <group position={[2.1, 0.96, zc]}>
        <Cyl
          r={0.12}
          r2={0.09}
          h={0.22}
          position={[0, 0.11, 0]}
          material={m.ceramic}
        />
        <Cyl
          r={0.012}
          h={0.4}
          position={[0, 0.42, 0]}
          material={m.branch}
          segments={6}
        />
        <Sphere
          r={0.24}
          position={[0, 0.72, 0]}
          material={m.foliage}
          scale={[1, 0.85, 1]}
        />
      </group>

      {/* Two slim walnut shelves in brass brackets, lit from below */}
      {[1.55, 2.02].map((y) => (
        <group key={y}>
          <Box
            size={[1.7, 0.035, 0.26]}
            position={[-1.0, y, -d + 0.16]}
            material={m.walnutH}
          />
          <Box
            size={[1.7, 0.008, 0.26]}
            position={[-1.0, y - 0.022, -d + 0.16]}
            material={m.brass}
          />
          <Box
            size={[1.6, 0.006, 0.01]}
            position={[-1.0, y - 0.03, -d + 0.26]}
            material={m.led}
            shadow={false}
          />
        </group>
      ))}
      {[
        [-1.65, 0.07, 0.18, m.ceramic],
        [-1.4, 0.05, 0.12, m.ceramicDark],
        [-1.15, 0.1, 0.06, m.ceramic],
        [-0.6, 0.06, 0.22, m.ceramicDark],
        [-0.35, 0.045, 0.14, m.ceramic],
      ].map(([x, r, hgt, mat], i) => (
        <Cyl
          key={i}
          r={r as number}
          h={hgt as number}
          position={[x as number, 1.567 + (hgt as number) / 2, -d + 0.16]}
          material={mat as THREE.Material}
        />
      ))}
      {range(6, (i) => [-1.7 + i * 0.12, 2.037 + 0.075, -d + 0.16]).map(
        (p, i) => (
          <Cyl
            key={i}
            r={0.032}
            h={0.15}
            position={p}
            material={m.clearGlass}
            segments={20}
          />
        ),
      )}
      {range(4, (i) => [-0.9 + i * 0.1, 2.037 + 0.1, -d + 0.16]).map((p, i) => (
        <Box
          key={i}
          size={[0.03, 0.2, 0.17]}
          position={p}
          material={m.books[i % m.books.length]}
        />
      ))}
    </group>
  );
}

// Tall wall: fridge, lit glass display with glassware and bottles, ovens, pantry
function TallWall() {
  const m = useM();
  const { w } = ROOM;
  const x0 = -w;
  const depth = 0.65;
  const cx = x0 + depth / 2;
  const front = x0 + depth;
  const unit = 0.6;
  const zStart = -2.0;
  const height = 2.8;
  const uz = (i: number) => zStart + unit / 2 + i * unit;
  return (
    <group>
      {/* Solid carcasses for the closed units; the display bays stay hollow */}
      <Box
        size={[depth, height, unit * 2]}
        position={[cx, height / 2, zStart + unit]}
        material={m.slab}
      />
      <Box
        size={[depth, height, unit * 2]}
        position={[cx, height / 2, zStart + unit * 5]}
        material={m.slab}
      />

      {/* Fridge and freezer columns */}
      {[0, 1].map((i) => (
        <group key={i}>
          <Box
            size={[0.022, height - 0.12, unit - 0.008]}
            position={[front + 0.011, height / 2 + 0.03, uz(i)]}
            material={m.walnut}
            radius={0.006}
          />
          <Box
            size={[0.025, 1.3, 0.022]}
            position={[
              front + 0.045,
              1.25,
              uz(i) + (i ? -1 : 1) * (unit / 2 - 0.06),
            ]}
            material={m.brass}
          />
        </group>
      ))}

      {/* Display cabinet: two bays of bronze glass */}
      {[2, 3].map((i) => (
        <group key={i}>
          <Box
            size={[0.02, height, unit]}
            position={[x0 + 0.01, height / 2, uz(i)]}
            material={m.walnut}
            shadow={false}
          />
          <Box
            size={[depth, 0.06, unit]}
            position={[cx, height - 0.03, uz(i)]}
            material={m.walnut}
          />
          <Box
            size={[depth, 0.1, unit]}
            position={[cx, 0.05, uz(i)]}
            material={m.shadowGap}
          />
          <Box
            size={[depth, height, 0.02]}
            position={[cx, height / 2, uz(i) + unit / 2 - 0.01]}
            material={m.walnut}
          />
          <Box
            size={[depth, height, 0.02]}
            position={[cx, height / 2, uz(i) - unit / 2 + 0.01]}
            material={m.walnut}
          />
          {[0.35, 0.95, 1.5, 2.05, 2.55].map((y) => (
            <group key={y}>
              <Box
                size={[depth - 0.08, 0.02, unit - 0.04]}
                position={[cx + 0.02, y, uz(i)]}
                material={m.walnut}
              />
              <Box
                size={[0.008, 0.006, unit - 0.06]}
                position={[front - 0.06, y - 0.014, uz(i)]}
                material={m.led}
                shadow={false}
              />
            </group>
          ))}
          {[0.95, 1.5, 2.05].map((y) =>
            range(4, (k) => [cx + 0.05, y + 0.085, uz(i) - 0.2 + k * 0.13]).map(
              (p, k) => (
                <Cyl
                  key={`${y}${k}`}
                  r={0.033}
                  h={0.15}
                  position={p}
                  material={m.clearGlass}
                  segments={20}
                />
              ),
            ),
          )}
          {range(5, (k) => [
            cx + 0.02,
            0.36 + 0.16,
            uz(i) - 0.22 + k * 0.11,
          ]).map((p, k) => (
            <group key={k}>
              <Cyl
                r={0.038}
                h={0.3}
                position={p}
                material={k % 2 ? m.bottleAmber : m.bottleGreen}
                segments={20}
              />
              <Cyl
                r={0.013}
                h={0.09}
                position={[p[0], p[1] + 0.19, p[2]]}
                material={k % 2 ? m.bottleAmber : m.bottleGreen}
                segments={12}
              />
            </group>
          ))}
          <Box
            size={[0.012, height - 0.16, unit - 0.03]}
            position={[front + 0.01, height / 2 + 0.03, uz(i)]}
            material={m.bronzeGlass}
            shadow={false}
          />
          {[-1, 1].map((s) => (
            <Box
              key={s}
              size={[0.024, height - 0.14, 0.018]}
              position={[
                front + 0.01,
                height / 2 + 0.03,
                uz(i) + s * (unit / 2 - 0.012),
              ]}
              material={m.brass}
              shadow={false}
            />
          ))}
        </group>
      ))}

      {/* Built-in ovens */}
      <Box
        size={[0.022, height - 0.12, unit - 0.008]}
        position={[front + 0.011, height / 2 + 0.03, uz(4)]}
        material={m.walnut}
        radius={0.006}
      />
      {[0.95, 1.6].map((y) => (
        <group key={y}>
          <Box
            size={[0.03, 0.56, 0.54]}
            position={[front + 0.03, y, uz(4)]}
            material={m.blackGlass}
          />
          <Box
            size={[0.02, 0.018, 0.42]}
            position={[front + 0.06, y + 0.22, uz(4)]}
            material={m.brass}
          />
        </group>
      ))}

      {/* Pantry */}
      <Box
        size={[0.022, height - 0.12, unit - 0.008]}
        position={[front + 0.011, height / 2 + 0.03, uz(5)]}
        material={m.walnut}
        radius={0.006}
      />
      <Box
        size={[0.025, 1.3, 0.022]}
        position={[front + 0.045, 1.25, uz(5) - (unit / 2 - 0.06)]}
        material={m.brass}
      />
    </group>
  );
}

function Island() {
  const m = useM();
  const { x, z, len, depth } = ISLAND;
  const flutes = Math.floor((len - 0.2) / 0.05);
  return (
    <group>
      <Box
        size={[len - 0.3, 0.06, depth - 0.25]}
        position={[x, 0.03, z]}
        material={m.shadowGap}
      />
      <Box
        size={[len - 0.2, 0.84, depth - 0.15]}
        position={[x, 0.48, z]}
        material={m.slab}
      />
      {[1, -1].map((s) => (
        <Instances
          key={s}
          shape={{ cyl: [0.022, 0.84, 12] }}
          material={m.walnut}
          positions={range(flutes, (i) => [
            x - (len - 0.2) / 2 + 0.025 + i * 0.05,
            0.48,
            z + s * ((depth - 0.15) / 2),
          ])}
        />
      ))}
      <Box
        size={[len - 0.18, 0.012, 0.012]}
        position={[x, 0.065, z + (depth - 0.15) / 2 + 0.03]}
        material={m.led}
        shadow={false}
      />

      {/* Thick waterfall marble */}
      <Box
        size={[len, 0.08, depth]}
        position={[x, 0.94, z]}
        material={m.marble}
      />
      {[-1, 1].map((s) => (
        <Box
          key={s}
          size={[0.08, 0.98, depth]}
          position={[x + s * (len / 2 - 0.04), 0.45, z]}
          material={m.marble}
        />
      ))}

      {/* Sink and gooseneck faucet */}
      <Box
        size={[0.62, 0.006, 0.42]}
        position={[x - 0.55, 0.982, z - 0.12]}
        material={m.blackGlass}
      />
      <Cyl
        r={0.02}
        h={0.36}
        position={[x - 0.55, 1.16, z - 0.42]}
        material={m.brass}
      />
      <mesh
        position={[x - 0.55, 1.34, z - 0.29]}
        rotation={[0, Math.PI / 2, 0]}
        material={m.brass}
        castShadow
      >
        <torusGeometry args={[0.13, 0.018, 12, 40, Math.PI]} />
      </mesh>
      <Cyl
        r={0.016}
        h={0.1}
        position={[x - 0.55, 1.29, z - 0.16]}
        material={m.brass}
      />

      {/* Styling */}
      <mesh
        position={[x + 0.55, 1.06, z + 0.05]}
        material={m.ceramicDark}
        castShadow
      >
        <sphereGeometry
          args={[0.2, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]}
        />
      </mesh>
      {[
        [0.48, 1.04, 0.02],
        [0.62, 1.04, 0.1],
        [0.55, 1.1, -0.02],
        [0.64, 1.05, -0.05],
      ].map(([dx, y, dz], i) => (
        <Sphere
          key={i}
          r={0.055}
          position={[x + dx, y, z + dz]}
          material={m.lemon}
          scale={[1, 0.88, 1]}
        />
      ))}
      <Cyl
        r={0.07}
        r2={0.09}
        h={0.3}
        position={[x + 1.05, 1.13, z - 0.2]}
        material={m.ceramic}
      />
      {[-0.35, 0, 0.3].map((a) => (
        <Cyl
          key={a}
          r={0.004}
          h={0.7}
          position={[x + 1.05 + a * 0.15, 1.6, z - 0.2]}
          rotation={[a * 0.4, 0, a]}
          material={m.branch}
          segments={5}
        />
      ))}
    </group>
  );
}

function Stools() {
  const m = useM();
  const { x, z, depth } = ISLAND;
  return (
    <>
      {[-0.95, -0.32, 0.32, 0.95].map((dx) => (
        <group key={dx} position={[x + dx, 0, z + depth / 2 + 0.36]}>
          <Box
            size={[0.46, 0.08, 0.44]}
            position={[0, 0.72, 0]}
            material={m.leather}
            radius={0.035}
          />
          <Box
            size={[0.46, 0.24, 0.06]}
            position={[0, 0.89, 0.2]}
            rotation={[0.18, 0, 0]}
            material={m.leather}
            radius={0.025}
          />
          {[
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ].map(([sx, sz]) => (
            <Cyl
              key={`${sx}${sz}`}
              r={0.011}
              h={0.7}
              position={[sx * 0.17, 0.35, sz * 0.16]}
              rotation={[sz * 0.05, 0, -sx * 0.05]}
              material={m.brass}
              segments={10}
            />
          ))}
          <mesh
            position={[0, 0.27, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            material={m.brass}
            castShadow
          >
            <torusGeometry args={[0.19, 0.009, 8, 40]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Pendants() {
  const m = useM();
  const { x, z } = ISLAND;
  return (
    <>
      {[-0.85, 0, 0.85].map((dx) => (
        <group key={dx} position={[x + dx, 0, z]}>
          <Cyl
            r={0.006}
            h={ROOM.h - 2.2}
            position={[0, (ROOM.h + 2.2) / 2, 0]}
            material={m.brass}
            segments={8}
          />
          <Cyl
            r={0.045}
            h={0.06}
            position={[0, 2.2, 0]}
            material={m.brass}
            segments={24}
          />
          <Sphere
            r={0.18}
            position={[0, 2.0, 0]}
            material={m.smokedGlobe}
            shadow={false}
          />
          <Sphere
            r={0.035}
            position={[0, 2.0, 0]}
            material={m.bulb}
            shadow={false}
          />
        </group>
      ))}
    </>
  );
}

export function Kitchen() {
  const m = useM();
  return (
    <group>
      <Shell wall={m.plasterKitchen} floor={m.stoneFloor} drapes={false} />
      <BackWall />
      <TallWall />
      <Island />
      <Stools />
      <Pendants />
    </group>
  );
}
