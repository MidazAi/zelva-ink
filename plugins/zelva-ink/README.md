# Zelva Ink (free Claude plugin)

Make viral 2.5D painted graphic-novel Shorts (true stories, one person, one decision) with Claude: a **painted
library** of characters, places and props comes with it, and Claude brings them to life **in code**:
no drawing skills, no Blender, no paid AI image or video tools.

## What's inside
| Skill | What it does |
|---|---|
| `make-ink-short` | makes a whole painted Short, step by step: the 19-step workflow from the tutorial with every prompt word for word, and the engine |
| `ink-style` | keeps the look: picks library pictures that match (one style, one light) and still offers the older code-drawn ink look |
| `story-formula` | finds true stories and writes the script with the story formula |
| `camera-moves` | glides the camera through the layers, timed to the words |
| `frame-check` | checks every frame before you post: feet on the ground, faces, captions, cuts |

The engine (in `skills/make-ink-short/engine`) comes with a starter painted library: 3 characters (a waitress, an old
farmer and a newsboy, each with a model sheet, poses and 5 faces), 6 places in depth layers (a road, a town street, a
farm, a diner, day and night skies) and 3 props. It places them at real depths and moves the 2.5D camera through them,
makes the characters walk, fall and change faces on the words, letters signs in code, adds captions and grain, and
comes with a painted test scene (`farm-test`) and the frame check. The full library (9 characters, 19 places) is in the
Pro kit.

## Install from GitHub (no download)
In Claude Code (the desktop app's **Code** tab, or `claude` in a terminal), type these one at a time:
```
/plugin marketplace add MidazAi/zelva-ink
/plugin install zelva-ink@midaz-ink-free
/reload-plugins
```
Other ways (the zip, the desktop app's Upload plugin) are in `INSTALL.md`.

## Start
Install it, open an empty folder in the Claude desktop app's **Code** tab, and say:
**"Let's make an ink Short."** Claude takes it one step at a time and stops for your OK at every step.

You'll need: the Claude desktop app, Node.js, Python 3, FFmpeg and a free ElevenLabs account for the voice.

## Want it in one command?
The **Zelva Ink Shorts Pro Kit** turns a story idea into a finished Short in one command (research, fact-check,
script, cast, places, camera, checks and sound, with agents for each), plus the full painted library, the sound and
music synthesizer, the compare tool, a full example episode and the guide. It's in the Midaz: AI Animation Lab community on Skool.

MIT licence. Every picture in the library is our own, made for this kit; nothing from the reference channel is included.
