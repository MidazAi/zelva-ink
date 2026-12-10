# The studio: painted graphic-novel Shorts, animated in code

The pictures come from the painted library (`public/library/`: characters with poses and faces, places in depth
layers, props). Everything that moves is code in [Remotion](https://www.remotion.dev): the camera with real depth,
walking, breathing, falling, faces changing on the words, signs lettered in code, hits, captions and grain. No AI
video, no Blender, no image generator needed. A Short is **data**: one `episode.json` per story with
`"look": "painted"` (format: `../rules/painted-look.md`). The older code-drawn ink look is still here (`"look": "ink"`
or no `look`).

## Setup (once)
You need Node.js 18+, Python 3 and FFmpeg. In this folder:
```
npm install
pip install numpy pillow faster-whisper
```

## Commands
| What | Command |
|---|---|
| Open the live preview (scrub, play) | `npm run studio` |
| Start a new episode | `node tools/new_episode.mjs my-story "My Story"` |
| Word timings from the voice | `python tools/word_times.py my-story --script ../script/script.txt` |
| Bundle (once after every code change) | `npx remotion bundle --out-dir build` |
| Stills of the shots | `node tools/stills.mjs my-story ../stills 1.2s,4s,7.5s` |
| See the painted library | `python tools/library.py sheet` → `public/library/_sheet_all.jpg` |
| Add pictures to the library | `python tools/library.py add <folder>` (files named `group__name__pose.png`), then `python tools/library.py check` |
| A character sheet | `node tools/stills.mjs my-story ../cast 0 --comp CastSheet --who hero` |
| Render the video | `npx remotion render build Episode ../renders/v1.mp4 --props="{\"episode\":\"my-story\"}"` |
| First 10 seconds only | add `--frames=0-239` |
| Rig + timing check (every frame) | `node tools/rig_check.mjs my-story` |
| Contact sheets for the picture check | `python tools/contact_sheet.py ../renders/v1.mp4` |
| Sound effects + music, made in code | `python tools/sound.py my-story` (reads `sound.json`) |
| Compare with a reference Short | `python tools/compare.py ../renders/v2.mp4 ../references/videos/ref.mp4` |

(`sound.py`, `compare.py` and the example episode `harland` come with the Pro kit.)

## Where things are
| Path | What |
|---|---|
| `public/episodes/<id>/episode.json` | the whole Short: cast, sets, shots |
| `public/episodes/<id>/voice.mp3`, `word-times.json` | the voice and every word's start and end |
| `public/episodes/<id>/sound.json`, `sound.wav` | the sound plan and the mixed effects + music |
| `public/library/` | the painted library: `cast/<who>/<pose>.webp`, `sets/<place>/<layer>.webp`, `props/<thing>/<view>.webp` |
| `src/painted/` | the painted engine: `PaintedScene.tsx` (layer camera, actors, close-ups, signs, hits), `types.ts` (the episode format) |
| `src/ink/ink.tsx` | the print grain and colour grade (both looks), and the ink look's style: ink colours, sky moods, hatch / stipple / wood, the paper grain |
| `src/cast/Character.tsx` | the paper-doll characters: 8 faces, hats, hair, clothes, props |
| `src/rig/pose.js` | the skeleton and poses (shared with the rig check) |
| `src/set/pieces.tsx` | set pieces: mountains, hills, tree, house, gas-station, pump, sign, ladder, fence, grass, rocks, doorway, wall, table, lighthouse, barrel, fallen-hat, road, poleline, dirt, sea |
| `src/set/Scene.tsx` | puts a shot together: sky, ground, shadows, cards by depth, actors, effects |
| `src/camera.ts` | the 2.5D camera: framings and moves |
| `src/Captions.tsx` | 2–3 word captions |

## episode.json in one minute
```json
{
  "id": "my-story", "title": "My Story", "fps": 24, "width": 1080, "height": 1920,
  "voice": "voice.mp3", "words": "word-times.json", "sound": "sound.wav",
  "cast": [ { "id": "hero", "name": "Ada", "build": "slim", "hat": { "type": "straw" }, "shirt": "#E6D8C0", "pants": "#4B4560" } ],
  "sets": { "farm": { "sky": "day", "pieces": [ { "type": "hills", "z": 20, "w": 4000, "h": 200 }, { "type": "house", "x": 300, "z": 8 }, { "type": "fence", "z": 2.2, "w": 800 } ] } },
  "shots": [
    { "id": "s01", "set": "farm", "from": 0,
      "camera": { "framing": "full", "target": "hero", "move": "push" },
      "actors": [ { "who": "hero", "x": 0, "z": 3, "pose": "walk", "walk": { "dx": 40 }, "face": [ { "at": 0, "expr": "calm" }, { "at": "w:storm", "expr": "scared" } ] } ] }
  ]
}
```
- **Times** are seconds or a word in the voice: `"w:storm"` (its start) or `"w:storm:end"`.
- **Shots** start at `from` and run until the next shot starts.
- **Actors:** `pose` = stand, walk, arms-crossed, hands-on-hips, point, wave, paint, aim, hold, fall, shrug.
  `hold` = gun, brush, bucket, lamp, cup. `face` = calm, happy, sad, scared, angry, shocked, determined, sly (one, or a
  timeline). `talk: true` moves the jaw on every word. `view: "back"`, `turn` (−1…1), `flip`, `fallAt`, `fallDir`.
- **Cast:** build slim / average / stout / child; hats flatcap, bowler, fedora, cowboy, captain, straw; hair bald,
  messy, long, side-part, short; mustache, beard, stubble, wrinkles 0–3, nose bulb / long / small; shirt, sleeves,
  vest, jacket, overalls, tie, pants, shoes; cigarette. `approved: true` locks the look.
- **Effects** (`fx`): flash, dust, smoke.
- **Camera:** see `rules/camera-moves.md`.

## Adding something new
Ask Claude: *"Add a `windmill` set piece to src/set/pieces.tsx in rules/our-style.md: outline, hatch on the shadow side,
a rim on the lit side, and slowly turning sails."* Every new piece follows the same pattern as the others in that file.
