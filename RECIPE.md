# Herdr + Nyan

Herdr's default window with a night sky in it. The sidebar's one list, spaces with their agents under them, sits on a pixel-art sky, and a strip of sky under the terminal holds one Nyan Cat for each agent in the shown space. A working agent's cat flies across it with a waving trail, into an orange portal on the right and out of a blue one on the left. An idle agent's cat breathes slowly where it is, and one whose agent needs you hops, spins or turns the whole sky red. The same cat marks that agent's row in the sidebar.

![Herdr + Nyan](preview.png)

(Twelve demo agents, with the `nyan-sunset` theme. The big picture has the sky below the terminal, as shipped. The small ones have it above the terminal and Files, above the Files panel and below the spaces list; in the last two the sky is Large and the panel or sidebar is widened, so that all twelve cats fit.)

## What you see

Left to right:

- **Sidebar, 268px** (resizes from 44 to 480). Top bar 46px, one list card, footer 32px. The card has a 1px `border` line and radius 8.
  - **One tree** over `bg/stars.png`, a navy night with pixel stars; `bg/sunset-foot.png`, an orange striped sun, is pinned to the bottom of the list behind the rows. The heading counts the agents and how many need you.
  - **Spaces:** 30px rows, radius 7, filled with the space's own colour: 22%, 36% under the pointer, 48% for the shown space (60% under the pointer). A `●` in the `blocked` or `done` colour when something in it needs you or has finished. An arrow at the right folds the space's agents and then shows their count.
  - **Agents:** under their space, indented 16px, helpers under their agent. Each agent is a 30px row, radius 7, filled with its space's colour at 10% (20% under the pointer, 26% when focused). Pinned agents come first in their space, by name, with a 10px `accent` pin in the row's top left corner; there is no list by priority. The cat is at most 20px tall and 56px wide, sits in the middle of a slot as wide as the widest cat so every title starts at the same place, and replaces the program icon. The focused row has an `accent` outline.
- **Work area.** Tab bar 46px, then a sheet with 11px corners holding the terminals and, on the right, a 368px Files / Changes panel (280 to 900).
- **Cat sky, 140px**, under the terminals. Flat `#0a0f26`, 40 still stars of 1 to 2px, 12 plus-shaped 5px stars that twinkle, and the cats, 28px tall for a plain one (hats and balloons make some taller).

The sky can sit in eight places: above or below the sidebar's list, the terminal, the Files panel, or the terminal and Files together. One shows at a time. As shipped it is below the terminal.

## How it behaves

| Agent status | Cat in the sky | Row in the sidebar |
|---|---|---|
| working | crosses the sky to the right at 60 to 150px a second, bobbing 5px every 420ms, with a trail that waves in four pieces and fades away from the cat; comes back in on the left | cat bobs, spinner |
| blocked | one of three alerts, below | solid `blocked` badge "Needs you" (`!` when sorted by priority) and a 2px outline pulsing every 2000ms |
| done | breathes (2px every 2600ms), with a 46x15 pill "✓ Done" filled with the `done` colour beside it, pulsing every 1400ms | filled dot |
| idle | breathes, no mark; drawn at 80% after 15 minutes idle and 60% after 30, full size again when it does anything | hollow dot |

- **Alerts for a blocked agent** (`nyan.alert`):
  - *Bubble* (the default): hops 13px every 700ms with a white 84x23 bubble, "Needs you!" in `#c01f2e`. The bubble goes under the cat near the top of the sky.
  - *Spin*: one turn every 960ms in 12 angles, no hop, bubble beside it.
  - *Alarm*: hop and bubble, and the whole sky pulses in `blocked`, with a bar "<agent> needs you" and "Go"; with several, "2 agents need you", and it goes to the first.
- **Crossing:** a cat starts from where it is and stops where it is. If a sitting cat is there, it takes the nearest free place. Its speed is random at take-off, in tens, unless its menu set one.
- **Portals:** 27px wide, at the cat's height, 16px inside each edge. Each opens as the cat comes, swirls while cat and trail go through, and closes. Nothing shows between crossings.
- **Which cat:** a hash of the agent's address picks one of 34, so an agent keeps its cat. A rolled or picked cat overrides it.
- **Where:** each agent starts in its own 124x40 cell. A cat placed by hand is kept as a share of the sky, so it holds when the sky is resized.
- **Click a cat:** focuses its agent. **Click a row:** focuses its pane.
- **Drag a cat:** moves it; a flying one flies on from there. Dropped on another cat, it moves to the nearest free place.
- **Right-click a cat:** "Roll a random cat" (never one another agent shows, while any is free), "Fly for 5 seconds", Speed (Random, −, +), or "Pick a cat" from a grid. Random rolls a speed at once and leaves later flights random; − and + go by 10 and are kept.
- **Right-click the empty sky:** Position (eight small window icons), Height (Small 90, Medium 140, Large 220), Sky (Off, Stars, Nyan blue), Cats move (Off, On, Portals), Cats shown (This space, All spaces), Needs you (Bubble, Spin, Alarm), each on one line with its label. With All spaces, each cat carries its space's dot or letter, the shown space's cats have an outline and stepped glow in that space's colour (`cats/glow/*.svg`, drawn by `make_glow.py`), softer on an idle cat, and the others are at 35% unless they need you or have finished. This menu stays open so you can try things.
- **Trails:** six stripes of 3px in the cat's own colours. `star`, `fiesta`, `dub` and `pirate` use a picture. `balloon` and `sad` have none.
- **Moves:** all native. Bob, hop, breathe, trail, twinkle and pulses are `.loop()`; the crossing, the portals and the spin are `.frames()`. No timer draws frames.

## Built from

- **Layout** `layouts/nyan.json`, cloned from Herdr's `main` (0.1.21) with its options kept (pane gaps, sidebar button, space marks, helpers):

  ```
  root (row)
    sidebar (column, 268)
      sidebar-top      nyan-side {part: top}
      sidebar-lists (column)
        nyan-spaces-top       nyan {at: spaces-top}      hidden
        spaces                nyan-side {part: spaces}   spaces with their agents
        nyan-spaces-bottom    nyan {at: spaces-bottom}   hidden
      sidebar-footer   nyan-side {part: foot}
    work (column)
      tabs                    sheet-tabs
      nyan-wide-top           nyan {at: wide-top}        hidden
      work-body (row) > sheet (row)
        main-col (column)
          nyan-terminal-top     nyan {at: terminal-top}     hidden
          main                  the active tab, pane header sheet-pane
          nyan-terminal-bottom  nyan {at: terminal-bottom}  shown
        panel (column, 368)
          nyan-panel-top        nyan {at: panel-top}        hidden
          panel-body (stack)    files, changes
          nyan-panel-bottom     nyan {at: panel-bottom}     hidden
      nyan-wide-bottom        nyan {at: wide-bottom}     hidden
  ```

- **`mods/nyan`**, the cat sky. `props.at` is the block's own place. The same mod opens as its own popups with `props.menu`: an agent's address for the cat menu, `"sky"` for the sky menu. `cats.js` is the table of cats: size, page colour, trail.
- **`mods/nyan-side`**, a clone of the shipped `sheet-side`. Changed: `row()` and the blocked badge in `mark()` in `agents.js`, its own `cats.js`, and two `openOverlay` calls that name the mod.
- **Shipped mods used:** `sheet-tabs`, `sheet-pane`, `files`, `changes`, and icons from `workspace-chrome`.
- **`herdr` functions in the sky:** `agents`, `spaces`, `layout`, `props`, `run`, `shared`, `setShared`, `settings`, `theme`, `openOverlay`, `closeOverlay`.
- **Commands in the sky:** `agent.focus`, `layout.show`, `layout.hide`, `layout.resize`, `layout.set`.
- **Saved state:** shared `nyan.cats` (per agent: cat, x, y, speed, auto), `nyan.fly` (per agent: flies until), `nyan.still`, `nyan.portals`, `nyan.all` and `nyan.alert`.
- **Programs:** the sky runs none. The sidebar, as in `sheet-side`, runs `git rev-parse`, `git symbolic-ref` and `git rev-list`, and Herdr's command line (`hc`) for machines, spaces and pinning.
- **Themes, optional:** `tokyo-night`, `nyan-sunset`, `one-dark-night` and `one-dark-dusk`, in `themes/`. The two One Dark ones keep Atom One Dark's six text colours and change the background, greys and outline. The layout names no theme, so it follows the person's own until they pick one.
- **Art:** `cats/*.png` are first frames of the GIFs on nyan.cat, all at one scale. Nyan Cat belongs to Chris Torres. `cats/spin/*.png` are each cat at 12 angles in one strip, made by `cats/make_spin.py`. `portal/*.png` are our own drawing in the style of the Portal games, made by `portal/make.py`. `bg/*.png` are drawn by `bg/make.py`. The scripts run from `mods/nyan`, need Python with Pillow (and numpy for `bg`), and are not needed to run the layout.

## Watch out

- A GIF shows frozen in a mod. Use still pictures and native `.loop()` and `.frames()`.
- In Herdr 0.1.21 `.transition()` and `.spring()` on `left` jump to the end, and `.loop()` only swings there and back. One-way movement is done with `.frames()`: an invisible text of non-breaking spaces (JetBrains Mono at 5px, so 3px each) grows by one per frame and pushes the cat along, then starts over.
- The same trick switches pictures: the text pushes a strip of frames behind a window. A frame's width must be a multiple of 3px.
- `.frames()` runs on Herdr's own clock, and a new element does not start at its first string. To start a cat where it stands, read the clock once from the width of a hidden `.frames()` text with `on_size_change`, then rotate the list to fit.
- A mod cannot import from another mod's folder, so `cats.js` exists twice. Keep the two the same. The sidebar also loads its pictures from `mods/nyan/cats/`, so if you rename `nyan`, change the paths in both mods and the `mod` names in `openOverlay`.
- Herdr caches background pictures by path. Save a changed picture under a new name and point the layout at it.
- `fit: "cover"` stretches a tall picture in a short, wide block and its dither shows as dots. That is why the cat sky is a flat colour with stars drawn by the mod.
- In a mod, build `layout.set` from `layout()`, not from the layout file, or the person's open panels and sizes are reset.
- `nyan-side` is frozen at `sheet-side` 0.1.21. On another version, if the sidebar misbehaves, clone the current one (`herdr-app do mod.clone '{"name":"sheet-side","as":"nyan-side"}'`) and redo the changes listed above.
- Agents beyond the number of 124x40 cells in the sky are not drawn; a "+n more" pill in the corner counts them. The shown space's agents keep their cells first, then ones that need you or have finished. Make the sky taller.
- Cats and places of closed agents stay in `nyan.cats`; nothing clears them.

## Done when

- `herdr-app check` passes for `mods/nyan` and `mods/nyan-side`, and `herdr-app status` lists no errors with the layout showing.
- One cat shows for each agent in the shown space, and it is the same cat as in that agent's row.
- A working agent's cat crosses the sky with its trail (if it has one), leaves on the right and comes back on the left; an idle one breathes in place and gets smaller after 15 and 30 minutes. A crossing cat passes over the cats that stay put.
- It starts from its spot, carries on from where it is dropped, and stays where it is when its agent stops.
- With Portals on, the orange one opens only as a cat arrives and the blue one only as it comes out.
- Each of the three alerts shows for a blocked agent, and a click on the cat, the bubble or the bar focuses it.
- Clicking a cat focuses its agent. Dragging moves it, and it is still there after switching layouts and back.
- Rolling a cat changes it in the sky and in the sidebar together.
- Each of the eight positions in the sky menu shows exactly one sky.
- If the themes were copied, all four show in the theme menu and `herdr-app status` lists no errors with any of them on.
- The Files panel stays as it was when the sky is changed.
