// Downloads CC0 textures, models and an HDRI from Poly Haven into render/assets.
// Usage: node render/fetch-assets.mjs
import { execFileSync } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync, renameSync } from "node:fs";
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
  "laminate_floor_02",
  "curly_teddy_natural",
  "knitted_fleece",
];

// ambientCG (also CC0): zipped 2K JPG sets, renamed to the Poly Haven map names
const ambientcg = ["Travertine009", "Travertine005", "Travertine013"];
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
  "modern_arm_chair_01",
  "dining_chair_02",
  "modern_ceiling_lamp_01",
  "potted_plant_01",
  "book_encyclopedia_set_01",
  "ceramic_vase_02",
  "ceramic_vase_04",
  "wooden_bowl_01",
];

const hdris = ["belfast_sunset_puresky", "lakeside"];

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

for (const id of ambientcg) {
  const dir = join(root, "textures", id.toLowerCase());
  if (existsSync(join(dir, "Diffuse.jpg"))) continue;
  console.log("ambientcg", id);
  const zip = join(root, "zips", `${id}.zip`);
  await download(`https://ambientcg.com/get?file=${id}_2K-JPG.zip`, zip);
  mkdirSync(dir, { recursive: true });
  // Windows bsdtar understands drive-letter paths
  const tar = process.platform === "win32" ? join(process.env.SystemRoot ?? "C:/Windows", "System32", "tar.exe") : "tar";
  execFileSync(tar, ["-xf", zip, "-C", dir]);
  for (const [from, to] of [["Color", "Diffuse"], ["NormalGL", "nor_gl"], ["Roughness", "Rough"]]) {
    const src = join(dir, `${id}_2K-JPG_${from}.jpg`);
    if (existsSync(src)) renameSync(src, join(dir, `${to}.jpg`));
  }
}

for (const id of hdris) {
  console.log("hdri", id);
  const files = await json(`https://api.polyhaven.com/files/${id}`);
  await download(files.hdri[RES].hdr.url, join(root, "hdri", `${id}.hdr`));
}
console.log("done");
