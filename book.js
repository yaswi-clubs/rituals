const DOTS = `<svg viewBox="0 0 28 10" aria-hidden="true"><path d="M4.2 5.3c.1-.8.9-1.3 1.6-1.1.7.2 1 .9.8 1.6-.2.6-1 1-1.6.8-.6-.2-.9-.7-.8-1.3z"/><path d="M13.1 4.9c.2-.7 1-1.1 1.7-.9.7.3.9 1 .7 1.7-.3.6-1 .9-1.7.7-.6-.3-.9-.9-.7-1.5z"/><path d="M22 5.2c.1-.7.8-1.2 1.6-1 .7.2 1.1 1 .8 1.6-.2.7-1 1-1.6.8-.6-.2-.9-.8-.8-1.4z"/></svg>`;
const BIN_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M9.5 7V4.8c0-.5.4-.9.9-.9h3.2c.5 0 .9.4.9.9V7M6.6 7l.9 12.2c.1.9.8 1.6 1.7 1.6h5.6c.9 0 1.6-.7 1.7-1.6L17.4 7M10.2 10.6l.3 6.4M13.8 10.6l-.3 6.4"/></svg>`;
"use strict";
/* =========================================================
   The book: one stitched notebook, every page in date order.
   Cover, How this journal works, Index, then ritual weeks and
   days and journal pages by date, then a blank page at the end.
   Edit and the template library sit outside the book.
   ========================================================= */

const bookEl = () => document.getElementById("book");
const sheetEl = () => document.getElementById("app");
const spreadMQ = matchMedia("(min-width: 900px) and (orientation: landscape)");
const reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
const isSpread = () => spreadMQ.matches;

/* ---------- page order ---------- */
function pageDate(p) {
  const kind = periodKind(p.period);
  if (kind === "day") return p.period;
  if (kind === "week") return p.period.slice(2);
  if (kind === "month") return p.period + "-01";
  if (kind === "year") return p.period + "-01-01";
  return keyOf(new Date(p.created));
}
function pageRank(p) {
  const kind = periodKind(p.period);
  if (kind === "year") return 0;
  if (kind === "month") return p.tpl === "cover" ? 1 : 1.5;
  if (kind === "week") return 2;
  if (kind === "day") return 3;
  return 5;
}
// The book is the cover, then "items" in order, then a blank end page.
// Every item can move. Items: the title page, how it works, the Index,
// each ritual week tracker, each ritual day, and each journal page.
// Default order is by date; moving one saves S.order; removing a generated
// page adds it to S.hidden (its data is kept and it can be put back).
function ritualDays() {
  const today = todayKey(); let last = today;
  for (const t of S.tasks) if (t.date > last) last = t.date;
  for (const k of Object.keys(S.log)) if (k > last) last = k;
  const first = S.startDate && S.startDate < today ? S.startDate : today;
  const set = new Set();
  for (let d = first; d <= last; d = addDays(d, 1)) set.add(d);
  for (const [a, z] of (S.planRanges || [])) for (let d = a; d <= z; d = addDays(d, 1)) set.add(d);
  return [...set].sort();
}
const FRONT = [
  { fk: "title", title: "Title page", icon: "pencil", rank: 0 },
  { fk: "why", title: "How this journal works", icon: "key", rank: 1 },
  { fk: "index", title: "Index", icon: "book", rank: 2 },
];
function allItems() {
  const items = FRONT.map(f => ({ key: "front:" + f.fk, kind: "front", fk: f.fk, date: "0000", rank: f.rank, title: f.title, icon: f.icon,
    pages: [{ kind: f.fk, route: f.fk, title: f.title }] }));
  const days = ritualDays(), weeks = [...new Set(days.map(mondayOf))];
  for (const m of weeks) items.push({ key: "week:" + m, kind: "week", date: m, rank: 2.5, title: "Week " + isoWeek(m) + " tracker",
    sub: parseKey(m).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " to " + parseKey(addDays(m, 6)).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    pages: [{ kind: "week", key: m, route: "week/" + m, title: "Week " + isoWeek(m) }] });
  for (const d of days) items.push({ key: "day:" + d, kind: "day", date: d, rank: 4, title: parseKey(d).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" }), sub: "Rituals",
    pages: [{ kind: "day", key: d, route: "day/" + d, title: weekdayName(d) + " " + parseKey(d).getDate() }] });
  for (const p of S.pages) if (TPL[p.tpl])
    items.push({ key: "page:" + p.id, kind: "page", id: p.id, date: pageDate(p), rank: pageRank(p), created: p.created, title: p.title, sub: periodLabel(p.period), tpl: p.tpl,
      pages: [{ kind: "page", id: p.id, route: "page/" + p.id, title: p.title }] });
  items.sort((a, b) => a.date.localeCompare(b.date) || a.rank - b.rank || (a.created || "").localeCompare(b.created || ""));
  return items;
}
function bookItems() {
  const hidden = new Set(S.hidden || []);
  const items = allItems().filter(i => !hidden.has(i.key) || i.key === "front:index");
  if (!Array.isArray(S.order) || !S.order.length) return items;
  // Saved order first; anything new slots in by date, just before the first saved item that comes later.
  const byKey = Object.fromEntries(items.map(i => [i.key, i]));
  const out = S.order.filter(k => byKey[k]).map(k => byKey[k]);
  for (const it of items) {
    if (out.includes(it)) continue;
    const at = out.findIndex(o => o.date > it.date || (o.date === it.date && o.rank > it.rank));
    out.splice(at < 0 ? out.length : at, 0, it);
  }
  return out;
}
function hiddenItems() { const h = new Set(S.hidden || []); return allItems().filter(i => h.has(i.key) && i.key !== "front:index"); }
function bookPages() {
  return [
    { kind: "cover", route: "cover", title: "Cover" },
    ...bookItems().flatMap(i => i.pages),
    { kind: "end", route: "end", title: "A blank page" },
  ];
}
function hideItem(key) { if (key === "front:index") return; S.hidden = [...new Set([...(S.hidden || []), key])]; save(); }
function unhideItem(key) { S.hidden = (S.hidden || []).filter(k => k !== key); save(); }
function moveItem(key, to) {
  const keys = bookItems().map(i => i.key), from = keys.indexOf(key); if (from < 0) return;
  to = Math.max(0, Math.min(keys.length - 1, to));
  keys.splice(to, 0, keys.splice(from, 1)[0]);
  S.order = keys; save();
}
let BOOK = [];
const locOf = route => BOOK.findIndex(d => d.route === route);

/* ---------- which pages are open ---------- */
function leftOf(loc) { return loc === 0 ? 0 : (loc % 2 === 1 ? loc : loc - 1); }
function visibleLocs(loc) {
  if (!isSpread()) return [loc];
  if (loc === 0) return [null, 0];
  const L = leftOf(loc); return [L, L + 1 < BOOK.length ? L + 1 : -1];
}
/* ---------- tap the outer edge of a page to turn it ----------
   The tap area is the page's own empty margin (at least 30px wide), plus the strip of desk beside it,
   on the outer edge only: left goes back, right goes forward. Nothing is drawn and no space is taken.
   Anything you can press keeps its own tap, and scrolling and swiping are untouched. */
const EDGE_SKIP = ".leaf-tools,[data-today],a,button,input,textarea,select,label,summary,[data-a],[data-flip],[contenteditable],.stk,.stk-layer .stk,.cover-face,.leaf-settings,.leaf-insert";
function edgeTurnDir(x, y, target) {
  if (ui.view !== "book" || flipping || (typeof drw !== "undefined" && drw.on)) return 0;
  if (target && target.closest && target.closest(EDGE_SKIP)) return 0;
  const book = bookEl(); if (!book || !book.contains(target) && !(target && target.closest && target.closest(".desk"))) return 0;
  const leaves = [...book.querySelectorAll(":scope > .leaf[data-loc]")]; if (!leaves.length) return 0;
  const first = leaves[0], last = leaves[leaves.length - 1];
  if (first.classList.contains("kind-cover") && leaves.length === 1) return 0;   // the cover opens with its own tap
  const band = (leaf, side) => Math.max(30, parseFloat(getComputedStyle(leaf)["padding" + side]) || 0);
  const lr = first.getBoundingClientRect(), rr = last.getBoundingClientRect();
  if (y < lr.top || y > Math.max(lr.bottom, rr.bottom)) return 0;
  if (x < lr.left + band(first, "Left") && !first.classList.contains("kind-cover")) return ui.loc > 0 ? -1 : 0;
  if (x > rr.right - band(last, "Right")) return nextLoc(ui.loc) !== ui.loc ? 1 : 0;
  return 0;
}
function edgeTurn(dir) { flipTo(dir < 0 ? prevLoc(ui.loc) : nextLoc(ui.loc)); }
document.addEventListener("click", e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (String(window.getSelection ? getSelection() : "").length) return;   // selecting text, not turning
  const dir = edgeTurnDir(e.clientX, e.clientY, e.target); if (!dir) return;
  e.preventDefault(); edgeTurn(dir);
});
// with a mouse, show which way the edge turns
document.addEventListener("mousemove", e => {
  const book = bookEl(); if (!book) return;
  const dir = e.buttons ? 0 : edgeTurnDir(e.clientX, e.clientY, e.target);
  const c = dir < 0 ? "w-resize" : dir > 0 ? "e-resize" : "";
  if (book.style.cursor !== c) book.style.cursor = c;
}, { passive: true });

function nextLoc(loc) { if (!isSpread()) return Math.min(BOOK.length - 1, loc + 1); return loc === 0 ? 1 : Math.min(BOOK.length - 1, leftOf(loc) + 2); }
function prevLoc(loc) { if (!isSpread()) return Math.max(0, loc - 1); const L = leftOf(loc); return L <= 1 ? 0 : L - 2; }

/* ---------- context: each page knows its own day, week or page ---------- */
function applyCtx(d) {
  if (!d) return;
  ui.kind = d.kind;
  if (d.kind === "day") ui.day = d.key;
  if (d.kind === "week") ui.week = d.key;
  if (d.kind === "page") ui.pageId = d.id;
}
function leafDesc(leaf) { const l = +leaf.dataset.loc; return BOOK[l]; }
// Before any handler runs, point the shared ui state at the page the event happened on.
for (const type of ["pointerdown", "click", "input", "change", "submit", "focusin", "keydown"]) {
  document.addEventListener(type, e => {
    const leaf = e.target && e.target.closest && e.target.closest(".leaf");
    if (!leaf || leaf.dataset.loc === undefined) return;
    applyCtx(leafDesc(leaf));
    app = leaf.querySelector(".leaf-body");
    ui.activeLoc = +leaf.dataset.loc;
  }, true);
}

/* ---------- rendering ---------- */
const RENDER = kind => ({
  cover: renderCover, title: renderTitlePage, why: renderWhy, index: renderJournal, week: renderWeek,
  day: renderToday, page: renderPage, end: renderEnd,
})[kind];
function renderBook() {
  // keep your place by page, not by page number, when the book's contents change
  const was = BOOK[ui.loc] && BOOK[ui.loc].route, wasActive = BOOK[ui.activeLoc] && BOOK[ui.activeLoc].route;
  BOOK = bookPages();
  if (was) { const l = locOf(was); if (l >= 0) ui.loc = l; }
  if (wasActive) { const l = locOf(wasActive); if (l >= 0) ui.activeLoc = l; }
  if (ui.loc >= BOOK.length) ui.loc = BOOK.length - 1;
  const book = bookEl(), spread = isSpread();
  const locs = visibleLocs(ui.loc);
  document.body.classList.toggle("spread", spread);
  book.className = "book " + (spread ? "is-spread" : "is-single") + (ui.loc === 0 ? " is-closed" : "");
  book.innerHTML = (spread && ui.loc !== 0 ? `<div class="stitches" aria-hidden="true"></div>` : "") +
    (locs.some(l => l !== null && l >= 0 && BOOK[l].route === "day/" + todayKey()) ? `<div class="ribbon" aria-hidden="true"></div>` : "");
  locs.forEach((l, i) => {
    const side = spread ? (i === 0 ? "left" : "right") : "single";
    const leaf = document.createElement("section");
    leaf.className = "leaf leaf-" + side + (l === null ? " leaf-none" : "") + (l === -1 ? " leaf-blank" : "") + (l !== null && l >= 0 ? " kind-" + BOOK[l].kind : "");
    book.appendChild(leaf);
    if (l === null) { leaf.setAttribute("aria-hidden", "true"); return; }
    if (l === -1) { leaf.innerHTML = `<div class="leaf-body"></div>`; return; }
    const d = BOOK[l];
    leaf.dataset.loc = l; leaf.dataset.route = d.route;
    if (d.route.startsWith("page/")) { const pg = pageById(d.route.slice(5)); if (pg && pg.tpl === "blank") leaf.classList.add("tpl-blank"); }
    leaf.setAttribute("aria-label", d.title + (l ? ", page " + l : ""));
    leaf.innerHTML = `<div class="leaf-body"></div>`;
    const body = leaf.firstChild;
    applyCtx(d); app = body;
    RENDER(d.kind)();
    if (l > 0) leaf.insertAdjacentHTML("beforeend", `<span class="folio" aria-hidden="true">${l}</span>`);
    if (l > 0 && d.kind !== "end") {
      // a journal page can go straight to Recently deleted from here (Undo follows); Page settings keeps its own Delete
      const pid = d.route.startsWith("page/") ? d.route.slice(5) : null;
      leaf.insertAdjacentHTML("afterbegin", `<div class="leaf-tools">${pid ? `<button class="leaf-del" data-a="j-deldo" data-p="${esc(pid)}" aria-label="Delete ${esc(d.title)}" title="Delete this page">${BIN_ICON}</button>` : ""}<button class="leaf-settings" data-a="j-psheet" aria-pressed="${ui.psheet === d.route}" aria-label="More: settings, and moving or removing ${esc(d.title)}"><span class="dots" aria-hidden="true">${DOTS}</span></button></div>`);
    }
    if (l > 0 && d.kind !== "end") leaf.insertAdjacentHTML("beforeend", `<details class="leaf-adds"><summary class="leaf-insert" aria-label="Add a new page after ${esc(d.title)}">+ new page</summary><div class="newmenu" role="menu"><button role="menuitem" data-a="j-blank">Blank page</button><button role="menuitem" data-a="j-insert">From the library</button></div></details>`);
    const canPrev = l > 0 && (side !== "right"), canNext = l < BOOK.length - 1 && (side !== "left");
    if (canPrev) leaf.insertAdjacentHTML("beforeend", `<button class="corner corner-prev" data-flip="-1" aria-label="Previous page"><span></span></button>`);
    if (canNext && l > 0) leaf.insertAdjacentHTML("beforeend", `<button class="corner corner-next" data-flip="1" aria-label="Next page"><span></span></button>`);
    mountInkIn(leaf, stickerKey(d));
    mountStickersIn(leaf, stickerKey(d));
  });
  // leave the shared state pointing at the page that was last touched (or the right-hand one)
  const active = [...book.querySelectorAll(".leaf[data-loc]")].find(x => +x.dataset.loc === ui.activeLoc) || book.querySelector(".leaf[data-loc]:last-of-type") || book.querySelector(".leaf[data-loc]");
  if (active) { applyCtx(leafDesc(active)); app = active.querySelector(".leaf-body"); ui.activeLoc = +active.dataset.loc; }
  const r = BOOK[ui.loc] && BOOK[ui.loc].route;
  if (r && location.hash !== "#" + r) history.replaceState(null, "", "#" + r);
}

function renderCover() { app.innerHTML = coverFace(false); }
function coverMark() {
  return `<svg viewBox="0 0 64 64"><defs><mask id="cm"><rect width="64" height="64" fill="#fff"/><circle cx="34" cy="26" r="13" fill="#000"/></mask></defs>
    <circle cx="27" cy="31" r="16" fill="currentColor" mask="url(#cm)"/><circle cx="46" cy="18" r="5" fill="currentColor"/>
    <path d="M14 52c8-2 16 2 24 0s12-2 14 0" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
}
function renderEnd() {
  app.innerHTML = `<div class="endpage"><p class="brush endpage-t">A blank page</p>
    <p class="muted">Start a blank page, or pick one from the library.</p>
    <details class="end-adds"><summary class="btn">+ New page</summary><div class="newmenu" role="menu"><button role="menuitem" data-a="j-blank">Blank page</button><button role="menuitem" data-a="j-insert">From the library</button></div></details></div>`;
}

/* ---------- moving through the book ---------- */
let flipping = false;
function jumpTo(route, opts = {}) {
  BOOK = bookPages();
  let l = locOf(route);
  if (l < 0) l = route.startsWith("day/") ? locOf("day/" + todayKey()) : locOf("index");
  ui.view = "book";
  flipTo(l, opts);
}
let flipQueued = null;
function flipTo(newLoc, opts = {}) {
  if (flipping) { flipQueued = [newLoc, opts]; return; }   // run the latest request once this turn ends
  closeDrawer(); stk.sel = null;
  const wasBook = !bookEl().hidden && bookEl().children.length;
  const oldLoc = ui.loc;
  const sameView = JSON.stringify(visibleLocs(oldLoc)) === JSON.stringify(visibleLocs(newLoc));
  ui.loc = newLoc; ui.activeLoc = newLoc; resetPageUi();
  if (!wasBook || sameView || opts.instant || reduceMQ.matches) { render(); if (!sameView) window.scrollTo(0, 0); return; }
  animateFlip(oldLoc, newLoc);
}
function resetPageUi() { if (ui.psheet) { ui.psheet = null; ui.psMove = false; ui.psUndo = null; ui.ppPage = null; } ui.open = null; ui.taskOpen = null; ui.pmenu = false; ui.pdel = false; ui.pxSel = null; ui.calSel = null; ui.rowEdit = null; }

function animateFlip(oldLoc, newLoc) {
  const book = bookEl(), dir = newLoc > oldLoc ? 1 : -1, spread = isSpread();
  // turn the page from wherever you are; glide to the top of the new page once it has turned
  const scrolled = window.scrollY > 4;
  const snap = side => { const el = book.querySelector(".leaf-" + side); return el ? { clone: el.cloneNode(true), rect: el.getBoundingClientRect() } : null; };
  const before = { left: snap("left"), right: snap("right"), single: snap("single") };
  render();
  const after = { left: snap("left"), right: snap("right"), single: snap("single") };
  const bRect = book.getBoundingClientRect();
  const place = (el, rect) => { el.style.left = (rect.left - bRect.left) + "px"; el.style.top = (rect.top - bRect.top) + "px"; el.style.width = rect.width + "px"; };
  const overlays = [];
  const staticCopy = s => { if (!s) return; const c = s.clone; c.classList.add("flip-static"); place(c, s.rect); c.style.height = s.rect.height + "px"; book.appendChild(c); overlays.push(c); };
  const turner = (front, back, rect, origin) => {
    const t = document.createElement("div"); t.className = "turner"; place(t, rect);
    const h = Math.max(front ? front.rect.height : 0, back ? back.rect.height : 0, rect.height);
    t.style.height = h + "px"; t.style.transformOrigin = origin;
    const f = document.createElement("div"); f.className = "face face-front"; if (front) f.appendChild(front.clone); else f.classList.add("face-plain");
    const bk = document.createElement("div"); bk.className = "face face-back"; if (back) bk.appendChild(back.clone); else bk.classList.add("face-plain");
    t.append(f, bk); book.appendChild(t); overlays.push(t); return t;
  };
  let t, frames, landing = null;
  if (spread) {
    landing = book.querySelector(dir > 0 ? ".leaf-left" : ".leaf-right");
    if (landing) landing.style.visibility = "hidden";
    if (dir > 0) {
      staticCopy(before.left);
      const rect = (before.right || after.right).rect;
      t = turner(before.right, after.left, rect, "left center");
      frames = [{ transform: "translateZ(1px) rotateY(0deg)" }, { transform: "translateZ(1px) rotateY(-180deg)" }];
    } else {
      staticCopy(before.right);
      const rect = (before.left || after.left).rect;
      t = turner(before.left, after.right, rect, "right center");
      frames = [{ transform: "translateZ(1px) rotateY(0deg)" }, { transform: "translateZ(1px) rotateY(180deg)" }];
    }
  } else {
    if (dir > 0) {
      t = turner(before.single, null, before.single.rect, "left center");
      frames = [{ transform: "translateZ(1px) rotateY(0deg)" }, { transform: "translateZ(1px) rotateY(-180deg)" }];
    } else {
      staticCopy(before.single);
      t = turner(after.single, null, after.single.rect, "left center");
      frames = [{ transform: "translateZ(1px) rotateY(-180deg)" }, { transform: "translateZ(1px) rotateY(0deg)" }];
    }
  }
  // the turning page sits 1px in front of the page beneath, so the two never fight over the same plane at the hinge (iOS flicker)
  flipping = true;
  const anim = t.animate(frames, { duration: 640, easing: "cubic-bezier(.42,.05,.25,1)" });
  const done = () => { overlays.forEach(o => o.remove()); if (landing) landing.style.visibility = ""; flipping = false;
    if (scrolled) window.scrollTo({ top: 0, behavior: "smooth" });
    if (flipQueued) { const [l, o] = flipQueued; flipQueued = null; if (l !== ui.loc) flipTo(l, { ...o, instant: true }); } };
  anim.onfinish = done; anim.oncancel = done;
}

/* ---------- gestures ---------- */
let swipe = null, swallowClickUntil = 0;
document.addEventListener("pointerdown", e => {
  swipe = null;
  if (typeof live !== "undefined" && live) return;   // the Pencil is writing, not turning
  if (ui.view !== "book" || !e.target.closest("#book") || e.target.closest(".stk,input,textarea,select,[contenteditable]")) return;
  if (drw.on && !(S.settings.pencilOnly && e.pointerType === "touch")) return;   // drawing, not turning
  swipe = { x: e.clientX, y: e.clientY, t: Date.now() };
});
document.addEventListener("pointerup", e => {
  if (!swipe) return;
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y, dt = Date.now() - swipe.t; swipe = null;
  if (Math.abs(dx) > 60 && Math.abs(dy) < Math.abs(dx) * 0.6 && dt < 900) {
    swallowClickUntil = Date.now() + 400;   // a swipe that began on a button shouldn't also press it
    flipTo(dx < 0 ? nextLoc(ui.loc) : prevLoc(ui.loc));
  }
});
document.addEventListener("pointercancel", () => { swipe = null; });
document.addEventListener("click", e => { if (Date.now() < swallowClickUntil) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener("click", e => {
  const t = e.target.closest("[data-today]"); if (!t) return;   // the cover opens straight onto today
  e.preventDefault(); e.stopPropagation();
  const l = locOf("day/" + todayKey()); flipTo(l >= 0 ? l : nextLoc(ui.loc));
}, true);
document.addEventListener("click", e => {
  const f = e.target.closest("[data-flip]"); if (!f) return;
  e.preventDefault(); e.stopPropagation();
  flipTo(+f.dataset.flip > 0 ? nextLoc(ui.loc) : prevLoc(ui.loc));
}, true);
document.addEventListener("keydown", e => {
  if (ui.view !== "book" || stk.sel || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); flipTo(nextLoc(ui.loc)); }
  if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); flipTo(prevLoc(ui.loc)); }
});
spreadMQ.addEventListener("change", () => { if (ui.view === "book") render(); });

/* ---------- routing ---------- */
const LEGACY = { today: () => "day/" + todayKey(), week: () => "week/" + mondayOf(todayKey()), journal: () => "index" };
function routeFromHash() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!h) return { view: "book", route: "day/" + todayKey() };   // the home address opens on today ("Open on the cover" swaps this at launch)
  if (h === "edit" || h === "settings" || h.startsWith("edit/")) return { view: "edit", sec: h.split("/")[1] || null };
  if (h === "library") return { view: "library" };
  if (LEGACY[h]) return { view: "book", route: LEGACY[h]() };
  return { view: "book", route: h };
}
function followHash() {
  const r = routeFromHash();
  if (r.view !== "book") {
    const sec = r.sec || null;
    if (ui.view !== r.view || ui.setSec !== sec) { ui.view = r.view; ui.setSec = sec; ui.verAsk = null; ui.restore = false; ui.resetAsk = false; ui.eraseAsk = false; render(); window.scrollTo(0, 0); }
    return;
  }
  BOOK = bookPages();
  const l = locOf(r.route);
  if (ui.view === "book" && l === ui.loc) return;
  jumpTo(r.route);
}
window.addEventListener("hashchange", followHash);

function bookBoot() {
  let fresh = true;
  try { fresh = !sessionStorage.getItem("rituals.session"); sessionStorage.setItem("rituals.session", "1"); } catch (_) {}
  // A fresh launch opens on today; a reload in the same session keeps your place.
  if (fresh && /^#(day|week)\//.test(location.hash)) history.replaceState(null, "", "#today");
  // "Open on the cover" applies to a normal launch, not to a link to a particular page
  if (fresh && cover().openOnCover && (!location.hash || location.hash === "#today")) history.replaceState(null, "", "#cover");
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (_) {}
  dailySnapshot(); purgeBin();
  if (fresh && typeof trialOpened === "function") trialOpened();
  const r = routeFromHash();
  BOOK = bookPages();
  ui.view = r.view; ui.setSec = r.sec || null;
  ui.loc = r.view === "book" ? Math.max(0, locOf(r.route)) : locOf("day/" + todayKey());
  if (ui.loc < 0) ui.loc = 0;
  ui.activeLoc = ui.loc;
  render();
}

function stickerKey(d) {
  if (d.kind === "day") return "day:" + d.key;
  if (d.kind === "week") return "week:" + d.key;
  if (d.kind === "page") return "page:" + d.id;
  return "book:" + d.route;
}

/* ---------- inserting a page next to any page ---------- */
function itemKeyForRoute(route) {
  if (!route) return null;
  if (["title", "why", "index"].includes(route)) return "front:" + route;
  const [kind, rest] = route.split("/");
  if (kind === "day" || kind === "week" || kind === "page") return kind + ":" + rest;
  return null;   // cover or end: add at the end
}
function placeKeys(newKeys, anchor, pos) {
  if (!newKeys.length) return;
  const keys = bookItems().map(i => i.key).filter(k => !newKeys.includes(k));
  let at = anchor ? keys.indexOf(anchor) : -1;
  at = at < 0 ? keys.length : (pos === "before" ? at : at + 1);
  keys.splice(at, 0, ...newKeys);
  S.order = keys; save();
}

// The "+ new page" menu closes when you tap anywhere else, or press Escape.
document.addEventListener("click", e => {
  document.querySelectorAll("details.leaf-adds[open],details.end-adds[open]").forEach(d => { if (!d.contains(e.target)) d.open = false; });
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") document.querySelectorAll("details.leaf-adds[open],details.end-adds[open]").forEach(d => { d.open = false; d.querySelector("summary").focus(); });
});
