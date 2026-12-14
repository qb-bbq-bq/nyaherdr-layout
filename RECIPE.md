# Herdr + Nyan

Herdr's default window with a night sky in it. The spaces and agents lists sit on pixel-art skies, and a strip of sky under the terminal holds one Nyan Cat for each agent in the shown space. A working agent's cat flies with a waving trail; an idle agent's cat breathes slowly. The same cat marks that agent's row in the sidebar.

![Herdr + Nyan](preview.png)

(The text in the picture is masked with grey bars; the real window shows text there. It is shown with the `tokyo-night` theme.)

## What you see

Left to right:

- **Sidebar, 268px** (resizes from 44 to 480). Top bar 46px, two list cards, footer 32px. The cards have a 1px `border` line, radius 8 and an 8px gap.
  - **Spaces:** over `bg/stars.png`, a navy night with pixel stars.
  - **Agents:** over `bg/sunset.png`, the same night ending in an orange striped sun at the bottom. Each agent is a 30px row, radius 7, filled with its cat's own page colour from nyan.cat (`#0f4d8f` for most). Text is `#101010` or `#ffffff`, whichever reads on that colour. The cat is at most 20px tall and 56px wide and replaces the program icon. The focused row has an `accent` outline.
- **Work area.** Tab bar 46px, then a sheet with 11px corners holding the terminals and, on the right, a 368px Files / Changes panel (280 to 900).
- **Cat sky, 140px**, under the terminals. Flat `#0a0f26`, 40 still stars of 1 to 2px, 12 plus-shaped 5px stars that twinkle, and the cats, 28px tall for a plain one (hats and balloons make some taller).

The sky can sit in eight places: above or below the spaces list, the terminal, the Files panel, or the terminal and Files together. One shows at a time. As shipped it is below the terminal.

## How it behaves

| Agent status | Cat in the sky | Row in the sidebar |
|---|---|---|
| working | bobs 5px every 420ms, with a trail that waves in four pieces and fades away from the cat | cat bobs, spinner |
| blocked | breathes: 2px every 2600ms, with a `!` in the `blocked` colour | "Needs you" badge (`!` when sorted by priority) |
| done | breathes, with a `✓` in the `done` colour | filled dot |
| idle | breathes, no mark | hollow dot |

- **Which cat:** a hash of the agent's address picks one of 34, so an agent keeps its cat. A rolled or picked cat overrides it.
- **Where:** each agent starts in its own 124x40 cell. A cat placed by hand is kept as a share of the sky, so it holds when the sky is resized.
- **Click a cat:** focuses its agent. **Click a row:** focuses its pane.
- **Drag a cat:** moves it. Dropped on another cat, it moves to the nearest free place.
- **Right-click a cat:** "Roll a random cat" (never one another agent shows, while any is free), "Fly for 5 seconds", or "Pick a cat" from a grid.
- **Right-click the empty sky:** Position (eight small window icons), Height (Small 90, Medium 140, Large 220), Sky (Off, Stars, Nyan blue). This menu stays open so you can try things.
- **Trails:** six stripes of 3px in the cat's own colours. `star`, `fiesta`, `dub` and `pirate` use a picture. `balloon` and `sad` have none.
- **Moves:** bob, breathe, trail, twinkle and the sidebar spinner. All are Herdr's native loops; no timer draws frames.

## Built from

- **Layout** `layouts/nyan.json`, cloned from Herdr's `main` (0.1.21) with its options kept (pane gaps, sidebar button, space marks, helpers):

  ```
  root (row)
    sidebar (column, 268)
      sidebar-top      nyan-side {part: top}
      sidebar-lists (column)
        nyan-spaces-top       nyan {at: spaces-top}      hidden
        spaces                nyan-side {part: spaces}
        nyan-spaces-bottom    nyan {at: spaces-bottom}   hidden
        agents                nyan-side {part: agents}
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
- **`mods/nyan-side`**, a clone of the shipped `sheet-side`. Changed: `row()` in `agents.js`, its own `cats.js`, and two `openOverlay` calls that name the mod.
- **Shipped mods used:** `sheet-tabs`, `sheet-pane`, `files`, `changes`, and icons from `workspace-chrome`.
- **`herdr` functions in the sky:** `agents`, `spaces`, `layout`, `props`, `run`, `shared`, `setShared`, `settings`, `theme`, `openOverlay`, `closeOverlay`.
- **Commands in the sky:** `agent.focus`, `layout.show`, `layout.hide`, `layout.resize`, `layout.set`.
- **Saved state:** shared `nyan.cats` (per agent: cat, x, y) and `nyan.fly` (per agent: flies until).
- **Programs:** the sky runs none. The sidebar, as in `sheet-side`, runs `git rev-parse`, `git symbolic-ref` and `git rev-list`, and Herdr's command line (`hc`) for machines, spaces and pinning.
- **Themes, optional:** `tokyo-night`, `nyan-sunset`, `one-dark-night` and `one-dark-dusk`, in `themes/`. The two One Dark ones keep Atom One Dark's six text colours and change the background, greys and outline. The layout names no theme, so it follows the person's own until they pick one.
- **Art:** `cats/*.png` are first frames of the GIFs on nyan.cat, all at one scale. Nyan Cat belongs to Chris Torres. `bg/*.png` are drawn by `bg/make.py` (Python with numpy and Pillow; not needed to run the layout).

## Watch out

- A GIF shows frozen in a mod. Use still pictures and native `.loop()`.
- A mod cannot import from another mod's folder, so `cats.js` exists twice. Keep the two the same. The sidebar also loads its pictures from `mods/nyan/cats/`, so if you rename `nyan`, change the paths in both mods and the `mod` names in `openOverlay`.
- Herdr caches background pictures by path. Save a changed picture under a new name and point the layout at it.
- `fit: "cover"` stretches a tall picture in a short, wide block and its dither shows as dots. That is why the cat sky is a flat colour with stars drawn by the mod.
- In a mod, build `layout.set` from `layout()`, not from the layout file, or the person's open panels and sizes are reset.
- `nyan-side` is frozen at `sheet-side` 0.1.21. On another version, if the sidebar misbehaves, clone the current one (`herdr-app do mod.clone '{"name":"sheet-side","as":"nyan-side"}'`) and redo the changes listed above.
- Agents beyond the number of 124x40 cells in the sky are not drawn. Make the sky taller.
- Cats and places of closed agents stay in `nyan.cats`; nothing clears them.

## Done when

- `herdr-app check` passes for `mods/nyan` and `mods/nyan-side`, and `herdr-app status` lists no errors with the layout showing.
- One cat shows for each agent in the shown space, and it is the same cat as in that agent's row.
- A working agent's cat bobs fast with a trail (if it has one); an idle one moves slowly with no trail.
- Clicking a cat focuses its agent. Dragging moves it, and it is still there after switching layouts and back.
- Rolling a cat changes it in the sky and in the sidebar together.
- Each of the eight positions in the sky menu shows exactly one sky.
- If the themes were copied, all four show in the theme menu and `herdr-app status` lists no errors with any of them on.
- The Files panel stays as it was when the sky is changed.
