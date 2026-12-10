---
name: frame-check
description: Checks an ink Short frame by frame before posting - floating heads, hands off props, feet off the ground, props over faces, parts through each other, wrong faces for the line, style breaks, short shots and cuts mid-word - lists every problem with its time, fixes them and re-renders until a whole pass is clean. Use after every render and before posting.
---

# Frame check

The checklist is `frame-check.md` next to this file (in a project: `rules/frame-check.md`). Never skip a part, never
overwrite a render (v1 → v2 → v3), and repeat until a whole pass comes back clean.

## 1. The rig check (code, every frame)
In `studio/`: `node tools/rig_check.mjs <episode>`. It writes `public/episodes/<episode>/checks/frame-check.md` with
every problem and its time. Exit code 0 = clean.

## 2. The picture check (look at every picture)
`python tools/contact_sheet.py ../renders/v1.mp4` → a sheet every 0.5 s and a strip at every cut. Open each sheet and
go through the checklist: heads, hands, feet, props over faces, parts through each other, wrong faces, captions over
faces, one-frame pops at cuts, still or flat shots, style breaks.

## 3. Report
One numbered table: time · what's wrong · how you'll fix it. Then fix everything (in `episode.json`, or in the drawing
code when it's a drawing problem), render the next version, and run 1 and 2 again on the new render. Say "Clean pass"
only when both parts find nothing.

## 4. Before posting
The four story questions at the end of the checklist, answered honestly with the user.
