// A small sky above the Files panel: one cat per agent in the shown space, each at its own spot.
// Working = the cat flies (bobs, with a short waving trail); otherwise it breathes (a slow, small bob).
// Drag a cat with the left button to move it; a plain click jumps to its agent; right-click opens its menu
// (roll a random cat, fly for 5 seconds, pick a cat). Picks and positions are kept per agent in the shared
// value "nyan.cats" (the sidebar rows read the same cats); "nyan.fly" holds until when a cat flies on request.
// Right-click the empty sky for where it sits and how tall it is. The layout holds one sky block per place
// (nyan-<place>-<top|bottom>, each told its own name in props.at); the menu shows one and hides the rest.
import { View, div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, layout, openOverlay, props, run, setShared, settings, shared, spaces, theme } from "herdr";
import { CATS, pickCat } from "./cats.js";

const BODY = 28; // a plain cat's height, px; hats and balloons make some pictures taller
const CELL_W = 124, CELL_H = 40; // room for a plain cat with its trail; automatic spots use one cell each
const FLY_MS = 5000;
const hash = (s, seed = 7) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, seed);
const PLACES = [["spaces", "Spaces list"], ["terminal", "Terminal"], ["panel", "Files panel"], ["wide", "Terminal and Files"]]; // left to right
const bgPicture = (name) => ({ image: `mods/nyan/bg/${name}.png`, fit: "cover" });
// Sky: [behind the spaces list, behind the agents list, the cat sky's plain colour]
const SKY = { off: [null, null, null], stars: [bgPicture("stars"), bgPicture("sunset"), "#0a0f26"], nyan: [bgPicture("nyan"), bgPicture("nyan"), "#0f4d8f"] };
const SIDES = [["top", "Above"], ["bottom", "Below"]];
const HEIGHTS = [[90, "Small"], [140, "Medium"], [220, "Large"]];
// Still stars: [x, y] as fractions of the sky, size in px, colour. Drawn here, at real size, whatever the sky's shape.
const STARS = Array.from({ length: 40 }, (_, i) => [(i * 0.618034 + 0.03) % 1, (i * 0.754878 + 0.11) % 1, i % 7 ? 1 : 2, // an even, unrepeating spread
  ["#ffffff", "#ffffff", "#9fb4ff", "#ffe9a8", "#5b6aa8"][i % 5]]);
const findNode = (n, id) => (n?.id === id ? n : (n?.children ?? []).reduce((hit, c) => hit ?? findNode(c, id), null));
const SKIES = PLACES.flatMap(([p]) => SIDES.map(([s]) => `nyan-${p}-${s}`));
const clamp = (v, lo, hi) => Math.min(Math.max(hi, lo), Math.max(lo, v));
/** A cat's drawn size and its trail's length (one and a half plain cats). */
const dims = (name) => ({ name, w: CATS[name].w, h: CATS[name].h, tw: CATS[name].trailPic ?? Math.round(Math.min(CATS[name].w, 45) * 1.5) });
// Glitter: [x, y] as fractions of the sky, and how fast each star twinkles (ms).
const GLITTER = [[0.06, 0.15, 900], [0.2, 0.7, 1300], [0.31, 0.3, 700], [0.44, 0.85, 1100], [0.52, 0.12, 1500], [0.63, 0.55, 800],
  [0.74, 0.25, 1200], [0.83, 0.8, 1000], [0.93, 0.4, 1400], [0.12, 0.45, 1600], [0.38, 0.6, 950], [0.88, 0.1, 1250]];

export default class Nyan extends View {
  init() {
    this.size = { width: 368, height: 140 };
    this.drag = null;
    this.menu = props()?.menu ?? null; // set when this copy is a right-click menu: an agent's address, or "sky"
  }

  /** Saves one agent's cat or position. ponytail: entries of closed agents are never removed; a few bytes each. */
  save(address, patch) {
    const picks = shared("nyan.cats") ?? {};
    setShared("nyan.cats", { ...picks, [address]: { ...picks[address], ...patch } });
  }

  /** Another cat for this agent: not its current one, and not one another agent is showing. */
  roll(address) {
    const picks = shared("nyan.cats") ?? {};
    const used = new Set(agents().map((a) => pickCat(a.address, picks)));
    const free = Object.keys(CATS).filter((n) => !used.has(n));
    const pool = free.length ? free : Object.keys(CATS).filter((n) => n !== pickCat(address, picks));
    this.save(address, { cat: pool[Math.floor(Math.random() * pool.length)] });
  }

  /** Makes a cat fly for a while whatever its agent is doing. */
  fly(address) {
    const now = Date.now();
    const live = Object.fromEntries(Object.entries(shared("nyan.fly") ?? {}).filter(([, until]) => until > now));
    setShared("nyan.fly", { ...live, [address]: now + FLY_MS });
  }

  /** A dropped cat that lands on another moves to the nearest free place (cat pictures only; trails may cross). */
  snap(d) {
    const others = (this.placed ?? []).filter((s) => s.a.address !== d.address).map((s) => ({ x: s.x + s.tw, y: s.y, w: s.w, h: s.h }));
    const hits = (x, y) => others.some((o) => x + d.tw < o.x + o.w + 4 && o.x < x + d.tw + d.w + 4 && y < o.y + o.h + 4 && o.y < y + d.h + 4);
    const maxX = this.size.width - d.tw - d.w, maxY = this.size.height - d.h - 6;
    for (let r = 0; r <= 400; r += 4) { // rings around the drop point, nearest first
      for (let k = 0; k < 16; k++) {
        const x = clamp(d.x + r * Math.cos(k * Math.PI / 8), -d.tw, maxX), y = clamp(d.y + r * Math.sin(k * Math.PI / 8), 0, maxY);
        if (!hits(x, y)) { d.x = x; d.y = y; return; }
      }
    }
  }

  /** A spot per agent: each starts at its own cell (from its address) and takes the next free one if taken. */
  spots(list, picks) {
    const { width, height } = this.size;
    const cols = Math.max(1, Math.floor(width / CELL_W)), rows = Math.max(1, Math.floor(height / CELL_H));
    const cw = width / cols, ch = height / rows, taken = new Set(), out = [];
    for (const a of list.slice(0, cols * rows)) { // ponytail: more agents than cells are not drawn; shrink the cells if that happens
      const c = dims(pickCat(a.address, picks)), at = picks[a.address];
      const maxX = width - c.tw - c.w, maxY = height - c.h - 6; // the cat picture itself stays inside the sky
      if (this.drag?.address === a.address) { out.push({ a, ...c, x: this.drag.x, y: this.drag.y }); continue; }
      // Placed by hand: where it was dropped, as a share of the sky, so it holds when the panel is resized.
      if (at?.x != null) { out.push({ a, ...c, x: clamp(at.x * (width - c.w) - c.tw, -c.tw, maxX), y: clamp(at.y * maxY, 0, maxY) }); continue; }
      let cell = hash(a.address) % (cols * rows);
      while (taken.has(cell)) cell = (cell + 1) % (cols * rows);
      taken.add(cell);
      const jx = (hash(a.address, 11) % 100) / 100, jy = (hash(a.address, 13) % 100) / 100; // where inside its cell
      out.push({ a, ...c, x: clamp((cell % cols) * cw + jx * (cw - CELL_W + 8), -c.tw, maxX),
        y: clamp(Math.floor(cell / cols) * ch + jy * Math.max(0, ch - c.h - 6), 0, maxY) });
    }
    return out;
  }

  /** One agent's trail. Drawn in its own layer under every cat, so a trail never covers another cat. */
  trail({ name, x, y, h, tw, flying }) {
    const colours = CATS[name].trail, pic = CATS[name].trailPic;
    if (!flying || !(colours || pic)) return null;
    const top = pic ? -6 : h - BODY; // stripes sit behind the body, at the bottom of the picture; a picture trail is full height
    // It waves in time with the cat's bob: four pieces, neighbours moving opposite ways, the piece next to
    // the cat moving with it (native loops).
    return div().absolute().left(x).top(y).w(tw).h(h + 6).children([0, 1, 2, 3].map((i) =>
      (pic // a picture trail: each piece is a window onto its quarter of the picture
        ? div().absolute().left(Math.round(i * tw / 4)).w(Math.ceil(tw / 4)).h(h).overflow_hidden()
            .child(image(`mods/nyan/cats/${name}-trail.png`).absolute().left(-Math.round(i * tw / 4)).top(0).w(tw).h(h))
        : v_flex().absolute().left(Math.round(i * tw / 4)).w(Math.ceil(tw / 4)).children(colours.map((c) => div().h(3).bg(c))))
        .opacity([0.3, 0.65, 1, 1][i]) // the two pieces farthest from the cat fade out
        .loop("top", i % 2 ? { from: top + 6, to: top + 9, period: 420 } : { from: top + 9, to: top + 6, period: 420 })));
  }

  cat({ a, name, x, y, w, h, tw, flying }, t) {
    const mark = a.status === "blocked" ? ["!", t.blocked] : a.status === "done" ? ["✓", t.done] : null;
    return div().id(`cat-${a.address}`).absolute().left(x + tw).top(y).w(w + 10).h(h + 6)
      .on_mouse_down("right", (_e, cx) => {
        cx.stop_propagation();
        openOverlay({ mod: "nyan", kind: "popup", at: "pointer", width: 296, height: 262, props: { menu: a.address } });
      })
      .on_mouse_down("left", (e, cx) => { // a drag starts here; the sky follows the pointer and ends it
        cx.stop_propagation();
        this.drag = { address: a.address, from: e.position, x0: x, y0: y, x, y, tw, w, h, moved: false };
      })
      // ponytail: bob only (Herdr runs it natively, no timer). Real leg/tail frames = stacked PNGs + a timer, if wanted.
      .child(image(`mods/nyan/cats/${name}.png`).absolute().left(0).w(w).h(h)
        .loop("top", flying ? { from: 0, to: 5, period: 420 } : { from: 2, to: 4, period: 2600 }))
      .when(!!mark, (el) => el.child(div().absolute().left(w + 1).top(0).text_size(12).font_semibold().text_color(mark[1]).child(mark[0])));
  }

  /** Sets the sky behind the two sidebar lists and the cat sky. A layout edit (layout.set), so Herdr keeps it. */
  setSky(value) {
    const tree = JSON.parse(JSON.stringify(layout()));
    const [spacesBg, agentsBg, flat] = SKY[value];
    const put = (id, bg) => { const n = findNode(tree, id); if (n) { if (bg == null) delete n.background; else n.background = bg; } };
    put("spaces", spacesBg); put("agents", agentsBg);
    SKIES.forEach((id) => put(id, flat)); // the cat sky is plain: a stretched picture shows its dither. The mod draws the stars.
    run("layout.set", { layout: tree });
  }

  /** The sky's own right-click menu: where it sits, how tall it is and which sky shows. It stays open to try things. */
  skyMenu(t) {
    this.at ??= (props().at ?? "panel-top").split("-");
    const [place, side] = this.at;
    const tree = layout();
    const height = findNode(tree, `nyan-${place}-${side}`)?.size?.px;
    const spacesBg = findNode(tree, "spaces")?.background?.image ?? "";
    const sky = spacesBg.includes("stars") ? "stars" : spacesBg.includes("nyan") ? "nyan" : "off";
    const move = (p, s, cx) => {
      SKIES.forEach((id) => run(id === `nyan-${p}-${s}` ? "layout.show" : "layout.hide", { id }));
      this.at = [p, s];
      cx.notify();
    };
    const heading = (label) => div().px(4).pt(6).pb(3).flex_none().text_size(11).text_color(t.dim).child(label);
    const group = () => h_flex().flex_none().p(2).gap(2).rounded(6).bg(t.surface);
    const segment = (id, on, act) => h_flex().id(id).flex_1().h(24).items_center().justify_center().rounded(4)
      .when(on, (el) => el.bg(t.selected)).text_color(on ? t.foreground : t.muted).hover((s) => s.bg(t.hover)).cursor_pointer()
      .on_click((_e, cx) => act(cx));
    // A small window: sidebar on the left, terminal in the middle, Files panel on the right; the filled part is the cat sky.
    const icon = (p, s, on) => {
      const [x, w] = { spaces: [0, 6], terminal: [7, 10], panel: [18, 6], wide: [7, 17] }[p];
      const y = s === "top" ? 0 : p === "spaces" ? 6 : 11;
      return div().relative().w(26).h(18).flex_none().rounded(2).border(1).border_color(on ? t.foreground : t.muted)
        .child(div().absolute().left(x).top(y).w(w).h(5).bg(on ? t.accent : t.muted));
    };
    const labels = (name, list, current, act) => group().children(list.map(([value, label]) =>
      segment(`${name}-${value}`, value === current, (cx) => { act(value); cx.notify(); }).child(label)));
    return v_flex().size_full().p(6).bg(t.popover).text_size(12)
      .child(heading("Position"))
      .child(v_flex().flex_none().gap(2).children(SIDES.map(([s, sideLabel]) => group().children(PLACES.map(([p, label]) =>
        segment(`at-${p}-${s}`, p === place && s === side, (cx) => move(p, s, cx)).tooltip(`${sideLabel} ${label}`).child(icon(p, s, p === place && s === side)))))))
      .child(heading("Height"))
      .child(labels("height", HEIGHTS, height, (px) => SKIES.forEach((id) => run("layout.resize", { id, px }))))
      .child(heading("Sky"))
      .child(labels("sky", [["off", "Off"], ["stars", "Stars"], ["nyan", "Nyan blue"]], sky, (v) => this.setSky(v)));
  }

  /** A cat's right-click menu, shown as a popup. */
  menuView(t) {
    if (this.menu === "sky") return this.skyMenu(t);
    const address = this.menu;
    const current = pickCat(address, shared("nyan.cats"));
    const close = () => closeOverlay(props().overlay);
    const item = (id, label, act) => h_flex().id(id).h(26).px(8).rounded(5).flex_none().items_center().text_color(t.foreground)
      .hover((s) => s.bg(t.hover)).cursor_pointer().on_click(() => { act(); close(); }).child(label);
    return v_flex().size_full().p(5).gap(2).bg(t.popover).text_size(12.5)
      .child(item("roll", "Roll a random cat", () => this.roll(address)))
      .child(item("fly", `Fly for ${FLY_MS / 1000} seconds`, () => this.fly(address)))
      .child(div().px(8).pt(4).pb(2).flex_none().text_size(11).text_color(t.dim).child("Pick a cat"))
      .child(h_flex().id("picks").flex_1().min_h(0).flex_wrap().gap(2).px(3).overflow_y_scrollbar().children(Object.keys(CATS).map((n) => {
        const fit = Math.min(30 / CATS[n].w, 24 / CATS[n].h); // the whole picture inside the tile
        return h_flex().id(`pick-${n}`).w(36).h(30).flex_none().items_center().justify_center().rounded(4)
          .border(1).border_color(n === current ? t.accent : t.popover).hover((s) => s.bg(t.hover)).cursor_pointer().tooltip(n)
          .on_click(() => { this.save(address, { cat: n }); close(); })
          .child(image(`mods/nyan/cats/${n}.png`).w(Math.round(CATS[n].w * fit)).h(Math.round(CATS[n].h * fit)).flex_none());
      })));
  }

  render(cx) {
    const t = theme();
    if (this.menu) return this.menuView(t);
    const { width, height } = this.size;
    const shown = spaces().find((s) => s.active)?.id;
    const picks = shared("nyan.cats") ?? {};
    const z = settings()?.zoom ?? 1;

    // Flying on request: draw again once, when the nearest request runs out.
    const fly = shared("nyan.fly") ?? {}, now = Date.now();
    const next = Math.min(...Object.values(fly).filter((until) => until > now));
    if (Number.isFinite(next) && this.wake !== next) {
      this.wake = next;
      cx.timer.after(next - now + 30, (cx) => cx.notify());
    }
    this.placed = this.spots(agents().filter((a) => a.space === shown), picks)
      .map((s) => ({ ...s, flying: s.a.status === "working" || fly[s.a.address] > now }));

    const drop = (cx) => {
      const d = this.drag;
      if (!d) return;
      this.drag = null;
      if (d.moved) {
        this.snap(d);
        this.save(d.address, { x: (d.x + d.tw) / Math.max(1, width - d.w), y: d.y / Math.max(1, height - d.h - 6) });
      } else run("agent.focus", { terminal: d.address }); // a press without a move is a click
      cx.notify();
    };
    return div().id("sky").relative().size_full().overflow_hidden()
      .on_mouse_down("right", () => openOverlay({ mod: "nyan", kind: "popup", at: "pointer", width: 220, height: 226, props: { menu: "sky", at: props()?.at } }))
      .on_window_mouse_move((e, cx) => {
        const d = this.drag;
        if (!d) return;
        if (e.pressed_button !== "left") return drop(cx); // released outside the window
        const dx = (e.position.x - d.from.x) / z, dy = (e.position.y - d.from.y) / z;
        if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
        d.x = clamp(d.x0 + dx, -d.tw, width - d.tw - d.w); // the cat itself stays inside the sky
        d.y = clamp(d.y0 + dy, 0, height - d.h - 6);
        cx.notify();
      })
      .on_window_mouse_up("left", (_e, cx) => drop(cx))
      .on_size_change((size, cx) => { // window px; the positions here are in px at zoom 1
        this.size = { width: size.width / z, height: size.height / z };
        cx.notify();
      })
      .children(STARS.map(([fx, fy, px, colour]) => div().absolute().left(Math.round(fx * width)).top(Math.round(fy * height)).w(px).h(px).bg(colour)))
      // glitter: plus-shaped stars twinkling in place (native opacity loops, no timer)
      .children(GLITTER.map(([fx, fy, period]) => div().absolute().left(fx * width).top(fy * height).w(5).h(5)
        .children([[0, 2, 5, 1], [2, 0, 1, 5]].map(([l, tp, sw, sh]) => div().absolute().left(l).top(tp).w(sw).h(sh).bg("#ffffff")))
        .loop("opacity", { from: 0.1, to: 1, period })))
      .children(this.placed.map((s) => this.trail(s)).filter(Boolean))
      .children(this.placed.map((s) => this.cat(s, t)));
  }
}
