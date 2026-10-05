import * as THREE from "three";

type WoodOptions = {
  base: string;
  dark: string;
  light: string;
  seed: number;
};

function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function rgba(hex: string, alpha: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

// Paints a straight-grain plank with a couple of cathedral figures.
// Grain runs along the texture's V axis, so meshes get grain along their length.
function paintWood(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  o: WoodOptions,
) {
  const rand = random(o.seed);
  ctx.fillStyle = o.base;
  ctx.fillRect(0, 0, w, h);

  // Broad tonal bands
  for (let i = 0; i < 16; i++) {
    const x = rand() * w;
    const half = 20 + rand() * 80;
    const tone = rand() > 0.5 ? o.dark : o.light;
    const g = ctx.createLinearGradient(x - half, 0, x + half, 0);
    g.addColorStop(0, rgba(tone, 0));
    g.addColorStop(0.5, rgba(tone, 0.12 + rand() * 0.18));
    g.addColorStop(1, rgba(tone, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - half, 0, half * 2, h);
  }

  // Cathedral figures: nested arches opening downwards
  for (let a = 0; a < 2; a++) {
    const cx = w * (0.25 + rand() * 0.5);
    const top = h * (0.1 + rand() * 0.4);
    for (let k = 0; k < 12; k++) {
      ctx.strokeStyle = rgba(o.dark, 0.12 + rand() * 0.22);
      ctx.lineWidth = 0.8 + rand() * 2;
      const start = top + k * 16;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        for (let y = start; y <= h; y += 6) {
          const spread = (k * 7 + 5) * Math.sqrt((y - start) / 90 + 0.02);
          const x = cx + side * spread + Math.sin(y * 0.01 + k) * 3;
          if (y === start) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
  }

  // Fine grain lines
  for (let i = 0; i < 220; i++) {
    const x0 = rand() * w;
    const amp = 1.5 + rand() * 8;
    const freq = 0.002 + rand() * 0.008;
    const phase = rand() * Math.PI * 2;
    ctx.strokeStyle = rgba(
      rand() > 0.25 ? o.dark : o.light,
      0.06 + rand() * 0.26,
    );
    ctx.lineWidth = 0.4 + rand() * 1.8;
    ctx.beginPath();
    for (let y = 0; y <= h; y += 8) {
      const x =
        x0 +
        Math.sin(y * freq + phase) * amp +
        Math.sin(y * freq * 3.1 + phase * 2) * amp * 0.3;
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Pores
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = rgba(o.dark, 0.1 + rand() * 0.2);
    ctx.fillRect(rand() * w, rand() * h, 1, 2 + rand() * 5);
  }
}

export function createWoodMaps(options: WoodOptions) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  paintWood(canvas.getContext("2d")!, canvas.width, canvas.height, options);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(canvas);
  for (const t of [map, bump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  return { map, bump };
}

export function createWoodMaterial(
  options: WoodOptions,
  repeat: [number, number] = [1, 1],
  rotate = false,
) {
  const { map, bump } = createWoodMaps(options);
  for (const t of [map, bump]) {
    t.repeat.set(...repeat);
    if (rotate) {
      t.center.set(0.5, 0.5);
      t.rotation = Math.PI / 2;
    }
  }
  return new THREE.MeshPhysicalMaterial({
    map,
    bumpMap: bump,
    bumpScale: 1.2,
    roughness: 0.5,
    clearcoat: 0.35,
    clearcoatRoughness: 0.32,
  });
}

export const woods = {
  walnut: { base: "#6e4a2e", dark: "#3b2414", light: "#8e6641" },
  oak: { base: "#c59b71", dark: "#8a5f3a", light: "#e0bf98" },
};
