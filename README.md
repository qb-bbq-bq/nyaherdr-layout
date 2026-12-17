# Herdr + Nyan

A [Herdr](https://herdr.dev) layout where every agent is a Nyan Cat. A working agent's cat flies across the sky, in through an orange portal and out of a blue one. An idle one just breathes, and shrinks if it idles for long. One that needs you makes sure you notice.

![Herdr + Nyan](preview.png)

Twelve agents, twelve cats. The sky sits in one of eight places at a time. Big picture: below the terminal. Small ones: above the terminal and Files, above the Files panel, and below the spaces list.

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

- Click a cat to jump to its agent. Drag it to move it; a flying cat carries on from where you drop it.
- Right-click a cat: roll a random cat, fly for 5 seconds, set its speed (Random, or 60 to 150 in tens), or pick one of 34.
- Right-click the empty sky: where it sits, how tall it is, which sky shows, whether cats move (Off, On, Portals), whose cats show (this space's, or every space's, each tagged with its space's dot or letter), and what a cat does when its agent needs you.

### When a cat needs you

Pick one in the sky's menu. The agent's row in the sidebar also gets a pulsing red outline.

**Bubble:** the cat hops, with a "Needs you!" bubble.

![Bubble](screenshots/bubble.png)

**Spin:** the cat spins beside its bubble.

![Spin](screenshots/spin.png)

**Alarm:** Bubble, and the whole sky pulses red, with a bar that names the agent and takes you there.

![Alarm](screenshots/alarm.png)

## Themes

The layout keeps the theme you already use. Four that suit it come along; pick one in Herdr's theme menu:

| Theme | Look |
|---|---|
| `tokyo-night` | calm blue-grey, blue outline |
| `nyan-sunset` | deep purple, orange outline, from the sunset at the foot of the sidebar's list |
| `one-dark-night` | Atom One Dark's colours on the cat sky's navy, blue outline |
| `one-dark-dusk` | Atom One Dark's colours on soft slate-purple, purple outline |

![The four themes](themes.png)

Top: `tokyo-night`, `nyan-sunset`. Bottom: `one-dark-night`, `one-dark-dusk`.

## Good to know

- Made on Herdr 0.1.21. `mods/nyan-side` is a copy of Herdr's own sidebar (`sheet-side`) from that version, so it does not get Herdr's sidebar updates.
- Like the sidebar it copies, it runs `git` (read-only: repo, branch, ahead/behind) and Herdr's own command line. The cat sky runs no programs. Neither makes web requests of its own.
- Flying cats cost some CPU. With two flying, Herdr used roughly 30 to 45% of one core on the 8-core PC it was made on, against about 14% with cats that stay put. Choose Cats move: Off to save it.
- The portals are our own drawing, in the style of the Portal games. Portal belongs to Valve.
- The cat pictures are first frames of the GIFs on nyan.cat. Nyan Cat belongs to its creator, Chris Torres. This is an unofficial fan layout.

[`RECIPE.md`](RECIPE.md) is the brief for building it from scratch.
