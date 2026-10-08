"use client";

import { useM } from "./materials";
import { Box, Cyl, Instances, range, Sphere, type Vec } from "./primitives";
import { ROOM, Shell } from "./shell";

const BED_X = 0.2;

// Fluted walnut wall behind the bed, framed by brass inlays and washed with light
function FeatureWall() {
  const m = useM();
  const { d, h } = ROOM;
  const from = -1.55;
  const to = 1.95;
  const pitch = 0.062;
  const count = Math.floor((to - from) / pitch);
  return (
    <group>
      <Box
        size={[to - from, h, 0.03]}
        position={[(from + to) / 2, h / 2, -d + 0.015]}
        material={m.slab}
        shadow={false}
      />
      <Instances
        shape={{ cyl: [0.026, h, 14] }}
        material={m.walnut}
        positions={range(count, (i) => [
          from + pitch / 2 + i * pitch,
          h / 2,
          -d + 0.035,
        ])}
      />
      {[from, to].map((x) => (
        <Box
          key={x}
          size={[0.018, h, 0.07]}
          position={[x, h / 2, -d + 0.035]}
          material={m.brass}
          shadow={false}
        />
      ))}
    </group>
  );
}

function Headboard() {
  const m = useM();
  const { d } = ROOM;
  const z = -d + 0.15;
  return (
    <group>
      {range(8, (i) => [BED_X + (i - 3.5) * 0.335, 1.03, z]).map((p, i) => (
        <Box
          key={i}
          size={[0.33, 1.36, 0.16]}
          position={p}
          material={m.boucle}
          radius={0.07}
        />
      ))}
      <Box
        size={[2.72, 0.022, 0.2]}
        position={[BED_X, 1.72, z]}
        material={m.brass}
      />
      <Box
        size={[2.6, 0.01, 0.01]}
        position={[BED_X, 1.735, -d + 0.06]}
        material={m.led}
        shadow={false}
      />
    </group>
  );
}

function Bed() {
  const m = useM();
  return (
    <group>
      {/* Upholstered frame floating on a recessed, lit plinth */}
      <Box
        size={[2.0, 0.06, 2.1]}
        position={[BED_X, 0.03, -0.75]}
        material={m.shadowGap}
      />
      <Box
        size={[2.1, 0.006, 0.01]}
        position={[BED_X, 0.058, 0.33]}
        material={m.led}
        shadow={false}
      />
      <Box
        size={[2.2, 0.36, 2.3]}
        position={[BED_X, 0.24, -0.71]}
        material={m.boucle}
        radius={0.06}
      />
      <Box
        size={[2.06, 0.24, 2.18]}
        position={[BED_X, 0.54, -0.74]}
        material={m.linen}
        radius={0.08}
      />

      {/* Bedding */}
      <Box
        size={[2.16, 0.08, 1.55]}
        position={[BED_X, 0.7, -0.25]}
        material={m.cream}
        radius={0.035}
      />
      <Box
        size={[2.16, 0.3, 0.05]}
        position={[BED_X, 0.56, 0.52]}
        material={m.cream}
        radius={0.02}
      />
      <Box
        size={[2.2, 0.05, 0.5]}
        position={[BED_X, 0.755, 0.15]}
        material={m.velvet}
        radius={0.02}
      />
      <Box
        size={[2.2, 0.26, 0.04]}
        position={[BED_X, 0.63, 0.42]}
        rotation={[0.08, 0, 0]}
        material={m.velvet}
        radius={0.015}
      />

      {[-1, 1].map((s) => (
        <Box
          key={`e${s}`}
          size={[0.82, 0.66, 0.18]}
          position={[BED_X + s * 0.46, 0.98, -1.72]}
          rotation={[-0.2, 0, 0]}
          material={m.linen}
          radius={0.08}
        />
      ))}
      {[-1, 1].map((s) => (
        <Box
          key={`s${s}`}
          size={[0.76, 0.46, 0.16]}
          position={[BED_X + s * 0.42, 0.86, -1.53]}
          rotation={[-0.32, 0, 0]}
          material={m.cream}
          radius={0.07}
        />
      ))}
      {[-1, 1].map((s) => (
        <Box
          key={`a${s}`}
          size={[0.42, 0.42, 0.14]}
          position={[BED_X + s * 0.56, 0.86, -1.38]}
          rotation={[-0.38, s * 0.12, 0]}
          material={m.velvet}
          radius={0.06}
        />
      ))}
      <Cyl
        r={0.11}
        h={0.95}
        position={[BED_X, 0.83, -1.3]}
        rotation={[0, 0, Math.PI / 2]}
        material={m.taupe}
      />
    </group>
  );
}

function Bench() {
  const m = useM();
  return (
    <group position={[BED_X, 0, 0.85]}>
      <Box
        size={[1.6, 0.14, 0.48]}
        position={[0, 0.45, 0]}
        material={m.leatherCream}
        radius={0.05}
      />
      {[-0.65, 0.65].map((x) => (
        <group key={x}>
          {[-0.18, 0.18].map((z) => (
            <Cyl
              key={z}
              r={0.012}
              h={0.38}
              position={[x, 0.19, z]}
              material={m.brass}
              segments={12}
            />
          ))}
          <Box
            size={[0.024, 0.024, 0.4]}
            position={[x, 0.012, 0]}
            material={m.brass}
          />
        </group>
      ))}
    </group>
  );
}

function GlobeCluster({ x, z }: { x: number; z: number }) {
  const m = useM();
  const globes: [number, number, number, number][] = [
    [0, 0, 1.4, 0.1],
    [0.13, 0.09, 1.62, 0.075],
    [-0.11, 0.1, 1.82, 0.062],
  ];
  return (
    <group>
      {globes.map(([dx, dz, y, r]) => (
        <group key={y}>
          <Sphere
            r={r}
            position={[x + dx, y, z + dz]}
            material={m.frostedGlobe}
            shadow={false}
          />
          <Cyl
            r={0.018}
            h={0.04}
            position={[x + dx, y + r + 0.01, z + dz]}
            material={m.brass}
            segments={16}
          />
          <Cyl
            r={0.004}
            h={ROOM.h - y - r}
            position={[x + dx, (ROOM.h + y + r) / 2, z + dz]}
            material={m.brass}
            segments={6}
          />
        </group>
      ))}
    </group>
  );
}

function Nightstand({ x, side }: { x: number; side: "left" | "right" }) {
  const m = useM();
  const z = -1.8;
  return (
    <group>
      <Box
        size={[0.6, 0.36, 0.45]}
        position={[x, 0.42, z]}
        material={m.walnutH}
        radius={0.012}
      />
      <Box
        size={[0.62, 0.025, 0.47]}
        position={[x, 0.613, z]}
        material={m.marble}
      />
      <Box
        size={[0.56, 0.006, 0.004]}
        position={[x, 0.42, z + 0.226]}
        material={m.shadowGap}
        shadow={false}
      />
      <Box
        size={[0.18, 0.012, 0.02]}
        position={[x, 0.52, z + 0.235]}
        material={m.brass}
      />
      <Box
        size={[0.56, 0.006, 0.01]}
        position={[x, 0.238, z + 0.15]}
        material={m.led}
        shadow={false}
      />
      {side === "left" ? (
        <>
          <Box
            size={[0.24, 0.035, 0.17]}
            position={[x - 0.1, 0.643, z]}
            material={m.books[0]}
          />
          <Box
            size={[0.22, 0.03, 0.16]}
            position={[x - 0.1, 0.676, z]}
            rotation={[0, 0.15, 0]}
            material={m.books[1]}
          />
          <Sphere
            r={0.05}
            position={[x - 0.1, 0.74, z]}
            material={m.ceramicDark}
          />
          <Cyl
            r={0.045}
            r2={0.06}
            h={0.16}
            position={[x + 0.15, 0.705, z - 0.04]}
            material={m.ceramic}
          />
        </>
      ) : (
        <>
          <Cyl
            r={0.055}
            r2={0.075}
            h={0.26}
            position={[x + 0.1, 0.755, z - 0.03]}
            material={m.ceramic}
          />
          {[-0.3, 0.1, 0.45].map((a) => (
            <Cyl
              key={a}
              r={0.004}
              h={0.55}
              position={[x + 0.1 + a * 0.12, 1.12, z - 0.03]}
              rotation={[0, 0, a]}
              material={m.branch}
              segments={5}
            />
          ))}
          <Box
            size={[0.18, 0.012, 0.12]}
            position={[x - 0.14, 0.632, z + 0.05]}
            material={m.brass}
          />
        </>
      )}
      <GlobeCluster x={x} z={z + 0.05} />
    </group>
  );
}

// Bronze glass wardrobe with lit interior, along the left wall
function Wardrobe() {
  const m = useM();
  const { w } = ROOM;
  const x0 = -w;
  const depth = 0.65;
  const zStart = -2.0;
  const bay = 0.58;
  const bays = 5;
  const height = 2.8;
  const cx = x0 + depth / 2;
  const front = x0 + depth;
  const bayZ = (i: number) => zStart + bay / 2 + i * bay;
  return (
    <group>
      <Box
        size={[0.02, height, bay * bays]}
        position={[x0 + 0.01, height / 2, zStart + (bay * bays) / 2]}
        material={m.walnut}
        shadow={false}
      />
      <Box
        size={[depth, 0.04, bay * bays]}
        position={[cx, height - 0.02, zStart + (bay * bays) / 2]}
        material={m.walnut}
      />
      <Box
        size={[depth, 0.1, bay * bays]}
        position={[cx, 0.05, zStart + (bay * bays) / 2]}
        material={m.shadowGap}
      />
      {range(bays + 1, (i) => [cx, height / 2, zStart + i * bay]).map(
        (p, i) => (
          <Box
            key={i}
            size={[depth - 0.02, height, 0.025]}
            position={p}
            material={m.walnut}
          />
        ),
      )}

      {range(bays, (i) => [0, 0, bayZ(i)]).map(([, , z], i) => (
        <group key={i}>
          <Box
            size={[0.012, 0.012, bay - 0.06]}
            position={[front - 0.06, height - 0.08, z]}
            material={m.led}
            shadow={false}
          />
          {i === 0 || i === 3 ? (
            // Shelves with folded knits and bags
            <>
              {[0.5, 1.0, 1.5, 2.0].map((y) => (
                <Box
                  key={y}
                  size={[depth - 0.08, 0.025, bay - 0.04]}
                  position={[cx, y, z]}
                  material={m.walnut}
                />
              ))}
              {[0.5, 1.0, 1.5].map((y, k) => (
                <group key={y}>
                  {i === 0 ? (
                    [0, 1, 2].map((s) => (
                      <Box
                        key={s}
                        size={[0.3, 0.05, 0.36]}
                        position={[cx + 0.02, y + 0.04 + s * 0.052, z]}
                        material={m.garments[(k + s) % m.garments.length]}
                        radius={0.015}
                      />
                    ))
                  ) : (
                    <Box
                      size={[0.24, 0.22, 0.32]}
                      position={[cx + 0.02, y + 0.125, z]}
                      material={k % 2 ? m.leather : m.leatherCream}
                      radius={0.04}
                    />
                  )}
                </group>
              ))}
            </>
          ) : (
            // Hanging rail and garments
            <>
              <Cyl
                r={0.011}
                h={bay - 0.04}
                position={[cx, 2.35, z]}
                rotation={[Math.PI / 2, 0, 0]}
                material={m.brass}
              />
              {range(6, (k) => [cx, 0, z - bay / 2 + 0.07 + k * 0.088]).map(
                ([gx, , gz], k) => {
                  const long = i === 4 ? 0.5 : 0;
                  const len = 0.85 + ((k * 7) % 3) * 0.1 + long;
                  return (
                    <Box
                      key={k}
                      size={[0.46, len, 0.03]}
                      position={[gx, 2.32 - len / 2, gz]}
                      rotation={[0, (k % 2 ? 1 : -1) * 0.05, 0]}
                      material={m.garments[(k + i) % m.garments.length]}
                      radius={0.012}
                    />
                  );
                },
              )}
            </>
          )}
        </group>
      ))}

      {/* Glass doors in brass frames, with long pulls */}
      {range(bays, (i) => [front + 0.012, height / 2 + 0.02, bayZ(i)]).map(
        (p, i) => (
          <group key={i}>
            <Box
              size={[0.012, height - 0.16, bay - 0.03]}
              position={p}
              material={m.bronzeGlass}
              shadow={false}
            />
            {[-1, 1].map((s) => (
              <Box
                key={s}
                size={[0.024, height - 0.14, 0.018]}
                position={[p[0], p[1], p[2] + s * (bay / 2 - 0.016)]}
                material={m.brass}
                shadow={false}
              />
            ))}
            {[-1, 1].map((s) => (
              <Box
                key={`h${s}`}
                size={[0.024, 0.018, bay - 0.03]}
                position={[p[0], p[1] + s * ((height - 0.16) / 2), p[2]]}
                material={m.brass}
                shadow={false}
              />
            ))}
            <Box
              size={[0.02, 1.1, 0.02]}
              position={[
                p[0] + 0.03,
                1.25,
                p[2] + (i % 2 ? -1 : 1) * (bay / 2 - 0.06),
              ]}
              material={m.brass}
            />
          </group>
        ),
      )}
    </group>
  );
}

// Reading corner by the window: cognac leather lounge chair, side table, floor lamp
function ReadingCorner() {
  const m = useM();
  const chair: Vec = [1.85, 0, 0.95];
  return (
    <group>
      <group position={chair} rotation={[0, -2.25, 0]}>
        {[
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([sx, sz]) => (
          <Cyl
            key={`${sx}${sz}`}
            r={0.02}
            r2={0.014}
            h={0.3}
            position={[sx * 0.3, 0.15, sz * 0.27]}
            rotation={[sz * 0.12, 0, -sx * 0.12]}
            material={m.walnut}
            segments={12}
          />
        ))}
        <Box
          size={[0.78, 0.08, 0.74]}
          position={[0, 0.31, 0]}
          material={m.walnut}
          radius={0.03}
        />
        <Box
          size={[0.68, 0.16, 0.66]}
          position={[0, 0.43, 0.02]}
          material={m.leather}
          radius={0.06}
        />
        <Box
          size={[0.74, 0.62, 0.16]}
          position={[0, 0.74, -0.3]}
          rotation={[-0.25, 0, 0]}
          material={m.leather}
          radius={0.07}
        />
        {[-1, 1].map((s) => (
          <Box
            key={s}
            size={[0.08, 0.24, 0.7]}
            position={[s * 0.39, 0.52, 0]}
            material={m.walnut}
            radius={0.035}
          />
        ))}
      </group>
      <group position={[2.25, 0, 0.25]}>
        <Cyl r={0.18} h={0.02} position={[0, 0.01, 0]} material={m.brass} />
        <Cyl
          r={0.025}
          h={0.52}
          position={[0, 0.28, 0]}
          material={m.brass}
          segments={16}
        />
        <Cyl
          r={0.26}
          h={0.035}
          position={[0, 0.555, 0]}
          material={m.marble}
          segments={48}
        />
        <Box
          size={[0.2, 0.03, 0.15]}
          position={[-0.04, 0.587, 0.02]}
          rotation={[0, 0.4, 0]}
          material={m.books[2]}
        />
        <Cyl
          r={0.04}
          h={0.09}
          position={[0.09, 0.617, -0.06]}
          material={m.ceramic}
        />
      </group>
      <group position={[2.32, 0, 1.75]}>
        <Cyl r={0.15} h={0.025} position={[0, 0.012, 0]} material={m.marble} />
        <Cyl
          r={0.011}
          h={1.5}
          position={[0, 0.77, 0]}
          material={m.brass}
          segments={10}
        />
        <Cyl
          r={0.2}
          r2={0.23}
          h={0.3}
          position={[0, 1.6, 0]}
          material={m.leatherCream}
          open
        />
        <Sphere
          r={0.04}
          position={[0, 1.55, 0]}
          material={m.bulb}
          shadow={false}
        />
      </group>
    </group>
  );
}

export function Bedroom() {
  const m = useM();
  return (
    <group>
      <Shell wall={m.plasterBedroom} floor={m.oakFloor} />
      <FeatureWall />
      <Headboard />
      <Bed />
      <Bench />
      <Nightstand x={BED_X - 1.5} side="left" />
      <Nightstand x={BED_X + 1.5} side="right" />
      <Wardrobe />
      <ReadingCorner />
      {/* Bordered wool rug */}
      <Box
        size={[3.6, 0.01, 3.0]}
        position={[BED_X + 0.1, 0.005, -0.2]}
        material={m.rugBorder}
        shadow={false}
      />
      <Box
        size={[3.42, 0.012, 2.82]}
        position={[BED_X + 0.1, 0.006, -0.2]}
        material={m.rug}
        shadow={false}
      />
    </group>
  );
}
