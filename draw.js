"use strict";
/* =========================================================
   Doodling: an ink layer on every page, a pen toolbar.
   Strokes are stored per page in "page units": 1000 = page width,
   so a drawing keeps its shape on a phone and on an iPad spread.
   S.ink[key] = [{t: tool, c: colour, s: size index, p: [x, y, pressure(0-100), ...]}]
   ========================================================= */

const PEN_COLOURS = ["#22305E", "#E46B6B", "#EDB24A", "#A3BFA0", "#7FB7B0", "#A9C8E8", "#BBA8DE", "#F2A7A0", "#A9785A", "#FFFFFF"];
const TOOLS = {
  pen:         { name: "Fineliner",   sizes: [1.6, 2.6, 4],  o: 1,   opts: { thinning: 0.55, smoothing: 0.55, streamline: 0.45 } },
  marker:      { name: "Marker",      sizes: [5, 8, 12],     o: 0.92, opts: { thinning: 0.15, smoothing: 0.6, streamline: 0.55 } },
  highlighter: { name: "Highlighter", sizes: [12, 18, 26],   o: 0.38, opts: { thinning: 0, smoothing: 0.7, streamline: 0.6, start: { cap: false }, end: { cap: false } } },
  eraser:      { name: "Eraser",      sizes: [5, 12, 26] },
};
const U_PER_PX_REF = 1000 / 480;   // sizes are designed for a 480px-wide page
const drw = { on: false, tool: "pen", colour: PEN_COLOURS[0], size: 1, undo: {} };
// "part" rubs out only what's under the eraser; "whole" lifts the whole line it touches
const eraseMode = () => (S.settings.eraseMode === "whole" ? "whole" : "part");

function inkList(key) { return (S.ink[key] = S.ink[key] || []); }
function strokePath(st) {
  const T = TOOLS[st.t] || TOOLS.pen, pts = [];
  for (let i = 0; i < st.p.length; i += 3) pts.push([st.p[i], st.p[i + 1], st.p[i + 2] / 100]);
  const outline = PF.getStroke(pts, { size: T.sizes[st.s] * U_PER_PX_REF, simulatePressure: !st.real, last: true, ...T.opts });
  return svgPath(outline);
}
// From the perfect-freehand README (MIT): turn outline points into a smooth closed path.
function svgPath(points) {
  const len = points.length; if (len < 4) return "";
  const avg = (a, b) => (a + b) / 2;
  let a = points[0], b = points[1]; const c = points[2];
  let d = `M${a[0].toFixed(1)},${a[1].toFixed(1)} Q${b[0].toFixed(1)},${b[1].toFixed(1)} ${avg(b[0], c[0]).toFixed(1)},${avg(b[1], c[1]).toFixed(1)} T`;
  for (let i = 2, max = len - 1; i < max; i++) { a = points[i]; b = points[i + 1]; d += `${avg(a[0], b[0]).toFixed(1)},${avg(a[1], b[1]).toFixed(1)} `; }
  return d + "Z";
}
function strokeEl(st, idx) {
  const T = TOOLS[st.t] || TOOLS.pen;
  const blend = st.t === "highlighter" ? ` style="mix-blend-mode:multiply"` : "";
  return `<path data-si="${idx}" d="${strokePath(st)}" fill="${st.c}" fill-opacity="${T.o}"${blend}/>`;
}

/* ---------- the layer ---------- */
const inkObservers = new WeakMap();
function mountInkIn(leaf, key) {
  const body = leaf.querySelector(".leaf-body"); if (!body) return;
  const old = body.querySelector(":scope > .ink-layer"); if (old) old.remove();
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "ink-layer"); svg.dataset.key = key;
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<g class="ink-done">${(S.ink[key] || []).map(strokeEl).join("")}</g><g class="ink-live"></g>`;
  body.appendChild(svg);
  sizeInk(svg, body); applyAnchors(svg);
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(() => { sizeInk(svg, body); applyAnchors(svg); }); ro.observe(body); inkObservers.set(svg, ro);
  }
  setInkTouch(svg);
}
function sizeInk(svg, body) {
  const w = body.clientWidth || 1, h = Math.max(body.scrollHeight, body.clientHeight);
  svg.setAttribute("viewBox", `0 0 1000 ${Math.round(h / w * 1000)}`);
  svg.style.height = h + "px";
}
function setInkTouch(svg) { svg.style.touchAction = drw.on ? (S.settings.pencilOnly ? "pan-y pinch-zoom" : "none") : ""; }
function refreshInk() { document.querySelectorAll("#book .leaf[data-loc]").forEach(leaf => mountInkIn(leaf, stickerKey(BOOK[+leaf.dataset.loc]))); }

/* ---------- handwriting that stays with what it's next to ----------
   Each stroke remembers the nearest part of the page at or above it (a ritual, a task, a section,
   a block on a journal page): st.a is that part's id, st.ay where its top was when you wrote.
   When the page reflows, the stroke moves by however far that part has moved. If the part isn't
   on the page (a ritual skipped that day), the stroke is hidden but kept. */
const inkDy = new WeakMap();   // stroke -> current shift in page units; null when hidden
function anchorTops(svg) {
  const body = svg.parentElement, r = svg.getBoundingClientRect(), k = 1000 / (r.width || 1), m = new Map();
  body.querySelectorAll("[data-anc]").forEach(el => { if (!el.getClientRects().length || m.has(el.dataset.anc)) return; m.set(el.dataset.anc, (el.getBoundingClientRect().top - r.top) * k); });
  return m;
}
function applyAnchors(svg) {
  const list = S.ink[svg.dataset.key] || []; if (!list.some(st => st.a)) { list.forEach(st => inkDy.set(st, 0)); return; }
  const tops = anchorTops(svg);
  svg.querySelectorAll(".ink-done [data-si]").forEach(el => {
    const st = list[+el.dataset.si]; if (!st) return;
    const dy = !st.a ? 0 : tops.has(st.a) ? tops.get(st.a) - st.ay : null;
    inkDy.set(st, dy);
    el.style.display = dy === null ? "none" : "";
    if (dy) el.setAttribute("transform", `translate(0 ${dy.toFixed(1)})`); else el.removeAttribute("transform");
  });
}
function anchorFor(svg, st) {
  let top = Infinity; for (let j = 1; j < st.p.length; j += 3) if (st.p[j] < top) top = st.p[j];
  let best = null, bt = -Infinity;
  for (const [id, t] of anchorTops(svg)) if (t <= top + 6 && t >= bt) { best = id; bt = t; }
  return best ? { a: best, ay: Math.round(bt * 10) / 10 } : null;
}

/* ---------- Apple Pencil writes without tapping Draw ---------- */
const pencilWrites = () => S.settings.pencilWrites !== 0;
// Text boxes belong to Scribble (handwriting becomes typing); stickers move with the Pencil as with a finger.
const NOT_PAPER = "input,textarea,select,[contenteditable],.stk";
const TAPPABLE = "button,a,label,summary,[data-a],[data-flip],[role=switch]";
function pencilTarget(e) {
  if (drw.on || !pencilWrites() || ui.view !== "book" || !e.target.closest) return null;
  const leaf = e.target.closest("#book .leaf[data-loc]"); if (!leaf || e.target.closest(NOT_PAPER)) return null;
  return leaf.querySelector(".ink-layer");
}
// Safari: stop a Pencil stroke from scrolling the page. That also stops Safari's own click,
// so a Pencil tap on a button is passed on by hand (see endStroke). Fingers and text boxes are untouched.
let stylusPrevented = false;
document.addEventListener("touchstart", e => {
  if (![...e.changedTouches].some(t => t.touchType === "stylus")) return;
  if (pencilTarget(e)) { e.preventDefault(); stylusPrevented = true; }
}, { passive: false });
let inkUndoT = 0;
function showInkUndo() {
  let b = document.getElementById("inkundo");
  if (!b) { b = document.createElement("button"); b.id = "inkundo"; b.className = "inkundo"; b.textContent = "Undo"; b.setAttribute("aria-label", "Undo the last stroke");
    b.addEventListener("click", e => { e.stopPropagation(); undoInk(); const k = lastInkKey && drw.undo[lastInkKey]; if (!k || !k.length) b.hidden = true; });
    document.body.appendChild(b); }
  b.hidden = false; clearTimeout(inkUndoT); inkUndoT = setTimeout(() => { b.hidden = true; }, 5000);
}

/* ---------- drawing ---------- */
let live = null;
function toUnits(svg, e) {
  const r = svg.getBoundingClientRect(), k = 1000 / r.width;
  return [Math.round((e.clientX - r.left) * k), Math.round((e.clientY - r.top) * k)];
}
document.addEventListener("pointerdown", e => {
  let svg = null, auto = false;
  if (drw.on) svg = e.target.closest && e.target.closest(".ink-layer");
  else if (e.pointerType === "pen") { svg = pencilTarget(e); auto = !!svg; }
  if (!svg) return;
  if (!auto && e.pointerType === "pen" && !S.settings.pencilOnly) {
    S.settings.pencilOnly = 1; save(); document.querySelectorAll(".ink-layer").forEach(setInkTouch); renderToolbar();
    toast("Apple Pencil found. The Pencil draws and fingers scroll; change it in the pen bar.");
  }
  if (S.settings.pencilOnly && e.pointerType === "touch") return;   // let fingers scroll
  const erasing = drw.tool === "eraser";
  if (!auto || erasing) { e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (_) {} }
  const key = svg.dataset.key, [x, y] = toUnits(svg, e);
  if (erasing) { live = { svg, key, id: e.pointerId, erase: true, before: inkList(key).slice(), changed: false, last: [x, y] }; eraseAt(x, y); eraseShow(svg, x, y); paintErase(); return; }
  const real = e.pointerType === "pen" && e.pressure > 0;
  const tool = drw.tool === "eraser" ? "pen" : drw.tool;
  live = { svg, key, auto, id: e.pointerId, st: { t: tool, c: drw.colour, s: drw.tool === "eraser" ? 1 : drw.size, p: [x, y, Math.round((real ? e.pressure : 0.5) * 100)], real } };
  // Pencil on its own: wait a moment to see whether this is a tap or a stroke
  if (auto) { live.pending = true; live.pid = e.pointerId; live.cx = e.clientX; live.cy = e.clientY; live.target = e.target; live.prevented = stylusPrevented; stylusPrevented = false; return; }
  startLive();
}, { passive: false });
document.addEventListener("pointermove", e => {
  if (!live) return;
  if (live.pending) { if (Math.hypot(e.clientX - live.cx, e.clientY - live.cy) < 5) return; startLive(); }
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of (evs.length ? evs : [e])) {
    const [x, y] = toUnits(live.svg, ev);
    if (live.erase) {
      // follow the whole path of the eraser, even on a fast swipe
      const [lx, ly] = live.last, d = Math.hypot(x - lx, y - ly), step = Math.max(2, eraserR() / 2), n = Math.ceil(d / step);
      for (let k = 1; k <= n; k++) eraseAt(lx + (x - lx) * k / n, ly + (y - ly) * k / n);
      live.last = [x, y]; eraseShow(live.svg, x, y); continue;
    }
    const p = live.st.p; if (Math.abs(p[p.length - 3] - x) + Math.abs(p[p.length - 2] - y) < 2) continue;
    p.push(x, y, Math.round((live.st.real ? ev.pressure : 0.5) * 100));
  }
  if (live.erase) { paintErase(); return; }
  if (!live.raf) live.raf = requestAnimationFrame(() => { live && (live.raf = 0, drawLive()); });
});
function startLive() {
  live.pending = false;
  if (live.pid != null) try { live.svg.setPointerCapture(live.pid); } catch (_) {}
  live.el = document.createElementNS("http://www.w3.org/2000/svg", "path");
  live.svg.querySelector(".ink-live").appendChild(live.el);
  drawLive();
}
function drawLive() {
  const T = TOOLS[live.st.t];
  live.el.setAttribute("d", strokePath(live.st)); live.el.setAttribute("fill", live.st.c); live.el.setAttribute("fill-opacity", T.o);
  if (live.st.t === "highlighter") live.el.style.mixBlendMode = "multiply";
}
function endStroke(e) {
  if (!live) return;
  if (e && live.id != null && e.pointerId !== live.id) return;   // another finger lifting doesn't end this stroke
  const l = live; live = null;
  if (l.pending && e && e.type === "pointercancel") return;
  if (l.erase) {
    if (l.raf) cancelAnimationFrame(l.raf);
    if (l.changed) { save(); pushUndo(l.key, { type: "replace", before: l.before }); }
    rerenderInk(l.svg); return;
  }
  if (l.pending) {
    // a Pencil tap: press what's under it, or on blank paper leave a dot
    const tap = l.target && l.target.closest && l.target.closest(TAPPABLE);
    if (tap) { if (l.prevented) tap.click(); return; }
    // a Pencil tap on a page's outer edge turns it, like a finger tap
    const dir = typeof edgeTurnDir === "function" ? edgeTurnDir(l.cx, l.cy, l.target) : 0;
    if (dir) { edgeTurn(dir); return; }
    l.el = null;
  } else if (l.auto && typeof swallowClickUntil !== "undefined") swallowClickUntil = Date.now() + 150;   // a stroke over a button isn't a press
  if (l.st.p.length >= 3) {
    if (!l.st.real) delete l.st.real;
    const anc = anchorFor(l.svg, l.st); if (anc) Object.assign(l.st, anc);
    const list = inkList(l.key); list.push(l.st); pushUndo(l.key, { type: "add", item: l.st });
    save();
    if (l.auto) showInkUndo();
  }
  rerenderInk(l.svg);
}
document.addEventListener("pointerup", endStroke);
document.addEventListener("pointercancel", endStroke);

const eraserR = () => TOOLS.eraser.sizes[drw.size] * U_PER_PX_REF;
const halfW = st => (TOOLS[st.t] || TOOLS.pen).sizes[st.s] * U_PER_PX_REF / 2;
const bboxes = new WeakMap();
function bboxOf(st) {
  let b = bboxes.get(st); if (b) return b;
  const p = st.p; b = [Infinity, Infinity, -Infinity, -Infinity];
  for (let j = 0; j < p.length; j += 3) { if (p[j] < b[0]) b[0] = p[j]; if (p[j + 1] < b[1]) b[1] = p[j + 1]; if (p[j] > b[2]) b[2] = p[j]; if (p[j + 1] > b[3]) b[3] = p[j + 1]; }
  bboxes.set(st, b); return b;
}
// Add points along any part of the line near the eraser, so a cut lands where the eraser is,
// not at the nearest point the pen happened to record. The rest of the line is left exactly as drawn.
function densifyNear(p, x, y, reach, step) {
  const out = [p[0], p[1], p[2]];
  for (let j = 3; j < p.length; j += 3) {
    const ax = p[j - 3], ay = p[j - 2], ap = p[j - 1], bx = p[j], by = p[j + 1], bp = p[j + 2];
    const len = Math.hypot(bx - ax, by - ay);
    if (len > step) {
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (len * len)));
      if (Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y) < reach) {
        const n = Math.ceil(len / step);
        for (let k = 1; k < n; k++) out.push(Math.round(ax + (bx - ax) * k / n), Math.round(ay + (by - ay) * k / n), Math.round(ap + (bp - ap) * k / n));
      }
    }
    out.push(bx, by, bp);
  }
  return out;
}
function eraseAt(x, y) {
  const list = inkList(live.key), R = eraserR(), whole = eraseMode() === "whole";
  const X = x, Y = y;
  for (let i = list.length - 1; i >= 0; i--) {
    const st = list[i], dy = inkDy.has(st) ? inkDy.get(st) : 0; if (dy === null) continue;   // hidden: its part isn't on the page
    const x = X, y = Y - dy;   // compare in the stroke's own coordinates
    const pad = R + halfW(st), b = bboxOf(st);
    if (x < b[0] - pad || x > b[2] + pad || y < b[1] - pad || y > b[3] + pad) continue;
    if (whole) {
      const p = st.p; for (let j = 0; j < p.length; j += 3) if (Math.hypot(p[j] - x, p[j + 1] - y) < pad) { list.splice(i, 1); live.changed = true; break; }
      continue;
    }
    // partial: the ink under the eraser goes, the rest of the line splits into pieces
    const cut = R + halfW(st) * 0.6;
    const p = densifyNear(st.p, x, y, cut + 8, Math.max(1.5, Math.min(R, halfW(st) + 2) / 2));
    const parts = []; let run = [], any = false;
    for (let j = 0; j < p.length; j += 3) {
      if (Math.hypot(p[j] - x, p[j + 1] - y) < cut) { any = true; if (run.length) parts.push(run); run = []; }
      else run.push(p[j], p[j + 1], p[j + 2]);
    }
    if (run.length) parts.push(run);
    if (!any) continue;
    const keep = parts.filter(r => r.length >= 6 || (r.length === 3 && st.p.length === 3)).map(r => { const n = { ...st, p: r }; inkDy.set(n, dy); return n; });
    list.splice(i, 1, ...keep); live.changed = true;
  }
}
function paintErase() {
  if (!live || live.raf) return;
  live.raf = requestAnimationFrame(() => { if (!live) return; live.raf = 0; const c = live.svg.querySelector(".erase-ring"); rerenderInk(live.svg); if (c) live.svg.querySelector(".ink-live").appendChild(c); });
}
// A circle that shows exactly how much the eraser will take
function eraseShow(svg, x, y) {
  let c = svg.querySelector(".erase-ring");
  if (!c) { c = document.createElementNS("http://www.w3.org/2000/svg", "circle"); c.setAttribute("class", "erase-ring"); svg.querySelector(".ink-live").appendChild(c); }
  c.setAttribute("cx", x); c.setAttribute("cy", y); c.setAttribute("r", eraserR());
}
function eraseHide() { document.querySelectorAll(".erase-ring").forEach(c => c.remove()); }
// hover preview for Pencil hover and mouse
document.addEventListener("pointermove", e => {
  if (!drw.on || drw.tool !== "eraser" || live || e.pointerType === "touch") return;
  const svg = e.target.closest && e.target.closest(".ink-layer");
  if (!svg) { eraseHide(); return; }
  const [x, y] = toUnits(svg, e); eraseShow(svg, x, y);
});
function rerenderInk(svg) { const key = svg.dataset.key; svg.querySelector(".ink-done").innerHTML = (S.ink[key] || []).map(strokeEl).join(""); svg.querySelector(".ink-live").innerHTML = ""; applyAnchors(svg); }

/* ---------- undo (this session) ---------- */
let lastInkKey = null;
function pushUndo(key, act) { lastInkKey = key; (drw.undo[key] = drw.undo[key] || []).push(act); if (drw.undo[key].length > 40) drw.undo[key].shift(); renderToolbar(); }
function undoInk() {
  const key = lastInkKey, stack = key && drw.undo[key]; if (!stack || !stack.length) return;
  const act = stack.pop(), list = inkList(key);
  if (act.type === "add") { const i = list.lastIndexOf(act.item); if (i >= 0) list.splice(i, 1); }
  else if (act.type === "replace") S.ink[key] = act.before.slice();
  else act.items.slice().reverse().forEach(r => list.splice(Math.min(r.at, list.length), 0, r.item));
  save(); document.querySelectorAll(`.ink-layer[data-key="${key}"]`).forEach(rerenderInk); renderToolbar();
}

/* ---------- toolbar ---------- */
const TOOL_ICON = {
  pen: `<path d="M5 19l2-6 9-9 3 3-9 9z"/><path d="M14 6l3 3"/>`,
  marker: `<path d="M6 18l2-5 7-7 4 4-7 7z"/><path d="M4 21h6"/>`,
  highlighter: `<path d="M7 14l7-9 5 4-7 9H8z"/><path d="M5 20h14" stroke-width="3" opacity=".45"/>`,
  eraser: `<path d="M4 15l8-9 7 6-6 7H8z"/><path d="M9 21h11"/>`,
};
function setDrawing(on) {
  drw.on = on;
  document.body.classList.toggle("drawing", on);
  document.querySelectorAll(".ink-layer").forEach(setInkTouch);
  const tab = document.getElementById("drawtab"); if (tab) tab.setAttribute("aria-pressed", on);
  if (!on && drw.tool === "eraser") drw.tool = drw.prevTool || "pen";   // leaving Draw never leaves the Pencil rubbing out
  if (on) { closeDrawer(); stk.sel = null; refreshStickers(); } else eraseHide();
  renderToolbar();
}
function renderToolbar() {
  renderEraseFab();
  const bar = document.getElementById("penbar"); if (!bar) return;
  bar.hidden = !drw.on; if (!drw.on) return;
  const canUndo = lastInkKey && drw.undo[lastInkKey] && drw.undo[lastInkKey].length;
  bar.innerHTML = `<div class="pen-row">
      <div class="pen-tools" role="group" aria-label="Pen">${Object.entries(TOOLS).map(([k, t]) =>
        `<button data-pen="tool" data-v="${k}" aria-pressed="${drw.tool === k}" aria-label="${t.name}" title="${t.name}"><svg viewBox="0 0 24 24" aria-hidden="true">${TOOL_ICON[k]}</svg></button>`).join("")}</div>
      <button data-pen="undo" class="pen-word" ${canUndo ? "" : "disabled"}>undo</button>
      <button data-pen="done" class="pen-word pen-done">done</button></div>
    <div class="pen-row">
      ${drw.tool === "eraser"
        ? `<div class="seg pen-erase" role="group" aria-label="Eraser rubs out">${[["part", "Part of a line"], ["whole", "Whole line"]].map(([v, l]) =>
            `<button data-pen="emode" data-v="${v}" aria-pressed="${eraseMode() === v}">${l}</button>`).join("")}</div>`
        : `<div class="pen-colours" role="group" aria-label="Colour">${PEN_COLOURS.map(c =>
            `<button data-pen="colour" data-v="${c}" aria-pressed="${drw.colour === c}" aria-label="Colour ${c}" style="--sw:${c}"></button>`).join("")}</div>`}
      <div class="pen-sizes" role="group" aria-label="Size">${[0, 1, 2].map(i =>
        `<button data-pen="size" data-v="${i}" aria-pressed="${drw.size === i}" aria-label="${drw.tool === "eraser" ? ["Small", "Medium", "Large"][i] + " eraser" : "Size " + (i + 1)}"><i class="${drw.tool === "eraser" ? "ring" : ""}" style="width:${drw.tool === "eraser" ? [6, 12, 22][i] : 5 + i * 5}px;height:${drw.tool === "eraser" ? [6, 12, 22][i] : 5 + i * 5}px"></i></button>`).join("")}</div>
      <button data-pen="pencil" class="pen-word pen-small" aria-pressed="${!!S.settings.pencilOnly}" title="When on, only Apple Pencil draws and fingers scroll">Pencil only</button>
    </div>`;
}
document.addEventListener("click", e => {
  const t = e.target.closest("#drawtab");
  if (t) { e.stopPropagation(); setDrawing(!drw.on); if (drw.on && !S.settings.drawHint) { toast("Draw on the page. Turn pages with the folded corners."); S.settings.drawHint = 1; save(); } return; }
  const b = e.target.closest("[data-pen]"); if (!b) return;
  e.stopPropagation();
  const v = b.dataset.v;
  switch (b.dataset.pen) {
    case "tool": if (v === "eraser" && drw.tool !== "eraser") drw.prevTool = drw.tool; drw.tool = v; if (v !== "eraser") eraseHide(); break;
    case "emode": S.settings.eraseMode = v; save(); break;
    case "colour": drw.colour = v; if (drw.tool === "eraser") drw.tool = "pen"; break;
    case "size": drw.size = +v; break;
    case "undo": undoInk(); return;
    case "done": setDrawing(false); return;
    case "pencil": S.settings.pencilOnly = S.settings.pencilOnly ? 0 : 1; save(); document.querySelectorAll(".ink-layer").forEach(setInkTouch); break;
  }
  renderToolbar();
}, true);

/* ---------- eraser button ----------
   A big round button at the side of the screen (iPad and larger), for the hand that isn't holding the Pencil.
   Tap: switch to the eraser, tap again to go back. Hold: rub out while it's held, back to the pen on letting go. */
const fabShown = () => ui.view === "book" && ui.loc > 0 && (drw.on || (pencilWrites() && !!S.settings.pencilSeen));
function fabBack() { drw.tool = drw.prevTool && drw.prevTool !== "eraser" ? drw.prevTool : "pen"; eraseHide(); renderToolbar(); }
function renderEraseFab() {
  let f = document.getElementById("erasefab");
  if (!f) {
    f = document.createElement("button"); f.id = "erasefab"; f.className = "erasefab"; f.type = "button";
    f.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${TOOL_ICON.eraser}</svg>`;
    document.body.appendChild(f);
    let downAt = 0, switched = false;
    f.addEventListener("pointerdown", e => {
      e.preventDefault(); e.stopPropagation(); downAt = Date.now();
      switched = drw.tool !== "eraser";
      if (switched) { drw.prevTool = drw.tool; drw.tool = "eraser"; renderToolbar(); }
    });
    const up = e => {
      e.stopPropagation(); if (!downAt) return;
      const held = Date.now() - downAt; downAt = 0;
      if (!switched || held >= 400) fabBack();   // a tap on an active eraser, or the end of a hold
    };
    f.addEventListener("pointerup", up); f.addEventListener("pointercancel", up);
    f.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); });
    f.addEventListener("contextmenu", e => e.preventDefault());
  }
  const show = fabShown();
  f.hidden = !show;
  if (!show && !drw.on && drw.tool === "eraser") drw.tool = drw.prevTool || "pen";
  f.classList.toggle("on-right", S.settings.eraserSide === "right");
  const on = drw.tool === "eraser";
  f.setAttribute("aria-pressed", on);
  f.setAttribute("aria-label", on ? "Eraser is on. Tap to go back to the pen" : "Eraser. Tap to switch to it, or hold it while you rub out");
}
// The first time an Apple Pencil touches the page, the eraser button can start showing (when the Pencil writes without Draw).
document.addEventListener("pointerdown", e => {
  if (e.pointerType === "pen" && !S.settings.pencilSeen) { S.settings.pencilSeen = 1; save(); renderEraseFab(); }
}, true);
