"use strict";
/* =========================================================
   The sticker library: themes, plus the stickers added after the
   first two sets. All original artwork. Existing ids never change,
   so stickers already on a page keep working.
   ========================================================= */

const STICKER_THEMES = [
  ["planner", "Planner bits"], ["moods", "Moods and wellbeing"], ["sky", "Sky and weather"], ["nature", "Nature"],
  ["food", "Food and drink"], ["home", "Cosy home"], ["animals", "Animals"], ["study", "Study and work"],
  ["travel", "Travel"], ["celebrate", "Celebrations"],
];
// themes for the first 54 stickers
const THEME_OF = {
  sun: "sky", moon: "sky", cloud: "sky", rain: "sky", sparkles: "sky", "c-sun": "sky", "c-rainbow": "sky", "c-cloud": "sky", "c-rain": "sky", "c-star": "sky", "c-moon": "sky",
  sprig: "nature", daisy: "nature", tulip: "nature", plant: "nature", mountain: "nature", waves: "nature", laurel: "nature", "c-flower": "nature", "c-tulip": "nature", "c-plant": "nature",
  coffee: "food", tea: "food", "c-strawberry": "food", "c-lemon": "food", "c-cherries": "food", "c-tea": "food", "c-coffee": "food", "c-cake": "food",
  candle: "home", house: "home", "c-house": "home",
  heart: "moods", "c-heart": "moods", "c-glow": "moods", "c-good": "moods", "c-okay": "moods", "c-low": "moods", "c-tired": "moods",
  cat: "animals", "c-cat": "animals",
  book: "study", pencil: "study", envelope: "study", "c-books": "study",
  arrow: "planner", banner: "planner", key: "planner", "c-washi-dots": "planner", "c-washi-check": "planner", "c-washi-stripe": "planner", "c-clip": "planner", "c-note": "planner", "c-polaroid": "planner",
};

const MORE_INK = [
  // planner bits
  ["check", "Tick", "planner", `<path d="M18 52l20 20 44-44"/>`],
  ["star-line", "Star", "planner", `<path d="M50 14l10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z"/>`],
  ["pushpin", "Pin", "planner", `<path d="M38 14h24l-4 22c10 4 14 10 14 16H28c0-6 4-12 14-16z"/><path d="M50 52v34"/>`],
  ["frame", "Frame", "planner", `<path d="M14 18h72v64H14z"/><path d="M22 26h56v48H22z" stroke-dasharray="4 6"/>`],
  ["stamp-done", "Done stamp", "planner", `<circle cx="50" cy="50" r="36"/><circle cx="50" cy="50" r="30" stroke-width="2"/><text x="50" y="58" text-anchor="middle" font-size="24" fill="currentColor" stroke="none" font-weight="700" font-family="inherit">done</text>`],
  ["divider", "Divider", "planner", `<path d="M8 50c8-8 16-8 24 0s16 8 24 0 16-8 24 0 8 6 12 4"/><circle cx="50" cy="34" r="3" fill="currentColor"/><circle cx="50" cy="66" r="3" fill="currentColor"/>`],
  // moods and wellbeing
  ["smile", "Smile", "moods", `<circle cx="50" cy="50" r="34"/><path d="M36 58c6 8 22 8 28 0"/><path d="M38 40v4M62 40v4"/>`],
  ["lotus", "Lotus", "moods", `<path d="M50 30c-10 12-10 28 0 40 10-12 10-28 0-40z"/><path d="M50 70C38 66 28 54 26 40c12 2 20 12 24 22M50 70c12-4 22-16 24-30-12 2-20 12-24 22"/><path d="M50 70c-14 6-28 4-38-6 10-6 22-6 30 0M50 70c14 6 28 4 38-6-10-6-22-6-30 0"/>`],
  ["drop", "Water", "moods", `<path d="M50 12C38 32 26 46 26 60a24 24 0 0 0 48 0c0-14-12-28-24-48z"/><path d="M38 62c0 6 4 10 10 12"/>`],
  ["dumbbell", "Weights", "moods", `<path d="M30 50h40"/><rect x="18" y="34" width="12" height="32" rx="3"/><rect x="70" y="34" width="12" height="32" rx="3"/><path d="M12 42v16M88 42v16"/>`],
  ["shoe", "Trainer", "moods", `<path d="M12 74V56c0-4 2-8 6-10l10-6c4 6 10 8 16 6l4-4 30 10c8 3 12 8 12 14v8z"/><path d="M12 66h76M12 74h76M38 46l6 8M46 42l6 8M54 44l6 8"/>`],
  ["zzz", "Sleep", "moods", `<path d="M24 30h22L24 56h22M54 46h16L54 66h16M72 18h12L72 34h12"/>`],
  // sky
  ["snowflake", "Snowflake", "sky", `<path d="M50 14v72M19 32l62 36M19 68l62-36"/><path d="M42 20l8 8 8-8M42 80l8-8 8 8M18 42l11-2-4-11M82 58l-11 2 4 11M18 58l11 2-4 11M82 42l-11-2 4-11"/>`],
  ["lightning", "Lightning", "sky", `<path d="M56 10L28 54h20l-8 36 32-48H52z"/>`],
  ["umbrella", "Umbrella", "sky", `<path d="M14 50a36 30 0 0 1 72 0c-6-5-12-5-18 0-6-5-12-5-18 0-6-5-12-5-18 0-6-5-12-5-18 0z"/><path d="M50 50v30c0 6 8 8 10 2M50 14v6"/>`],
  ["rainbow", "Rainbow", "sky", `<path d="M14 72a36 36 0 0 1 72 0M26 72a24 24 0 0 1 48 0M38 72a12 12 0 0 1 24 0"/>`],
  // nature
  ["leaf", "Leaf", "nature", `<path d="M20 80C20 40 46 18 82 18c0 36-22 62-62 62z"/><path d="M20 80L64 36M40 60h14M48 52V38"/>`],
  ["mushroom", "Mushroom", "nature", `<path d="M14 50c0-20 16-34 36-34s36 14 36 34z"/><path d="M38 50v26c0 6 4 10 12 10s12-4 12-10V50"/><circle cx="34" cy="36" r="4"/><circle cx="58" cy="30" r="5"/><circle cx="72" cy="42" r="3"/>`],
  ["tree", "Fir tree", "nature", `<path d="M50 12L24 46h12L18 70h64L64 46h12z"/><path d="M50 70v18M40 88h20"/>`],
  ["cactus", "Cactus", "nature", `<path d="M42 88V28c0-6 4-10 8-10s8 4 8 10v60"/><path d="M42 58H32c-5 0-8-3-8-8V40M58 50h10c5 0 8-3 8-8V32M30 88h40"/>`],
  // food
  ["apple", "Apple", "food", `<path d="M50 30c-10-8-30-6-32 16-2 20 12 38 24 38 4 0 5-2 8-2s4 2 8 2c12 0 26-18 24-38-2-22-22-24-32-16z"/><path d="M50 30c0-8 2-14 8-18M52 22c6-6 14-6 18-2-6 6-12 6-18 2z"/>`],
  ["bowl", "Noodle bowl", "food", `<path d="M14 50h72c0 20-16 34-36 34S14 70 14 50z"/><path d="M30 50c4-14 10-14 14 0M46 50c4-14 10-14 14 0M60 30l20-18M66 34l22-14"/>`],
  ["icecream", "Ice cream", "food", `<path d="M34 50l16 40 16-40"/><path d="M30 50c-6 0-8-6-6-10 2-6 8-6 10-6 0-10 8-16 16-16s16 6 16 16c2 0 8 0 10 6 2 4 0 10-6 10z"/>`],
  ["croissant", "Croissant", "food", `<path d="M12 70C16 46 32 30 50 30s34 16 38 40c-10-8-24-12-38-12s-28 4-38 12z"/><path d="M30 38c4 6 5 14 4 22M70 38c-4 6-5 14-4 22M50 30v28"/>`],
  ["cookie", "Cookie", "food", `<circle cx="50" cy="50" r="34"/><circle cx="38" cy="38" r="3"/><circle cx="60" cy="34" r="3"/><circle cx="62" cy="58" r="3"/><circle cx="40" cy="62" r="3"/><circle cx="50" cy="48" r="2"/>`],
  // home
  ["lamp", "Lamp", "home", `<path d="M34 16h32l12 30H22z"/><path d="M50 46v34M34 86h32M50 80v6"/>`],
  ["armchair", "Armchair", "home", `<path d="M24 46V30c0-8 6-12 12-12h28c6 0 12 4 12 12v16"/><path d="M16 46c0-5 4-8 8-8s8 3 8 8v12h36V46c0-5 4-8 8-8s8 3 8 8v24H16zM22 70v12M78 70v12"/>`],
  ["window", "Window", "home", `<rect x="22" y="16" width="56" height="64" rx="4"/><path d="M50 16v64M22 46h56M16 86h68M28 24c8 6 8 14 0 18M72 24c-8 6-8 14 0 18"/>`],
  // animals
  ["bird", "Bird", "animals", `<path d="M20 58c0-16 12-28 28-28 10 0 18 6 20 14l14-4-10 12c0 16-14 26-30 26-12 0-22-8-22-20z"/><path d="M36 54c6 6 16 6 22-2M40 80l-4 10M52 82l2 8"/><circle cx="56" cy="42" r="2"/>`],
  ["fish", "Fish", "animals", `<path d="M18 50c10-16 34-22 50-10l16-12v44L68 60C52 72 28 66 18 50z"/><circle cx="34" cy="46" r="2.5"/><path d="M44 40c4 6 4 14 0 20"/>`],
  ["bee", "Bee", "animals", `<ellipse cx="50" cy="58" rx="22" ry="16"/><path d="M42 44v28M56 44v28M72 58h10"/><path d="M44 42c-10-16-30-12-24 0 4 6 14 6 24 0zM56 42c10-16 30-12 24 0-4 6-14 6-24 0z"/>`],
  ["butterfly", "Butterfly", "animals", `<path d="M50 34v42M46 30l-6-10M54 30l6-10"/><path d="M50 46C40 22 14 22 18 40c3 12 20 14 32 6zM50 46c10-24 36-24 32-6-3 12-20 14-32 6z"/><path d="M50 52c-10 4-24 10-22 22 2 10 18 6 22-10zM50 52c10 4 24 10 22 22-2 10-18 6-22-10z"/>`],
  ["bunny", "Bunny", "animals", `<path d="M36 46C30 30 30 12 38 12s10 18 8 32M64 46c6-16 6-34-2-34s-10 18-8 32"/><path d="M50 44c-16 0-26 12-26 24s10 20 26 20 26-8 26-20-10-24-26-24z"/><circle cx="42" cy="62" r="2"/><circle cx="58" cy="62" r="2"/><path d="M47 70l3 2 3-2"/>`],
  // study and work
  ["laptop", "Laptop", "study", `<rect x="22" y="22" width="56" height="38" rx="4"/><path d="M12 72h76l-6 10H18z"/>`],
  ["bulb", "Idea", "study", `<path d="M38 66c0-10-14-16-14-34a26 26 0 0 1 52 0c0 18-14 24-14 34z"/><path d="M40 74h20M42 82h16M44 40l6 10 6-10"/>`],
  ["calendar", "Calendar", "study", `<rect x="16" y="22" width="68" height="62" rx="6"/><path d="M16 38h68M34 14v14M66 14v14M30 52h8M46 52h8M62 52h8M30 66h8M46 66h8"/>`],
  ["clock", "Clock", "study", `<circle cx="50" cy="52" r="34"/><path d="M50 32v20l14 10M24 18l-8 8M76 18l8 8"/>`],
  ["trophy", "Trophy", "study", `<path d="M32 18h36v20c0 12-8 20-18 20s-18-8-18-20z"/><path d="M32 26H20c0 12 6 18 14 18M68 26h12c0 12-6 18-14 18M50 58v14M36 84h28l-4-12H40z"/>`],
  // travel
  ["plane", "Paper plane", "travel", `<path d="M14 54l70-30-24 56-12-22z"/><path d="M48 58l36-34"/>`],
  ["suitcase", "Suitcase", "travel", `<rect x="16" y="32" width="68" height="48" rx="6"/><path d="M38 32V22c0-3 2-5 5-5h14c3 0 5 2 5 5v10M34 32v48M66 32v48"/>`],
  ["camera", "Camera", "travel", `<rect x="14" y="30" width="72" height="50" rx="8"/><path d="M34 30l6-10h20l6 10M72 40h4"/><circle cx="50" cy="55" r="14"/>`],
  ["mappin", "Map pin", "travel", `<path d="M50 88S22 58 22 38a28 28 0 0 1 56 0c0 20-28 50-28 50z"/><circle cx="50" cy="38" r="10"/>`],
  ["tent", "Tent", "travel", `<path d="M50 16L12 82h76z"/><path d="M50 16v66M40 82l10-24 10 24"/>`],
  // celebrations
  ["gift", "Gift", "celebrate", `<rect x="18" y="40" width="64" height="44" rx="3"/><path d="M14 30h72v10H14zM50 30v54"/><path d="M50 30c-8-14-26-14-22 0M50 30c8-14 26-14 22 0"/>`],
  ["balloon", "Balloon", "celebrate", `<path d="M50 14c-16 0-26 13-26 28 0 18 14 30 26 32 12-2 26-14 26-32 0-15-10-28-26-28z"/><path d="M46 74l4 6 4-6M50 80c-6 6 6 10 0 16"/>`],
  ["pumpkin", "Pumpkin", "celebrate", `<path d="M50 28c-26 0-36 14-36 30s12 28 36 28 36-12 36-28-10-30-36-30z"/><path d="M50 28c-12 10-12 48 0 58M50 28c12 10 12 48 0 58M50 28c0-8 4-14 10-16"/>`],
  ["lantern", "Lantern", "celebrate", `<path d="M50 12v8M38 20h24"/><path d="M36 26c-14 10-14 40 0 50h28c14-10 14-40 0-50z"/><path d="M50 26v50M38 76h24M44 84h12M50 84v8"/>`],
  ["popper", "Party popper", "celebrate", `<path d="M20 84l18-46 26 26z"/><path d="M50 36l4-14M62 46l14-4M58 30l10-10M70 58l12 4M42 22l-2-8"/>`],
];

const MORE_COLOUR = [
  // planner bits
  ["c-check", "Done tick", "planner", col(`<circle cx="50" cy="50" r="36" fill="#A3BFA0"/><path d="M32 52l12 12 24-26" fill="none" stroke="#fff" stroke-width="7"/>`)],
  ["c-pushpin", "Pushpin", "planner", col(`<path d="M50 60v30" fill="none" stroke="#9AA4B5" stroke-width="4"/><path d="M36 14h28l-4 20c10 4 14 10 14 18H26c0-8 4-14 14-18z" fill="#E46B6B"/>`)],
  ["c-tag", "Label tag", "planner", col(`<path d="M10 34h58l22 16-22 16H10z" fill="#E8D8B8"/><circle cx="70" cy="50" r="4" fill="#fff"/><path d="M22 46h30M22 56h22" fill="none" stroke-width="2.4"/>`)],
  ["c-note-pink", "Pink note", "planner", `<svg viewBox="0 0 100 100"><path d="M10 10h80v62L72 90H10z" fill="#F7C9C3"/><path d="M90 72H72v18z" fill="#E7A39A"/></svg>`],
  ["c-washi-floral", "Washi, floral", "planner", `<svg viewBox="0 0 100 40"><path d="M3 6L97 4l-2 6 3 6-3 7 3 7-2 6L3 37l2-6-3-7 3-7-3-6z" fill="#F2A7A0" opacity=".9"/><g fill="#fff" opacity=".75">${[12, 32, 52, 72, 90].map((x, i) => `<g transform="translate(${x} ${i % 2 ? 26 : 15})"><circle r="2.4"/><circle cx="4" r="2.4"/><circle cx="-4" r="2.4"/><circle cy="4" r="2.4"/><circle cy="-4" r="2.4"/></g>`).join("")}</g><g fill="#EDB24A">${[12, 32, 52, 72, 90].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 26 : 15}" r="1.8"/>`).join("")}</g></svg>`],
  ["c-washi-grid", "Washi, grid", "planner", `<svg viewBox="0 0 100 40"><defs><pattern id="wg" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#A9C8E8"/><path d="M0 0h7M0 0v7" stroke="#fff" stroke-width="1" opacity=".7"/></pattern></defs><path d="M3 6L97 4l-2 6 3 6-3 7 3 7-2 6L3 37l2-6-3-7 3-7-3-6z" fill="url(#wg)" opacity=".9"/></svg>`],
  // moods and wellbeing
  ["c-lotus", "Lotus", "moods", col(`<path d="M50 70c-14 6-28 4-38-6 10-6 22-6 30 0zM50 70c14 6 28 4 38-6-10-6-22-6-30 0z" fill="#A3BFA0"/><path d="M50 70C38 66 28 54 26 40c12 2 20 12 24 22zM50 70c12-4 22-16 24-30-12 2-20 12-24 22z" fill="#F2A7A0"/><path d="M50 28c-10 12-10 30 0 42 10-12 10-30 0-42z" fill="#F7C9C3"/>`)],
  ["c-drop", "Water", "moods", col(`<path d="M50 12C38 32 24 46 24 62a26 26 0 0 0 52 0c0-16-14-30-26-50z" fill="#A9C8E8"/><path d="M38 64c0 7 5 12 12 14" fill="none" stroke="#fff" stroke-width="4"/>`)],
  ["c-dumbbell", "Weights", "moods", col(`<path d="M28 46h44v8H28z" fill="#B8BFCB"/><rect x="16" y="30" width="14" height="40" rx="4" fill="#BBA8DE"/><rect x="70" y="30" width="14" height="40" rx="4" fill="#BBA8DE"/>`)],
  ["c-battery", "Full battery", "moods", col(`<rect x="12" y="30" width="70" height="40" rx="6" fill="#fff"/><path d="M82 42h6v16h-6z" fill="#22305E"/><g fill="#A3BFA0" stroke="none"><rect x="18" y="36" width="16" height="28" rx="2"/><rect x="38" y="36" width="16" height="28" rx="2"/><rect x="58" y="36" width="18" height="28" rx="2"/></g>`)],
  ["c-low-battery", "Low battery", "moods", col(`<rect x="12" y="30" width="70" height="40" rx="6" fill="#fff"/><path d="M82 42h6v16h-6z" fill="#22305E"/><rect x="18" y="36" width="14" height="28" rx="2" fill="#EDB24A" stroke="none"/>`)],
  // sky
  ["c-snowflake", "Snowflake", "sky", `<svg viewBox="0 0 100 100" fill="none" stroke="#8DB6E2" stroke-width="7" stroke-linecap="round"><path d="M50 12v76M17 31l66 38M17 69l66-38"/><path d="M41 20l9 9 9-9M41 80l9-9 9 9" stroke-width="5"/></svg>`],
  ["c-umbrella", "Umbrella", "sky", col(`<path d="M50 50v30c0 6 8 8 10 2" fill="none"/><path d="M14 50a36 30 0 0 1 72 0c-6-5-12-5-18 0-6-5-12-5-18 0-6-5-12-5-18 0-6-5-12-5-18 0z" fill="#E46B6B"/><path d="M50 20v30" fill="none" stroke-width="2"/>`)],
  ["c-storm", "Storm", "sky", col(`<path d="M28 56c-9 0-15-6-14-13 1-7 7-12 15-11 2-10 11-16 21-14 8 2 13 8 14 15 8-1 15 4 15 12 0 6-6 11-12 11H28z" fill="#B8BFCB"/><path d="M52 58L40 76h10l-4 16 16-22H52z" fill="#EDB24A"/>`)],
  // nature
  ["c-leaf", "Autumn leaf", "nature", col(`<path d="M20 80C20 40 46 18 82 18c0 36-22 62-62 62z" fill="#E08A3C"/><path d="M20 80L64 36M40 60h14M48 52V38" fill="none" stroke-width="2.6"/>`)],
  ["c-mushroom", "Mushroom", "nature", col(`<path d="M38 50v26c0 6 4 10 12 10s12-4 12-10V50z" fill="#FFF6E0"/><path d="M14 50c0-20 16-34 36-34s36 14 36 34z" fill="#E46B6B"/><g fill="#fff" stroke="none"><circle cx="34" cy="36" r="5"/><circle cx="58" cy="28" r="6"/><circle cx="72" cy="42" r="4"/></g>`)],
  ["c-tree", "Tree", "nature", col(`<path d="M44 60h12v28H44z" fill="#A9785A"/><circle cx="50" cy="40" r="26" fill="#8FB08B"/><circle cx="34" cy="50" r="14" fill="#A3BFA0"/><circle cx="66" cy="50" r="14" fill="#A3BFA0"/>`)],
  ["c-cactus", "Cactus", "nature", col(`<path d="M42 70V28c0-6 4-10 8-10s8 4 8 10v42z" fill="#8FB08B"/><path d="M42 58H32c-5 0-8-3-8-8V40c0-3 6-3 6 0v12h12zM58 50h10c0-3 0-12 0-18 0-3 6-3 6 0v14c0 5-3 8-8 8h-8z" fill="#8FB08B"/><path d="M30 70h40l-6 18H36z" fill="#E7A47E"/><circle cx="50" cy="18" r="5" fill="#F2A7A0"/>`)],
  ["c-sunflower", "Sunflower", "nature", col(`<path d="M50 62v28" fill="none" stroke="#6F8D6C" stroke-width="4"/><g fill="#EDB24A">${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<ellipse cx="${(50 + 22 * Math.cos(a)).toFixed(1)}" cy="${(40 + 22 * Math.sin(a)).toFixed(1)}" rx="11" ry="6" transform="rotate(${i * 30} ${(50 + 22 * Math.cos(a)).toFixed(1)} ${(40 + 22 * Math.sin(a)).toFixed(1)})"/>`; }).join("")}</g><circle cx="50" cy="40" r="14" fill="#A9785A"/>`)],
  // food
  ["c-avocado", "Avocado", "food", col(`<path d="M50 10c-12 0-18 14-22 30-4 14-10 22-10 32 0 12 14 20 32 20s32-8 32-20c0-10-6-18-10-32-4-16-10-30-22-30z" fill="#6F8D6C"/><path d="M50 20c-8 0-12 12-16 26-3 12-8 18-8 26 0 9 10 14 24 14s24-5 24-14c0-8-5-14-8-26-4-14-8-26-16-26z" fill="#CFE3A6" stroke="none"/><circle cx="50" cy="66" r="12" fill="#A9785A"/>`)],
  ["c-apple", "Apple", "food", col(`<path d="M50 30c-10-8-30-6-32 16-2 20 12 38 24 38 4 0 5-2 8-2s4 2 8 2c12 0 26-18 24-38-2-22-22-24-32-16z" fill="#E46B6B"/><path d="M50 30c0-8 2-14 8-18" fill="none"/><path d="M52 22c6-6 14-6 18-2-6 6-12 6-18 2z" fill="#8FB08B"/>`)],
  ["c-noodles", "Noodle bowl", "food", col(`<path d="M60 34l24-22M66 38l24-16" fill="none" stroke="#A9785A" stroke-width="4"/><path d="M22 50c6-16 12-16 18 0M38 50c6-16 12-16 18 0M54 50c6-16 12-16 18 0" fill="none" stroke="#E8D8B8" stroke-width="4"/><path d="M14 50h72c0 20-16 34-36 34S14 70 14 50z" fill="#F2A7A0"/><path d="M28 64h44" fill="none" stroke="#fff" stroke-width="3"/>`)],
  ["c-icecream", "Ice cream", "food", col(`<path d="M34 54l16 36 16-36z" fill="#E8C38C"/><path d="M38 60l20 8M42 72l12 6M62 60l-20 8" fill="none" stroke-width="1.8"/><circle cx="40" cy="44" r="14" fill="#F2A7A0"/><circle cx="60" cy="44" r="14" fill="#B5DCC8"/><circle cx="50" cy="28" r="13" fill="#FFF6E0"/>`)],
  ["c-cookie", "Cookie", "food", col(`<path d="M50 16a34 34 0 1 0 34 34c-6 2-12-2-12-8-6 0-10-6-8-12-8 0-14-6-14-14z" fill="#D9A76A"/><g fill="#6B4A33" stroke="none"><circle cx="38" cy="40" r="4"/><circle cx="58" cy="58" r="4"/><circle cx="36" cy="64" r="3.5"/><circle cx="52" cy="38" r="3"/></g>`)],
  ["c-boba", "Bubble tea", "food", col(`<path d="M56 6l-6 26" fill="none" stroke="#F2A7A0" stroke-width="6"/><path d="M26 30h48l-6 60H32z" fill="#FFF6E0"/><path d="M28 48h44l-4 42H32z" fill="#D9B38C" stroke="none"/><g fill="#22305E" stroke="none"><circle cx="40" cy="80" r="4"/><circle cx="52" cy="82" r="4"/><circle cx="62" cy="78" r="4"/><circle cx="46" cy="72" r="4"/><circle cx="58" cy="70" r="4"/></g><path d="M22 30h56v6H22z" fill="#B5DCC8"/>`)],
  // home
  ["c-candle", "Candle", "home", col(`<path d="M50 34c-8-8-6-18 0-24 6 6 8 16 0 24z" fill="#EDB24A"/><rect x="36" y="40" width="28" height="44" rx="3" fill="#F2A7A0"/><path d="M28 86h44" fill="none"/>`)],
  ["c-lamp", "Lamp", "home", col(`<path d="M50 46v34" fill="none"/><path d="M34 86h32v-6H34z" fill="#A9785A"/><path d="M34 16h32l12 30H22z" fill="#EDB24A"/>`)],
  ["c-mug", "Mug", "home", col(`<path d="M72 44c10 0 14 6 12 12-2 6-8 8-14 6" fill="none"/><path d="M20 30h52v42c0 8-6 14-14 14H34c-8 0-14-6-14-14z" fill="#A9C8E8"/><path d="M46 66c-8-6-12-10-12-15 0-4 3-6 6-6 3 0 5 2 6 4 1-2 3-4 6-4 3 0 6 2 6 6 0 5-4 9-12 15z" fill="#F2A7A0" stroke="none"/>`)],
  // animals
  ["c-dog", "Dog", "animals", col(`<path d="M22 24c-10 4-12 22-4 30l10-8z" fill="#A9785A"/><path d="M78 24c10 4 12 22 4 30l-10-8z" fill="#A9785A"/><path d="M50 20c-18 0-26 14-26 30 0 20 12 34 26 34s26-14 26-34c0-16-8-30-26-30z" fill="#E2B88A"/><circle cx="40" cy="48" r="3" fill="#22305E"/><circle cx="60" cy="48" r="3" fill="#22305E"/><ellipse cx="50" cy="62" rx="6" ry="4" fill="#22305E"/><path d="M50 66v6M44 74c4 3 8 3 12 0" fill="none"/>`)],
  ["c-bird", "Bird", "animals", col(`<path d="M20 58c0-16 12-28 28-28 10 0 18 6 20 14l-10 12c0 16-14 26-30 26-12 0-22-8-22-20z" fill="#A9C8E8"/><path d="M68 44l14-4-10 12z" fill="#EDB24A"/><path d="M30 56c8 8 20 6 26-4-10 2-18 2-26 4z" fill="#8DB6E2"/><circle cx="56" cy="42" r="2.4" fill="#22305E"/>`)],
  ["c-bee", "Bee", "animals", col(`<path d="M44 42c-10-16-30-12-24 0 4 6 14 6 24 0zM56 42c10-16 30-12 24 0-4 6-14 6-24 0z" fill="#fff"/><ellipse cx="50" cy="60" rx="24" ry="17" fill="#EDB24A"/><path d="M42 44v32M56 44v32" fill="none" stroke-width="6"/><circle cx="70" cy="56" r="2.4" fill="#22305E"/>`)],
  ["c-butterfly", "Butterfly", "animals", col(`<path d="M50 46C40 22 14 22 18 40c3 12 20 14 32 6zM50 46c10-24 36-24 32-6-3 12-20 14-32 6z" fill="#BBA8DE"/><path d="M50 52c-10 4-24 10-22 22 2 10 18 6 22-10zM50 52c10 4 24 10 22 22-2 10-18 6-22-10z" fill="#F2A7A0"/><path d="M50 32v44M46 30l-6-10M54 30l6-10" fill="none"/>`)],
  ["c-bunny", "Bunny", "animals", col(`<path d="M36 46C30 30 30 12 38 12s10 18 8 32M64 46c6-16 6-34-2-34s-10 18-8 32" fill="#fff"/><path d="M38 40c-3-10-3-20 0-22M62 40c3-10 3-20 0-22" fill="none" stroke="#F2A7A0" stroke-width="4"/><path d="M50 44c-16 0-26 12-26 24s10 20 26 20 26-8 26-20-10-24-26-24z" fill="#fff"/><circle cx="42" cy="62" r="2.4" fill="#22305E"/><circle cx="58" cy="62" r="2.4" fill="#22305E"/><path d="M47 70l3 2 3-2" fill="none"/><circle cx="36" cy="70" r="4" fill="#F7C9C3" stroke="none"/><circle cx="64" cy="70" r="4" fill="#F7C9C3" stroke="none"/>`)],
  ["c-fish", "Fish", "animals", col(`<path d="M18 50c10-16 34-22 50-10l16-12v44L68 60C52 72 28 66 18 50z" fill="#F2B880"/><path d="M44 40c4 6 4 14 0 20" fill="none"/><circle cx="32" cy="46" r="2.6" fill="#22305E"/>`)],
  // study and work
  ["c-laptop", "Laptop", "study", col(`<rect x="22" y="22" width="56" height="40" rx="4" fill="#B8BFCB"/><rect x="28" y="28" width="44" height="28" rx="2" fill="#A9C8E8" stroke="none"/><path d="M12 70h76l-6 12H18z" fill="#DCE3EB"/>`)],
  ["c-bulb", "Idea", "study", col(`<path d="M40 74h20v12H40z" fill="#B8BFCB"/><path d="M38 68c0-10-14-16-14-34a26 26 0 0 1 52 0c0 18-14 24-14 34z" fill="#F6D65B"/><path d="M44 42l6 10 6-10M50 52v14" fill="none"/>`)],
  ["c-calendar", "Calendar", "study", col(`<rect x="16" y="22" width="68" height="62" rx="6" fill="#fff"/><path d="M16 28c0-3 3-6 6-6h56c3 0 6 3 6 6v12H16z" fill="#E46B6B"/><path d="M34 14v14M66 14v14" fill="none"/><text x="50" y="74" text-anchor="middle" font-size="28" font-weight="700" fill="#22305E" stroke="none" font-family="inherit">1</text>`)],
  ["c-trophy", "Trophy", "study", col(`<path d="M32 26H20c0 12 6 18 14 18M68 26h12c0 12-6 18-14 18" fill="none" stroke-width="4"/><path d="M32 18h36v20c0 12-8 20-18 20s-18-8-18-20z" fill="#EDB24A"/><path d="M44 58h12v14H44z" fill="#EDB24A"/><path d="M36 84h28l-4-12H40z" fill="#A9785A"/>`)],
  // travel
  ["c-plane", "Plane", "travel", col(`<path d="M44 48L16 34l-4 6 22 16zM56 56l-6 30 6 2 14-28z" fill="#A9C8E8"/><path d="M14 66c10 2 22-2 34-10l34-26c6-4 8-10 4-12s-10 0-16 4L36 54c-10 6-18 10-22 12z" fill="#fff"/><path d="M24 62l-8-10-4 4 6 10z" fill="#A9C8E8"/>`)],
  ["c-suitcase", "Suitcase", "travel", col(`<path d="M38 32V22c0-3 2-5 5-5h14c3 0 5 2 5 5v10" fill="none"/><rect x="16" y="32" width="68" height="50" rx="6" fill="#E46B6B"/><path d="M34 32v50M66 32v50" fill="none" stroke="#A9785A" stroke-width="5"/>`)],
  ["c-camera", "Camera", "travel", col(`<path d="M34 30l6-10h20l6 10z" fill="#B8BFCB"/><rect x="14" y="30" width="72" height="50" rx="8" fill="#BBA8DE"/><circle cx="50" cy="55" r="16" fill="#fff"/><circle cx="50" cy="55" r="9" fill="#22305E"/><circle cx="74" cy="40" r="3" fill="#EDB24A"/>`)],
  ["c-mappin", "Map pin", "travel", col(`<path d="M50 88S22 58 22 38a28 28 0 0 1 56 0c0 20-28 50-28 50z" fill="#E46B6B"/><circle cx="50" cy="38" r="11" fill="#fff"/>`)],
  // celebrations
  ["c-gift", "Gift", "celebrate", col(`<rect x="18" y="40" width="64" height="44" rx="3" fill="#BBA8DE"/><path d="M14 30h72v10H14z" fill="#CFC3EE"/><path d="M44 30h12v54H44z" fill="#EDB24A"/><path d="M50 30c-8-14-26-14-22 0zM50 30c8-14 26-14 22 0z" fill="#EDB24A"/>`)],
  ["c-balloons", "Balloons", "celebrate", col(`<path d="M34 54c-4 12 10 18 14 36M66 54c4 12-10 18-14 36M50 60v30" fill="none" stroke-width="2"/><ellipse cx="34" cy="36" rx="16" ry="20" fill="#F2A7A0"/><ellipse cx="66" cy="36" rx="16" ry="20" fill="#A9C8E8"/><ellipse cx="50" cy="42" rx="16" ry="20" fill="#EDB24A"/>`)],
  ["c-pumpkin", "Pumpkin", "celebrate", col(`<path d="M50 28c0-8 4-14 10-16" fill="none" stroke="#6F8D6C" stroke-width="5"/><path d="M50 28c-26 0-36 14-36 30s12 28 36 28 36-12 36-28-10-30-36-30z" fill="#E8914A"/><path d="M50 28c-12 10-12 48 0 58M50 28c12 10 12 48 0 58" fill="none"/>`)],
  ["c-xmastree", "Festive tree", "celebrate", col(`<path d="M44 80h12v10H44z" fill="#A9785A"/><path d="M50 14L22 50h12L16 80h68L66 50h12z" fill="#6F8D6C"/><g stroke="none"><circle cx="40" cy="58" r="4" fill="#E46B6B"/><circle cx="60" cy="66" r="4" fill="#EDB24A"/><circle cx="54" cy="44" r="3.5" fill="#A9C8E8"/><circle cx="34" cy="72" r="3.5" fill="#F2A7A0"/></g><path d="M50 4l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#EDB24A"/>`)],
  ["c-lantern", "Lantern", "celebrate", col(`<path d="M50 12v8M44 84h12M50 84v10" fill="none"/><path d="M36 26c-14 10-14 40 0 50h28c14-10 14-40 0-50z" fill="#E46B6B"/><path d="M34 20h32v6H34zM34 76h32v6H34z" fill="#EDB24A"/><path d="M50 26v50M42 28c-6 10-6 36 0 46M58 28c6 10 6 36 0 46" fill="none" stroke="#EDB24A" stroke-width="2"/>`)],
  ["c-confetti", "Confetti", "celebrate", `<svg viewBox="0 0 100 100" stroke-linecap="round">${[["#E46B6B", 20, 24, 30], ["#EDB24A", 48, 18, -20], ["#A9C8E8", 74, 28, 40], ["#A3BFA0", 30, 52, -40], ["#BBA8DE", 60, 48, 15], ["#F2A7A0", 80, 64, -30], ["#EDB24A", 22, 78, 50], ["#A9C8E8", 50, 80, -10], ["#E46B6B", 70, 86, 25]].map(([c, x, y, r]) => `<rect x="${x - 6}" y="${y - 2.5}" width="12" height="5" rx="1.5" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join("")}<circle cx="38" cy="34" r="3" fill="#BBA8DE"/><circle cx="64" cy="66" r="3" fill="#A3BFA0"/><circle cx="86" cy="42" r="3" fill="#F2A7A0"/></svg>`],
];

/* ---------- one flat, themed list ---------- */
const STICKERS = [];
for (const [style, set] of [["ink", STICKER_SETS.ink], ["colour", STICKER_SETS.colour]])
  for (const [id, name, svg] of set.items) STICKERS.push({ id, name, svg, style, theme: THEME_OF[id] || "planner" });
for (const [id, name, theme, body] of MORE_INK) STICKERS.push({ id, name, theme, style: "ink", svg: ink(body) });
for (const [id, name, theme, svg] of MORE_COLOUR) STICKERS.push({ id, name, theme, style: "colour", svg });
for (const s of STICKERS) STICKER_BY_ID[s.id] = s;
