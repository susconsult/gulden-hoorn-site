// Maakt WebP-versies van de foto's in foto/ naar public/assets/img/ (breedtes 480, 800, 1200).
// Draaien: node scripts/images.mjs  (heeft het pakket sharp nodig)
import sharp from 'sharp';
import { readdirSync, mkdirSync, writeFileSync } from 'node:fs';
const src = new URL('../foto/', import.meta.url).pathname;
const out = new URL('../public/assets/img/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const meta = {};
// foto's die (nog) niet op de site staan, worden overgeslagen
const SKIP = ['drankjes', 'terras'];
for (const f of readdirSync(src).filter((f) => f.endsWith('.jpg') && !SKIP.includes(f.replace('.jpg', '')))) {
  const name = f.replace('.jpg', '');
  const img = sharp(src + f).rotate();
  const { width, height } = await img.metadata();
  meta[name] = { w: width, h: height, sizes: [] };
  for (const ww of [...new Set([480, 640, 800, Math.min(1200, width)])]) {
    await sharp(src + f).rotate().resize({ width: ww }).webp({ quality: 55, effort: 6, smartSubsample: true }).toFile(`${out}${name}-${ww}.webp`);
    meta[name].sizes.push(ww);
  }
  // jpg voor social media (og:image), enkel voor de deelbare foto's
  if (['gevel', 'woonkamer'].includes(name)) await sharp(src + f).rotate().resize({ width: 1200 }).jpeg({ quality: 78, mozjpeg: true }).toFile(`${out}${name}.jpg`);
}
writeFileSync(new URL('./images.json', import.meta.url), JSON.stringify(meta, null, 1));
console.log(meta);
