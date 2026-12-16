import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { httpGet } from "./ingest/http.ts";
import { ROOT } from "./ingest/io.ts";

/**
 * Download NASA's Black Marble 2016 (3 km) night-lights composite and downsample
 * it to a 4096x2048 equirectangular JPEG for the globe. NASA imagery is not
 * copyrighted; credit "NASA Earth Observatory" (no NASA logos).
 *   https://earthobservatory.nasa.gov/features/NightLights
 */
const SRC = "https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144898/BlackMarble_2016_3km.jpg";
const OUT = path.join(ROOT, "public", "textures", "earth-night-4k.jpg");

async function main(): Promise<void> {
  if (fs.existsSync(OUT) && !process.argv.includes("--force")) {
    console.log(`[textures] ${path.relative(ROOT, OUT)} exists; use --force to refetch`);
    return;
  }
  console.log("[textures] downloading NASA Black Marble 2016 3km ...");
  const res = await httpGet(SRC, { accept: "image/jpeg, image/*", maxBytes: 128 * 1024 * 1024, timeoutMs: 120_000 });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await sharp(res.body).resize(4096, 2048, { fit: "fill" }).jpeg({ quality: 82, mozjpeg: true }).toFile(OUT);
  const kb = Math.round(fs.statSync(OUT).size / 1024);
  console.log(`[textures] wrote ${path.relative(ROOT, OUT)} (${kb} KB from ${Math.round(res.bytes / 1024)} KB source)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
