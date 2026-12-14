# Herdr + Nyan

A [Herdr](https://herdr.dev) layout where every agent is a Nyan Cat. A working agent's cat flies; an idle one just breathes.

![Herdr + Nyan](preview.png)

## Install

**Ask your agent.** Paste this to any agent running inside Herdr:

> Add the Herdr layout from https://github.com/qb-bbq-bq/nyaherdr-layout, and copy its `themes/` files too

**Or by hand.** Copy these into Herdr's home folder, `~/.config/herdr-app` (Windows: `%USERPROFILE%\.config\herdr-app`):

| From this repo | To |
|---|---|
| `layouts/nyan.json` | `layouts/` |
| `mods/nyan/` | `mods/` |
| `mods/nyan-side/` | `mods/` |
| `themes/*.json` (optional) | `themes/` |

Then press `ctrl-shift-l` until "Herdr + Nyan" shows.

**Remove:** switch to another layout with `ctrl-shift-l`, then delete those files.

## Use

- Click a cat to jump to its agent. Drag it to move it.
- Right-click a cat: roll a random cat, fly for 5 seconds, or pick one of 34.
- Right-click the empty sky: where it sits, how tall it is, and which sky shows.

## Themes

The layout keeps the theme you already use. Four that suit it come along; pick one in Herdr's theme menu:

| Theme | Look |
|---|---|
| `tokyo-night` | calm blue-grey, blue outline |
| `nyan-sunset` | deep purple, orange outline, from the sunset behind the agents list |
| `one-dark-night` | Atom One Dark's colours on the cat sky's navy, blue outline |
| `one-dark-dusk` | Atom One Dark's colours on soft slate-purple, purple outline |

![The four themes](themes.png)

Top: `tokyo-night`, `nyan-sunset`. Bottom: `one-dark-night`, `one-dark-dusk`.

## Good to know

- Made on Herdr 0.1.21. `mods/nyan-side` is a copy of Herdr's own sidebar (`sheet-side`) from that version, so it does not get Herdr's sidebar updates.
- Like the sidebar it copies, it runs `git` (read-only: repo, branch, ahead/behind) and Herdr's own command line. The cat sky runs no programs. Neither makes web requests of its own.
- The cat pictures are first frames of the GIFs on nyan.cat. Nyan Cat belongs to its creator, Chris Torres. This is an unofficial fan layout.

[`RECIPE.md`](RECIPE.md) is the brief for building it from scratch.
