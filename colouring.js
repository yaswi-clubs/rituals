"use strict";
/* =========================================================
   Colouring pages: original line art, generated in code.
   Each design is a list of regions (tap to fill) and decor lines.
   Fills are stored per page: data[k] = {regionIndex: colour}.
   ========================================================= */

const FILL_COLOURS = ["#EDB24A", "#F2B880", "#F2A7A0", "#E46B6B", "#BBA8DE", "#CFC3EE", "#A9C8E8", "#7FB7B0", "#A3BFA0", "#6F8D6C", "#E8D8B8", "#A9785A", "#22305E", "#FFFFFF"];
const P = (a, r, cx = 500, cy = 500) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
const f1 = n => Math.round(n * 10) / 10;
const pt = p => f1(p[0]) + "," + f1(p[1]);
const circle = (cx, cy, r) => `M${f1(cx - r)},${f1(cy)}a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0Z`;
const ellipse = (cx, cy, rx, ry, rot) => {
  const pts = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, x = rx * Math.cos(a), y = ry * Math.sin(a), c = Math.cos(rot), s = Math.sin(rot); pts.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return "M" + pts.map(pt).join("L") + "Z";
};
const star = (cx, cy, R, r) => { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; pts.push(P(a, i % 2 ? r : R, cx, cy)); } return "M" + pts.map(pt).join("L") + "Z"; };
const poly = pts => "M" + pts.map(pt).join("L") + "Z";

const DESIGNS = {
  mandala() {
    const R = [], cx = 500, cy = 500;
    R.push(circle(cx, cy, 64));
    const rings = [[64, 150, 8, "petal", 0], [150, 228, 16, "dot", 0.5], [228, 330, 12, "petal", 0], [330, 400, 24, "drop", 0.5], [400, 478, 16, "petal", 0.5]];
    for (const [r0, r1, n, shape, off] of rings) {
      const da = Math.PI * 2 / n;
      for (let i = 0; i < n; i++) {
        const a0 = (i + off) * da, a1 = a0 + da, am = a0 + da / 2;
        R.push(`M${pt(P(a0, r1))}A${r1},${r1} 0 0,1 ${pt(P(a1, r1))}L${pt(P(a1, r0))}A${r0},${r0} 0 0,0 ${pt(P(a0, r0))}Z`);
      }
      for (let i = 0; i < n; i++) {
        const am = (i + off + 0.5) * da, pad = (r1 - r0) * 0.12, rm = (r0 + r1) / 2, w = shape === "drop" ? 0.62 : 0.5;
        if (shape === "dot") { const rr = Math.min((r1 - r0) * 0.3, rm * da * 0.3); R.push(circle(...P(am, rm), rr)); continue; }
        // a symmetric leaf-shaped petal: widest a third of the way out, pointed tip
        const a = r0 + pad, z = r1 - pad, L = z - a, sw = da * (shape === "drop" ? 0.36 : 0.3) * (rm / ((r0 + r1) / 2));
        const base = P(am, a), tip = P(am, z);
        const l1 = P(am - sw * (a + L * 0.15 > 0 ? (rm / (a + L * 0.15)) : 1), a + L * 0.15), l2 = P(am - sw * 0.9 * (rm / (a + L * 0.7)), a + L * 0.7);
        const r1p = P(am + sw * 0.9 * (rm / (a + L * 0.7)), a + L * 0.7), r2p = P(am + sw * (rm / (a + L * 0.15)), a + L * 0.15);
        R.push(`M${pt(base)}C${pt(l1)} ${pt(l2)} ${pt(tip)}C${pt(r1p)} ${pt(r2p)} ${pt(base)}Z`);
      }
    }
    for (let i = 0; i < 8; i++) R.push(circle(...P(i * Math.PI / 4 + Math.PI / 8, 32), 9));
    return { w: 1000, h: 1000, regions: R, decor: [circle(cx, cy, 486)] };
  },
  tiles() {
    const R = [], s = 125, hh = s * Math.sqrt(3) / 2, w = 1000, h = 1300;
    for (let row = 0; row * hh < h; row++) {
      const y0 = row * hh, y1 = y0 + hh, off = row % 2 ? -s / 2 : 0;
      for (let i = -1; i * s / 2 + off < w + s; i++) {
        const x = i * s / 2 + off;
        R.push(i % 2 === 0 ? poly([[x, y1], [x + s / 2, y0], [x + s, y1]]) : poly([[x, y0], [x + s, y0], [x + s / 2, y1]]));
      }
    }
    return { w, h, regions: R, decor: [], clip: true };
  },
  patchwork() {
    const R = [], cw = 200, ch = 216, w = 1000, h = 1296;
    for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) {
      const x = c * cw, y = r * ch, k = (r * 5 + c) % 4, mx = x + cw / 2, my = y + ch / 2;
      if (k === 3) { R.push(poly([[x, y], [x + cw, y], [x, y + ch]])); R.push(poly([[x + cw, y], [x + cw, y + ch], [x, y + ch]])); }
      else R.push(poly([[x, y], [x + cw, y], [x + cw, y + ch], [x, y + ch]]));
      if (k === 0) { R.push(circle(mx, my, 62)); R.push(circle(mx, my, 28)); }
      if (k === 1) { R.push(poly([[mx, y + 22], [x + cw - 22, my], [mx, y + ch - 22], [x + 22, my]])); R.push(poly([[mx, y + 64], [x + cw - 64, my], [mx, y + ch - 64], [x + 64, my]])); }
      if (k === 2) for (const [qx, qy, sx, sy] of [[x, y, 1, 1], [x + cw, y, -1, 1], [x, y + ch, 1, -1], [x + cw, y + ch, -1, -1]])
        R.push(`M${pt([qx, qy])}L${pt([qx + sx * 70, qy])}A70,70 0 0,${sx * sy > 0 ? 1 : 0} ${pt([qx, qy + sy * 70])}Z`);
      if (k === 3) R.push(circle(mx, my, 34));
    }
    return { w, h, regions: R, decor: [] };
  },
  waves() {
    const R = [], Rr = 118, w = 1000, h = 1300;
    for (let row = 0; row * Rr / 2 < h + Rr; row++) {
      const y = row * Rr / 2, off = row % 2 ? Rr : 0;
      for (let x = -Rr + off; x < w + Rr; x += Rr * 2) for (const k of [1, 0.66, 0.33]) R.push(circle(x, y, Rr * k));
    }
    return { w, h, regions: R, decor: [], clip: true };
  },
  garden() {
    const R = [], D = [], w = 1000, h = 1300, rnd = seeded("garden");
    R.push(poly([[0, 0], [w, 0], [w, h], [0, h]]));
    R.push(circle(800, 190, 92)); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; D.push(`M${pt(P(a, 112, 800, 190))}L${pt(P(a, 150, 800, 190))}`); }
    for (const [cx, cy, s] of [[230, 170, 1], [560, 300, 0.75]]) R.push(`M${cx - 110 * s},${cy + 30 * s}c0-40 40-58 70-44c10-46 80-58 104-14c40-14 82 14 72 58Z`);
    R.push(`M0,760C160,660 330,640 520,720S860,700 1000,640V1300H0Z`);
    const flowers = [[150, 800, 520], [330, 690, 470], [520, 820, 560], [700, 700, 500], [870, 790, 540]];
    for (const [fx, fy, top] of flowers) {
      R.push(poly([[fx - 6, fy], [fx + 6, fy], [fx + 6, 1080], [fx - 6, 1080]]));
      R.push(`M${fx + 4},${fy + 140}C${fx + 70},${fy + 90} ${fx + 120},${fy + 120} ${fx + 120},${fy + 120}C${fx + 90},${fy + 180} ${fx + 30},${fy + 180} ${fx + 4},${fy + 140}Z`);
      R.push(`M${fx - 4},${fy + 210}C${fx - 70},${fy + 160} ${fx - 120},${fy + 190} ${fx - 120},${fy + 190}C${fx - 90},${fy + 250} ${fx - 30},${fy + 250} ${fx - 4},${fy + 210}Z`);
      const n = 6 + Math.floor(rnd() * 3), pr = 46 + rnd() * 14;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; R.push(ellipse(...P(a, pr * 0.9, fx, fy), pr * 0.7, pr * 0.36, a)); }
      R.push(circle(fx, fy, pr * 0.42));
    }
    R.push(`M0,1010C200,960 420,1000 620,980S900,940 1000,970V1300H0Z`);
    for (let i = 0; i < 26; i++) { const x = 20 + i * 38 + rnd() * 10, y = 1040 + rnd() * 200; D.push(`M${f1(x)},${f1(y)}q6,-26 2,-44M${f1(x + 8)},${f1(y)}q10,-20 18,-30`); }
    return { w, h, regions: R, decor: D };
  },
  night() {
    const R = [], D = [], w = 1000, h = 1300, rnd = seeded("night");
    R.push(poly([[0, 0], [w, 0], [w, h], [0, h]]));
    R.push(`M${pt([700, 130])}A150,150 0 1,0 ${pt([760, 420])}A120,120 0 1,1 ${pt([700, 130])}Z`);
    for (let i = 0; i < 16; i++) { const x = 60 + rnd() * 880, y = 60 + rnd() * 560; if (Math.hypot(x - 690, y - 280) < 190) continue; const s = 16 + rnd() * 22; R.push(star(x, y, s, s * 0.45)); }
    for (const [cx, cy, s] of [[200, 420, 1.1], [520, 560, 0.8]]) R.push(`M${cx - 110 * s},${cy + 30 * s}c0-40 40-58 70-44c10-46 80-58 104-14c40-14 82 14 72 58Z`);
    R.push(poly([[-40, 900], [260, 600], [520, 900]]));
    R.push(poly([[300, 900], [620, 540], [960, 900]]));
    R.push(poly([[620, 900], [860, 680], [1100, 900]]));
    R.push(poly([[0, 900], [w, 900], [w, 1300], [0, 1300]]));
    for (let i = 0; i < 9; i++) { const y = 960 + i * 36, x = 80 + rnd() * 600; D.push(`M${f1(x)},${y}q30,-12 60,0t60,0t60,0`); }
    return { w, h, regions: R, decor: D };
  },
};
const designCache = {};
const design = name => designCache[name] || (designCache[name] = DESIGNS[name]());

BLOCKS.colour = (p, b) => {
  const d = design(b.design), fills = D(p, b.k, {}), cur = ui.cIdx ?? 0;
  const pal = `<div class="cpal" role="group" aria-label="Fill colour">${FILL_COLOURS.map((c, i) =>
      `<button data-a="j-cpick" data-n="${i}" aria-pressed="${cur === i}" aria-label="Colour ${i + 1}" style="--sw:${c}"></button>`).join("")}
      <button data-a="j-cpick" data-n="-1" aria-pressed="${cur === -1}" aria-label="Eraser" class="cpal-erase">&times;</button></div>`;
  const regions = d.regions.map((path, i) => `<path d="${path}" fill="${fills[i] || "transparent"}" data-a="j-cfill" data-p="${p.id}" data-b="${b.k}" data-i="${i}"/>`).join("");
  const clip = d.clip ? `<clipPath id="cp-${p.id}"><rect width="${d.w}" height="${d.h}" rx="8"/></clipPath>` : "";
  return pal + `<svg class="cpage" viewBox="0 0 ${d.w} ${d.h}" role="img" aria-label="Colouring page">${clip}
    <g ${d.clip ? `clip-path="url(#cp-${p.id})"` : ""}>${regions}<g class="cdecor">${d.decor.map(x => `<path d="${x}"/>`).join("")}</g></g>
    <rect class="cframe" x="1" y="1" width="${d.w - 2}" height="${d.h - 2}" rx="8"/></svg>
    <p class="small faint">Tap a shape to fill it. Pick &times; to clear one. The Draw tab adds pens on top.</p>`;
};
BLOCKS.doodle = () => `<div class="doodle-space"><p class="small faint">A blank page for drawing. Tap Draw in the tab bar to pick up a pen.</p></div>`;

const COLOURING_TEMPLATES = [
  T("doodle", "Colouring", "Doodle page", "A blank dot-grid page for drawing.", "pencil", "", [{ k: "d", type: "doodle" }]),
  T("c-mandala", "Colouring", "Mandala", "Rings of petals to fill, slowly.", "c-flower", "", [{ k: "f", type: "colour", design: "mandala" }]),
  T("c-garden", "Colouring", "Garden", "Flowers, hills and a sun.", "c-tulip", "", [{ k: "f", type: "colour", design: "garden" }]),
  T("c-night", "Colouring", "Night sky", "A moon, stars and mountains.", "c-moon", "", [{ k: "f", type: "colour", design: "night" }]),
  T("c-waves", "Colouring", "Waves", "A fish-scale wave pattern.", "waves", "", [{ k: "f", type: "colour", design: "waves" }]),
  T("c-tiles", "Colouring", "Tiles", "Triangles to colour in any pattern.", "c-star", "", [{ k: "f", type: "colour", design: "tiles" }]),
  T("c-patchwork", "Colouring", "Patchwork", "A quilt of squares, circles and diamonds.", "c-washi-check", "", [{ k: "f", type: "colour", design: "patchwork" }]),
];
TEMPLATES.push(...COLOURING_TEMPLATES);
for (const t of COLOURING_TEMPLATES) TPL[t.id] = t;
COLLECTIONS.push("Colouring");
