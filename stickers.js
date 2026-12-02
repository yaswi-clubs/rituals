"use strict";
/* =========================================================
   Stickers: two original sets plus a placement engine.
   Positions are stored per page key: x as % of the page width,
   y in px from the top of the page, w in px, r in degrees.
   ========================================================= */

const INK = "currentColor";
const N = "#22305E";            // navy outline for the colour set
const ink = body => `<svg viewBox="0 0 100 100" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const col = body => `<svg viewBox="0 0 100 100" stroke="${N}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

const STICKER_SETS = {
  ink: { name: "Ink", items: [
    ["sun", "Sun", ink(`<circle cx="50" cy="50" r="16"/><path d="M50 14v12M50 74v12M14 50h12M74 50h12M24.5 24.5l8.5 8.5M67 67l8.5 8.5M24.5 75.5l8.5-8.5M67 33l8.5-8.5"/>`)],
    ["moon", "Moon and stars", ink(`<path d="M60 18c-17 3-28 21-21 38 6 14 22 21 36 16-8 9-22 12-34 7C24 72 17 53 25 37c7-14 21-21 35-19z"/><path d="M72 28v10M67 33h10M80 50v6M77 53h6"/>`)],
    ["cloud", "Cloud", ink(`<path d="M28 70c-10 0-16-7-15-15 1-8 8-13 16-12 2-11 12-18 23-16 9 2 15 9 16 17 9-1 17 5 17 13s-6 13-14 13H28z"/>`)],
    ["rain", "Rain", ink(`<path d="M28 56c-9 0-15-6-14-13 1-7 7-12 15-11 2-10 11-16 21-14 8 2 13 8 14 15 8-1 15 4 15 12 0 6-6 11-12 11H28z"/><path d="M34 68l-4 10M50 68l-4 10M66 68l-4 10"/>`)],
    ["sparkles", "Sparkles", ink(`<path d="M38 18c2 13 7 18 20 20-13 2-18 7-20 20-2-13-7-18-20-20 13-2 18-7 20-20z"/><path d="M70 50c1.5 8 4.5 11 12 12-7.5 1.5-10.5 4.5-12 12-1.5-7.5-4.5-10.5-12-12 7.5-1 10.5-4 12-12z"/><path d="M36 66c1 5 3 7 8 8-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-8z"/>`)],
    ["heart", "Heart", ink(`<path d="M50 80C30 66 16 54 17 38c1-11 10-18 20-17 6 1 10 4 13 10 3-6 7-9 13-10 10-1 19 6 20 17 1 16-13 28-33 42z"/>`)],
    ["sprig", "Sprig", ink(`<path d="M25 85C38 62 52 38 78 15"/><path d="M42 61c-11 0-18-6-20-15 10-1 18 5 20 15z"/><path d="M53 45c1-11 8-18 17-19 0 10-6 17-17 19z"/><path d="M50 50c10-3 19 0 24 8-9 4-18 2-24-8z"/><path d="M36 72c-10 2-18-2-22-10 9-3 18 0 22 10z"/>`)],
    ["daisy", "Daisy", ink(`<circle cx="50" cy="44" r="8"/><path d="M50 36c-5-10-4-18 0-22 4 4 5 12 0 22zM50 52c-5 10-4 18 0 22 4-4 5-12 0-22zM42 44c-10-5-18-4-22 0 4 4 12 5 22 0zM58 44c10-5 18-4 22 0-4 4-12 5-22 0zM44 38c-9-6-12-13-10-18 5-1 11 4 10 18zM56 50c9 6 12 13 10 18-5 1-11-4-10-18zM56 38c9-6 13-13 11-18-5-1-12 4-11 18zM44 50c-9 6-13 13-11 18 5 1 12-4 11-18z"/><path d="M50 74v14"/>`)],
    ["tulip", "Tulip", ink(`<path d="M34 26c4 6 9 9 16 10 7-1 12-4 16-10 3 14 0 26-16 30-16-4-19-16-16-30z"/><path d="M42 30l8-12 8 12"/><path d="M50 56v30M50 76c-8-10-17-12-24-8 6 9 15 11 24 8zM50 70c7-9 15-11 21-7-5 8-13 10-21 7z"/>`)],
    ["coffee", "Coffee", ink(`<path d="M24 44h44v18c0 12-10 20-22 20s-22-8-22-20V44z"/><path d="M68 50h6c6 0 9 4 9 8s-4 8-10 8h-6"/><path d="M38 36c-4-5 4-8 0-14M50 36c-4-5 4-8 0-14"/><path d="M20 88h52"/>`)],
    ["tea", "Teacup", ink(`<path d="M22 46h50c0 18-11 30-25 30S22 64 22 46z"/><path d="M72 52c8-1 12 3 11 8-1 6-7 8-14 6"/><path d="M18 84h58"/><path d="M47 46V30M47 30h-6v8h12v-8h-6"/>`)],
    ["book", "Open book", ink(`<path d="M50 30c-10-7-22-9-34-7v50c12-2 24 0 34 7 10-7 22-9 34-7V23c-12-2-24 0-34 7z"/><path d="M50 30v50M24 36c7-1 13 0 19 3M24 46c7-1 13 0 19 3M57 39c6-3 12-4 19-3M57 49c6-3 12-4 19-3"/>`)],
    ["pencil", "Pencil", ink(`<path d="M22 78l6-20 40-40 14 14-40 40-20 6z"/><path d="M28 58l14 14M62 24l14 14M22 78l7-2-5-5z"/>`)],
    ["envelope", "Envelope", ink(`<rect x="16" y="28" width="68" height="46" rx="3"/><path d="M16 30l34 26 34-26"/><path d="M45 56l5 4 5-4"/>`)],
    ["plant", "Potted plant", ink(`<path d="M30 60h40l-5 26H35z"/><path d="M27 60h46"/><path d="M50 60V36M50 44c-14-2-20-12-18-22 12 1 18 10 18 22zM50 38c2-12 10-18 20-18 1 10-7 17-20 18z"/>`)],
    ["mountain", "Mountains", ink(`<path d="M10 78l26-40 14 20 10-14 30 34z"/><path d="M30 47l6 6 5-6M70 74"/><circle cx="72" cy="26" r="7"/>`)],
    ["waves", "Waves", ink(`<path d="M12 40c8-8 16-8 24 0s16 8 24 0 16-8 24 0"/><path d="M12 56c8-8 16-8 24 0s16 8 24 0 16-8 24 0"/><path d="M12 72c8-8 16-8 24 0s16 8 24 0 16-8 24 0"/>`)],
    ["arrow", "Swirl arrow", ink(`<path d="M14 70c10-24 30-36 44-28 10 6 6 20-4 18-10-2-8-18 6-24 10-4 20-1 26 4"/><path d="M78 30l8 10-12 4"/>`)],
    ["banner", "Banner", ink(`<path d="M22 36h56v24H22z"/><path d="M22 42H8l8 9-8 9h14M78 42h14l-8 9 8 9H78"/><path d="M22 60l6 6V60M78 60l-6 6V60"/>`)],
    ["laurel", "Laurel", ink(`<path d="M34 84C18 68 16 42 30 20M66 84c16-16 18-42 4-64"/><path d="M28 70c-8 0-13-4-14-10 7-1 12 3 14 10zM24 54c-7-2-10-7-10-13 7 1 10 6 10 13zM26 38c-5-4-6-10-4-15 5 3 7 9 4 15zM72 70c8 0 13-4 14-10-7-1-12 3-14 10zM76 54c7-2 10-7 10-13-7 1-10 6-10 13zM74 38c5-4 6-10 4-15-5 3-7 9-4 15z"/>`)],
    ["candle", "Candle", ink(`<rect x="38" y="44" width="24" height="40" rx="2"/><path d="M50 44v-6"/><path d="M50 36c-6-6-4-14 0-20 4 6 6 14 0 20z"/><path d="M30 86h40"/>`)],
    ["cat", "Cat", ink(`<path d="M30 84c-4-14-2-30 8-40l-4-20 12 12c4-1 8-1 12 0l12-12-4 20c10 10 12 26 8 40z"/><path d="M42 50h.5M58 50h.5M47 58l3 2 3-2"/><path d="M74 80c10 0 14-6 12-14"/>`)],
    ["house", "House", ink(`<path d="M20 48L50 22l30 26"/><path d="M28 42v40h44V42"/><path d="M44 82V62h12v20"/><path d="M62 28v-8h8v15"/>`)],
    ["key", "Bullet key", ink(`<circle cx="22" cy="24" r="4" fill="currentColor"/><path d="M34 24h44"/><path d="M18 42l8 8M26 42l-8 8M34 46h44"/><path d="M18 64l8 6-8 6M34 70h44"/>`)],
  ]},
  colour: { name: "Colour", items: [
    ["c-sun", "Sun", col(`<g stroke-width="4" fill="none"><path d="M50 10v12M50 78v12M10 50h12M78 50h12M22 22l8 8M70 70l8 8M22 78l8-8M70 30l8-8"/></g><circle cx="50" cy="50" r="20" fill="#EDB24A"/><path d="M42 52c4 5 12 5 16 0" fill="none"/><circle cx="43" cy="45" r="1.6" fill="${N}"/><circle cx="57" cy="45" r="1.6" fill="${N}"/>`)],
    ["c-rainbow", "Rainbow", col(`<path d="M12 72a38 38 0 0 1 76 0h-12a26 26 0 0 0-52 0z" fill="#F2A7A0"/><path d="M24 72a26 26 0 0 1 52 0h-10a16 16 0 0 0-32 0z" fill="#EDB24A"/><path d="M34 72a16 16 0 0 1 32 0z" fill="#A3BFA0"/><path d="M8 80c0-8 8-12 14-8 4-6 14-4 14 4 0 4-3 6-6 6H12c-2 0-4-1-4-2zM64 80c0-8 8-12 14-8 4-6 14-4 14 4 0 4-3 6-6 6H68c-2 0-4-1-4-2z" fill="#fff"/>`)],
    ["c-cloud", "Cloud", col(`<path d="M28 72c-10 0-16-7-15-15 1-8 8-13 16-12 2-11 12-18 23-16 9 2 15 9 16 17 9-1 17 5 17 13s-6 13-14 13H28z" fill="#fff"/><circle cx="42" cy="56" r="1.8" fill="${N}"/><circle cx="58" cy="56" r="1.8" fill="${N}"/><path d="M46 62c2 2 6 2 8 0" fill="none"/>`)],
    ["c-rain", "Rain cloud", col(`<path d="M28 58c-9 0-15-6-14-13 1-7 7-12 15-11 2-10 11-16 21-14 8 2 13 8 14 15 8-1 15 4 15 12 0 6-6 11-12 11H28z" fill="#DCE3EB"/><path d="M34 70c-3 6-3 9 0 10 3-1 3-4 0-10zM52 70c-3 6-3 9 0 10 3-1 3-4 0-10zM68 70c-3 6-3 9 0 10 3-1 3-4 0-10z" fill="#A9C8E8"/>`)],
    ["c-flower", "Flower", col(`<g fill="#BBA8DE"><circle cx="50" cy="28" r="13"/><circle cx="71" cy="43" r="13"/><circle cx="63" cy="67" r="13"/><circle cx="37" cy="67" r="13"/><circle cx="29" cy="43" r="13"/></g><circle cx="50" cy="50" r="11" fill="#EDB24A"/>`)],
    ["c-tulip", "Tulip", col(`<path d="M50 58v32" fill="none"/><path d="M50 80c-10-12-20-12-26-6 6 10 18 12 26 6z" fill="#A3BFA0"/><path d="M30 20c4 8 10 10 20 12 10-2 16-4 20-12 4 20 0 34-20 38-20-4-24-18-20-38z" fill="#F2A7A0"/><path d="M40 24l10-12 10 12" fill="#F2A7A0"/>`)],
    ["c-strawberry", "Strawberry", col(`<path d="M50 88C30 76 20 60 22 44c2-10 14-14 28-12 14-2 26 2 28 12 2 16-8 32-28 44z" fill="#E46B6B"/><path d="M30 32c6-2 12 2 20-6 8 8 14 4 20 6-4 6-12 6-20 2-8 4-16 4-20-2z" fill="#A3BFA0"/><g fill="#FFF6E0" stroke="none"><circle cx="40" cy="50" r="2"/><circle cx="58" cy="48" r="2"/><circle cx="50" cy="62" r="2"/><circle cx="38" cy="66" r="2"/><circle cx="62" cy="64" r="2"/><circle cx="50" cy="76" r="2"/></g>`)],
    ["c-lemon", "Lemon", col(`<path d="M18 52c0-18 16-30 32-30s32 12 32 30-16 28-32 28S18 70 18 52z" fill="#F6D65B"/><path d="M14 52l6-4M86 52l-6-4" fill="none"/><path d="M52 22c6-8 14-8 18-6-4 6-10 8-18 6z" fill="#A3BFA0"/>`)],
    ["c-cherries", "Cherries", col(`<path d="M36 64c4-20 10-34 26-46M64 66c-2-20-2-34-2-48" fill="none"/><path d="M62 18c8-6 18-4 22 2-8 4-16 4-22-2z" fill="#A3BFA0"/><circle cx="34" cy="70" r="14" fill="#E46B6B"/><circle cx="64" cy="72" r="14" fill="#E46B6B"/><path d="M28 64c2-3 5-4 8-4M58 66c2-3 5-4 8-4" stroke="#fff" fill="none"/>`)],
    ["c-tea", "Tea", col(`<path d="M20 44h52c0 20-12 32-26 32S20 64 20 44z" fill="#A3BFA0"/><path d="M72 50c9-1 13 4 12 9-1 6-8 8-15 6" fill="none"/><path d="M14 82h64" fill="none"/><path d="M38 36c-4-5 4-8 0-14M52 36c-4-5 4-8 0-14" fill="none"/>`)],
    ["c-coffee", "Coffee", col(`<path d="M26 34h44l-5 48H31z" fill="#FFF6E0"/><path d="M24 26h48v8H24z" fill="#A9785A"/><path d="M29 48h38l-2 18H31z" fill="#EDB24A"/>`)],
    ["c-cake", "Cake", col(`<path d="M18 60l60-22v40H18z" fill="#FFF6E0"/><path d="M18 60l60-22v10L18 70z" fill="#F2A7A0"/><path d="M18 60l60-22" fill="none"/><circle cx="60" cy="36" r="7" fill="#E46B6B"/><path d="M60 29c2-4 5-6 8-6" fill="none"/>`)],
    ["c-plant", "Plant", col(`<path d="M30 62h40l-6 26H36z" fill="#E7A47E"/><path d="M50 62V36" fill="none"/><path d="M50 46c-16-2-22-14-20-26 14 1 20 12 20 26z" fill="#A3BFA0"/><path d="M50 40c2-14 12-20 24-20 1 12-8 20-24 20z" fill="#8FB08B"/><path d="M26 60h48v6H26z" fill="#E7A47E"/>`)],
    ["c-cat", "Cat", col(`<path d="M28 86c-4-16-2-32 8-42l-4-22 14 12c3-1 5-1 8-1s5 0 8 1l14-12-4 22c10 10 12 26 8 42z" fill="#B8BFCB"/><circle cx="42" cy="52" r="2.4" fill="${N}"/><circle cx="58" cy="52" r="2.4" fill="${N}"/><path d="M47 60l3 2 3-2M34 58l-10-2M34 62l-10 2M66 58l10-2M66 62l10 2" fill="none"/><path d="M38 66c-2 2-2 4 0 6M62 66c2 2 2 4 0 6" fill="none" stroke="#F2A7A0"/>`)],
    ["c-heart", "Heart", col(`<path d="M50 84C28 70 14 56 15 38c1-12 11-20 22-19 6 1 10 4 13 10 3-6 7-9 13-10 11-1 21 7 22 19 1 18-13 32-35 46z" fill="#F2A7A0"/><path d="M28 36c2-6 6-8 10-8" stroke="#fff" fill="none"/>`)],
    ["c-star", "Star", col(`<path d="M50 12l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="#EDB24A"/>`)],
    ["c-moon", "Moon", col(`<path d="M62 14c-20 4-32 24-25 44 6 17 25 26 42 20-10 12-28 16-43 9C16 78 8 54 18 34c9-18 28-26 44-20z" fill="#BBA8DE"/><circle cx="74" cy="26" r="3" fill="#EDB24A"/><circle cx="84" cy="44" r="2" fill="#EDB24A"/>`)],
    ["c-house", "Home", col(`<path d="M26 46h48v38H26z" fill="#FFF6E0"/><path d="M18 50l32-28 32 28" fill="#E46B6B"/><path d="M44 84V64h12v20z" fill="#A9785A"/><path d="M32 54h10v8H32zM58 54h10v8H58z" fill="#A9C8E8"/>`)],
    ["c-books", "Books", col(`<path d="M16 70h60v12H16z" fill="#A3BFA0"/><path d="M22 58h56v12H22z" fill="#BBA8DE"/><path d="M14 46h58v12H14z" fill="#EDB24A"/><path d="M24 34h50v12H24z" fill="#F2A7A0"/>`)],
    ["c-glow", "Feeling bright", col(`<circle cx="50" cy="50" r="34" fill="#EDB24A"/><path d="M34 52c4 12 28 12 32 0z" fill="#fff"/><path d="M36 40c2-3 6-3 8 0M56 40c2-3 6-3 8 0" fill="none"/>`)],
    ["c-good", "Feeling good", col(`<circle cx="50" cy="50" r="34" fill="#A3BFA0"/><path d="M36 56c6 8 22 8 28 0" fill="none"/><circle cx="40" cy="42" r="2.6" fill="${N}"/><circle cx="60" cy="42" r="2.6" fill="${N}"/>`)],
    ["c-okay", "Feeling okay", col(`<circle cx="50" cy="50" r="34" fill="#A9C8E8"/><path d="M38 60h24" fill="none"/><circle cx="40" cy="42" r="2.6" fill="${N}"/><circle cx="60" cy="42" r="2.6" fill="${N}"/>`)],
    ["c-low", "Feeling low", col(`<circle cx="50" cy="50" r="34" fill="#BBA8DE"/><path d="M38 64c6-6 18-6 24 0" fill="none"/><circle cx="40" cy="44" r="2.6" fill="${N}"/><circle cx="60" cy="44" r="2.6" fill="${N}"/>`)],
    ["c-tired", "Feeling tired", col(`<circle cx="50" cy="50" r="34" fill="#DCE3EB"/><path d="M34 44c3 3 7 3 10 0M56 44c3 3 7 3 10 0" fill="none"/><path d="M42 62c4-2 12-2 16 0" fill="none"/><path d="M70 20h8l-8 8h8M80 10h5l-5 5h5" fill="none" stroke-width="2.6"/>`)],
    ["c-washi-dots", "Washi, dotted", `<svg viewBox="0 0 100 40"><path d="M3 6L97 4l-2 6 3 6-3 7 3 7-2 6L3 37l2-6-3-7 3-7-3-6z" fill="#EDB24A" opacity=".88"/><g fill="#fff" opacity=".6">${Array.from({length:30},(_,i)=>`<circle cx="${8+(i%10)*9.5}" cy="${11+Math.floor(i/10)*9}" r="1.8"/>`).join("")}</g></svg>`],
    ["c-washi-check", "Washi, gingham", `<svg viewBox="0 0 100 40"><defs><pattern id="gh" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#BBA8DE"/><rect width="4" height="8" fill="#fff" opacity=".3"/><rect width="8" height="4" fill="#fff" opacity=".3"/></pattern></defs><path d="M3 6L97 4l-2 6 3 6-3 7 3 7-2 6L3 37l2-6-3-7 3-7-3-6z" fill="url(#gh)" opacity=".9"/></svg>`],
    ["c-washi-stripe", "Washi, striped", `<svg viewBox="0 0 100 40"><defs><pattern id="st" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="9" height="9" fill="#A3BFA0"/><rect width="4" height="9" fill="#fff" opacity=".35"/></pattern></defs><path d="M3 6L97 4l-2 6 3 6-3 7 3 7-2 6L3 37l2-6-3-7 3-7-3-6z" fill="url(#st)" opacity=".9"/></svg>`],
    ["c-clip", "Paper clip", `<svg viewBox="0 0 100 100" fill="none" stroke="#9AA4B5" stroke-width="5" stroke-linecap="round"><path d="M40 86V26c0-8 6-14 14-14s14 6 14 14v50c0 6-4 10-10 10s-10-4-10-10V32"/></svg>`],
    ["c-note", "Sticky note", `<svg viewBox="0 0 100 100"><path d="M10 10h80v62L72 90H10z" fill="#FBE8A6"/><path d="M90 72H72v18z" fill="#E9CF7A"/></svg>`],
    ["c-polaroid", "Photo frame", `<svg viewBox="0 0 100 100"><rect x="14" y="8" width="72" height="84" rx="2" fill="#fff" stroke="#DCE3EB" stroke-width="2"/><rect x="20" y="14" width="60" height="58" fill="#A9C8E8"/><path d="M20 72l18-20 12 12 10-8 20 16z" fill="#A3BFA0"/><circle cx="64" cy="28" r="6" fill="#EDB24A"/></svg>`],
  ]}
};
const STICKER_BY_ID = {};
for (const set of Object.values(STICKER_SETS)) for (const [id, name, svg] of set.items) STICKER_BY_ID[id] = { id, name, svg };
const isWide = id => /washi|lights/.test(id);

/* ---------- placement engine ---------- */
const stk = { key: null, sel: null, drawer: false, style: "both" };

function placed(key) { return (S.stickers[key] = S.stickers[key] || []); }

function mountStickersIn(leaf, key) {
  const body = leaf.querySelector(".leaf-body"); if (!body) return;
  const old = body.querySelector(":scope > .stk-layer"); if (old) old.remove();
  const layer = document.createElement("div");
  layer.className = "stk-layer"; layer.dataset.key = key;
  (S.stickers[key] || []).forEach((s, i) => layer.appendChild(stickerEl(s, i)));
  body.appendChild(layer);
}
function mountStickers() {}   // kept for older callers; the book mounts stickers per page
function refreshStickers() {
  document.querySelectorAll("#book .leaf[data-loc]").forEach(leaf => mountStickersIn(leaf, stickerKey(BOOK[+leaf.dataset.loc])));
}
function stickerEl(s, i) {
  const def = STICKER_BY_ID[s.s]; if (!def) return document.createComment("missing sticker");
  const el = document.createElement("div");
  el.className = "stk" + (stk.sel === s.id ? " sel" : "");
  el.dataset.sid = s.id;
  el.setAttribute("role", "img"); el.setAttribute("aria-label", def.name + " sticker");
  el.style.left = s.x + "%"; el.style.top = s.y + "px"; el.style.width = s.w + "px"; el.style.zIndex = 10 + i;
  el.style.transform = `translate(-50%,-50%) rotate(${s.r}deg)`;
  el.innerHTML = def.svg + (stk.sel === s.id ?
    `<button class="stk-del" data-stk="del" aria-label="Remove sticker">&times;</button>
     <span class="stk-h" data-stk="handle" aria-label="Resize or turn" role="button"></span>
     <button class="stk-up" data-stk="front" aria-label="Bring to front">&uarr;</button>` : "");
  return el;
}

let gesture = null;
document.addEventListener("pointerdown", e => {
  const el = e.target.closest(".stk");
  if (!el) {
    if (stk.sel && !e.target.closest(".stk-drawer") && !e.target.closest("#stkfab")) { stk.sel = null; refreshStickers(); }
    return;
  }
  const key = stk.key = el.closest(".stk-layer").dataset.key, list = placed(key), s = list.find(x => x.id === el.dataset.sid); if (!s) return;
  const part = e.target.closest("[data-stk]");
  if (part && part.dataset.stk === "del") return;          // handled on click
  if (part && part.dataset.stk === "front") return;
  e.preventDefault();
  if (stk.sel !== s.id) { stk.sel = s.id; refreshStickers(); }
  const live = document.querySelector(`.stk[data-sid="${s.id}"]`);
  const layer = live.closest(".stk-layer").getBoundingClientRect();
  const r = live.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  if (part && part.dataset.stk === "handle") {
    gesture = { mode: "turn", s, live, cx, cy, w0: s.w, r0: s.r,
      d0: Math.hypot(e.clientX - cx, e.clientY - cy), a0: Math.atan2(e.clientY - cy, e.clientX - cx) };
  } else {
    const ly = live.closest(".stk-layer");
    gesture = { mode: "move", s, live, layerW: layer.width, ky: ly.offsetHeight / Math.max(1, layer.height), sx: e.clientX, sy: e.clientY, x0: s.x, y0: s.y, moved: false };
  }
  try { live.setPointerCapture(e.pointerId); } catch (_) {}
});
document.addEventListener("pointermove", e => {
  if (!gesture) return;
  const g = gesture, s = g.s;
  if (g.mode === "move") {
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy;
    if (Math.abs(dx) + Math.abs(dy) > 2) g.moved = true;
    s.x = Math.min(100, Math.max(0, g.x0 + dx / g.layerW * 100));
    s.y = Math.max(0, g.y0 + dy * g.ky);
    g.live.style.left = s.x + "%"; g.live.style.top = s.y + "px";
  } else {
    const d = Math.hypot(e.clientX - g.cx, e.clientY - g.cy);
    const a = Math.atan2(e.clientY - g.cy, e.clientX - g.cx);
    s.w = Math.round(Math.min(360, Math.max(28, g.w0 * d / Math.max(10, g.d0))));
    s.r = Math.round(g.r0 + (a - g.a0) * 180 / Math.PI);
    g.live.style.width = s.w + "px";
    g.live.style.transform = `translate(-50%,-50%) rotate(${s.r}deg)`;
  }
});
function endGesture() { if (gesture) { gesture = null; save(); } }
document.addEventListener("pointerup", endGesture);
document.addEventListener("pointercancel", endGesture);

document.addEventListener("click", e => {
  const part = e.target.closest("[data-stk]");
  if (part) {
    e.stopPropagation();
    const list = placed(stk.key), i = list.findIndex(x => x.id === stk.sel); if (i < 0) return;
    if (part.dataset.stk === "del") { list.splice(i, 1); stk.sel = null; save(); refreshStickers(); toast("Sticker removed"); }
    if (part.dataset.stk === "front") { list.push(list.splice(i, 1)[0]); save(); refreshStickers(); }
    return;
  }
  if (e.target.closest("#stkfab")) { e.stopPropagation(); stk.drawer ? closeDrawer() : openDrawer(); return; }
  const pick = e.target.closest("[data-pick]");
  if (pick) { addSticker(pick.dataset.pick); return; }
  const styb = e.target.closest("[data-style]");
  if (styb) { stk.style = styb.dataset.style; renderDrawer(); return; }
  const chip = e.target.closest("[data-stk-theme]");
  if (chip) { jumpTheme(chip.dataset.stkTheme); return; }
  if (e.target.closest("[data-drawer-close]")) closeDrawer();
}, true);

document.addEventListener("keydown", e => {
  if (!stk.sel || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const list = placed(stk.key), s = list.find(x => x.id === stk.sel); if (!s) return;
  const step = e.shiftKey ? 10 : 2;
  const map = { ArrowLeft: () => s.x -= step / 4, ArrowRight: () => s.x += step / 4, ArrowUp: () => s.y -= step, ArrowDown: () => s.y += step,
    "+": () => s.w = Math.min(360, s.w + 8), "-": () => s.w = Math.max(28, s.w - 8), "[": () => s.r -= 5, "]": () => s.r += 5 };
  if (e.key === "Delete" || e.key === "Backspace") { list.splice(list.indexOf(s), 1); stk.sel = null; save(); refreshStickers(); e.preventDefault(); return; }
  if (e.key === "Escape") { stk.sel = null; refreshStickers(); return; }
  if (map[e.key]) { map[e.key](); e.preventDefault(); save(); refreshStickers(); }
});

function addSticker(id) {
  const leaf = document.querySelector(`#book .leaf[data-loc="${ui.activeLoc}"]`) || document.querySelector("#book .leaf[data-loc]:last-of-type");
  const layer = leaf && leaf.querySelector(".stk-layer"); if (!layer) return;
  stk.key = layer.dataset.key;
  const lr = layer.getBoundingClientRect();
  const y = Math.max(40, (window.innerHeight * 0.42 - lr.top) * (layer.offsetHeight / Math.max(1, lr.height)));
  const s = { id: uid(), s: id, x: 50 + (Math.random() * 16 - 8), y: Math.round(y), w: isWide(id) ? 150 : 84, r: Math.round(Math.random() * 16 - 8) };
  placed(stk.key).push(s); stk.sel = s.id;
  const rec = (S.settings.recentStk || []).filter(x => x !== id); rec.unshift(id); S.settings.recentStk = rec.slice(0, 10);
  save();
  closeDrawer(); refreshStickers();
  if (!S.settings.stkHint) { toast("Drag to place. Use the corner to resize or turn."); S.settings.stkHint = 1; save(); }
}
function openDrawer() { if (drw.on) setDrawing(false); stk.drawer = true; renderDrawer(); }
function closeDrawer() { stk.drawer = false; const d = document.getElementById("stkdrawer"); if (d) d.hidden = true; const f = document.getElementById("stkfab"); if (f) f.setAttribute("aria-expanded", "false"); }
function stickerGroups() {
  const pool = (typeof STICKERS !== "undefined" ? STICKERS : Object.values(STICKER_BY_ID)).filter(x => stk.style === "both" || x.style === stk.style);
  const groups = [];
  const recent = (S.settings.recentStk || []).map(id => pool.find(x => x.id === id)).filter(Boolean);
  if (recent.length) groups.push(["recent", "Recent", recent]);
  // this season's stickers come first, after Recent
  const now = typeof seasonNow === "function" ? seasonNow() : null;
  const themes = STICKER_THEMES.slice().sort((a, b) => (b[0] === now) - (a[0] === now));
  for (const [k, name] of themes) { const items = pool.filter(x => x.theme === k); if (items.length) groups.push([k, k === now ? name + " (now)" : name, items]); }
  return groups;
}
function jumpTheme(k) {
  const d = document.getElementById("stkdrawer"), h = d.querySelector(`#stk-g-${k}`); if (!h) return;
  const head = d.querySelector(".stk-drawer-head");
  d.scrollTo({ top: h.offsetTop - head.offsetHeight - 4, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  markTheme(k);
}
function markTheme(k) {
  const d = document.getElementById("stkdrawer");
  d.querySelectorAll("[data-stk-theme]").forEach(c => c.setAttribute("aria-current", c.dataset.stkTheme === k ? "true" : "false"));
  const c = d.querySelector(`[data-stk-theme="${k}"]`); if (c && c.scrollIntoView) { const row = c.parentElement; row.scrollLeft = Math.max(0, c.offsetLeft - row.clientWidth / 2 + c.offsetWidth / 2); }
}
function renderDrawer() {
  const d = document.getElementById("stkdrawer");
  const keep = d.hidden ? 0 : d.scrollTop;
  const groups = stickerGroups();
  const styles = [["both", "All"], ["ink", "Ink"], ["colour", "Colour"]];
  d.innerHTML = `<div class="stk-drawer-head">
      <div class="stk-top"><div class="seg" role="group" aria-label="Sticker style">${styles.map(([k, v]) => `<button data-style="${k}" aria-pressed="${stk.style === k}">${v}</button>`).join("")}</div>
      <button class="linkbtn" data-drawer-close>close</button></div>
      <nav class="stk-chips" aria-label="Sticker themes">${groups.map(([k, name]) => `<button class="stk-chip" data-stk-theme="${k}" aria-current="false">${esc(name)}</button>`).join("")}</nav></div>
    ${groups.map(([k, name, items]) => `<section class="stk-group" aria-labelledby="stk-g-${k}"><h3 class="stk-gh" id="stk-g-${k}" data-g="${k}">${esc(name)} <span>${items.length}</span></h3>
      <div class="stk-grid">${items.map(x => `<button class="stk-pick ${isWide(x.id) ? "wide" : ""}" data-pick="${x.id}" aria-label="Add ${esc(x.name)} sticker" title="${esc(x.name)}">${x.svg}</button>`).join("")}</div></section>`).join("")}`;
  d.hidden = false;
  d.scrollTop = keep;
  if (!d._spy) {
    d._spy = true;
    d.addEventListener("scroll", () => {
      const head = d.querySelector(".stk-drawer-head"); if (!head) return;
      const line = d.scrollTop + head.offsetHeight + 12; let cur = null;
      d.querySelectorAll(".stk-gh").forEach(h => { if (h.offsetTop <= line) cur = h.dataset.g; });
      if (!cur) { const f = d.querySelector(".stk-gh"); cur = f && f.dataset.g; }
      if (cur && cur !== d._cur) { d._cur = cur; markTheme(cur); }
    }, { passive: true });
  }
  d._cur = null; d.dispatchEvent(new Event("scroll"));
  document.getElementById("stkfab").setAttribute("aria-expanded", "true");
}
