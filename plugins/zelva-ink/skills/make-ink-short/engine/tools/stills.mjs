// Render stills from the bundled project with one browser (much faster than one `remotion still` per picture).
// Usage: node tools/stills.mjs <episode> <outDir> <time-or-frame list> [--comp Episode] [--who id]
//   times end in "s" (seconds): node tools/stills.mjs harland stills/ 1.2s,3.4s,7s
//   or frames: node tools/stills.mjs harland stills/ 24,96,200   (add --scale 2 for double size)
// Bundle first: npx remotion bundle --out-dir build
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : d;
};
const [episode, outDir, list] = args;
const comp = opt('--comp', 'Episode');
const who = opt('--who', undefined);
const scale = Number(opt('--scale', '1')); // e.g. --scale 2 for a sharper picture
const serveUrl = path.resolve('build');
if (!fs.existsSync(serveUrl)) {
  console.error('No build/ folder: run  npx remotion bundle --out-dir build  first.');
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });
const inputProps = { episode, ...(who ? { who } : {}) };
const browser = await openBrowser('chrome', process.env.REMOTION_BROWSER ? { browserExecutable: process.env.REMOTION_BROWSER } : {});
const composition = await selectComposition({ serveUrl, id: comp, inputProps, puppeteerInstance: browser });
for (const item of (list || '0').split(',')) {
  const frame = item.endsWith('s') ? Math.round(parseFloat(item) * composition.fps) : Number(item);
  const f = Math.max(0, Math.min(composition.durationInFrames - 1, frame));
  const out = path.join(outDir, `${comp === 'Episode' ? episode : comp + '_' + (who || episode)}_f${String(f).padStart(4, '0')}.png`);
  await renderStill({ serveUrl, composition, frame: f, output: out, overwrite: true, inputProps, puppeteerInstance: browser, scale });
  console.log(out);
}
await browser.close({ silent: true });
