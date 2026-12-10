---
name: camera-moves
description: Plans and builds the shots of an ink Short as a moving 2.5D camera through flat drawn cards at different depths (glides, push-ins, pull-backs, rises, shakes), timed to the words of the voice. Use when building shots, timing them to word-times.json, fixing a flat or still shot, or choosing framings.
---

# Camera moves

The reference numbers and the full list of framings and moves are in `camera-moves.md` next to this file.
The one rule: **the camera never stops.**

## Building the shots (studio/public/episodes/<id>/episode.json)
For every row of `script/shots.md`, one shot:
```json
{ "id": "s04", "line": "A rival keeps painting over his sign,", "set": "sign", "from": "w:rival",
  "camera": { "framing": "full", "target": [40, -330, 3.1], "move": "glide-right" },
  "actors": [ { "who": "rival", "x": 300, "z": 3.0, "pose": "paint", "hold": "brush", "face": "sly", "flip": true } ] }
```
- `from` is the first word of the line (`"w:rival"`); the first shot starts at 0.
- Alternate framings (wide → close → full → face…); the decision line gets `face` with a `push`.
- Walking characters: `"walk": { "dz": 0.3 }` (away) or `{ "dx": 40 }` (sideways); the camera follows.
- A hit: `"shake": { "at": "w:Bang", "amount": 1 }` plus `"fx": [ { "type": "flash", "at": "w:Bang" } ]`.
- Faces change on the feeling word: `"face": [ { "at": "w:enough", "expr": "angry" } ]`.
- Check depth: every set has a far, a middle and a foreground card; if a glide looks flat, add a foreground card
  (grass, fence, barrel) at z 1.5–2.5.

## Checking
`node tools/rig_check.mjs <id>` flags shots under 0.6 s and cuts that land in the middle of a word. Then make stills
of the middle of each shot and look at the framing.
