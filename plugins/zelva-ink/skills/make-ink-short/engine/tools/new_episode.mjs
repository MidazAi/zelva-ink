// Start a new episode folder from a template, so every Short starts the same way.
// Usage: node tools/new_episode.mjs <id> ["Title"]
//   makes public/episodes/<id>/episode.json with an empty cast, one sunset road set and one shot.
//   Then: put the voice in public/episodes/<id>/voice.mp3 and run  python tools/word_times.py <id>
import fs from 'node:fs';
import path from 'node:path';

const id = (process.argv[2] || '').toLowerCase().replace(/[^a-z0-9-]/g, '-');
if (!id) {
  console.error('Usage: node tools/new_episode.mjs <id> ["Title"]');
  process.exit(1);
}
const dir = path.resolve('public/episodes', id);
if (fs.existsSync(path.join(dir, 'episode.json'))) {
  console.error(`${dir} already has an episode.json: pick another id (nothing was changed).`);
  process.exit(1);
}
fs.mkdirSync(path.join(dir, 'checks'), { recursive: true });
const ep = {
  id,
  title: process.argv[3] || id,
  fps: 24,
  width: 1080,
  height: 1920,
  voice: 'voice.mp3',
  words: 'word-times.json',
  sound: 'sound.wav',
  soundVolume: 0.7,
  captions: { on: true, maxWords: 3 },
  grade: { warmth: 1, grain: 0.3, vignette: 0.5 },
  cast: [],
  sets: {
    road: {
      sky: 'sunset',
      sun: { x: 560, y: 640, r: 120 },
      pieces: [
        { type: 'mountains', x: 0, z: 60, w: 5200, h: 340 },
        { type: 'hills', x: 300, z: 22, w: 4200, h: 160 },
        { type: 'road', x: 0, w: 300, bend: 0.4 },
        { type: 'grass', x: 380, z: 1.7, w: 500, seed: 4 },
      ],
    },
  },
  shots: [{ id: 's01', line: 'The first line.', set: 'road', from: 0, camera: { framing: 'wide', target: [0, -300, 6], move: 'push' } }],
};
fs.writeFileSync(path.join(dir, 'episode.json'), JSON.stringify(ep, null, 2));
fs.writeFileSync(path.join(dir, 'sound.json'), JSON.stringify({ music: { mood: 'tense', key: 'D', gain: 0.2 }, duck: 0.5, events: [] }, null, 2));
console.log(`Made ${dir}\nNext: copy the voice to ${path.join(dir, 'voice.mp3')}, then  python tools/word_times.py ${id}`);
