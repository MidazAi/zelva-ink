# The painted look (kit v2)

A Short is made of **painted pictures from the library** (`studio/public/library/`), brought to life in code: a camera
with real depth, characters that walk, breathe, fall and change faces on the words, signs lettered in code, hits,
dust and smoke, captions and grain. Nobody needs an image generator: the library already holds the cast, the places
and the props. Claude chooses, places, times and moves them.

## The library
`public/library/<group>/<name>/<pose>.webp`, used in an episode as `"lib:<group>/<name>/<pose>"`.

| Group | What | Poses / layers |
|---|---|---|
| `cast/<who>` | one character each | `sheet` (model sheet, look only), `stand`, `walk`, `walk-away`, `point` and story poses, `face-calm`, `face-angry`, `face-shocked`, `face-sad`, `face-happy`, … |
| `sets/<place>` | one place each | `far` (sky + horizon, opaque), `mid` (buildings / trees, transparent sky), `front` (grass / fence close to the lens), `room` or `plate` (a whole interior or ground, opaque) |
| `props/<thing>` | one object each | named by how it is shown: `side`, `stack`, `lit`, … |

`python tools/library.py sheet` makes a contact sheet of everything (`public/library/_sheet_all.jpg`): look at it
before choosing. `python tools/library.py check` must say "clean".

Mix and match: any `far` sky (sunset `road`, `day`, `night`, `storm`, dusk `door`) goes behind any `mid` place.
Match the light: a dusk sky with a dusk place, a sunset sky with a sunset place.

## episode.json for the painted look
```json
{ "look": "painted",
  "psets": {
    "road": { "light": "sunset", "layers": [
      { "src": "lib:sets/road/far",   "depth": 9,    "cover": true },
      { "src": "lib:sets/road/mid",   "depth": 2.6,  "cover": true },
      { "src": "lib:sets/road/front", "depth": 0.72, "cover": true, "sway": 0.6 } ] } },
  "pshots": [
    { "id": "s01", "line": "Three men walk toward a rival gas station.", "from": 0, "set": "road",
      "camera": { "framing": "full", "move": "push", "target": [540, 1100] },
      "actors": [ { "who": "harland", "pose": "walk-away", "x": 300, "y": 1800, "h": 860,
                    "walk": { "dy": -30, "grow": -0.05 } } ] } ] }
```
- **Positions** are pixels of the 1080×1920 frame: `x` = the centre of the feet, `y` = where the feet touch the
  ground, `h` = height on screen. Depth 1 is the actors' plane. Far layers move less than near ones.
- **A layer** is `cover` (fills the frame) or placed (`x`, `y` = its bottom, `h`). `sway` moves grass in the wind.
- **Camera:** `framing` wide / full / medium / close; `move` push / pull / glide-left / glide-right / rise / sink /
  drift; `target` an actor's name or a point; `shake` on a word for a hit.
- **Actors:** `pose` is one pose, or a timeline `[{ "at": "w:enough", "pose": "point" }]` (cross-fades on the word);
  `walk` moves them (`dx`, `dy` px per second, `grow` towards the camera); `fallAt` + `fallDir` tips them over;
  `enterAt` brings them in on a word; `flip` mirrors them; `who: "props/bowler"` places a prop like an actor.
- **Close-ups:** `"closeup": { "who": "harland", "face": [{ "at": "w:Today", "pose": "face-calm" }, { "at": "w:enough", "pose": "face-determined" }], "side": "left" }`:
  the face fills the frame over the blurred set, with a slow push; the face changes on the feeling word.
- **Signs:** pictures never contain words. A set's `signs` letter a blank board in code (`lines`, `size`, `color`),
  and `paint` coats cover it on the words (`amount` 0 … 1).
- **Hits:** `fx` `flash`, `smoke`, `dust`, `sparks` at a word and a point.

## Rules that keep it looking right
1. One picture per beat, held while the camera moves: the camera never stops (`drift` at least).
2. A new shot on every new sentence or turn; a close-up on every feeling word.
3. Feet on the ground: put `y` where the set's ground is; check the still.
4. Light from the same side in every shot of a scene (the library is lit from the left; `flip` a character only
   when the set is lit from the right too).
5. Never stretch a picture; change `h` only. Never put two copies of the same character in one shot.
6. Need someone or something the library doesn't have? Use the closest library character with a different set,
   prop or face, or (Pro) follow the Pro kit's picture style lock to make it with any image tool, one chat per
   character, then `python tools/library.py add <folder>`.
