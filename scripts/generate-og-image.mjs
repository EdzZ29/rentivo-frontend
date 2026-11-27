// Generates src/app/opengraph-image.png (1200×630): Rentivo logo and tagline on Deep Navy.
// Run: node scripts/generate-og-image.mjs  (research R8). Solid colors only — no gradients.
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const root = new URL("..", import.meta.url);
const mark = fileURLToPath(new URL("public/brand/rentivo-mark.png", root));
const out = fileURLToPath(new URL("src/app/opengraph-image.png", root));

const WIDTH = 1200;
const HEIGHT = 630;
const MARK = 132;

const text = Buffer.from(`
<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .brand { font: 700 84px 'Segoe UI', Arial, sans-serif; fill: #ffffff; }
    .tagline { font: 600 60px 'Segoe UI', Arial, sans-serif; fill: #ffffff; }
    .line { font: 400 30px 'Segoe UI', Arial, sans-serif; fill: #cbd5e1; }
  </style>
  <text x="${96 + MARK + 32}" y="236" class="brand">Rentivo</text>
  <text x="96" y="390" class="tagline">Rent More. Own Less.</text>
  <text x="96" y="452" class="line">Vehicles, homes, gadgets and equipment from verified providers.</text>
</svg>`);

const logo = await sharp(mark).resize(MARK, MARK).png().toBuffer();

await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 4, background: "#14213d" } })
  .composite([
    { input: logo, left: 96, top: 140 },
    { input: text, left: 0, top: 0 },
  ])
  .png()
  .toFile(out);

console.log(`wrote ${out}`);
