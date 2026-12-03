"use strict";
/* =========================================================
   Text colour: a small row of pens that appears above whatever
   line you're writing in. Pick a pen and that line takes the colour;
   the pen stays picked, so new lines you start are written with it.
   Colours are stored by name, not hex, so night mode can lighten them.
   - List items keep their colour on the item, so it follows the item.
   - Every other field is stored as S.tcol[page key][field id].
   ========================================================= */
const TCOLS = [["ink", "Ink"], ["rose", "Rose"], ["marigold", "Marigold"], ["sage", "Sage"], ["sky", "Sky"], ["lilac", "Lilac"], ["cocoa", "Cocoa"]];
const TC_IDS = TCOLS.map(c => c[0]);
const tc = { el: null, hideT: null };
const pen = () => (S.settings && TC_IDS.includes(S.settings.pen) ? S.settings.pen : "ink");

function tcWritable(el) {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.closest("form.form, .dayform, .dayedit, #pagesheet")) return false;   // settings-style forms aren't writing
  if (el.tagName === "TEXTAREA") return !el.readOnly;
  if (el.tagName !== "INPUT" || el.readOnly || el.disabled) return false;
  return /^(text|search)$/.test(el.type) && el.inputMode !== "decimal" && el.inputMode !== "numeric";
}
function tcLeaf(el) { const l = el.closest("#book .leaf[data-loc]"); const layer = l && l.querySelector(".stk-layer"); return layer ? layer.dataset.key : null; }
function tcSig(el) {
  const parts = [el.tagName.toLowerCase()];
  for (const [k, v] of Object.entries(el.dataset).sort()) if (k !== "a" && !k.startsWith("tc")) parts.push(k + "=" + v);
  if (el.name) parts.push("name=" + el.name);
  if (el.id) parts.push("id=" + el.id);
  return parts.join("|");
}
const tcIsAdd = el => !!el.closest("form.jadd");
// list items (bullets and checklists) carry their own colour
function tcItem(el) {
  if (!/^(item|citem)$/.test(el.dataset.jt || "")) return null;
  const p = pageById(el.dataset.p), list = p && p.data && p.data[el.dataset.b];
  return Array.isArray(list) ? list[+el.dataset.i] || null : null;
}
function tcGet(el) {
  if (tcIsAdd(el)) return pen();
  const it = tcItem(el); if (it) return it.c || "ink";
  const key = tcLeaf(el); if (!key) return "ink";
  return ((S.tcol || {})[key] || {})[tcSig(el)] || "ink";
}
function tcSet(el, c) {
  if (tcIsAdd(el)) return;                      // the add line just shows the pen
  const it = tcItem(el);
  if (it) { if (c === "ink") delete it.c; else it.c = c; return; }
  const key = tcLeaf(el); if (!key) return;
  S.tcol = S.tcol || {};
  const m = S.tcol[key] = S.tcol[key] || {}, sig = tcSig(el);
  if (c === "ink") { delete m[sig]; if (!Object.keys(m).length) delete S.tcol[key]; } else m[sig] = c;
}
function tcPaint(el, c) { for (const id of TC_IDS) el.classList.toggle("tc-" + id, id === c && c !== "ink"); }
function applyTextColours(root = document.getElementById("book")) {
  if (!root) return;
  root.querySelectorAll("input, textarea").forEach(el => { if (tcWritable(el)) tcPaint(el, tcGet(el)); });
}
// New list items are written with the current pen.
function tcNew() { const c = pen(); return c === "ink" ? {} : { c }; }

/* ---------- the pen row ---------- */
function tcBar() {
  let b = document.getElementById("tcbar");
  if (!b) {
    b = document.createElement("div"); b.id = "tcbar"; b.className = "tcbar"; b.setAttribute("role", "toolbar"); b.setAttribute("aria-label", "Text colour"); b.hidden = true;
    b.innerHTML = TCOLS.map(([id, name]) => `<button type="button" class="tc-sw" data-tc="${id}" aria-label="${name}" title="${name}"><span class="tc-dot tcd-${id}"></span></button>`).join("");
    document.body.appendChild(b);
    // keep the line focused while a pen is tapped
    b.addEventListener("pointerdown", e => e.preventDefault());
    b.addEventListener("mousedown", e => e.preventDefault());
    b.addEventListener("click", e => {
      const s = e.target.closest("[data-tc]"); if (!s) return;
      e.stopPropagation();
      const el = tc.el; if (!el || !el.isConnected) return;
      const c = s.dataset.tc;
      S.settings.pen = c; tcSet(el, c); save();
      tcPaint(el, c); tcMark(c);
      if (document.activeElement !== el) el.focus({ preventScroll: true });
    });
  }
  return b;
}
function tcMark(c) { tcBar().querySelectorAll("[data-tc]").forEach(x => x.setAttribute("aria-pressed", x.dataset.tc === c ? "true" : "false")); }
// Docked like a keyboard accessory row: just above the on-screen keyboard
// when it's up, otherwise just above the tab bar. It never sits on the lines.
function tcPlace() {
  const b = tcBar(); if (b.hidden) return;
  const vv = window.visualViewport, vh = vv ? vv.height : window.innerHeight, vt = vv ? vv.offsetTop : 0, vl = vv ? vv.offsetLeft : 0, vw = vv ? vv.width : window.innerWidth;
  const keyboard = window.innerHeight - vh > 120;
  const tabbar = document.querySelector(".tabbar"), tb = !keyboard && tabbar && !tabbar.hidden ? tabbar.getBoundingClientRect().height : 0;
  b.style.top = (vt + vh - tb - b.offsetHeight - 10) + "px";
  b.style.left = (vl + (vw - b.offsetWidth) / 2) + "px";
}
function tcShow(el) {
  clearTimeout(tc.hideT); tc.el = el;
  const b = tcBar(); b.hidden = false; tcMark(tcGet(el)); tcPlace();
}
function tcHide() { tc.hideT = setTimeout(() => { const b = document.getElementById("tcbar"); if (b) b.hidden = true; tc.el = null; }, 120); }

document.addEventListener("focusin", e => {
  const el = e.target;
  if (!tcWritable(el) || !el.closest("#book") || (typeof drw !== "undefined" && drw.on)) return;
  // an empty line takes the current pen as you start writing in it
  if (!el.value && !tcIsAdd(el) && tcGet(el) === "ink" && pen() !== "ink") { tcPaint(el, pen()); el.dataset.tcPending = "1"; }
  tcShow(el);
});
document.addEventListener("focusout", e => { if (e.target === tc.el) { delete e.target.dataset.tcPending; tcHide(); } });
document.addEventListener("input", e => {
  const el = e.target;
  if (el.dataset && el.dataset.tcPending && el.value) { delete el.dataset.tcPending; tcSet(el, pen()); save(); }
}, true);
let tcRaf = 0;
const tcReplace = () => { if (tcRaf) return; tcRaf = requestAnimationFrame(() => { tcRaf = 0; tcPlace(); }); };
window.addEventListener("resize", tcReplace);
if (window.visualViewport) { visualViewport.addEventListener("resize", tcReplace); visualViewport.addEventListener("scroll", tcReplace); }

// Paint colours whenever the book redraws.
let tcMo = 0;
new MutationObserver(() => { if (tcMo) return; tcMo = requestAnimationFrame(() => { tcMo = 0; applyTextColours(); if (tc.el && !tc.el.isConnected) { const b = document.getElementById("tcbar"); if (b) b.hidden = true; tc.el = null; } }); })
  .observe(document.documentElement, { childList: true, subtree: true });
