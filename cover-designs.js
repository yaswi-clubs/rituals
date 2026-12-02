"use strict";
/* =========================================================
   Cover designs. Six covers drawn from real stationery:
   foil stamping, a paper label, a night sky, a botanical wreath,
   a scrapbook with washi and a label-maker strip, and a minimal one.
   Colour, texture, foil, emblem, elastic band and ribbon are shared
   settings; each design uses the ones that make sense for it.
   Sizes use container units, so the small previews in Settings are
   the same drawing scaled down.
   ========================================================= */
Object.assign(COVER, {
  design: { label: "Design", opts: { foil: "Foil stamped", label: "Paper label", night: "Night sky", botanical: "Botanical", scrapbook: "Scrapbook", minimal: "Minimal" } },
  foil: { label: "Foil", opts: {
    gold:   { name: "Gold",      g: ["#8C6A2B", "#F1D28C", "#B8893A", "#F7E3AE", "#9E7733"], s: "#D9B05C" },
    silver: { name: "Silver",    g: ["#79818C", "#ECEFF3", "#A6AFBA", "#FAFBFC", "#8A939E"], s: "#C9D0D8" },
    rose:   { name: "Rose gold", g: ["#94594F", "#F3C6BA", "#BF8074", "#FADFD7", "#A6695F"], s: "#E2A898" },
    copper: { name: "Copper",    g: ["#7A4526", "#E8A877", "#AE6A3E", "#F3C7A0", "#8E5530"], s: "#D08B57" },
    white:  { name: "White ink", g: ["#E4E6EB", "#FFFFFF", "#D8DCE3", "#FFFFFF", "#E2E5EA"], s: "#F4F5F8" },
    blind:  { name: "Pressed",   g: null, s: null } } },
  ribbon: { label: "Ribbon bookmark", opts: { marigold: "#E3A945", rose: "#D9828F", sage: "#7FA07B", navy: "#2B3A6E", cream: "#EFE6D2", none: "" } },
});
Object.assign(COVER_DEFAULT, { design: "foil", foil: "gold", ribbon: "marigold" });
// which shared settings each design uses
const COVER_USES = {
  foil: ["colour", "texture", "foil", "emblem", "band", "ribbon"],
  label: ["colour", "texture", "band", "ribbon"],
  night: ["colour", "foil", "band", "ribbon"],
  botanical: ["colour", "texture", "foil", "band", "ribbon"],
  scrapbook: ["colour", "texture", "band", "ribbon"],
  minimal: ["colour", "texture", "foil", "emblem", "band", "ribbon"],
};
const COVER_FONTS = {
  serif: ["cv-young", "Young+Serif"], italic: ["cv-corm", "Cormorant+Garamond:ital,wght@1,500;1,600"], sans: ["cv-jost", "Jost:wght@500;600"],
};
const DESIGN_FONT = { foil: "serif", botanical: "serif", night: "italic", scrapbook: "sans", minimal: "sans" };
function coverFont(design) {
  const f = COVER_FONTS[DESIGN_FONT[design]]; if (!f || document.getElementById(f[0])) return;
  const l = document.createElement("link"); l.rel = "stylesheet"; l.id = f[0]; l.href = `https://fonts.googleapis.com/css2?family=${f[1]}&display=swap`; document.head.appendChild(l);
}
let cvSeq = 0;
const SEASON_STICKERS = { winter: ["c-holly", "c-cocoa", "c-star"], spring: ["c-blossom", "c-daffodil", "c-star"], summer: ["c-watermelon", "c-sun", "c-shell"], autumn: ["c-maple", "c-acorn", "c-star"] };

function coverDesignFace(preview, opt = {}) {
  const C = { ...cover(), ...opt }, design = COVER.design.opts[C.design] ? C.design : "foil";
  coverFont(design);
  const uid = "cv" + (++cvSeq), foil = COVER.foil.opts[C.foil] || COVER.foil.opts.gold, blind = !foil.g;
  const colour = COVER.colour.opts[C.colour] || COVER.colour.opts.navy;
  const band = COVER.band.opts[C.band], ribbon = COVER.ribbon.opts[C.ribbon];
  const title = esc(C.title || "Rituals"), sub = esc(C.sub || String(new Date().getFullYear()));
  const grad = blind ? "" : `<defs><linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1">${foil.g.map((c, i) => `<stop offset="${i / (foil.g.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient></defs>`;
  const fs = blind ? "stroke:var(--blind)" : `stroke:url(#${uid})`, ff = blind ? "fill:var(--blind)" : `fill:url(#${uid})`;
  const style = `--cover:${colour};--foil-grad:${blind ? "none" : `linear-gradient(135deg, ${foil.g.join(", ")})`};--foil-solid:${foil.s || "transparent"}`;
  const emblemSvg = C.emblem === "none" ? "" : C.emblem === "moon" ? coverMark() : (STICKER_BY_ID[C.emblem] || {}).svg || "";
  const T = preview ? "p" : "h1";
  let art = "", type = "";
  const r = seeded("cover-" + design);

  if (design === "foil") {
    const corner = cls => `<svg class="cv-corner ${cls}" viewBox="0 0 30 30" aria-hidden="true"><path d="M2 28C2 14 14 2 28 2M8 28c0-11 9-20 20-20" fill="none" style="${fs}" stroke-width="1.3"/><circle cx="17" cy="17" r="2.2" style="${ff}"/></svg>`;
    art = `<div class="cv-frame" aria-hidden="true"><span class="cv-frame-in"></span>${corner("tl")}${corner("tr")}${corner("bl")}${corner("br")}</div>`;
    type = `<div class="cv-type">${emblemSvg ? `<div class="cv-emblem">${emblemSvg}</div>` : ""}<${T} class="cv-title foil-text">${title}</${T}><span class="cv-rule"></span><p class="cv-sub foil-text">${sub}</p></div>`;
  }

  if (design === "label") {
    const t = S.settings.titlepage || {};
    const started = parseKey(S.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    type = `<div class="cv-tag"><${T} class="cv-title">${title}</${T}>
      ${C.sub ? `<p class="cv-line"><span>${esc(C.sub)}</span></p>` : ""}
      <p class="cv-line"><small>Belongs to</small><span>${esc(t.owner || "")}</span></p>
      <p class="cv-line"><small>Started</small><span>${esc(started)}</span></p></div>`;
  }

  if (design === "night") {
    let stars = "";
    for (let i = 0; i < 70; i++) { const x = r() * 300, y = r() * 300, s = r(); stars += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.4 + s * s * 1.5).toFixed(2)}" fill="#fff" opacity="${(0.25 + s * 0.6).toFixed(2)}"/>`; }
    const cons = [[48, 70], [74, 58], [96, 76], [122, 66], [140, 92]], cons2 = [[206, 210], [228, 188], [250, 200], [242, 226], [206, 210]];
    const line = pts => `<polyline points="${pts.map(p => p.join(",")).join(" ")}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".7"/>` + pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#fff"/>`).join("");
    art = `<svg class="cv-art" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${grad}
      <defs><radialGradient id="${uid}g" cx=".72" cy=".2" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <mask id="${uid}m"><rect width="300" height="420" fill="#fff"/><circle cx="232" cy="92" r="30" fill="#000"/></mask></defs>
      <rect width="300" height="420" fill="url(#${uid}g)"/>${stars}${line(cons)}${line(cons2)}
      <circle cx="216" cy="104" r="36" style="${ff}" mask="url(#${uid}m)"/>
      <path d="M40 352c22-6 42 6 64 0s40-6 60 0 42 6 64 0 30-4 32-2M70 368c18-4 36 4 54 0s34-4 50 0" fill="none" style="${fs}" stroke-width="1.6" stroke-linecap="round" opacity=".85"/></svg>`;
    type = `<div class="cv-type"><${T} class="cv-title foil-text">${title}</${T}><p class="cv-sub foil-text">${sub}</p></div>`;
  }

  if (design === "botanical") {
    let leaves = "";
    const R = 92, cx = 150, cy = 190, n = 26;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i + 0.5) * (2 * Math.PI * 0.86) / n + Math.PI * 0.14, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
      const rot = a * 180 / Math.PI + (i % 2 ? 150 : 30), len = 15 + (i % 3) * 3;
      leaves += `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})" d="M0 0C${len * .35} -${len * .32} ${len * .75} -${len * .3} ${len} 0C${len * .75} ${len * .3} ${len * .35} ${len * .32} 0 0z" fill="none" style="${fs}" stroke-width="1.1"/>`;
      if (i % 5 === 2) leaves += `<circle cx="${(cx + (R + 9) * Math.cos(a)).toFixed(1)}" cy="${(cy + (R + 9) * Math.sin(a)).toFixed(1)}" r="2.4" style="${ff}"/>`;
    }
    const a0 = -Math.PI / 2 + Math.PI * 0.14, a1 = a0 + 2 * Math.PI * 0.86;
    const arc = `M${(cx + R * Math.cos(a0)).toFixed(1)} ${(cy + R * Math.sin(a0)).toFixed(1)}A${R} ${R} 0 1 1 ${(cx + R * Math.cos(a1)).toFixed(1)} ${(cy + R * Math.sin(a1)).toFixed(1)}`;
    art = `<svg class="cv-art" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${grad}
      <path d="${arc}" fill="none" style="${fs}" stroke-width="1.3"/>${leaves}
      <path d="M150 282c-6 0-10 4-10 8M150 282c6 0 10 4 10 8M150 282v-6" fill="none" style="${fs}" stroke-width="1.3" stroke-linecap="round"/>
      <text x="150" y="196" text-anchor="middle" class="cv-svgtitle" style="${ff}" ${(C.title || "Rituals").length * 15 > 150 ? `textLength="150" lengthAdjust="spacingAndGlyphs"` : ""}>${title}</text>
      <text x="150" y="226" text-anchor="middle" class="cv-svgsub" style="${ff}">${sub}</text></svg>`;
    type = `<${T} class="sr">${title}</${T}>`;
  }

  if (design === "scrapbook") {
    const st = SEASON_STICKERS[typeof seasonNow === "function" ? seasonNow() : "winter"] || SEASON_STICKERS.winter;
    const pick = id => (STICKER_BY_ID[id] || STICKER_BY_ID.sparkles).svg;
    type = `<div class="cv-scrap" aria-hidden="${preview}">
      <span class="cv-washi w1"></span><span class="cv-washi w2"></span><span class="cv-washi w3"></span>
      <span class="cv-stk s1">${pick(st[0])}</span><span class="cv-stk s2">${pick(st[1])}</span><span class="cv-stk s3">${pick(st[2])}</span>
      <div class="cv-dymo"><${T} class="cv-title">${title}</${T}></div>
      <p class="cv-tape-sub">${sub}</p></div>`;
  }

  if (design === "minimal") {
    type = `<div class="cv-min"><div class="cv-min-head">${emblemSvg ? `<div class="cv-emblem">${emblemSvg}</div>` : ""}<p class="cv-sub foil-text">${sub}</p></div>
      <div class="cv-min-foot"><span class="cv-rule"></span><${T} class="cv-title foil-text">${title}</${T}></div></div>`;
  }

  return `<div class="cover-face cv cv-${design} tex-${C.texture} ${blind ? "is-blind" : ""}${preview ? " is-preview" : ""}" style="${style}">
    ${grad && design !== "night" && design !== "botanical" ? `<svg class="cv-defs" width="0" height="0" aria-hidden="true">${grad}</svg>` : ""}
    <span class="cv-hinge" aria-hidden="true"></span>
    ${art}${type}
    ${band ? `<div class="cover-band" aria-hidden="true" style="--band:${band}"></div>` : ""}
    ${ribbon && !preview ? `<span class="cv-ribbon" aria-hidden="true" style="--ribbon:${ribbon}"></span>` : ""}
    ${preview ? "" : `<button class="cover-open" data-flip="1" aria-label="Open the journal"></button><span class="cv-hint" aria-hidden="true">Open the journal</span><a class="cover-custom" href="#edit/cover">Change the cover</a>`}
  </div>`;
}

/* ---------- Settings: pick a design by its picture ---------- */
function coverDesignPicker() {
  const C = cover();
  return `<div class="cv-picker" role="group" aria-label="Cover design">${Object.entries(COVER.design.opts).map(([k, name]) =>
    `<button class="cv-pick" data-cover="design" data-v="${k}" aria-pressed="${C.design === k}"><span class="cv-thumb">${coverDesignFace(true, { design: k })}</span><span>${esc(name)}</span></button>`).join("")}</div>`;
}
function coverFoilRow(cur) {
  return `<div class="field"><span>Foil</span><div class="seg swatches" role="group" aria-label="Foil">${Object.entries(COVER.foil.opts).map(([v, o]) =>
    `<button data-cover="foil" data-v="${v}" aria-pressed="${cur === v}" title="${esc(o.name)}"><i class="chip" style="background:${o.g ? `linear-gradient(135deg, ${o.g.join(", ")})` : "color-mix(in srgb, var(--cover, #22305E) 70%, #000)"}"></i><span>${esc(o.name)}</span></button>`).join("")}</div></div>`;
}
