# Installing Zelva Ink (free)

You install it once; after that it's there in every chat, in the Claude desktop app (Code tab) and in the Claude Code CLI.

## Fastest: install straight from GitHub (no download)

In Claude Code (the **Code** tab of the Claude desktop app, or `claude` in a terminal), type:

```
/plugin marketplace add MidazAi/zelva-ink
/plugin install zelva-ink@midaz-ink-free
/reload-plugins
```

Or in a terminal: `claude plugin marketplace add MidazAi/zelva-ink`, then `claude plugin install zelva-ink@midaz-ink-free`.

That's it. Skip to **3. Check it works** below. The rest of this page is for installing from the zip.

## Or: upload the zip in the Claude desktop app

1. Download the zip: [direct link](https://github.com/MidazAi/zelva-ink/archive/refs/heads/main.zip) (`zelva-ink-main.zip`, no account needed). Don't unzip it.
2. In the Claude desktop app open **Customize** (bottom of the left sidebar) → **Plugins** → **Add** → **Upload plugin**, and choose `zelva-ink-main.zip`.
3. Claude asks if you trust it: **Install**. (On a Mac, if Safari unzipped it, right-click the folder → **Compress** and upload that zip.)

## 1. Unzip and put the folder somewhere safe

1. Unzip the zip you downloaded ([direct link](https://github.com/MidazAi/zelva-ink/archive/refs/heads/main.zip)). It contains one folder, `zelva-ink-main`.
2. Move the `zelva-ink-main` folder to a place where it can stay, for example your **Documents** folder. Claude keeps reading it from there, so don't delete or move it later.
3. Check you have the right folder: `zelva-ink-main` contains `README.md`, `INSTALL.md`, a `skills` folder and a hidden `.claude-plugin` folder.
   - Windows "Extract All" sometimes adds an extra folder around it (a second `zelva-ink-main` inside the first). Use the inner `zelva-ink-main` folder.
   - On a Mac, folders starting with a dot are hidden in Finder. That's normal (press Cmd+Shift+. to show them).

Your path will look like:
- Windows: `C:\Users\YOU\Documents\zelva-ink-main`
- Mac: `/Users/YOU/Documents/zelva-ink-main`

Tip: to copy the exact path, on Windows Shift + right-click the folder → **Copy as path**; on a Mac, right-click the folder, hold Option → **Copy "zelva-ink-main" as Pathname**.

**Always put the path in quotes** (paths with spaces break otherwise).

## 2. Install (pick one way)

### Easiest: let Claude install it (Claude desktop app)

1. Open the Claude desktop app, go to the **Code** tab and choose the `zelva-ink-main` folder as the project folder.
2. Paste this and press Enter:

```
Install the Claude Code plugin in this folder for me. Run claude plugin marketplace add with the full path of this folder (in quotes), then run claude plugin install zelva-ink@midaz-ink-free. Tell me when it's done.
```

3. Allow the two commands when Claude asks.
4. Start a new session (or type `/reload-plugins`). Under **+ → Plugins → Manage plugins** you'll now see `zelva-ink`.

### Way A: in a terminal

Open Command Prompt / PowerShell (Windows) or Terminal (Mac) and run these two lines, with your own path:

Windows:
```
claude plugin marketplace add "C:\Users\YOU\Documents\zelva-ink-main"
claude plugin install zelva-ink@midaz-ink-free
```

Mac:
```
claude plugin marketplace add "/Users/YOU/Documents/zelva-ink-main"
claude plugin install zelva-ink@midaz-ink-free
```

If the terminal says `claude` is not found, install the Claude Code CLI first (official page: https://claude.com/claude-code), or use Way B inside the app.

The Claude desktop app reads the same settings, so after this the plugin shows in the app under **+ → Plugins** in the Code tab. If the app was open, restart it.

### Way B: inside a Claude Code session

In a Claude Code session (CLI, or the Code tab if it accepts `/plugin`), type these one at a time:

```
/plugin marketplace add "C:\Users\YOU\Documents\zelva-ink-main"
/plugin install zelva-ink@midaz-ink-free
/reload-plugins
```

(Mac: use your `/Users/YOU/...` path.)

### Way C: just try it once, no install

Start the CLI with the plugin loaded for this session only:

Windows:
```
claude --plugin-dir "C:\Users\YOU\Documents\zelva-ink-main"
```

Mac:
```
claude --plugin-dir "/Users/YOU/Documents/zelva-ink-main"
```

## 3. Check it works

1. Make a new folder called `ink-shorts`.
2. In the Claude app, open the **Code** tab and choose that folder (or in a terminal: `cd` into it and run `claude`).
3. Say **"Let's make an ink Short."** (or type `/zelva-ink:make-ink-short`). Claude tells you which step is next.

Ask *"Which skills do you have from plugins?"* to see all five: make-ink-short, ink-style, story-formula,
camera-moves and frame-check.

## Before your first Short

Install once, then restart your computer:
- **Node.js** (LTS) from nodejs.org
- **Python 3** from python.org. On Windows tick **"Add python.exe to PATH"**.
- **FFmpeg**: Windows `winget install Gyan.FFmpeg` · Mac `brew install ffmpeg`
- A free **ElevenLabs** account for the voice.

## Update or remove

- Update to a new version: `claude plugin marketplace update midaz-ink-free`, then `claude plugin update zelva-ink@midaz-ink-free`. (From the zip: replace the `zelva-ink-main` folder with the new one first, or reinstall.)
- Remove: `claude plugin uninstall zelva-ink@midaz-ink-free`, then `claude plugin marketplace remove midaz-ink-free`.
