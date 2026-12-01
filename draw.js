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
  eraser:      { name: "Eraser",      sizes: [10, 18, 30] },
};
const U_PER_PX_REF = 1000 / 480;   // sizes are designed for a 480px-wide page
const drw = { on: false, tool: "pen", colour: PEN_COLOURS[0], size: 1, undo: {} };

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
  sizeInk(svg, body);
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(() => sizeInk(svg, body)); ro.observe(body); inkObservers.set(svg, ro);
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

/* ---------- drawing ---------- */
let live = null;
function toUnits(svg, e) {
  const r = svg.getBoundingClientRect(), k = 1000 / r.width;
  return [Math.round((e.clientX - r.left) * k), Math.round((e.clientY - r.top) * k)];
}
document.addEventListener("pointerdown", e => {
  if (!drw.on) return;
  const svg = e.target.closest && e.target.closest(".ink-layer"); if (!svg) return;
  if (e.pointerType === "pen" && !S.settings.pencilOnly) {
    S.settings.pencilOnly = 1; save(); document.querySelectorAll(".ink-layer").forEach(setInkTouch); renderToolbar();
    toast("Apple Pencil found. The Pencil draws and fingers scroll; change it in the pen bar.");
  }
  if (S.settings.pencilOnly && e.pointerType === "touch") return;   // let fingers scroll
  e.preventDefault();
  try { svg.setPointerCapture(e.pointerId); } catch (_) {}
  const key = svg.dataset.key, [x, y] = toUnits(svg, e);
  if (drw.tool === "eraser") { live = { svg, key, erase: true, removed: [] }; eraseAt(x, y); return; }
  const real = e.pointerType === "pen" && e.pressure > 0;
  live = { svg, key, st: { t: drw.tool, c: drw.colour, s: drw.size, p: [x, y, Math.round((real ? e.pressure : 0.5) * 100)], real } };
  live.el = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svg.querySelector(".ink-live").appendChild(live.el);
  drawLive();
}, { passive: false });
document.addEventListener("pointermove", e => {
  if (!live) return;
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of (evs.length ? evs : [e])) {
    const [x, y] = toUnits(live.svg, ev);
    if (live.erase) { eraseAt(x, y); continue; }
    const p = live.st.p; if (Math.abs(p[p.length - 3] - x) + Math.abs(p[p.length - 2] - y) < 2) continue;
    p.push(x, y, Math.round((live.st.real ? ev.pressure : 0.5) * 100));
  }
  if (!live.erase && !live.raf) live.raf = requestAnimationFrame(() => { live && (live.raf = 0, drawLive()); });
});
function drawLive() {
  const T = TOOLS[live.st.t];
  live.el.setAttribute("d", strokePath(live.st)); live.el.setAttribute("fill", live.st.c); live.el.setAttribute("fill-opacity", T.o);
  if (live.st.t === "highlighter") live.el.style.mixBlendMode = "multiply";
}
function endStroke() {
  if (!live) return;
  const l = live; live = null;
  if (l.erase) { if (l.removed.length) pushUndo(l.key, { type: "erase", items: l.removed }); return; }
  if (l.st.p.length >= 3) {
    if (!l.st.real) delete l.st.real;
    const list = inkList(l.key); list.push(l.st); pushUndo(l.key, { type: "add", item: l.st });
    save();
  }
  rerenderInk(l.svg);
}
document.addEventListener("pointerup", endStroke);
document.addEventListener("pointercancel", endStroke);

function eraseAt(x, y) {
  const list = inkList(live.key), r = TOOLS.eraser.sizes[drw.size] * U_PER_PX_REF;
  let hit = false;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i].p, pad = r + TOOLS[list[i].t].sizes[list[i].s] * U_PER_PX_REF / 2;
    for (let j = 0; j < p.length; j += 3) if (Math.hypot(p[j] - x, p[j + 1] - y) < pad) { live.removed.push({ item: list[i], at: i }); list.splice(i, 1); hit = true; break; }
  }
  if (hit) { save(); rerenderInk(live.svg); }
}
function rerenderInk(svg) { const key = svg.dataset.key; svg.querySelector(".ink-done").innerHTML = (S.ink[key] || []).map(strokeEl).join(""); svg.querySelector(".ink-live").innerHTML = ""; }

/* ---------- undo (this session) ---------- */
let lastInkKey = null;
function pushUndo(key, act) { lastInkKey = key; (drw.undo[key] = drw.undo[key] || []).push(act); if (drw.undo[key].length > 40) drw.undo[key].shift(); renderToolbar(); }
function undoInk() {
  const key = lastInkKey, stack = key && drw.undo[key]; if (!stack || !stack.length) return;
  const act = stack.pop(), list = inkList(key);
  if (act.type === "add") { const i = list.lastIndexOf(act.item); if (i >= 0) list.splice(i, 1); }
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
  if (on) { closeDrawer(); stk.sel = null; refreshStickers(); }
  renderToolbar();
}
function renderToolbar() {
  const bar = document.getElementById("penbar"); if (!bar) return;
  bar.hidden = !drw.on; if (!drw.on) return;
  const canUndo = lastInkKey && drw.undo[lastInkKey] && drw.undo[lastInkKey].length;
  bar.innerHTML = `<div class="pen-row">
      <div class="pen-tools" role="group" aria-label="Pen">${Object.entries(TOOLS).map(([k, t]) =>
        `<button data-pen="tool" data-v="${k}" aria-pressed="${drw.tool === k}" aria-label="${t.name}" title="${t.name}"><svg viewBox="0 0 24 24" aria-hidden="true">${TOOL_ICON[k]}</svg></button>`).join("")}</div>
      <button data-pen="undo" class="pen-word" ${canUndo ? "" : "disabled"}>undo</button>
      <button data-pen="done" class="pen-word pen-done">done</button></div>
    <div class="pen-row">
      <div class="pen-colours" role="group" aria-label="Colour">${PEN_COLOURS.map(c =>
        `<button data-pen="colour" data-v="${c}" aria-pressed="${drw.colour === c}" aria-label="Colour ${c}" style="--sw:${c}" ${drw.tool === "eraser" ? "disabled" : ""}></button>`).join("")}</div>
      <div class="pen-sizes" role="group" aria-label="Size">${[0, 1, 2].map(i =>
        `<button data-pen="size" data-v="${i}" aria-pressed="${drw.size === i}" aria-label="Size ${i + 1}"><i style="width:${5 + i * 5}px;height:${5 + i * 5}px"></i></button>`).join("")}</div>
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
    case "tool": drw.tool = v; break;
    case "colour": drw.colour = v; if (drw.tool === "eraser") drw.tool = "pen"; break;
    case "size": drw.size = +v; break;
    case "undo": undoInk(); return;
    case "done": setDrawing(false); return;
    case "pencil": S.settings.pencilOnly = S.settings.pencilOnly ? 0 : 1; save(); document.querySelectorAll(".ink-layer").forEach(setInkTouch); break;
  }
  renderToolbar();
}, true);
