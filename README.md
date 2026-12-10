# Zelva Ink: free Claude plugin

The free plugin from the YouTube tutorial **How to Make Viral Zelva Animated Shorts With Claude**.

It makes 2.5D painted graphic-novel Shorts: true stories, one person, one decision, that look like a comic book that
moves. A starter **painted library** comes with it (3 characters with poses and faces, 6 places in depth layers, 3
props), and Claude brings it to life **in code**: a camera with real depth, walking, falling, faces that change on the
words, signs, captions and grain. No drawing skills, no Blender, no paid AI image or video tools.

It walks you through the whole 19-step workflow from the video, one step at a time, with every prompt word for word,
and stops for your OK at every step.

The finished Short: vertical 1080×1920, 80–110 seconds.

Works in the **Claude desktop app (Code tab)** and in the **Claude Code CLI**. Already have our other free plugins?
This one installs next to them.

## Install (no download needed)

You need **Claude Code**: the **Code** tab of the Claude desktop app, or the `claude` command in a terminal.

**Easiest, inside Claude Code:** type these one at a time:

```
/plugin marketplace add MidazAi/zelva-ink
/plugin install zelva-ink@midaz-ink-free
/reload-plugins
```

**Or in a terminal** (PowerShell, Command Prompt or Mac Terminal):

```
claude plugin marketplace add MidazAi/zelva-ink
claude plugin install zelva-ink@midaz-ink-free
```

Claude downloads the plugin from this page for you. No GitHub account needed.

**Prefer a zip?** [Download it here](https://github.com/MidazAi/zelva-ink/archive/refs/heads/main.zip) (no account
needed), unzip it, and follow **[INSTALL.md](INSTALL.md)**.

In the Claude desktop app you can also upload that zip as it is: **Customize → Plugins → Add → Upload plugin** (don't unzip it).

## Quick start

1. Make a new folder called `ink-shorts`. In the Claude app, open the **Code** tab and choose that folder.
2. Say: **"Let's make an ink Short."** (or type `/zelva-ink:make-ink-short`)

Claude looks at the folder, tells you which step is next, and takes it one step at a time.

## What's inside

| Skill | What it does |
| --- | --- |
| `make-ink-short` | the whole 19-step workflow from the tutorial, with every prompt word for word, and the engine |
| `ink-style` | keeps the look: picks library pictures that match (one style, one light) |
| `story-formula` | finds true stories and writes the script with the story formula |
| `camera-moves` | glides the camera through the layers, timed to the words |
| `frame-check` | checks every frame before you post: feet on the ground, faces, captions, cuts |

The engine is in `skills/make-ink-short/engine`, with the starter library in
`engine/public/library` and a painted test scene (`farm-test`).

## What you need

- The Claude desktop app (https://claude.ai/download) with a plan that includes Claude Code.
- Node.js, Python 3 and FFmpeg (step 1 shows how).
- A free ElevenLabs account for the voice.

## Want it in one command?

The **Zelva Ink Shorts Pro Kit** turns a story idea into a finished Short in one command (research, fact-check,
script, cast, places, camera, checks and sound, with agents for each), with the full painted library (9 characters,
19 places), the sound and music synthesizer, the compare tool, a full example episode and the guide. It's in the
**Midaz: AI Animation Lab** community on Skool.

## License

MIT. See [LICENSE](LICENSE). Made by Midaz. The style is inspired by Zelva (@ZelvaStudio); not affiliated. Every
picture in the library was made for this plugin; nothing from the reference channel is included.
