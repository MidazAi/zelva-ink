# Our ink style: "a comic book that moves"

Every picture is drawn in code (SVG inside Remotion). No AI images, no AI video, no Blender. This file is the style law:
every character, set and shot follows it, and the frame check tests against it. Change it only when you decide to
change the look on purpose (then say so: "Update rules/our-style.md so every video looks exactly like this").

## 1. Lines
- Brush outlines in one ink colour, **#1E1630** (a deep violet-black, never pure black).
- Line width depends on distance: `lw = 4.4 / scale^0.55` (near things get thicker lines, far things thinner).
- One rough filter (`#ink-rough`, a small displacement) over the whole scene so no line is perfectly clean.
- Round joins and caps. A small fold line at every elbow and knee.

## 2. Shading
- Three textures only: **hatch** (diagonal lines, for shadow sides), **cross-hatch** (the darkest places),
  **stipple** (dots, for ground, stubble and dirt). Plus **wood** grain for walls and signs.
- Every body part and building has a lit side and a shadow side. The shadow side gets hatch, the lit side a thin warm
  rim line (**#FFC46B**) where the low sun catches it.

## 3. Colour
| Role | Colour |
|---|---|
| Ink line | #1E1630 |
| Deep blue shadow | #33407F |
| Warm rim light | #FFC46B |
| Paper | #F3E6CE |
| Skin (base / shade) | #F0A08E / #C9707A |
| Blood or a red accent | #B8323A |

Skies come in five moods (`SKIES` in `src/ink/ink.tsx`): **sunset** (the default: violet top, red middle, orange
horizon), **dusk**, **day**, **night**, **interior**. One mood per place; a story usually moves from warm to cold or
from day to night as it turns.

## 4. Light
- One warm, **low sun**. Everything casts a **long blue shadow** across the ground, away from the sun, fading at its tip.
- Rooms get light through a window: a warm square on the wall and a soft beam onto the floor.
- Characters get a cheek blush and a warm rim on the side facing the sun.

## 5. Paper
- A printed **paper grain** over every frame that changes every 2 frames (it "boils" a little, like print).
- A soft **vignette** (0.5) and a warm tint. Settings in `episode.json` → `grade: { warmth, grain, vignette }`.

## 6. Depth
- Every place is built from **flat cards at different depths** (`z`): far (mountains, z 40–80), middle (hills,
  buildings, z 6–30), the actors (z 2.5–4), and something in the **foreground** (grass, a fence, a barrel, z 1.5–2.5).
- The camera moves through the cards, so near cards slide faster than far ones: that's the 2.5D depth.
- A shot without a foreground card looks flat. Always give each place at least three layers.

## 7. Characters
- Paper-doll rigs: head, jaw, body, upper and lower arms, hands, legs. The head sits on the neck, the hands on what
  they hold, the feet on the ground (the rig check tests all three on every frame).
- Big heads (about 1/5 of the height), round noses, small dot eyes with lids, heavy brows.
- 8 faces: calm, happy, sad, scared, angry, shocked, determined, sly. The face changes **on the word** that carries the
  feeling, with a 0.18 s blend.
- They are never still: breathing, a blink every 2–4 s, small head turns, and the jaw opens on every spoken word.
- Once a character is approved (`"approved": true`), their look never changes.

## 8. Captions
- 2–3 words at a time, breaking at punctuation and at pauses longer than 0.3 s.
- Bold rounded font (Nunito 900), warm yellow **#F4CB45**, a thick ink outline, in the lower middle (y ≈ 1470 of 1920),
  never over a face.

## 9. Format
- Vertical **1080 × 1920**, **24 fps** (the comic-book frame rate), 80–110 seconds for a full story.
