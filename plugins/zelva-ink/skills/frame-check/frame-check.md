# The frame-by-frame checklist

Run it on every render, list every problem with its time, fix them all, render again, and **repeat until a whole pass
comes back clean.** Never overwrite a render: v1, v2, v3…

## Part 1: the rig check (code, every frame)
`node tools/rig_check.mjs <episode>` walks every frame of every actor and writes
`public/episodes/<episode>/checks/frame-check.md`. It finds:
- **Floating head:** the head is not on the neck.
- **Hand off the [prop]:** the hand is not on the brush, gun, lamp… it holds.
- **Feet off the ground / through the ground:** a body hovers or sinks (falls and jumps excepted).
- **Short shot:** a shot under 0.6 s.
- **Cut mid-word:** a cut that lands inside a spoken word.
- **Unknown character or set**, and **an approved character whose look changed**.

## Part 2: the pictures (look at them)
`python tools/contact_sheet.py renders/v1.mp4` makes a sheet every 0.5 s and a full-rate strip around every cut. Look at
every picture for:
- [ ] heads floating off bodies
- [ ] hands not touching what they hold
- [ ] bodies hovering above the ground, feet missing stairs or floors
- [ ] props in front of faces
- [ ] parts showing through each other (an arm through a body, a body through a wall)
- [ ] the wrong face for the line (a smile on "dead")
- [ ] a caption over a face
- [ ] something popping in or out for one frame at a cut
- [ ] a still camera (every shot must move)
- [ ] a flat shot (no foreground card)
- [ ] anything that breaks `rules/our-style.md` (pure black, thin even lines, no shadow, no paper grain)

## Part 3: the sound
- [ ] The voice is always clear; music ducks under it.
- [ ] Every hit, door and step lands on its frame.
- [ ] Loudness about −14 LUFS (`ffmpeg -i v2.mp4 -af ebur128 -f null -`).

## Before posting
- [ ] Does the first image make you ask a question?
- [ ] Is it about one person and one decision?
- [ ] Does the last line change how you see the beginning?
- [ ] Is every fact on the fact sheet?
