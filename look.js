"use strict";
/* =========================================================
   Look and feel: palettes, paper, page pattern, ink, handwriting,
   text size, and the cover. Everything becomes CSS variables on :root.
   ========================================================= */

const LOOK = {
  palette: { label: "Colours", opts: {
    classic: { name: "Marigold", a: ["#EDB24A", "#BBA8DE", "#A3BFA0"] },
    pastel:  { name: "Pastel",   a: ["#F4C29B", "#CDBFF0", "#B5DCC8"] },
    earthy:  { name: "Earthy",   a: ["#D9925E", "#C9A7A0", "#A7A86E"] },
    ocean:   { name: "Seaside",  a: ["#E8CF9A", "#8FBFD3", "#7FB7B0"] },
    berry:   { name: "Berry",    a: ["#E7A3B5", "#B48AB8", "#9DB89A"] },
    mono:    { name: "Pencil",   a: ["#C9CED8", "#B3B9C6", "#D9DDE4"] } } },
  paper: { label: "Paper", opts: {
    cool:  { name: "Cool white", c: "#F4F7FA" }, ivory: { name: "Ivory", c: "#FFFDF7" }, cream: { name: "Cream", c: "#FAF5E9" },
    mint:  { name: "Mint", c: "#F0F6F1" }, blush: { name: "Blush", c: "#FBF2F1" }, kraft: { name: "Kraft", c: "#E9DCC6" } } },
  night: { label: "Night paper", opts: {
    navy: { name: "Navy", c: "#131A31" }, charcoal: { name: "Charcoal", c: "#1C1D22" }, forest: { name: "Forest", c: "#13211B" }, plum: { name: "Plum", c: "#1F1627" } } },
  pattern: { label: "Page", opts: { dots: { name: "Dot grid" }, lines: { name: "Lined" }, grid: { name: "Squared" }, blank: { name: "Blank" } } },
  // How strongly the page's dots, lines and dividers show. Buttons keep their outlines at every level.
  detail: { label: "Dots and lines", opts: {
    faint:   { name: "Faint",   dot: [9, 11],  pat: [7, 10],  div: [8, 12],  sq: .22 },
    soft:    { name: "Soft",    dot: [14, 15], pat: [10, 14], div: [11, 15], sq: .32 },
    classic: { name: "Classic", dot: [24, 20], pat: [17, 22], div: [17, 22], sq: .55 } } },
  ink: { label: "Ink", opts: {
    navy: { name: "Navy", day: "#22305E", night: "#DCE3F5" }, black: { name: "Black", day: "#1F1F24", night: "#E8E8EC" },
    sepia: { name: "Sepia", day: "#4A3426", night: "#EEDFCF" }, forest: { name: "Forest", day: "#1F3B2D", night: "#D8EADF" },
    plum: { name: "Plum", day: "#3E2449", night: "#EADCF0" } } },
  font: { label: "Handwriting", opts: {
    shantell: { name: "Shantell", family: '"Shantell Sans"', scale: 1 },
    patrick:  { name: "Patrick Hand", family: '"Patrick Hand"', scale: 1.04, url: "Patrick+Hand" },
    kalam:    { name: "Kalam", family: '"Kalam"', scale: 0.98, url: "Kalam:wght@300;400;700" },
    caveat:   { name: "Caveat", family: '"Caveat"', scale: 1.16, url: "Caveat:wght@400..700" },
    neat:     { name: "Neat", family: '"Nunito"', scale: 0.98, url: "Nunito:wght@400..800" } } },
  size: { label: "Text size", opts: { s: { name: "Small", z: 0.92 }, m: { name: "Medium", z: 1 }, l: { name: "Large", z: 1.1 } } },
};
const LOOK_DEFAULT = { palette: "classic", paper: "cool", night: "navy", pattern: "dots", detail: "soft", ink: "navy", font: "shantell", size: "m" };
const COVER = {
  colour: { label: "Cover", opts: { navy: "#22305E", forest: "#2F4A3A", rose: "#B9727A", mustard: "#C89A3A", charcoal: "#2E2F35", lilac: "#7E6DA8", kraft: "#B08A5B", sky: "#4E6E8E" } },
  texture: { label: "Texture", opts: { cloth: "Cloth", linen: "Linen", leather: "Leather", dots: "Polka", plain: "Plain" } },
  emblem: { label: "Emblem", opts: { moon: "Moon", sun: "sun", daisy: "daisy", sprig: "sprig", sparkles: "sparkles", none: "None" } },
  band: { label: "Elastic band", opts: { lilac: "#A895D2", marigold: "#E3A945", sage: "#8FB08B", rose: "#E7A3B5", cream: "#EFE6D2", none: "" } },
};
const COVER_DEFAULT = { title: "Rituals", sub: "", colour: "navy", texture: "cloth", emblem: "moon", band: "lilac", openOnCover: false };
const look = () => ({ ...LOOK_DEFAULT, ...(S.settings.look || {}) });
const cover = () => ({ ...COVER_DEFAULT, ...(S.settings.cover || {}) });

function applyLook(night) {
  const L = look(), r = document.documentElement.style;
  const pal = (LOOK.palette.opts[L.palette] || LOOK.palette.opts.classic).a;
  const paper = night ? (LOOK.night.opts[L.night] || LOOK.night.opts.navy).c : (LOOK.paper.opts[L.paper] || LOOK.paper.opts.cool).c;
  const inkO = LOOK.ink.opts[L.ink] || LOOK.ink.opts.navy, ink = night ? inkO.night : inkO.day;
  const mix = (a, p, b) => `color-mix(in srgb, ${a} ${p}%, ${b})`;
  const vars = {
    "--paper": paper, "--ink": ink,
    "--ink-soft": mix(ink, 72, paper), "--ink-faint": mix(ink, 46, paper), "--pencil": mix(ink, 55, paper),
    "--rule": mix(ink, night ? 22 : 17, paper),
    "--edge1": mix(paper, night ? 88 : 93, night ? "#fff" : ink), "--edge2": mix(paper, night ? 80 : 84, night ? "#fff" : ink),
    "--desk": night ? mix(paper, 62, "#000") : mix(paper, 84, ink),
    "--marigold": night ? mix(pal[0], 80, "#000") : pal[0], "--lilac": night ? mix(pal[1], 78, "#000") : pal[1], "--sage": night ? mix(pal[2], 78, "#000") : pal[2],
    "--hi": mix(pal[0], night ? 30 : 32, "transparent"), "--note": night ? mix(pal[0], 66, "#000") : mix(pal[0], 42, "#FFF9E8"),
    "--thread": mix(pal[1], 80, ink), "--tape-text": night ? mix(paper, 90, "#000") : ink,
    "--cover": COVER.colour.opts[cover().colour] || COVER.colour.opts.navy,
  };
  vars["--cover-hi"] = mix(vars["--cover"], 78, "#fff");
  const det = LOOK.detail.opts[L.detail] || LOOK.detail.opts.soft, n = night ? 1 : 0;
  vars["--dot"] = mix(ink, det.dot[n], paper); vars["--pat-line"] = mix(ink, det.pat[n], paper);
  vars["--divider"] = mix(ink, det.div[n], paper); vars["--squig-o"] = String(det.sq);
  // week-grid boxes are a frame, so they can recede; the tick circle is a control, so it keeps 3:1 contrast at every level
  vars["--mark-line"] = mix(ink, L.detail === "classic" ? 46 : L.detail === "faint" ? 30 : 38, paper);
  vars["--tick-ring"] = L.detail === "classic" ? mix(ink, 72, paper) : mix(ink, night ? 42 : 60, paper);
  const pat = {
    dots: [`radial-gradient(circle, var(--dot) 1.05px, transparent 1.45px)`, `19px 19px`, `9px 9px`],
    lines: [`linear-gradient(transparent 27px, var(--pat-line) 27px, var(--pat-line) 28px)`, `100% 28px`, `0 6px`],
    grid: [`linear-gradient(var(--pat-line) 1px, transparent 1px), linear-gradient(90deg, var(--pat-line) 1px, transparent 1px)`, `19px 19px, 19px 19px`, `0 0, 0 0`],
    blank: [`linear-gradient(transparent, transparent)`, `100% 100%`, `0 0`],
  }[L.pattern] || [];
  vars["--pat-img"] = pat[0]; vars["--pat-size"] = pat[1]; vars["--pat-pos"] = pat[2];
  const f = LOOK.font.opts[L.font] || LOOK.font.opts.shantell;
  vars["--font"] = `${f.family}, "Shantell Sans", "Segoe Print", "Bradley Hand", cursive, sans-serif`;
  vars["--zoom"] = String(((LOOK.size.opts[L.size] || LOOK.size.opts.m).z * f.scale).toFixed(3));
  for (const [k, v] of Object.entries(vars)) r.setProperty(k, v);
  if (f.url && !document.getElementById("font-" + L.font)) {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.id = "font-" + L.font;
    l.href = `https://fonts.googleapis.com/css2?family=${f.url}&display=swap`; document.head.appendChild(l);
  }
  const meta = document.querySelectorAll('meta[name="theme-color"]'); meta.forEach(m => m.setAttribute("content", paper));
}

/* ---------- settings UI ---------- */
function swatchRow(group, key, cur, kind) {
  const def = (group === "cover" ? COVER : LOOK)[key];
  return `<div class="field"><span>${def.label}</span><div class="seg swatches" role="group" aria-label="${def.label}">${Object.entries(def.opts).map(([v, o]) => {
    let face = "", name = typeof o === "string" ? (o.startsWith("#") || o === "" ? v : o) : o.name;
    if (key === "palette") face = `<i class="trio">${o.a.map(c => `<b style="background:${c}"></b>`).join("")}</i>`;
    else if (key === "paper" || key === "night") face = `<i class="chip" style="background:${o.c}"></i>`;
    else if (key === "ink") face = `<i class="chip" style="background:${o.day}"></i>`;
    else if (key === "colour" || key === "band") face = o ? `<i class="chip" style="background:${o}"></i>` : `<i class="chip none"></i>`;
    else if (key === "font") face = `<i class="fontface" style="font-family:${o.family}, cursive">Aa</i>`;
    else if (key === "emblem") face = v === "none" ? "" : `<i class="emb">${STICKER_BY_ID[v === "moon" ? "moon" : v].svg}</i>`;
    if (key === "colour") name = v; if (key === "band") name = v;
    return `<button data-${group}="${key}" data-v="${v}" aria-pressed="${cur === v}" title="${esc(cap(name))}">${face}<span>${esc(cap(name))}</span></button>`;
  }).join("")}</div></div>`;
}
function lookSection() {
  const L = look();
  return `<div><h2 class="tape morning">Look and feel</h2></div>
    <div class="lookprev" aria-hidden="true"><div class="lookprev-page">
      <span class="tape morning lp-tape">Morning</span>
      <div class="lp-row"><span class="lp-t">6:45</span><svg viewBox="0 0 24 24" class="lp-x"><path d="M5.2 5.6 C8.6 9 13.4 13.9 18.9 18.7"/><path d="M18.6 5.1 C14.8 9.2 10.1 14 5.4 18.9"/></svg><span><span class="cue">After I get up,</span> I do yoga.</span></div>
      <div class="lp-row"><span class="lp-t">7:00</span><span class="lp-dot"></span><span><span class="cue">After yoga,</span> I sit for ten minutes.</span></div>
      <span class="lp-note">One miss changes nothing.</span><span class="tape evening lp-tape3">Evening</span>
    </div></div>
    ${swatchRow("look", "palette", L.palette)}${swatchRow("look", "paper", L.paper)}${swatchRow("look", "pattern", L.pattern)}
    ${swatchRow("look", "ink", L.ink)}${swatchRow("look", "font", L.font)}${swatchRow("look", "size", L.size)}
    <div class="field"><span>Day or night</span><div class="seg" role="group" aria-label="Day or night">
      ${[["auto", "Match device"], ["day", "Day"], ["night", "Night"]].map(([v, l]) => `<button data-a="theme" data-v="${v}" aria-pressed="${S.settings.theme === v}">${l}</button>`).join("")}</div></div>
    ${swatchRow("look", "night", L.night)}
    <p><button class="linkbtn" data-look="reset">Back to the original look</button></p>`;
}
function coverSection() {
  const C = cover();
  return `<div><h2 class="tape evening">Cover</h2></div>
    <div class="coverprev">${coverFace(true)}</div>
    <div class="two"><label class="field"><span>Title</span><input class="line" data-coverf="title" value="${esc(C.title)}" maxlength="28"></label>
    <label class="field"><span>Under the title</span><input class="line" data-coverf="sub" value="${esc(C.sub)}" placeholder="${new Date().getFullYear()}" maxlength="28"></label></div>
    ${swatchRow("cover", "colour", C.colour)}${swatchRow("cover", "texture", C.texture)}${swatchRow("cover", "emblem", C.emblem)}${swatchRow("cover", "band", C.band)}
    <label class="checkrow"><input type="checkbox" data-coverf="openOnCover" ${C.openOnCover ? "checked" : ""}> Show the cover first, even when opened from a link to today</label>`;
}
function coverFace(preview) {
  const C = cover(), band = COVER.band.opts[C.band];
  const emblem = C.emblem === "none" ? "" : `<div class="cover-emboss" aria-hidden="true">${C.emblem === "moon" ? coverMark() : STICKER_BY_ID[C.emblem].svg}</div>`;
  return `<div class="cover-face tex-${C.texture}${preview ? " is-preview" : ""}" style="--cover:${COVER.colour.opts[C.colour]}">
    ${band ? `<div class="cover-band" aria-hidden="true" style="--band:${band}"></div>` : ""}
    ${emblem}<${preview ? "p" : "h1"} class="cover-title">${esc(C.title || "Rituals")}</${preview ? "p" : "h1"}>
    <p class="cover-sub">${esc(C.sub || String(new Date().getFullYear()))}</p>
    ${preview ? "" : `<button class="cover-open" data-flip="1">Open the journal</button><a class="cover-custom" href="#edit">customise</a>`}
  </div>`;
}

/* ---------- the title page inside the cover ---------- */
function renderTitlePage() {
  const t = S.settings.titlepage || {};
  app.innerHTML = `<div class="titlepage">
    <p class="tp-small">This journal belongs to</p>
    <input class="line tp-name brush" data-tp="owner" value="${esc(t.owner || "")}" placeholder="your name" maxlength="40" aria-label="Your name">
    <p class="tp-small">Started</p><p class="tp-date">${esc(parseKey(S.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }))}</p>
    <label class="field"><span>If found, please return to</span><input class="line" data-tp="contact" value="${esc(t.contact || "")}" maxlength="80" placeholder="an email or a number, if you like"></label>
    <label class="field"><span>A line to keep</span><textarea class="line area" rows="2" data-tp="line" maxlength="160">${esc(t.line || "")}</textarea></label>
    <p class="small faint">This page stays on this device, like the rest of the journal.</p>
  </div>`;
}

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-look],[data-cover]"); if (!b) return;
  e.stopPropagation();
  if (b.dataset.look === "reset") { S.settings.look = {}; save(); render(); return; }
  if (b.dataset.look) S.settings.look = { ...look(), [b.dataset.look]: b.dataset.v };
  if (b.dataset.cover) S.settings.cover = { ...cover(), [b.dataset.cover]: b.dataset.v };
  save(); renderKeepScroll();
}, true);
document.addEventListener("input", e => {
  const el = e.target;
  if (el.dataset.coverf && el.type !== "checkbox") { S.settings.cover = { ...cover(), [el.dataset.coverf]: el.value }; save();
    const pv = document.querySelector(".coverprev"); if (pv) pv.innerHTML = coverFace(true); }
  if (el.dataset.tp) { S.settings.titlepage = { ...(S.settings.titlepage || {}), [el.dataset.tp]: el.value }; save(); }
}, true);
document.addEventListener("change", e => {
  const el = e.target;
  if (el.dataset.coverf && el.type === "checkbox") { S.settings.cover = { ...cover(), [el.dataset.coverf]: el.checked }; save(); }
}, true);
function renderKeepScroll() { const y = window.scrollY; render(); window.scrollTo(0, y); }
