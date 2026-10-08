// Downloads CC0 textures, models and an HDRI from Poly Haven into render/assets.
// Usage: node render/fetch-assets.mjs
import { createWriteStream, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "assets");
const RES = "2k";

const textures = [
  "american_walnut_veneer",
  "herringbone_parquet",
  "marble_01",
  "wool_boucle",
  "velour_velvet",
  "rough_linen",
  "brown_leather",
  "leather_white",
  "plaster_grey_04",
];
const textureMaps = ["Diffuse", "nor_gl", "Rough"];

const models = [
  "throw_pillows_01",
  "mid_century_lounge_chair",
  "side_table_01",
  "ceramic_vase_01",
  "ceramic_vase_03",
  "potted_plant_02",
  "decorative_book_set_01",
  "brass_vase_01",
];

const hdris = ["belfast_sunset_puresky"];

async function json(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function download(url, file) {
  if (existsSync(file)) return;
  mkdirSync(dirname(file), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  await pipeline(Readable.fromWeb(res.body), createWriteStream(file));
  console.log("  ", file.replace(root, "assets"));
}

for (const id of textures) {
  console.log("texture", id);
  const files = await json(`https://api.polyhaven.com/files/${id}`);
  for (const map of textureMaps) {
    const entry = files[map]?.[RES]?.jpg;
    if (entry) await download(entry.url, join(root, "textures", id, `${map}.jpg`));
  }
}

for (const id of models) {
  console.log("model", id);
  const files = await json(`https://api.polyhaven.com/files/${id}`);
  const entry = files.gltf?.[RES]?.gltf;
  if (!entry) {
    console.log("   no glTF, skipped");
    continue;
  }
  const dir = join(root, "models", id);
  await download(entry.url, join(dir, `${id}.gltf`));
  for (const [rel, inc] of Object.entries(entry.include ?? {})) {
    await download(inc.url, join(dir, rel));
  }
}

for (const id of hdris) {
  console.log("hdri", id);
  const files = await json(`https://api.polyhaven.com/files/${id}`);
  await download(files.hdri[RES].hdr.url, join(root, "hdri", `${id}.hdr`));
}
console.log("done");
