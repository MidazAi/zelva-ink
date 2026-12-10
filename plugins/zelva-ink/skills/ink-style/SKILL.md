---
name: ink-style
description: The look of an ink Short. Default is the painted look - choosing painted library pictures (characters, places, props) and checking they stay consistent; also the older code-drawn ink look (brush outlines, hatching, paper grain). Use when choosing a character, place or prop, when a picture "doesn't look like our style", or when the user says "this is our style".
---

# Our style

## The painted look (default)
- The pictures are the painted library in the engine (`studio/public/library/`); see them with
  `python tools/library.py sheet` (from `studio/`) → `public/library/_sheet_all.jpg`. How an episode uses them:
  `painted-look.md` beside this file.
- Keep one look: the same library character for a person all the way through, the light from the same side in a scene,
  a sky whose light matches the place, feet on the ground, no words inside pictures (signs are lettered in code).
- "This is our style" for the painted look: write the agreed grade (`grain`, `warmth`, `vignette`), framing and pacing
  into `rules/painted-look.md`.

## The code-drawn ink look (older, on request)



The style law is `our-style.md` next to this file (in a project it lives at `rules/our-style.md`; if that file exists,
it wins, because the user may have tuned it). Read it before drawing anything.

## Where the style lives in the engine
| Rule | Code |
|---|---|
| Ink colour, shadow blue, rim light, skin, paper | `INK` in `studio/src/ink/ink.tsx` |
| The five sky moods | `SKIES` in the same file |
| Hatch, cross-hatch, stipple, wood, the rough filter | `InkDefs` in the same file |
| Paper grain, vignette, warm tint | `PaperGrade` in the same file |
| Line width by distance | `lw = 4.4 / scale^0.55` in `studio/src/set/Scene.tsx` |
| Characters, faces, hats, hair, clothes, props | `studio/src/cast/Character.tsx` |
| Set pieces | `studio/src/set/pieces.tsx` |

## Drawing something new
Every new piece follows the same recipe, so it matches everything else:
1. A filled shape with the ink outline (`stroke #1E1630`, width `lw`, round joins).
2. The shadow side (away from the sun) gets `url(#hatch)` or `url(#cross)`; ground and rough things get `url(#stipple)`.
3. The lit side gets a thin warm rim (`#FFC46B`).
4. Tall things cast a long blue shadow on the ground (Scene draws it if the piece has a height).
5. No pure black, no gradients on objects, no clean vector perfection (the rough filter handles that).

## When the user says "This is our style"
Update `rules/our-style.md` with every value that changed (colours, line width, textures, grain), and change the same
values in `studio/src/ink/ink.tsx`, so every video after this looks exactly the same.
