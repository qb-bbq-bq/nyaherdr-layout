// A small sky above the Files panel: one cat per agent in the shown space (or in every space: "nyan.all"), each at its own spot.
// Working = the cat flies: from where it is (its spot, or where it was dropped) it crosses the sky to the right,
// trail waving, and comes back in from the left. It gets a random speed when it takes off, unless its menu set one.
// When it stops working it stays where it is and breathes (a slow, small bob).
// Drag a cat with the left button to move it; a plain click jumps to its agent; right-click opens its menu
// (roll a random cat, fly for 5 seconds, its speed, pick a cat). Picks and positions are kept per agent in the shared
// value "nyan.cats" (the sidebar rows read the same cats); "nyan.fly" holds until when a cat flies on request;
// "nyan.alert" = how a cat asks for you when its agent is blocked (bubble, spin, alarm);
// "nyan.portals" = false: flying cats slide off the edge instead of going through portals;
// "nyan.still" = true keeps every cat in place (a working one bobs there with its trail);
// "nyan.all" = true shows the cats of every space, each tagged at its right with its space's mark from the sidebar:
// the shown space's cats glow in its colour, the others are faint unless they need you or have finished.
// Right-click the empty sky for where it sits, how tall it is, which sky shows, whether cats move and how they ask for you. The layout holds one sky block per place
// (nyan-<place>-<top|bottom>, each told its own name in props.at); the menu shows one and hides the rest.
import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, layout, layoutOptions, openOverlay, props, run, setShared, settings, shared, spaces, theme } from "herdr";
import { CATS, inkOn, pickCat } from "./cats.js";

const BODY = 28; // a plain cat's height, px; hats and balloons make some pictures taller
const CELL_W = 124, CELL_H = 40; // room for a plain cat with its trail; automatic spots use one cell each
const FLY_MS = 5000;
// The spaces list's strong colours under a letter (mods/nyan-side/spaces.js); a mod cannot import another mod's file.
const STRONG = { ansi6: "#1b8a7e", ansi3: "#c8653a", ansi4: "#3f74d9", ansi5: "#7461e0", ansi2: "#2f8f55", ansi1: "#c24f84" };
const hash = (s, seed = 7) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, seed);
const PLACES = [["spaces", "Sidebar list"], ["terminal", "Terminal"], ["panel", "Files panel"], ["wide", "Terminal and Files"]]; // left to right
const bgPicture = (name) => ({ image: `mods/nyan/bg/${name}.png`, fit: "cover" });
// Sky: [behind the sidebar's list, the cat sky's plain colour]. With the stars, the list draws a sunset at its own bottom.
const SKY = { off: [null, null], stars: [bgPicture("stars"), "#0a0f26"], nyan: [bgPicture("nyan"), "#0f4d8f"] };
const SIDES = [["top", "Above"], ["bottom", "Below"]];
const ALERTS = [["bubble", "Bubble"], ["spin", "Spin"], ["alarm", "Alarm"]];
const PORTAL = { w: 27, frames: 8, in: 16 }; // one frame's width (a multiple of STEP), frames in portal/*.png, how far inside the edge it stands
const HOP = { from: 4, to: -9, period: 700 }; // a cat that needs you
const HEIGHTS = [[90, "Small"], [140, "Medium"], [220, "Large"]];
const SKY_ROWS = ["Height", "Sky", "Cats move", "Cats shown", "Needs you"]; // the sky menu's one-line settings, under Position
const SKY_MENU = { width: 320, height: 106 + 32 * SKY_ROWS.length }; // padding, the Position block, then 28 px a row and 4 between
const GLOW = 6; // room around the cat in cats/glow/*.svg (see make_glow.py)
const FAR = 0.35; // how faint another space's cat is
// Still stars: [x, y] as fractions of the sky, size in px, colour. Drawn here, at real size, whatever the sky's shape.
const STARS = Array.from({ length: 40 }, (_, i) => [(i * 0.618034 + 0.03) % 1, (i * 0.754878 + 0.11) % 1, i % 7 ? 1 : 2, // an even, unrepeating spread
  ["#ffffff", "#ffffff", "#9fb4ff", "#ffe9a8", "#5b6aa8"][i % 5]]);
const findNode = (n, id) => (n?.id === id ? n : (n?.children ?? []).reduce((hit, c) => hit ?? findNode(c, id), null));
const SKIES = PLACES.flatMap(([p]) => SIDES.map(([s]) => `nyan-${p}-${s}`));
const clamp = (v, lo, hi) => Math.min(Math.max(hi, lo), Math.max(lo, v));
/** A cat's drawn size and its trail's length (one and a half plain cats). */
const dims = (name) => ({ name, w: CATS[name].w, h: CATS[name].h, tw: CATS[name].trailPic ?? Math.round(Math.min(CATS[name].w, 45) * 1.5) });
// Flying is native, with no timer: an invisible text in front of the cat grows by one space per frame (.frames)
// and pushes it along, then starts over. Herdr 0.1.21's .transition() only jumps and .loop() only swings back.
const NAP = 15 * 60e3, SMALL = [1, 0.8, 0.6]; // an idle cat shrinks one size every NAP ms
const STEP = 3; // px per frame: one 5 px JetBrains Mono space
// Speeds in px a second, in tens.
const SPEED = { min: 60, max: 150, step: 10, usual: 90, random: () => 60 + 10 * Math.floor(Math.random() * 10) };
const LANE = Math.max(...Object.keys(CATS).map((n) => dims(n).tw + dims(n).w)); // how far outside the left edge a crossing starts
// Glitter: [x, y] as fractions of the sky, and how fast each star twinkles (ms).
const GLITTER = [[0.06, 0.15, 900], [0.2, 0.7, 1300], [0.31, 0.3, 700], [0.44, 0.85, 1100], [0.52, 0.12, 1500], [0.63, 0.55, 800],
  [0.74, 0.25, 1200], [0.83, 0.8, 1000], [0.93, 0.4, 1400], [0.12, 0.45, 1600], [0.38, 0.6, 950], [0.88, 0.1, 1250]];

export default class Nyan extends View {
  init() {
    this.size = { width: 368, height: 140 };
    this.drag = null;
    this.speeds = new Map(); // flying agent's address -> its speed for this flight
    this.lanes = new Map(); // flying agent's address -> its crossing: { n, speed, ms, k, clock }
    this.takeoffs = new Map(); // address -> a crossing about to start: { n, speed, ms, id, clock (once read: step j at a time) }
    this.rolled = props()?.speed;
    try { this.idle = new Map(Object.entries(JSON.parse(localStorage.getItem("nyan.idle") ?? "{}"))); } // address -> idle since
    catch { this.idle = new Map(); }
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
    const others = (this.placed ?? []).filter((s) => s.a.address !== d.address && !s.flying).map((s) => ({ x: s.x + s.tw, y: s.y, w: s.w, h: s.h }));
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
  spots(list, picks, rank = () => 0) {
    const { width, height } = this.size;
    const cols = Math.max(1, Math.floor(width / CELL_W)), rows = Math.max(1, Math.floor(height / CELL_H));
    const cw = width / cols, ch = height / rows, taken = new Set(), out = [];
    // More agents than cells: the lowest ranks keep theirs, in the list's own order so that nobody jumps; the sky says how many are left out.
    this.more = Math.max(0, list.length - cols * rows);
    const kept = this.more && new Set([...list].sort((p, q) => rank(p) - rank(q)).slice(0, cols * rows));
    for (const a of kept ? list.filter((a) => kept.has(a)) : list) {
      const c = dims(pickCat(a.address, picks)), at = picks[a.address];
      const maxX = width - c.tw - c.w, maxY = height - c.h - 6; // the cat picture itself stays inside the sky
      if (this.drag?.moved && this.drag.address === a.address) { out.push({ a, ...c, x: this.drag.x, y: this.drag.y, held: true }); continue; }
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

  /** The step a crossing's frame clock is at now, worked out from its reading. ponytail: off after the PC slept; a cat then stops in another place than it showed. */
  stepNow({ n, ms, clock }) {
    return (clock.j + Math.floor((Date.now() - clock.at) / ms)) % n;
  }

  /** Where a crossing cat's picture is now (its left edge, trail included). */
  placeOf(lane) {
    return (((this.stepNow(lane) + lane.k) % lane.n) + 1) * STEP - LANE;
  }

  /** A cat that stops stays where it is (the nearest free place if a sitting cat is there), and keeps that spot. */
  land(s, lane, cx) {
    const { width, height } = this.size, address = s.a.address;
    const d = { address, w: s.w, h: s.h, tw: s.tw, x: clamp(this.placeOf(lane), -s.tw, width - s.tw - s.w), y: s.y };
    this.snap(d);
    Object.assign(s, { x: d.x, y: d.y });
    const spot = { x: (d.x + d.tw) / Math.max(1, width - d.w), y: d.y / Math.max(1, height - d.h - 6) };
    cx.timer.after(1, () => this.save(address, spot)); // not during render
  }

  /**
   * Gives every flying cat its crossing, so that it starts exactly where the cat is now. .frames() runs on a clock of
   * Herdr's own that a mod cannot ask for, so it is read off once per crossing, from the width of an invisible text
   * (a probe). Returns the crossings whose clock must still be read; their cats wait in place for it (one frame).
   */
  assign(n, picks, cx) {
    for (const [address, lane] of this.lanes) {
      const s = this.placed.find((s) => s.a.address === address);
      if (s?.moves) continue;
      this.lanes.delete(address);
      if (s && !s.held) this.land(s, lane, cx); // else it is in the hand, or in another space
    }
    const probes = [];
    for (const s of this.placed) {
      const address = s.a.address, old = this.lanes.get(address);
      if (!s.flying && this.speeds.delete(address) && picks[address]?.auto) // rolled in the menu: for that flight only
        cx.timer.after(1, () => this.save(address, { speed: undefined, auto: undefined }));
      if (!s.moves) { this.takeoffs.delete(address); continue; }
      const own = picks[address]?.speed, speed = own ? clamp(own, SPEED.min, SPEED.max) : this.speeds.get(address) ?? SPEED.random();
      this.speeds.set(address, speed);
      if (old?.n === n && old.speed === speed) continue;
      if (old) s.x = this.placeOf(old); // the sky was resized, or its speed changed: on from where it is
      let next = this.takeoffs.get(address);
      if (next?.n !== n || next.speed !== speed || (next.clock && Date.now() - next.clock.at > 2000))
        this.takeoffs.set(address, next = { n, speed, ms: Math.round(1000 * STEP / speed), id: `probe-${address}-${Date.now()}` });
      if (!next.clock) { probes.push(next); continue; }
      const step = clamp(Math.round((s.x + LANE) / STEP) - 1, 0, n - 1);
      next.k = (step - this.stepNow(next) + n) % n;
      this.lanes.set(address, next);
      this.takeoffs.delete(address);
    }
    return probes;
  }

  /** An invisible text that grows by one space per frame, from step k on. */
  push(id, k, ms) {
    return div().id(id).flex_none().whitespace_nowrap().font_family("JetBrains Mono").text_size(5)
      .frames([...this.steps.slice(k), ...this.steps.slice(0, k)], ms);
  }

  /** A window onto one frame of a strip of pictures, switched natively: the text before the strip pushes the right one into view. */
  film(id, src, w, h, count, order, ms) {
    const at = (f) => "\u00a0".repeat(1 + (count - 1 - f) * w / STEP);
    return div().absolute().w(w).h(h).overflow_hidden()
      .child(h_flex().absolute().left(-(count - 1) * w - STEP).top(0).h(h)
        .child(div().id(id).flex_none().whitespace_nowrap().font_family("JetBrains Mono").text_size(5).frames(order.map(at), ms))
        .child(image(src).flex_none().w(count * w).h(h)));
  }

  /** The two portals of a flying cat. They run on its own clock, so each opens as the cat comes, swirls, and closes behind its trail. */
  portals(s) {
    const { n, k, ms } = this.lanes.get(s.a.address), { w, frames, in: edge } = PORTAL;
    const h = Math.max(72, s.h + 36), top = s.y + s.h / 2 - h / 2;
    const stepAt = (x) => Math.ceil((x + LANE) / STEP) - 1; // the step at which the picture's left edge (trail included) is at x
    const tail = CATS[s.name].trail || CATS[s.name].trailPic ? 0 : s.tw; // where what you see begins
    const order = (open, close) => {
      const all = Array.from({ length: n }, (_, i) => {
        const since = (((i - open) % n) + n) % n, after = since - (close - open);
        return after >= 0 ? Math.max(0, 4 - Math.floor(after / 2)) : since < 8 ? 1 + Math.floor(since / 2) : 5 + Math.floor(since / 3) % 3;
      });
      return [...all.slice(k), ...all.slice(0, k)];
    };
    const one = (colour, x, open, close) =>
      this.film(`${colour}-${s.a.address}`, `mods/nyan/portal/${colour}.png`, w, h, frames, order(open, close), ms).left(x - w / 2).top(top);
    const right = this.size.width - edge, nose = s.tw + s.w;
    return [one("blue", edge, stepAt(edge - nose) - 10, stepAt(edge - tail) + 2), one("orange", right, stepAt(right - nose) - 16, stepAt(right - tail))];
  }

  /** A flying cat and its trail, crossing the sky. */
  crossing(s, t) {
    const lane = this.lanes.get(s.a.address);
    return h_flex().absolute().left(-LANE).top(s.y).h(s.h + 6)
      .child(this.push(`push-${s.a.address}`, lane.k, lane.ms))
      .child(div().relative().flex_none().w(s.tw + s.w + 10).h(s.h + 6)
        .children([this.trail({ ...s, x: 0, y: 0 }), this.cat({ ...s, x: 0, y: 0 }, t)].filter(Boolean)));
  }

  /** One agent's trail. Crossing trails are drawn under the cats that sit still. */
  trail({ name, x, y, h, tw, flying, dim }) {
    const colours = CATS[name].trail, pic = CATS[name].trailPic;
    if (!flying || !(colours || pic)) return null;
    const top = pic ? -6 : h - BODY; // stripes sit behind the body, at the bottom of the picture; a picture trail is full height
    // It waves in time with the cat's bob: four pieces, neighbours moving opposite ways, the piece next to
    // the cat moving with it (native loops).
    return div().absolute().left(x).top(y).w(tw).h(h + 6).opacity(dim ? FAR : 1).children([0, 1, 2, 3].map((i) =>
      (pic // a picture trail: each piece is a window onto its quarter of the picture
        ? div().absolute().left(Math.round(i * tw / 4)).w(Math.ceil(tw / 4)).h(h).overflow_hidden()
            .child(image(`mods/nyan/cats/${name}-trail.png`).absolute().left(-Math.round(i * tw / 4)).top(0).w(tw).h(h))
        : v_flex().absolute().left(Math.round(i * tw / 4)).w(Math.ceil(tw / 4)).children(colours.map((c) => div().h(3).bg(c))))
        .opacity([0.3, 0.65, 1, 1][i]) // the two pieces farthest from the cat fade out
        .loop("top", i % 2 ? { from: top + 6, to: top + 9, period: 420 } : { from: top + 9, to: top + 6, period: 420 })));
  }

  cat({ a, name, x, y, w, h, tw, flying, held, tag, dim, glow, k = 1 }, t) {
    const g = Math.round(GLOW * k); // the glow shrinks with the cat
    const alert = this.alertOf({ a, flying, held });
    const lift = Math.max(0, -HOP.to - y); // at the top of the sky it hops from a little lower
    const mark = a.status === "blocked" && !alert ? ["!", t.blocked] : null;
    const DONE_W = 46, doneFits = x + tw + w + 2 + DONE_W <= this.size.width; // else it goes on the cat's other side
    const bob = alert ? { ...HOP, from: HOP.from + lift, to: HOP.to + lift } : flying ? { from: 0, to: 5, period: 420 } : { from: 2, to: 4, period: 2600 };
    return div().id(`cat-${a.address}`).absolute().left(x + tw).top(y).w(w + 10).h(h + 6).opacity(dim ? FAR : 1)
      .on_mouse_down("right", (_e, cx) => {
        cx.stop_propagation();
        openOverlay({ mod: "nyan", kind: "popup", at: "pointer", width: 296, height: 294, props: { menu: a.address, speed: this.speeds.get(a.address) } });
      })
      .on_mouse_down("left", (e, cx) => { // a drag starts here; the sky follows the pointer and ends it
        cx.stop_propagation();
        // grab: where on the cat it was pressed. A flying cat's place is known only to Herdr, so the drag works from the pointer.
        this.drag = { address: a.address, from: e.position, grab: e.local_position ?? { x: w / 2, y: h / 2 }, x, y, tw, w, h, moved: false };
      })
      // In the shown space, among every space's cats: an outline and glow in the space's colour behind it, bobbing with it.
      .when(!!glow && alert !== "spin", (el) => el.child(svg(`mods/nyan/cats/glow/${name}.svg`).text_color(glow).absolute().left(-g).w(w + 2 * g).h(h + 2 * g)
        .opacity(a.status === "idle" && !flying ? 0.5 : 1) // an idle cat's glow is softer
        .loop("top", { ...bob, from: bob.from - g, to: bob.to - g })))
      // ponytail: bob only (Herdr runs it natively, no timer). Real leg/tail frames = stacked PNGs + a timer, if wanted.
      .child(alert === "spin" ? this.spinner(a.address, name, w, h) : image(`mods/nyan/cats/${name}.png`).absolute().left(0).w(w).h(h).loop("top", bob))
      .when(!!mark, (el) => el.child(div().absolute().left(w + 1).top(0).text_size(12).font_semibold().text_color(mark[1]).child(mark[0])))
      // Finished: a "Done" pill in the done colour, pulsing slowly until the agent is looked at.
      .when(a.status === "done", (el) => el.child(h_flex().absolute().left(doneFits ? w + 2 : -DONE_W - 2).top(0).w(DONE_W).h(15).rounded(7)
        .items_center().justify_center().bg(t.done).text_color(inkOn(t.done)).text_size(10).font_bold().child("✓ Done")
        .loop("opacity", { from: 0.55, to: 1, period: 1400 })))
      // Its space's mark, as the spaces list draws it: a colour dot, or the letter on its colour.
      .when(!!tag, (el) => el.child(tag.letter
        ? h_flex().absolute().left(w + 1).top(h - 8).size(12).rounded(3).bg(tag.fill).items_center().justify_center()
            .text_size(8).font_bold().text_color(inkOn(tag.fill)).child(tag.letter)
        : div().absolute().left(w + 2).top(h - 5).size(7).rounded_full().bg(tag.fill)));
  }

  /** The alert picked in the sky's menu. */
  alertPicked() {
    const picked = shared("nyan.alert");
    return ALERTS.some(([value]) => value === picked) ? picked : "bubble";
  }

  /** How this cat asks for you now, or null: only a blocked agent's cat that sits in the sky does. */
  alertOf({ a, flying, held }) {
    return a.status === "blocked" && !flying && !held ? this.alertPicked() : null;
  }

  /** The cat turning without a stop, about once a second. Its 12 angles are one strip (cats/spin, see make_spin.py) behind a window; native .frames() moves it. */
  spinner(address, name, w, h) {
    const side = Math.ceil(Math.hypot(w, h) / STEP) * STEP;
    return this.film(`spin-${address}`, `mods/nyan/cats/spin/${name}.png`, side, side, 12, Array.from({ length: 12 }, (_, f) => f), 80)
      .left((w - side) / 2).top((h - side) / 2);
  }

  /** Under the cats: the whole sky pulsing red (alarm). */
  alertBack(asking, t) {
    return asking.some((s) => s.alert === "alarm")
      ? [div().absolute().left(0).top(0).w(this.size.width).h(this.size.height).bg(t.blocked + "38").border(3).border_color(t.blocked).loop("opacity", { from: 0.15, to: 1, period: 2000 })] : [];
  }

  /** Over the cats: their "Needs you!" bubbles and, for alarm, the bar that names who asks. A click goes to the agent. */
  alertFront(asking, t) {
    const { width } = this.size;
    const go = (el, address) => el.cursor_pointer().on_mouse_down("left", (_e, cx) => { cx.stop_propagation(); run("agent.focus", { terminal: address }); });
    const alarm = asking.filter((s) => s.alert === "alarm"), bar = [];
    if (alarm.length) {
      const a = alarm[0].a, ink = inkOn(t.blocked);
      bar.push(h_flex().absolute().left(0).top(8).w(width).justify_center().child(go(h_flex().id("alarm"), a.address).h(26).pl(12).pr(5).gap(8).items_center().rounded(6)
        .bg(t.blocked).text_color(ink).text_size(12.5).font_semibold()
        .child(div().max_w(Math.max(60, width - 130)).truncate().child(alarm.length > 1 ? `${alarm.length} agents need you` : `${a.pane_name || a.title || a.program?.name || "An agent"} needs you`))
        .child(div().px(8).rounded(4).bg(ink).text_color(t.blocked).child("Go"))));
    }
    return asking.map((s) => {
      const W = 84, H = 23, cat = s.x + s.tw, beside = s.alert === "spin", under = !beside && s.y < H + 16;
      const right = cat + s.w + 8 + W <= width;
      const x = beside ? (right ? cat + s.w + 8 : cat - W - 8) : clamp(cat + s.w * 0.6, 2, width - W - 2);
      const y = beside ? Math.max(2, s.y - 8) : under ? s.y + s.h + 14 : s.y - H - 6;
      const tail = div().absolute().w(6).h(6).bg("#ffffff");
      const el = go(div().id(`bubble-${s.a.address}`), s.a.address).absolute().left(x).top(y).w(W).h(H)
        .child(beside ? tail.left(right ? -5 : W - 1).top(H - 10) : tail.left(clamp(cat + s.w / 2 - x, 8, W - 14)).top(under ? -5 : H - 1))
        .child(h_flex().size_full().items_center().justify_center().rounded(6).bg("#ffffff").text_color("#c01f2e").text_size(12.5).font_semibold().child("Needs you!"));
      const lift = Math.max(0, -HOP.to - s.y); // hops with its cat
      return beside ? el : el.loop("top", { ...HOP, from: y + HOP.from + lift, to: y + HOP.to + lift });
    }).concat(bar);
  }

  /** Sets the sky behind the two sidebar lists and the cat sky. A layout edit (layout.set), so Herdr keeps it. */
  setSky(value) {
    const tree = JSON.parse(JSON.stringify(layout()));
    const [spacesBg, flat] = SKY[value];
    const put = (id, bg) => { const n = findNode(tree, id); if (n) { if (bg == null) delete n.background; else n.background = bg; } };
    put("spaces", spacesBg);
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
    const group = () => h_flex().p(2).gap(2).rounded(6).bg(t.surface);
    const segment = (id, on, act) => h_flex().id(id).flex_1().h(24).items_center().justify_center().rounded(4)
      .when(on, (el) => el.bg(t.selected)).text_color(on ? t.foreground : t.muted).hover((s) => s.bg(t.hover)).cursor_pointer()
      .on_click((_e, cx) => act(cx));
    // A small window: sidebar on the left, terminal in the middle, Files panel on the right; the filled part is the cat sky.
    const icon = (p, s, on) => {
      const [x, w] = { spaces: [0, 6], terminal: [7, 10], panel: [18, 6], wide: [7, 17] }[p];
      const y = s === "top" ? 0 : 11;
      return div().relative().w(26).h(18).flex_none().rounded(2).border(1).border_color(on ? t.foreground : t.muted)
        .child(div().absolute().left(x).top(y).w(w).h(5).bg(on ? t.accent : t.muted));
    };
    const labels = (name, list, current, act) => group().children(list.map(([value, label]) =>
      segment(`${name}-${value}`, value === current, (cx) => { act(value); cx.notify(); }).child(label)));
    const controls = [ // one per SKY_ROWS
      labels("height", HEIGHTS, height, (px) => SKIES.forEach((id) => run("layout.resize", { id, px }))),
      labels("sky", [["off", "Off"], ["stars", "Stars"], ["nyan", "Nyan blue"]], sky, (v) => this.setSky(v)),
      labels("move", [["off", "Off"], ["on", "On"], ["portals", "Portals"]], shared("nyan.still") ? "off" : shared("nyan.portals") === false ? "on" : "portals", (v) => {
        setShared("nyan.still", v === "off");
        if (v !== "off") setShared("nyan.portals", v === "portals");
      }),
      labels("all", [["space", "This space"], ["all", "All spaces"]], shared("nyan.all") ? "all" : "space", (v) => setShared("nyan.all", v === "all")),
      labels("alert", ALERTS, this.alertPicked(), (v) => setShared("nyan.alert", v)),
    ];
    return v_flex().size_full().p(6).bg(t.popover).text_size(12)
      .child(div().px(4).pt(6).pb(3).flex_none().text_size(11).text_color(t.dim).child("Position"))
      .child(v_flex().flex_none().gap(2).children(SIDES.map(([s, sideLabel]) => group().flex_none().children(PLACES.map(([p, label]) =>
        segment(`at-${p}-${s}`, p === place && s === side, (cx) => move(p, s, cx)).tooltip(`${sideLabel} ${label}`).child(icon(p, s, p === place && s === side)))))))
      .child(v_flex().flex_none().mt(8).gap(4).children(SKY_ROWS.map((label, i) => h_flex().flex_none().items_center().gap(8)
        .child(div().w(80).flex_none().pl(4).text_size(11).text_color(t.dim).child(label))
        .child(controls[i].flex_1().min_w(0)))));
  }

  /** The menu's speed line: - and + change it by 10 and keep it; Random rolls one now and leaves later flights random. */
  speedRow(t, address) {
    const pick = shared("nyan.cats")?.[address], random = !pick?.speed || pick.auto, now = pick?.speed ? clamp(pick.speed, SPEED.min, SPEED.max) : this.rolled; // rolled: what it was flying at
    const button = (id, label, width, lit, speed, auto) => h_flex().id(id).w(width).h(22).items_center().justify_center().rounded(4)
      .bg(lit ? t.selected : t.surface).text_color(t.foreground).hover((s) => s.bg(t.hover)).cursor_pointer()
      .on_click((_e, cx) => { this.save(address, { speed: speed(), auto }); cx.notify(); }).child(label);
    const by = (d) => () => clamp((now ?? SPEED.usual) + d, SPEED.min, SPEED.max);
    const roll = () => { let n; do n = SPEED.random(); while (n === now); return n; }; // always a change you can see
    return h_flex().h(26).px(8).gap(4).flex_none().items_center().text_color(t.foreground)
      .child(div().flex_1().child("Speed"))
      .child(button("random", "Random", 62, random, roll, true))
      .child(button("slower", "\u2212", 26, false, by(-SPEED.step)))
      .child(h_flex().w(34).h(22).items_center().justify_center().child(now ? String(now) : "\u2013"))
      .child(button("faster", "+", 26, false, by(SPEED.step)));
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
      .child(this.speedRow(t, address))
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
    // Idle since when: kept over restarts, and drawn again when the next cat is due to shrink.
    // ponytail: if Herdr lists no agents for a moment at start, the saved times are lost and the cats count from now.
    const idle = new Map(agents().filter((a) => a.status === "idle").map((a) => [a.address, this.idle.get(a.address) ?? now]));
    if (idle.size !== this.idle.size || [...idle.keys()].some((k) => !this.idle.has(k))) {
      try { localStorage.setItem("nyan.idle", JSON.stringify(Object.fromEntries(idle))); } catch {}
    }
    this.idle = idle;
    const nap = Math.min(...[...idle.values()].flatMap((v) => [v + NAP, v + 2 * NAP]).filter((v) => v > now));
    if (Number.isFinite(nap) && this.nap !== nap) {
      this.nap = nap;
      cx.timer.after(nap - now + 30, (cx) => cx.notify());
    }
    const all = !!shared("nyan.all"), colours = shared("space.colors") ?? {}, letters = layoutOptions().space_marks === "letter";
    const tags = new Map(all ? spaces().map((sp) => { // ponytail: the letter is the name's first code point; a joined emoji shows its first part
      const c = colours[sp.id] ?? "ansi6", hex = /^#[0-9a-f]{6}$/i.test(c);
      const light = hex ? c : t[c] ?? t.ansi6; // the dot's colour; it also tints the glow
      return [sp.id, { light, fill: letters && !hex ? STRONG[c] ?? STRONG.ansi6 : light, letter: letters && ([...sp.name][0]?.toUpperCase() ?? "?") }];
    }) : []);
    const loud = (a) => a.status === "blocked" || a.status === "done";
    this.placed = this.spots(agents().filter((a) => all || a.space === shown), picks, (a) => (a.space === shown ? 0 : loud(a) ? 1 : 2))
      .map((s) => ({ ...s, tag: tags.get(s.a.space), glow: all && s.a.space === shown && tags.get(shown)?.light, dim: all && s.a.space !== shown && !loud(s.a) }))
      .map((s) => ({ ...s, flying: s.a.status === "working" || fly[s.a.address] > now }))
      .map((s) => { // idle for long: smaller, in the same spot
        const k = s.flying || !idle.has(s.a.address) ? 1 : SMALL[Math.min(2, Math.floor((now - idle.get(s.a.address)) / NAP))];
        return k === 1 ? s : { ...s, k, w: Math.round(s.w * k), h: Math.round(s.h * k) };
      })
      .map((s) => ({ ...s, moves: s.flying && !s.held && !shared("nyan.still") }));
    const n = Math.ceil((width + LANE) / STEP);
    if (this.steps?.length !== n) this.steps = Array.from({ length: n }, (_, i) => "\u00a0".repeat(i + 1));
    const probes = this.assign(n, picks, cx);
    const portals = shared("nyan.portals") !== false, edge = portals ? PORTAL.in : 0;
    const asking = this.placed.map((s) => ({ ...s, alert: this.alertOf(s) })).filter((s) => s.alert);
    const crosses = (s) => s.moves && this.lanes.has(s.a.address) && !this.takeoffs.has(s.a.address);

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
      .on_mouse_down("right", () => openOverlay({ mod: "nyan", kind: "popup", at: "pointer", ...SKY_MENU, props: { menu: "sky", at: props()?.at } }))
      .on_window_mouse_move((e, cx) => {
        const d = this.drag;
        if (!d) return;
        if (e.pressed_button !== "left") return drop(cx); // released outside the window
        const dx = (e.position.x - d.from.x) / z, dy = (e.position.y - d.from.y) / z;
        if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
        if (!d.moved) return;
        d.x = clamp((e.local_position.x - d.grab.x) / z - d.tw, -d.tw, width - d.tw - d.w); // the cat itself stays inside the sky
        d.y = clamp((e.local_position.y - d.grab.y) / z, 0, height - d.h - 6);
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
      .children(this.alertBack(asking, t))
      .children(probes.map((p) => div().id(p.id).absolute().left(0).top(0).child(this.push(`${p.id}-text`, 0, p.ms))
        .on_size_change((size, cx) => {
          if (p.clock) return;
          p.clock = { j: clamp(Math.round(size.width / z / STEP) - 1, 0, n - 1), at: Date.now() };
          cx.notify();
        })))
      // the cats that stay put go first, so a crossing cat flies over them
      .children(this.placed.filter((s) => !crosses(s)).map((s) => this.trail(s)).filter(Boolean))
      .children(this.placed.filter((s) => !crosses(s)).map((s) => this.cat(s, t)))
      .children(portals ? this.placed.filter(crosses).flatMap((s) => this.portals(s)) : [])
      // with portals, a crossing cat is seen only between the two
      .child(div().absolute().left(edge).top(0).w(Math.max(0, width - 2 * edge)).h(height).overflow_hidden()
        .child(div().absolute().left(-edge).top(0).w(width).h(height).children(this.placed.filter(crosses).map((s) => this.crossing(s, t)))))
      .when(this.more > 0, (el) => el.child(h_flex().absolute().right(6).bottom(6).h(16).px(6).rounded(8).items_center()
        .bg(t.popover).border(1).border_color(t.border).text_size(10).text_color(t.foreground).child(`+${this.more} more`)))
      .children(this.alertFront(asking, t));
  }
}
