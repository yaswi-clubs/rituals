"use strict";
/* =========================================================
   Journal: pages built from templates, an Index, a library.
   A page: {id, tpl, title, period, created, data:{blockKey: value}}
   period: "" | "YYYY-MM-DD" (day) | "W:YYYY-MM-DD" (week, Monday) | "YYYY-MM" | "YYYY"
   ========================================================= */

const COLLECTIONS = ["Planning", "Trackers", "Reflection", "Lists", "Travel", "Hobbies"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MOOD_SCALE = [
  { v: 5, label: "bright", c: "#EDB24A" },
  { v: 4, label: "good", c: "#A3BFA0" },
  { v: 3, label: "okay", c: "#A9C8E8" },
  { v: 2, label: "low", c: "#BBA8DE" },
  { v: 1, label: "drained", c: "#8D97B5" },
];
const PROMPTS = [
  "What gave you energy today, and what took it?",
  "What would make tomorrow feel lighter?",
  "Something small you noticed and liked.",
  "What are you avoiding, and what's the smallest first step?",
  "When did you feel most like yourself this week?",
  "What would you tell a friend in your exact situation?",
  "A conversation you keep replaying. What do you wish you'd said?",
  "What are you looking forward to, however small?",
  "What did you learn this month that you want to keep?",
  "Which part of your routine is working? Which isn't?",
  "What does a good enough day look like right now?",
  "Who made your week better, and do they know?",
  "What's one thing you can let go of this week?",
  "Describe a place where you feel calm. What makes it calm?",
  "What did you do today that past you would be proud of?",
  "What's taking up space in your head that could go on paper instead?",
];

/* ---------- template library ---------- */
const T = (id, group, name, desc, icon, period, blocks, carry = []) => ({ id, group, name, desc, icon, period, blocks, carry });
const TEMPLATES = [
  // Planning
  T("blank", "Planning", "Blank page", "Just the dot grid. Write, draw or add stickers.", "pencil", "", []),
  T("rituals", "Planning", "Daily rituals", "Morning and evening routine pages for any dates, ahead or back.", "c-sun", "special", []),
  T("daily-log", "Planning", "Daily log", "A quick list of tasks and notes for the day.", "pencil", "day", [
    { k: "log", type: "bullets", tape: "sage", label: "Log" },
    { k: "notes", type: "area", label: "Notes", rows: 4 }]),
  T("weekly", "Planning", "Weekly spread", "Seven days at a glance with a focus for the week.", "c-note", "week", [
    { k: "focus", type: "text", label: "Focus this week", ph: "one thing that matters most" },
    { k: "days", type: "week", tape: "marigold", label: "The week" },
    { k: "notes", type: "area", label: "Notes", rows: 3 }]),
  T("monthly-cal", "Planning", "Monthly calendar", "A month grid with a note for any day.", "c-house", "month", [
    { k: "cal", type: "calendar", tape: "lilac", label: "Calendar" },
    { k: "goals", type: "bullets", label: "Goals this month" }]),
  T("cover", "Planning", "Monthly cover", "A title page for the month. Made for stickers.", "c-flower", "month", [
    { k: "cover", type: "cover" }]),
  T("future-log", "Planning", "Future log", "Six months ahead, for things that aren't this month.", "arrow", "month", [
    { k: "months", type: "months", n: 6 }]),
  // Trackers
  T("habits", "Trackers", "Habit tracker", "A month of ticks for up to six habits.", "c-star", "month", [
    { k: "grid", type: "tracker", mode: "month", seed: ["Water", "Move", "Read", "Outside", "No phone in bed"] }], ["grid"]),
  T("mood-month", "Trackers", "Mood month", "Colour each day by how it felt.", "c-good", "month", [
    { k: "px", type: "pixels", scope: "month" }]),
  T("year-pixels", "Trackers", "Year in pixels", "One square per day for the whole year.", "c-rainbow", "year", [
    { k: "px", type: "pixels", scope: "year" }]),
  T("sleep", "Trackers", "Sleep log", "Bed and wake times, with the hours worked out.", "c-moon", "month", [
    { k: "sleep", type: "perday", mode: "sleep" }]),
  T("water-steps", "Trackers", "Water and steps", "Glasses of water and a step count, day by day.", "c-tea", "month", [
    { k: "water", type: "perday", mode: "glasses", label: "Water (glasses)" },
    { k: "steps", type: "perday", mode: "number", label: "Steps" }]),
  T("savings", "Trackers", "Savings jar", "A goal, deposits, and a jar that fills up.", "c-coffee", "", [
    { k: "jar", type: "jar" }]),
  T("cleaning", "Trackers", "Cleaning rota", "Chores across the week. Starts fresh each week.", "c-house", "week", [
    { k: "rota", type: "tracker", mode: "week", seed: ["Kitchen surfaces", "Hoover", "Bathroom", "Bedding", "Bins out", "Laundry"] }], ["rota"]),
  // Reflection
  T("gratitude", "Reflection", "Gratitude log", "One thing you're grateful for, every day.", "c-heart", "month", [
    { k: "g", type: "perday", mode: "line", ph: "grateful for…" }]),
  T("one-line", "Reflection", "A line a day", "One sentence per day. Small, and it adds up.", "pencil", "month", [
    { k: "l", type: "perday", mode: "line", ph: "today in one line" }]),
  T("brain-dump", "Reflection", "Brain dump", "Empty your head onto the page, then sort it.", "c-cloud", "day", [
    { k: "dump", type: "area", label: "Everything on my mind", rows: 8 },
    { k: "next", type: "bullets", tape: "sage", label: "What I'll actually do" }]),
  T("prompt", "Reflection", "Journal prompt", "A question to write to. Shuffle for another.", "c-polaroid", "day", [
    { k: "p", type: "prompt" }]),
  T("month-review", "Reflection", "Monthly review", "Wins, lessons, memories and next month's focus.", "laurel", "month", [
    { k: "feel", type: "rating", label: "How did the month feel?" },
    { k: "wins", type: "area", tape: "marigold", label: "Wins", rows: 3 },
    { k: "lessons", type: "area", label: "Lessons", rows: 3 },
    { k: "mem", type: "area", tape: "lilac", label: "Top memories", rows: 3 },
    { k: "next", type: "text", label: "Next month's focus" }]),
  T("self-care", "Reflection", "Self-care menu", "Things that help, sorted by how much time you have.", "candle", "", [
    { k: "five", type: "checklist", tape: "sage", label: "Five minutes", seed: ["Step outside", "Stretch", "A glass of water", "Three slow breaths"] },
    { k: "half", type: "checklist", tape: "marigold", label: "Half an hour", seed: ["A walk", "A bath", "Read something", "Call a friend"] },
    { k: "long", type: "checklist", tape: "lilac", label: "A whole afternoon", seed: ["Somewhere green", "Cook something slow", "A long nap"] }]),
  // Lists
  T("books", "Hobbies", "Bookshelf", "Books to read and read, with a shelf that fills up.", "c-books", "", [
    { k: "shelf", type: "shelf" }]),
  T("watch", "Hobbies", "Watch list", "Films and series to watch, with ratings.", "c-star", "", [
    { k: "t", type: "table", cols: [{ k: "title", label: "Title", type: "text" }, { k: "kind", label: "Type", type: "select", opts: ["film", "series", "doc"] }, { k: "stars", label: "Rating", type: "stars" }] }]),
  T("meals", "Lists", "Meal plan", "The week's meals and the shopping list.", "c-strawberry", "week", [
    { k: "plan", type: "meals" },
    { k: "shop", type: "checklist", tape: "sage", label: "Shopping list", seed: [] }]),
  T("goals", "Lists", "Goals", "Goals with a by-when and the first steps.", "c-sun", "year", [
    { k: "t", type: "table", cols: [{ k: "goal", label: "Goal", type: "text" }, { k: "by", label: "By when", type: "text" }, { k: "done", label: "Done", type: "check" }] },
    { k: "why", type: "area", label: "Why these matter", rows: 3 }]),
  T("packing", "Travel", "Packing list", "Where you're off to, and what to pack.", "c-suitcase", "", [
    { k: "trip", type: "meta", fields: [{ k: "where", label: "to", ph: "where", wide: true }, { k: "when", label: "when", ph: "dates" }, { k: "weather", label: "weather", ph: "sun? rain?" }] },
    { k: "clothes", type: "checklist", tape: "marigold", label: "Clothes", seed: ["Tops", "Trousers", "Jumper", "Pyjamas", "Shoes"] },
    { k: "wash", type: "checklist", tape: "lilac", label: "Wash bag", seed: ["Toothbrush", "Toothpaste", "Skincare"] },
    { k: "tech", type: "checklist", tape: "sage", label: "Tech and documents", seed: ["Chargers", "Passport", "Tickets", "Cards"] }]),
  T("birthdays", "Lists", "Birthdays", "Every birthday, month by month.", "c-cake", "", [
    { k: "m", type: "months", fixed: true }]),
  T("wishlist", "Lists", "Wishlist", "Things you'd like, and whether you got them.", "c-heart", "", [
    { k: "t", type: "table", cols: [{ k: "item", label: "Item", type: "text" }, { k: "price", label: "Price", type: "text" }, { k: "got", label: "Got it", type: "check" }] }]),
  T("places", "Travel", "Places to go", "Places to visit, and why.", "c-mappin", "", [
    { k: "t", type: "table", cols: [{ k: "place", label: "Place", type: "text" }, { k: "why", label: "Why", type: "text" }, { k: "been", label: "Been", type: "check" }] }]),
  // travel
  T("trip", "Travel", "Trip planner", "Where, when, what's booked, and what to sort before you go.", "c-plane", "", [
    { k: "where", type: "text", label: "Where to", ph: "the place, or places" },
    { k: "when", type: "text", label: "When", ph: "dates" },
    { k: "book", type: "table", label: "Bookings", cols: [{ k: "what", label: "What", type: "text" }, { k: "ref", label: "Reference", type: "text" }, { k: "done", label: "Booked", type: "check" }] },
    { k: "before", type: "checklist", tape: "marigold", label: "Before we go", seed: ["Book travel", "Book somewhere to stay", "Travel insurance", "Check passports and visas", "Arrange care for pets or plants", "Set an out-of-office"] },
    { k: "notes", type: "area", label: "Notes", rows: 3 }]),
  T("itinerary", "Travel", "Itinerary", "Day by day: the plan and where you'll be.", "c-mappin", "", [
    { k: "t", type: "table", cols: [{ k: "day", label: "Day", type: "text" }, { k: "plan", label: "Plan", type: "text" }, { k: "where", label: "Where", type: "text" }, { k: "done", label: "Done", type: "check" }] }]),
  T("tripbudget", "Travel", "Trip budget", "What it costs, and what's paid.", "c-suitcase", "", [
    { k: "budget", type: "text", label: "Budget", ph: "how much in total" },
    { k: "t", type: "table", cols: [{ k: "item", label: "Item", type: "text" }, { k: "cost", label: "Cost", type: "text" }, { k: "paid", label: "Paid", type: "check" }] },
    { k: "spent", type: "text", label: "Spent so far" }]),
  T("travelday", "Travel", "Travel day", "A day away: where you were, the highlights, and a sketch.", "c-camera", "day", [
    { k: "where", type: "text", label: "Where I am", ph: "town, city, or somewhere in between" },
    { k: "high", type: "bullets", tape: "sage", label: "Highlights" },
    { k: "ate", type: "text", label: "Best thing I ate" },
    { k: "sketch", type: "sketch", label: "Sketch, or stick a ticket here", ph: "Draw here with the Pencil, or add a sticker" },
    { k: "felt", type: "rating", label: "How was today?" }]),
  T("visited", "Travel", "Places I've been", "Everywhere you've been, and how you'd rate it.", "mountain", "", [
    { k: "t", type: "table", cols: [{ k: "place", label: "Place", type: "text" }, { k: "when", label: "When", type: "text" }, { k: "stars", label: "Rating", type: "stars" }] }]),
  // hobbies: a few shapes that fit most hobbies, rather than a page per hobby
  T("project", "Hobbies", "Project tracker", "For anything you're making: materials, steps, and how far along it is.", "c-clip", "", [
    { k: "what", type: "text", label: "What I'm making", ph: "a jumper, a shelf, a quilt…" },
    { k: "by", type: "text", label: "Started, and done by", ph: "dates, if it helps" },
    { k: "mat", type: "checklist", tape: "marigold", label: "Materials", seed: [] },
    { k: "steps", type: "checklist", tape: "sage", label: "Steps", seed: [] },
    { k: "sketch", type: "sketch", label: "Sketch or pattern", ph: "Draw here with the Pencil, or add a sticker" },
    { k: "notes", type: "area", label: "Notes", rows: 3 }]),
  T("practice", "Hobbies", "Practice log", "Music, a language, a sport: each session, how long, and what you worked on.", "clock", "", [
    { k: "goal", type: "text", label: "Working towards", ph: "a piece, a level, a distance…" },
    { k: "t", type: "table", cols: [{ k: "date", label: "Date", type: "text" }, { k: "mins", label: "Minutes", type: "text" }, { k: "what", label: "What I worked on", type: "text" }] },
    { k: "next", type: "bullets", tape: "lilac", label: "Next time" }]),
  T("recipe", "Hobbies", "Recipe card", "Ingredients to tick off, the method, and how it turned out.", "c-noodles", "", [
    { k: "serves", type: "text", label: "Serves, and time", ph: "4 people, 40 minutes" },
    { k: "ing", type: "checklist", tape: "marigold", label: "Ingredients", seed: [] },
    { k: "method", type: "area", label: "Method", rows: 6 },
    { k: "rate", type: "rating", label: "How it turned out" },
    { k: "tweak", type: "text", label: "Next time", ph: "less salt, double the garlic…" }]),
  T("garden", "Hobbies", "Garden planner", "What to sow, plant and harvest, month by month.", "c-seedling", "", [
    { k: "buy", type: "checklist", tape: "sage", label: "Seeds and plants to get", seed: [] },
    { k: "m", type: "months", fixed: true }]),
];
const TPL = Object.fromEntries(TEMPLATES.map(t => [t.id, t]));

/* ---------- periods ---------- */
function currentPeriod(kind, k = todayKey()) {
  if (kind === "day") return k;
  if (kind === "week") return "W:" + mondayOf(k);
  if (kind === "month") return k.slice(0, 7);
  if (kind === "year") return k.slice(0, 4);
  return "";
}
function periodKind(p) { if (!p) return ""; if (p.startsWith("W:")) return "week"; if (p.length === 10) return "day"; if (p.length === 7) return "month"; return "year"; }
function periodLabel(p) {
  const kind = periodKind(p);
  if (kind === "day") return parseKey(p).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long" });
  if (kind === "week") { const m = p.slice(2), s = addDays(m, 6); return `Week ${isoWeek(m)}, ${parseKey(m).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} to ${parseKey(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`; }
  if (kind === "month") return MONTHS[+p.slice(5, 7) - 1] + " " + p.slice(0, 4);
  if (kind === "year") return p;
  return "";
}
function nextPeriod(p) {
  const kind = periodKind(p);
  if (kind === "day") return addDays(p, 1);
  if (kind === "week") return "W:" + addDays(p.slice(2), 7);
  if (kind === "month") { let y = +p.slice(0, 4), m = +p.slice(5, 7) + 1; if (m > 12) { m = 1; y++; } return y + "-" + pad(m); }
  if (kind === "year") return String(+p + 1);
  return "";
}
function shiftMonth(ym, n) { let y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + "-" + pad(m + 1); }
const daysIn = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
const dayKey = (ym, d) => ym + "-" + pad(d);
const isoDowOf = (ym, d) => isoDow(dayKey(ym, d));

/* ---------- page CRUD ---------- */
function createPage(tplId, period) {
  const t = TPL[tplId];
  const p = { id: uid(), tpl: tplId, title: t.name, period: period ?? currentPeriod(t.period), created: new Date().toISOString(), data: {} };
  S.pages.push(p); save(); return p;
}
function carryForward(p) {
  const t = TPL[p.tpl], np = createPage(p.tpl, nextPeriod(p.period));
  np.title = p.title;
  for (const k of t.carry) {
    const d = p.data[k]; if (!d) continue;
    if (d.rows) np.data[k] = { rows: [...d.rows], marks: {} };
    else if (Array.isArray(d)) np.data[k] = d.map(x => ({ ...x, done: false }));
  }
  save(); return np;
}
const pageById = id => S.pages.find(p => p.id === id);
const D = (p, k, init) => (p.data[k] === undefined ? (p.data[k] = init) : p.data[k]);

/* ---------- views ---------- */
function renderJournal() {
  const items = bookItems(), arranging = !!ui.arrange, today = todayKey();
  const pno = r => { const l = locOf(r); return l > 0 ? l : ""; };
  const icon = id => (STICKER_BY_ID[id] || STICKER_BY_ID.sparkles).svg;
  const iconFor = it => it.kind === "front" ? icon(it.icon) : it.kind === "week" ? icon("sun") : it.kind === "day" ? icon("c-sun") : icon((TPL[it.tpl] || {}).icon);
  const groupFor = it => it.kind === "front" ? "front" : (it.kind === "week" || it.kind === "day") ? "rituals" : ((TPL[it.tpl] || {}).group || "").toLowerCase();
  let h = `<header class="jhead"><h1 class="brush">Index</h1>
      <span class="jhead-btns"><button class="btn ${arranging ? "" : "quiet"}" data-a="j-arrange" aria-pressed="${arranging}">${arranging ? "Done" : "Arrange"}</button></span></header>
    <div class="squiggle" aria-hidden="true"></div>
    ${!arranging && !S.settings.ixHeld && items.length > 1 ? `<p class="small muted ix-holdhint">Tip: press and hold an entry to move it.</p>` : ""}
    <ul class="idx idx-front"><li><a class="idx-row" href="#cover"><span class="idx-ico">${icon("book")}</span><span class="idx-t">Cover<span class="idx-sub">design it in settings</span></span><span class="idx-p"></span></a></li></ul>`;
  if (arranging) h += `<p class="small muted">Drag the handle or use the arrows. Every page can move, including today's. The book, its page numbers and page turns follow this order.</p>`;
  h += `<ol class="idx idx-items ${arranging ? "arranging" : ""}">`;
  const slot = (key, title, pos = "after") => `<li class="ix-slot"><button data-a="j-insert-at" data-v="${esc(key)}" data-pos="${pos}" aria-label="Add a page ${pos} ${esc(title)}"><span>+ add a page here</span></button></li>`;
  if (items.length) h += slot(items[0].key, items[0].title, "before");
  if (arranging) {
    items.forEach((it, i) => {
      const first = it.pages[0].route, isToday = it.key === "day:" + today;
      const canRemove = it.key !== "front:index", del = it.kind === "page";
      const inner = `<span class="idx-ico">${iconFor(it)}</span><span class="idx-t">${esc(it.title)}${isToday ? ` <span class="todaytag">today</span>` : ""}<span class="idx-sub">${esc(it.sub || "")}</span></span><span class="idx-p">p. ${pno(first)}</span>`;
      h += `<li class="ix grp-${groupFor(it)} ${isToday ? "is-today" : ""}" data-key="${esc(it.key)}"><span class="ix-handle" data-drag="${esc(it.key)}" aria-hidden="true">⋮⋮</span><span class="idx-row is-static">${inner}</span>
        <span class="ix-move"><button data-a="j-mv" data-v="${esc(it.key)}" data-n="${i - 1}" ${i ? "" : "disabled"} aria-label="Move ${esc(it.title)} up">&uarr;</button><button data-a="j-mv" data-v="${esc(it.key)}" data-n="${i + 1}" ${i < items.length - 1 ? "" : "disabled"} aria-label="Move ${esc(it.title)} down">&darr;</button>
        <button data-a="j-rm" data-v="${esc(it.key)}" ${canRemove ? "" : `disabled title="The Index stays in the book: the Journal tab opens it"`} aria-label="${del ? "Delete" : "Remove"} ${esc(it.title)}">&times;</button></span>
</li>` + slot(it.key, it.title);
    });
  } else {
    // Index entries in book order. Runs of ritual days read as one line.
    const fmt = d => parseKey(d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    const build = splitMonths => {
      const out = [];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.kind === "day") {
          let j2 = i;
          while (j2 + 1 < items.length && items[j2 + 1].kind === "day" && items[j2 + 1].date === addDays(items[j2].date, 1)
            && (!splitMonths || items[j2 + 1].date.slice(0, 7) === it.date.slice(0, 7))) j2++;
          const run = items.slice(i, j2 + 1), a = run[0], z = run[run.length - 1], hasToday = run.some(x => x.date === today);
          const target = hasToday ? "day/" + today : a.pages[0].route;
          out.push({ month: a.date.slice(0, 7), first: a.pages[0].route, last: z.pages[z.pages.length - 1].route, today: hasToday,
            html: `<li class="ix grp-rituals" data-hold="${esc(run.map(x => x.key).join(" "))}"><a class="idx-row" href="#${target}"><span class="idx-ico">${iconFor(a)}</span><span class="idx-t">Rituals${hasToday ? ` <span class="todaytag">today</span>` : ""}<span class="idx-sub">${run.length > 1 ? `${fmt(a.date)} to ${fmt(z.date)}` : fmt(a.date)}</span></span><span class="idx-p">${run.length > 1 ? `pp. ${pno(a.pages[0].route)}–${pno(z.pages[0].route)}` : "p. " + pno(a.pages[0].route)}</span></a></li>` + slot(z.key, z.title + "'s rituals") });
          i = j2; continue;
        }
        const first = it.pages[0].route;
        const pg = it.kind === "page" ? pageById(it.id) : null, pk = pg ? periodKind(pg.period) : null;
        const month = it.kind === "front" ? null : pk === "" ? "C" : pk === "year" ? "Y" + pg.period
          : (it.kind === "week" || pk === "week") ? addDays(it.date, 3).slice(0, 7) : (it.date || "").slice(0, 7);
        out.push({ month, first, last: it.pages[it.pages.length - 1].route, today: false,
          html: `<li class="ix grp-${groupFor(it)}" data-hold="${esc(it.key)}"><a class="idx-row" href="#${first}"><span class="idx-ico">${iconFor(it)}</span><span class="idx-t">${esc(it.title)}<span class="idx-sub">${esc(it.sub || "")}</span></span><span class="idx-p">p. ${pno(first)}</span></a></li>` + slot(it.key, it.title) });
      }
      // front pages belong with whatever is around them
      let prev = null; for (const e of out) { if (e.month && /^\d{4}-\d{2}$/.test(e.month)) prev = e.month; else if (!e.month) e.month = prev; }
      return out;
    };
    // Collections (pages with no date: lists, colouring, trackers for any time) get their own
    // section after the front pages, whatever the length; they're reference pages you come back to.
    const collSec = list => {
      if (!list.length) return "";
      const isOpen = open("coll", !(list.length > 6 && entries.length > IX_FOLD));
      return `<li class="ix-sec ix-coll"><details ${isOpen ? "open" : ""}><summary class="ix-sum" data-a="j-ixsec" data-v="coll" aria-expanded="${isOpen}">
        <span class="ix-sum-t">Collections</span><span class="ix-sum-n">${list.length} ${list.length === 1 ? "page" : "pages"}, for any time</span><span class="idx-p"></span></summary>
        ${isOpen ? `<ol class="idx idx-items">${list.map(e => e.html).join("")}</ol>` : ""}</details></li>`;
    };
    const open = (key, dflt) => ui.ixOpen && key in ui.ixOpen ? ui.ixOpen[key] : dflt;
    const IX_HEAD = 12, IX_FOLD = 24;
    let entries = build(false);
    const coll = entries.filter(e => e.month === "C");
    entries = entries.filter(e => e.month !== "C");
    const lead = entries.findIndex(e => e.month);                 // front pages come first
    const head = lead < 0 ? entries : entries.slice(0, lead);
    const months = new Set(entries.map(e => e.month).filter(m => m && m[0] !== "Y"));
    // One phone screen holds about a dozen rows. Past that, month headings help you scan;
    // past two screens, months away from now fold away; across years, past years fold too.
    if (entries.length <= IX_HEAD || months.size < 2) h += head.map(e => e.html).join("") + collSec(coll) + entries.slice(head.length).map(e => e.html).join("");
    else {
      entries = build(true).filter(e => e.month !== "C");
      const fold = entries.length > IX_FOLD, cur = today.slice(0, 7), next = shiftMonth(cur, 1), curY = today.slice(0, 4);
      const yearOf = m => !m ? "" : m[0] === "Y" ? m.slice(1) : m.slice(0, 4);
      const years = new Set(entries.map(e => yearOf(e.month)).filter(Boolean));
      const secs = [];
      const byMonth = new Map(), loose = [];
      for (const e of entries) { if (!e.month) { loose.push(e); continue; } if (!byMonth.has(e.month)) byMonth.set(e.month, []); byMonth.get(e.month).push(e); }
      const sortKey = m => m[0] === "Y" ? m.slice(1) + "-00" : m;
      if (loose.length) secs.push({ month: null, rows: loose });
      for (const m of [...byMonth.keys()].sort((a, b) => sortKey(a).localeCompare(sortKey(b)))) secs.push({ month: m, rows: byMonth.get(m) });
      const pages = rows => { const ns = rows.flatMap(e => [pno(e.first), pno(e.last)]).filter(Boolean); if (!ns.length) return ""; const a = Math.min(...ns), z = Math.max(...ns); return a !== z ? `pp. ${a}–${z}` : `p. ${a}`; };
      const monthName = m => parseKey(m + "-01").toLocaleDateString("en-GB", years.size > 1 || m.slice(0, 4) !== curY ? { month: "long", year: "numeric" } : { month: "long" });
      const secHtml = sec => {
        if (!sec.month) return sec.rows.map(e => e.html).join("");
        if (sec.month[0] === "Y") {
          const y = sec.month.slice(1), k = "w" + y, isOpen = open(k, !fold || y === curY);
          return `<li class="ix-sec ix-whole"><details ${isOpen ? "open" : ""}><summary class="ix-sum" data-a="j-ixsec" data-v="${k}" aria-expanded="${isOpen}">
            <span class="ix-sum-t">${y}, the whole year</span><span class="ix-sum-n">${sec.rows.length} ${sec.rows.length === 1 ? "page" : "pages"}</span><span class="idx-p">${pages(sec.rows)}</span></summary>
            ${isOpen ? `<ol class="idx idx-items">${sec.rows.map(e => e.html).join("")}</ol>` : ""}</details></li>`;
        }
        const k = "m" + sec.month, isNow = sec.month === cur || sec.rows.some(e => e.today);
        const isOpen = open(k, !fold || isNow || sec.month === next);
        return `<li class="ix-sec ${isNow ? "is-now" : ""}"><details ${isOpen ? "open" : ""}><summary class="ix-sum" data-a="j-ixsec" data-v="${k}" aria-expanded="${isOpen}">
          <span class="ix-sum-t">${esc(monthName(sec.month))}${isNow ? ` <span class="todaytag">now</span>` : ""}</span><span class="ix-sum-n">${sec.rows.length} ${sec.rows.length === 1 ? "entry" : "entries"}</span><span class="idx-p">${pages(sec.rows)}</span></summary>
          ${isOpen ? `<ol class="idx idx-items">${sec.rows.map(e => e.html).join("")}</ol>` : ""}</details></li>`;
      };
      // front pages, then Collections, then the dated sections
      let x0 = 0; while (x0 < secs.length && !secs[x0].month) { h += secHtml(secs[x0]); x0++; }
      h += collSec(coll);
      const firstDated = secs.findIndex(sec => sec.month), nowAt = secs.findIndex(sec => sec.month === cur || sec.rows.some(e => e.today));
      // fold whole years other than this one once the index is long and spans years
      for (let x = x0; x < secs.length;) {
        if (fold && x === firstDated && nowAt - firstDated > 3) h += `<li class="ix-now"><button class="linkbtn" data-a="j-ixnow">Go to this month</button></li>`;
        const y = yearOf(secs[x].month);
        if (!fold || years.size < 2 || !y || y === curY || y === next.slice(0, 4)) { h += secHtml(secs[x]); x++; continue; }
        let z = x; while (z + 1 < secs.length && yearOf(secs[z + 1].month) === y) z++;
        const group = secs.slice(x, z + 1), rows = group.flatMap(g => g.rows), k = "y" + y, isOpen = open(k, false);
        h += `<li class="ix-sec ix-year"><details ${isOpen ? "open" : ""}><summary class="ix-sum" data-a="j-ixsec" data-v="${k}" aria-expanded="${isOpen}">
          <span class="ix-sum-t">${y}</span><span class="ix-sum-n">${(n => `${n} ${n === 1 ? "month" : "months"}`)(group.filter(g => g.month && g.month[0] !== "Y").length)}, ${rows.length} ${rows.length === 1 ? "entry" : "entries"}</span><span class="idx-p">${pages(rows)}</span></summary>
          ${isOpen ? `<ol class="idx idx-items">${group.map(secHtml).join("")}</ol>` : ""}</details></li>`;
        x = z + 1;
      }
    }
  }
  h += `</ol>`;
  const hidden = hiddenItems();
  if (hidden.length) h += `<details class="removed" ${arranging ? "open" : ""}><summary>Removed from the book (${hidden.length})</summary><ul class="rows">${hidden.map(it =>
      `<li class="jrow"><span class="idx-ico">${iconFor(it)}</span><span>${esc(it.title)} <span class="small muted">${esc(it.sub || "")}</span></span><button class="linkbtn" data-a="j-unhide" data-v="${esc(it.key)}">put back</button></li>`).join("")}</ul></details>`;
  const binned = purgeBin().length;
  if (binned) h += `<details class="removed bin" ${ui.binOpen ? "open" : ""}><summary data-bin="toggle">Recently deleted (${binned})</summary>${ui.binOpen ? binList("index") : ""}</details>`;
  h += `<div class="btns"><details class="end-adds"><summary class="btn">+ New page</summary><div class="newmenu" role="menu"><button role="menuitem" data-a="j-blank" data-v="end">Blank page</button><button role="menuitem" data-a="j-lib">From the library</button></div></details>${arranging && S.order ? `<button class="btn quiet" data-a="j-order-reset">Back to date order</button>` : ""}</div>`;
  app.innerHTML = h;
}
const tapeFor = g => ({ Planning: "morning", Trackers: "tasks", Reflection: "evening", Lists: "morning alt", Travel: "tasks alt", Hobbies: "morning", Colouring: "evening alt" }[g])
  || ["morning", "tasks", "evening"][Math.max(0, COLLECTIONS.indexOf(g)) % 3];   // a new group always gets tape

const PERIOD_WORD = { day: "day", week: "week", month: "month", year: "year" };
function periodDate(p) { const k = periodKind(p); return k === "day" ? p : k === "week" ? p.slice(2) : k === "month" ? p + "-01" : k === "year" ? p + "-01-01" : todayKey(); }
function stepPeriod(p, n) {
  const k = periodKind(p);
  if (k === "day") return addDays(p, n);
  if (k === "week") return "W:" + addDays(p.slice(2), 7 * n);
  if (k === "month") return shiftMonth(p, n);
  if (k === "year") return String(+p + n);
  return p;
}
function periodPicker(id, kind, value) {
  const now = currentPeriod(kind), rel = value === now ? "this " + PERIOD_WORD[kind] : value < now ? "past" : "ahead";
  return `<div class="pp" role="group" aria-label="Choose the ${PERIOD_WORD[kind]}">
    <button class="iconbtn" data-pp="${id}" data-n="-1" aria-label="Earlier ${PERIOD_WORD[kind]}">&lsaquo;</button>
    <span class="pp-label"><span class="brush">${esc(periodLabel(value))}</span><span class="pp-rel">${rel}</span></span>
    <button class="iconbtn" data-pp="${id}" data-n="1" aria-label="Later ${PERIOD_WORD[kind]}">&rsaquo;</button>
    <label class="pp-pick"><span class="sr">Pick a date</span><input type="date" class="line" data-ppdate="${id}" data-kind="${kind}" value="${periodDate(value)}"></label>
    ${value !== now ? `<button class="linkbtn" data-pp="${id}" data-n="0">this ${PERIOD_WORD[kind]}</button>` : ""}
  </div>`;
}
function renderLibrary() {
  let h = `<header class="jhead"><button class="iconbtn" data-a="j-libclose" aria-label="Back to the journal">&lsaquo;</button><h1 class="brush">Library</h1><span></span></header>
    <p class="muted">Pick a template. Dated pages ask which day, week, month or year they're for, so you can plan ahead or fill in the past.</p>`;
  if (ui.insert) {
    const opts = ui.insert.after ? [["before", "Before"], ["after", "After"], ["date", "By date"]] : [["date", "By date"], ["end", "At the end"]];
    const say = { before: `before ${ui.insert.title}`, after: `after ${ui.insert.title}`, date: "where its date falls in the book", end: "at the end of the book" }[ui.insert.pos];
    h += `<div class="ins-banner"><span class="ins-where">Where</span>
      <span class="seg" role="group" aria-label="Where the new page goes">${opts.map(([v, l]) => `<button data-a="j-inspos" data-v="${v}" aria-pressed="${ui.insert.pos === v}">${l}</button>`).join("")}</span>
      <span class="ins-say">The new page goes ${esc(say)}.</span></div>`;
  }
  for (const g of COLLECTIONS) {
    h += `<div class="sechead"><h2 class="tape ${tapeFor(g)}">${g}</h2></div><div class="lib">`;
    for (const t of TEMPLATES.filter(t => t.group === g)) {
      const open = ui.libPick === t.id;
      h += `<button class="lib-card ${open ? "is-open" : ""}" data-a="j-new" data-v="${t.id}" aria-expanded="${open}"><span class="lib-ico">${(STICKER_BY_ID[t.icon] || STICKER_BY_ID.sparkles).svg}</span>
        <span class="lib-name">${esc(t.name)}</span><span class="lib-desc">${esc(t.desc)}</span>${t.period && t.period !== "special" ? `<span class="lib-when">dated by ${PERIOD_WORD[t.period]}</span>` : ""}</button>`;
      if (open) h += libPanel(t);
    }
    h += `</div>`;
  }
  app.innerHTML = h;
}
function libPanel(t) {
  if (t.id === "rituals") {
    const r = ui.ritRange || [mondayOf(todayKey()), addDays(mondayOf(todayKey()), 6)];
    return `<div class="lib-panel"><p class="brush">Add ritual pages</p><p class="small muted">One page per day, plus a tracker for each week. Days already in the book are left as they are.</p>
      <div class="two"><label class="field"><span>From</span><input type="date" class="line" data-rit="0" value="${r[0]}"></label><label class="field"><span>To</span><input type="date" class="line" data-rit="1" value="${r[1]}"></label></div>
      <div class="btns"><button class="btn" data-a="j-ritadd">Add to the book</button><button class="btn quiet" data-a="j-libcancel">Cancel</button></div></div>`;
  }
  const pr = predictPlacement(t.id, ui.ppLib);
  return `<div class="lib-panel"><p class="brush">${esc(t.name)} for</p>${periodPicker("lib", t.period, ui.ppLib)}
    <p class="small muted ins-predict">It'll be page ${pr.page}${pr.after ? `, after ${esc(pr.after)}` : ""}.</p>
    <div class="btns"><button class="btn" data-a="j-create" data-v="${t.id}">Add page</button><button class="btn quiet" data-a="j-libcancel">Cancel</button></div></div>`;
}
function renderPage() {
  const p = pageById(ui.pageId);
  if (!p) { app.innerHTML = `<p>That page isn't in this journal any more. <a href="#index">Back to the index</a></p>`; return; }
  const t = TPL[p.tpl];
  if (p.tpl === "blank") {   // a true blank page: no title, no lines, just paper (the Index still calls it by its name)
    app.innerHTML = `<div class="blankpage" aria-label="Blank page"></div><div class="savedmark" id="savedmark" aria-live="polite"></div>`;
    return;
  }
  let h = `<header class="jhead"><a class="iconbtn" href="#index" aria-label="Back to the index">&lsaquo;</a><span class="pmeta">${esc(periodLabel(p.period))}</span><span></span></header>
    <label class="sr" for="ptitle">Page title</label>
    <input id="ptitle" class="ptitle brush" data-pf="title" value="${esc(p.title)}" maxlength="60">
    <div class="squiggle" aria-hidden="true"></div>`;
  for (const b of t.blocks) h += blockShell(p, b);
  h += `<div class="savedmark" id="savedmark" aria-live="polite"></div>`;
  app.innerHTML = h;
}

/* ---------- page settings: one panel for every page ---------- */
const COG = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.1"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle cx="12" cy="12" r="6.4"/></svg>`;
function sheetItem() {
  const key = itemKeyForRoute(ui.psheet);
  return key && allItems().find(i => i.key === key);
}
function renderPageSheet() {
  const el = document.getElementById("pagesheet"); if (!el) return;
  if (!ui.psheet || ui.view !== "book") { el.hidden = true; el.innerHTML = ""; return; }
  const it = sheetItem(); if (!it) { ui.psheet = null; el.hidden = true; return; }
  const order = bookItems(), i = order.findIndex(x => x.key === it.key), l = locOf(it.pages[0].route);
  const prev = order[i - 1], next = order[i + 1], total = BOOK.length - 2;
  const p = it.kind === "page" ? pageById(it.id) : null, t = p && TPL[p.tpl];
  const kindName = { page: "page", day: "ritual page", week: "week tracker", front: "page" }[it.kind];
  let h = `<div class="ps-head"><div><p class="ps-kicker">More</p><p class="ps-title brush">${esc(it.title)}</p></div>
      <button class="iconbtn" data-ps="close" aria-label="Close">&times;</button></div>`;
  // one way into Settings, from the same ⋯ on every page
  h += `<section class="ps-sec ps-journal"><a class="ps-jset" href="#edit"><span class="ps-jset-t">Settings</span><span class="small muted">Look, cover, rituals, reminder and backups</span><span class="ps-jset-go" aria-hidden="true">›</span></a></section>`;
  // position
  h += `<section class="ps-sec"><h3 class="set-h first">Move this page</h3>
    <p class="ps-pos"><span class="ps-num">Page ${l} of ${total}</span>
      <span class="small muted">${prev ? `after ${esc(prev.title)}` : "at the start"}${next ? `, before ${esc(next.title)}` : ", at the end"}</span></p>
    <div class="btns ps-steps"><button class="btn quiet" data-ps="earlier" ${i > 0 ? "" : "disabled"}>&lsaquo; Earlier</button><button class="btn quiet" data-ps="later" ${i < order.length - 1 ? "" : "disabled"}>Later &rsaquo;</button>
      ${ui.psUndo ? `<button class="linkbtn" data-ps="undo">undo</button>` : ""}</div>
    <p><button class="linkbtn" data-ps="moveto" aria-expanded="${!!ui.psMove}">${ui.psMove ? "Hide the list" : "Move to a different spot&hellip;"}</button></p>`;
  if (ui.psMove) {
    h += `<div class="ps-move"><button class="ps-spot" data-ps="start" ${i === 0 ? "disabled" : ""}>At the start</button>
      ${order.filter(x => x.key !== it.key).map(x => `<button class="ps-spot" data-ps="after" data-v="${esc(x.key)}" ${prev && prev.key === x.key ? "disabled" : ""}>
        <span class="small muted">after</span> ${esc(x.title)}${x.kind === "day" ? "<span class='small muted'> rituals</span>" : ""}</button>`).join("")}
      ${it.kind !== "front" ? `<button class="ps-spot" data-ps="bydate">Back to where its date falls</button>` : ""}</div>`;
  }
  h += `</section>`;
  // date and next, for dated journal pages
  if (p && p.period && t.period !== "") {
    const v = ui.ppPage && ui.ppPage.id === p.id ? ui.ppPage.v : p.period;
    h += `<section class="ps-sec"><h3 class="set-h first">Date</h3>${periodPicker("page", periodKind(p.period), v)}
      ${v !== p.period ? `<div class="btns"><button class="btn" data-a="j-redate" data-p="${p.id}">Change to ${esc(periodLabel(v))}</button></div><p class="small muted">Ticks and notes stay with the dates they were written on.</p>` : ""}
      <h3 class="set-h">Next</h3><p><button class="btn quiet" data-a="j-next" data-p="${p.id}">Start ${esc(periodLabel(nextPeriod(p.period)))}</button></p>
      <p class="small muted">${t.carry.length ? "Carries over your rows and items, empty." : "A fresh page from the same template."}</p></section>`;
  }
  // remove or delete
  h += `<section class="ps-sec">`;
  if (it.key === "front:index") h += `<p class="small muted">The Index stays in the journal, because the Journal tab opens it. You can still move it.</p>`;
  else if (p) h += `<button class="btn quiet danger" data-a="j-deldo" data-p="${p.id}">Delete this page</button><p class="small muted">It goes to Recently deleted at the bottom of the Index, with its stickers and drawings, for ${binDays()} days.</p>`;
  else h += `<button class="btn quiet" data-ps="remove">Remove from the journal</button><p class="small muted">Its ${kindName === "ritual page" ? "ticks and notes" : "contents"} are kept. Put it back from the bottom of the Index.</p>`;
  h += `</section>`;
  el.innerHTML = h; el.hidden = false;
}
function closePageSheet() { ui.psheet = null; ui.psMove = false; ui.psUndo = null; ui.pdel = false; ui.ppPage = null; renderPageSheet(); }
document.addEventListener("click", e => {
  const b = e.target.closest("[data-ps]"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const it = sheetItem(); if (!it && b.dataset.ps !== "close") return;
  const keys = () => bookItems().map(x => x.key), remember = () => { ui.psUndo = Array.isArray(S.order) ? [...S.order] : "date"; };
  const moved = () => { save(); render(); const l = locOf(it.pages[0].route); toast(`Now page ${l}`); };
  switch (b.dataset.ps) {
    case "close": closePageSheet(); return;
    case "earlier": { remember(); const k = keys(); moveItem(it.key, k.indexOf(it.key) - 1); moved(); break; }
    case "later": { remember(); const k = keys(); moveItem(it.key, k.indexOf(it.key) + 1); moved(); break; }
    case "start": remember(); moveItem(it.key, 0); ui.psMove = false; moved(); break;
    case "after": { remember(); const k = keys().filter(x => x !== it.key); moveItem(it.key, k.indexOf(b.dataset.v) + 1); ui.psMove = false; moved(); break; }
    case "bydate": { remember(); if (Array.isArray(S.order)) S.order = S.order.filter(x => x !== it.key); ui.psMove = false; moved(); break; }
    case "undo": if (ui.psUndo === "date") delete S.order; else S.order = ui.psUndo; ui.psUndo = null; moved(); break;
    case "moveto": ui.psMove = !ui.psMove; break;
    case "remove": hideItem(it.key); closePageSheet(); render(); toast("Removed. Put it back from the bottom of the Index."); return;
  }
  renderPageSheet();
}, true);
function blockShell(p, b) {
  const head = b.label ? (b.tape ? `<div class="sechead"><h2 class="tape ${({ sage: "tasks", marigold: "morning", lilac: "evening" })[b.tape]}">${esc(b.label)}</h2></div>`
                                  : `<h3 class="plabel">${esc(b.label)}</h3>`) : "";
  return `<section class="blk blk-${b.type}" data-anc="b:${b.k}">${head}${(BLOCKS[b.type] || (() => ""))(p, b)}</section>`;
}

/* ---------- blocks ---------- */
const SIGS = ["open", "done", "moved", "dropped"];
const fid = (p, b, ...rest) => `data-p="${p.id}" data-b="${b.k}"` + rest.map((v, i) => ` data-${["i", "f"][i]}="${esc(v)}"`).join("");
const BLOCKS = {
  sketch: (p, b) => `<div class="sketch-box"><p class="small faint">${esc(b.ph || "")}</p></div>`,
  // a compact line of small labelled blanks, like the top of a hand-ruled list (same storage as text fields)
  meta: (p, b) => `<div class="metaline">${b.fields.map(f => `<label class="mf${f.wide ? " wide" : ""}"><span>${esc(f.label)}</span><input class="line" data-p="${p.id}" data-b="${f.k}" data-jt="text" value="${esc(D(p, f.k, ""))}" placeholder="${esc(f.ph || "")}" maxlength="60"></label>`).join("")}</div>`,
  text: (p, b) => `<input class="line" ${fid(p, b)} data-jt="text" value="${esc(D(p, b.k, ""))}" placeholder="${esc(b.ph || "")}" maxlength="200">`,
  area: (p, b) => `<textarea class="line area" ${fid(p, b)} data-jt="text" rows="${b.rows || 3}" placeholder="${esc(b.ph || "")}">${esc(D(p, b.k, ""))}</textarea>`,

  bullets: (p, b, key = b.k) => {
    const items = D(p, key, []);
    return `<ul class="rows">${items.map((it, i) => `<li class="jrow ${it.s}">
        <button class="sig" data-a="j-sig" data-p="${p.id}" data-b="${key}" data-i="${i}" aria-label="${esc(it.t || "item")}: ${SIGNAME[it.s]}">${SIG[it.s]}</button>
        <input class="line bare" data-p="${p.id}" data-b="${key}" data-i="${i}" data-jt="item" value="${esc(it.t)}" aria-label="Item text"></li>`).join("")}</ul>
      <form class="jadd" data-a="j-add" data-p="${p.id}" data-b="${key}"><span class="plus" aria-hidden="true">•</span><input class="line" placeholder="add a line" maxlength="160" aria-label="Add a line"></form>`;
  },

  checklist: (p, b) => {
    const items = D(p, b.k, (b.seed || []).map(t => ({ t, done: false })));
    return `<ul class="rows">${items.map((it, i) => `<li class="jrow ${it.done ? "done" : ""}">
        <button class="cbox" data-a="j-check" data-p="${p.id}" data-b="${b.k}" data-i="${i}" aria-pressed="${it.done}" aria-label="${esc(it.t)}">${wobblyBox(p.id + b.k + i, it.done ? "done" : "open")}</button>
        <input class="line bare" data-p="${p.id}" data-b="${b.k}" data-i="${i}" data-jt="citem" value="${esc(it.t)}" aria-label="Item text"></li>`).join("")}</ul>
      <form class="jadd" data-a="j-cadd" data-p="${p.id}" data-b="${b.k}"><span class="plus" aria-hidden="true">+</span><input class="line" placeholder="add an item" maxlength="120" aria-label="Add an item"></form>`;
  },

  table: (p, b) => {
    const rows = D(p, b.k, []);
    const cell = (c, r, i) => {
      const v = r[c.k];
      if (c.type === "check") return `<button class="cbox" data-a="j-tcheck" ${fid(p, b, i, c.k)} aria-pressed="${!!v}" aria-label="${c.label}">${wobblyBox(p.id + b.k + i + c.k, v ? "done" : "open")}</button>`;
      if (c.type === "stars") return `<span class="stars">${[1, 2, 3, 4, 5].map(n => `<button data-a="j-tstar" ${fid(p, b, i, c.k)} data-n="${n}" aria-label="${n} of 5" aria-pressed="${v === n}" class="${v >= n ? "on" : ""}">${v >= n ? "★" : "☆"}</button>`).join("")}</span>`;
      if (c.type === "select") return `<select class="line" data-jt="tcell" ${fid(p, b, i, c.k)} aria-label="${c.label}"><option value=""></option>${c.opts.map(o => `<option ${v === o ? "selected" : ""}>${o}</option>`).join("")}</select>`;
      return `<input class="line bare" data-jt="tcell" ${fid(p, b, i, c.k)} value="${esc(v || "")}" aria-label="${c.label}">`;
    };
    return `<table class="jtable"><thead><tr>${b.cols.map(c => `<th class="t-${c.type}">${esc(c.label)}</th>`).join("")}<th><span class="sr">Remove</span></th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr>${b.cols.map(c => `<td class="t-${c.type}">${cell(c, r, i)}</td>`).join("")}<td><button class="rm" data-a="j-trm" ${fid(p, b, i)} aria-label="Remove row">&times;</button></td></tr>`).join("")}</tbody></table>
      <p><button class="linkbtn" data-a="j-tadd" ${fid(p, b)}>+ add a row</button></p>`;
  },

  tracker: (p, b) => {
    const d = D(p, b.k, { rows: [...b.seed], marks: {} });
    const per = p.period;
    let cols, colLabel, rowsHtml = "";
    if (b.mode === "week") {
      const mon = per.slice(2);
      cols = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(mon, i));
      colLabel = c => DAYLETTER[isoDow(c)];
      rowsHtml = d.rows.map((r, ri) => `<tr><th class="label" scope="row">${esc(r)}</th>${cols.map(c => {
        const on = d.marks[ri + "|" + c];
        return `<td><button class="cbox" data-a="j-mark" data-p="${p.id}" data-b="${b.k}" data-i="${ri}" data-j="${c}" aria-pressed="${!!on}" aria-label="${esc(r)} ${c}">${wobblyBox(p.id + ri + c, on ? "done" : "open")}</button></td>`;
      }).join("")}</tr>`).join("");
      return `<table class="grid jgrid"><thead><tr><th class="label"></th>${cols.map(c => `<th>${colLabel(c)}</th>`).join("")}</tr></thead><tbody>${rowsHtml}</tbody></table>${rowEditor(p, b, d)}`;
    }
    // month: days down the page, habits across (fits a phone)
    const n = daysIn(per), today = todayKey();
    const head = `<tr><th></th>${d.rows.map(r => `<th class="vlab"><span>${esc(r)}</span></th>`).join("")}</tr>`;
    for (let day = 1; day <= n; day++) {
      const dk = dayKey(per, day);
      rowsHtml += `<tr class="${dk === today ? "is-today" : ""} ${isoDow(dk) >= 6 ? "wkend" : ""}"><th class="dlab">${day} <span class="faint">${DAYLETTER[isoDow(dk)]}</span></th>${d.rows.map((r, ri) => {
        const on = d.marks[ri + "|" + dk];
        return `<td><button class="cbox" data-a="j-mark" data-p="${p.id}" data-b="${b.k}" data-i="${ri}" data-j="${dk}" aria-pressed="${!!on}" aria-label="${esc(r)}, ${day}">${wobblyBox(p.id + ri + dk, on ? "done" : (dk > today ? "future" : "open"))}</button></td>`;
      }).join("")}</tr>`;
    }
    return `<table class="grid jgrid vgrid"><thead>${head}</thead><tbody>${rowsHtml}</tbody></table>${rowEditor(p, b, d)}`;
  },

  pixels: (p, b) => {
    const d = D(p, b.k, {});
    const legend = `<div class="legend px-legend">${MOOD_SCALE.map(m => `<span><i style="background:${m.c}"></i>${m.label}</span>`).join("")}</div>`;
    const sel = ui.pxSel && ui.pxSel.p === p.id ? ui.pxSel.d : null;
    const picker = sel ? `<div class="px-pick"><span>${esc(parseKey(sel).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }))}</span>
        ${MOOD_SCALE.map(m => `<button data-a="j-pxset" data-p="${p.id}" data-b="${b.k}" data-j="${sel}" data-n="${m.v}" aria-label="${m.label}" style="background:${m.c}" class="${d[sel] === m.v ? "on" : ""}"></button>`).join("")}
        <button class="linkbtn" data-a="j-pxset" data-p="${p.id}" data-b="${b.k}" data-j="${sel}" data-n="0">clear</button></div>` : `<p class="small faint">Tap a day to colour it.</p>`;
    const cellBtn = dk => { const v = d[dk], m = MOOD_SCALE.find(x => x.v === v);
      return `<button class="px ${sel === dk ? "sel" : ""} ${dk === todayKey() ? "today" : ""}" data-a="j-px" data-p="${p.id}" data-j="${dk}" style="${m ? `background:${m.c}` : ""}" aria-label="${dk}${m ? ", " + m.label : ""}"></button>`; };
    if (b.scope === "year") {
      const y = p.period;
      let h = `<div class="px-year"><span></span>${MONTHS.map(m => `<span class="px-mh">${m[0]}</span>`).join("")}`;
      for (let day = 1; day <= 31; day++) {
        h += `<span class="px-dh">${day}</span>`;
        for (let m = 1; m <= 12; m++) { const ym = y + "-" + pad(m); h += day <= daysIn(ym) ? cellBtn(dayKey(ym, day)) : `<span></span>`; }
      }
      return h + `</div>${picker}${legend}`;
    }
    const ym = p.period, lead = isoDowOf(ym, 1) - 1;
    let h = `<div class="px-month">${["M", "T", "W", "T", "F", "S", "S"].map(x => `<span class="px-mh">${x}</span>`).join("")}${"<span></span>".repeat(lead)}`;
    for (let day = 1; day <= daysIn(ym); day++) h += `<div class="px-cell">${cellBtn(dayKey(ym, day))}<span class="px-n">${day}</span></div>`;
    return h + `</div>${picker}${legend}`;
  },

  calendar: (p, b) => {
    const d = D(p, b.k, {}), ym = p.period, lead = isoDowOf(ym, 1) - 1, today = todayKey();
    const sel = ui.calSel && ui.calSel.p === p.id ? ui.calSel.d : null;
    let h = `<div class="cal">${["M", "T", "W", "T", "F", "S", "S"].map(x => `<span class="cal-h">${x}</span>`).join("")}${"<span></span>".repeat(lead)}`;
    for (let day = 1; day <= daysIn(ym); day++) {
      const dk = dayKey(ym, day), note = d[dk] || "";
      h += `<button class="cal-d ${dk === today ? "today" : ""} ${sel === dk ? "sel" : ""} ${isoDow(dk) >= 6 ? "wkend" : ""}" data-a="j-cal" data-p="${p.id}" data-j="${dk}" aria-label="${day}${note ? ": " + esc(note) : ""}">
        <span class="cal-n">${dk === today ? MINIRING : ""}${day}</span><span class="cal-note">${esc(note)}</span></button>`;
    }
    h += `</div>`;
    if (sel) h += `<label class="field"><span>${esc(parseKey(sel).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }))}</span>
      <input class="line" id="calinput" data-p="${p.id}" data-b="${b.k}" data-j="${sel}" data-jt="cal" value="${esc(d[sel] || "")}" maxlength="80" placeholder="what's on"></label>`;
    else h += `<p class="small faint">Tap a day to add a note.</p>`;
    return h;
  },

  week: (p, b) => {
    const mon = p.period.slice(2); let h = "";
    for (let i = 0; i < 7; i++) {
      const dk = addDays(mon, i);
      h += `<div class="wday ${dk === todayKey() ? "is-today" : ""}"><h3 class="plabel">${esc(parseKey(dk).toLocaleDateString("en-GB", { weekday: "long", day: "numeric" }))}</h3>${BLOCKS.bullets(p, b, b.k + ":" + i)}</div>`;
    }
    return h;
  },

  months: (p, b) => {
    let h = "";
    const list = b.fixed ? MONTHS.map((m, i) => ["m" + (i + 1), m]) :
      Array.from({ length: b.n }, (_, i) => { const ym = shiftMonth(p.period, i); return [ym, MONTHS[+ym.slice(5) - 1] + (ym.slice(0, 4) !== todayKey().slice(0, 4) ? " " + ym.slice(0, 4) : "")]; });
    list.forEach(([k, name], i) => {
      h += `<div class="sechead"><h2 class="tape ${["morning", "evening", "tasks"][i % 3]}">${esc(name)}</h2></div>${BLOCKS.bullets(p, b, b.k + ":" + k)}`;
    });
    return h;
  },

  perday: (p, b) => {
    const d = D(p, b.k, {}), ym = p.period, n = daysIn(ym), today = todayKey();
    let h = `<ol class="perday">`;
    for (let day = 1; day <= n; day++) {
      const dk = dayKey(ym, day), v = d[dk];
      const lab = `<span class="pd-d ${dk === today ? "is-today" : ""}">${day}<span class="faint"> ${DAYLETTER[isoDow(dk)]}</span></span>`;
      let field = "";
      if (b.mode === "line") field = `<input class="line bare" data-jt="pd" ${fid(p, b)} data-j="${dk}" value="${esc(v || "")}" placeholder="${dk === today ? esc(b.ph || "") : ""}" maxlength="140" aria-label="${day}">`;
      if (b.mode === "number") field = `<input class="line bare num" inputmode="numeric" data-jt="pd" ${fid(p, b)} data-j="${dk}" value="${esc(v || "")}" maxlength="7" aria-label="Steps on ${day}">`;
      if (b.mode === "glasses") field = `<span class="glasses">${[1, 2, 3, 4, 5, 6, 7, 8].map(g => `<button class="gl ${(v || 0) >= g ? "on" : ""}" data-a="j-glass" ${fid(p, b)} data-j="${dk}" data-n="${g}" aria-label="${g} glasses on ${day}"><svg viewBox="0 0 20 24" aria-hidden="true"><path d="M3 3h14l-2 18H5z"/>${(v || 0) >= g ? `<path class="w" d="M4.3 9h11.4l-1.4 11H5.7z"/>` : ""}</svg></button>`).join("")}</span>`;
      if (b.mode === "sleep") { const s = v || {}; const hrs = sleepHours(s.bed, s.wake);
        field = `<span class="sleep"><input type="time" class="line bare" data-jt="sleep" ${fid(p, b)} data-j="${dk}" data-f="bed" value="${esc(s.bed || "")}" aria-label="Bed time ${day}">
          <span class="faint">to</span><input type="time" class="line bare" data-jt="sleep" ${fid(p, b)} data-j="${dk}" data-f="wake" value="${esc(s.wake || "")}" aria-label="Wake time ${day}">
          <span class="hrs">${hrs ? hrs.toFixed(1) + "h" : ""}</span><span class="bar" style="width:${hrs ? Math.min(100, hrs / 10 * 100) : 0}%"></span></span>`; }
      h += `<li>${lab}${field}</li>`;
    }
    return h + `</ol>`;
  },

  prompt: (p, b) => {
    const d = D(p, b.k, { p: Math.floor(Math.random() * PROMPTS.length), a: "" });
    return `<div class="prompt"><p class="prompt-q brush">${esc(PROMPTS[d.p % PROMPTS.length])}</p>
      <button class="linkbtn" data-a="j-shuffle" ${fid(p, b)}>another prompt</button></div>
      <textarea class="line area" rows="8" data-jt="prompt" ${fid(p, b)} aria-label="Your answer">${esc(d.a)}</textarea>`;
  },

  rating: (p, b) => {
    const v = D(p, b.k, 0);
    return `<div class="energy">${[1, 2, 3, 4, 5].map(n => `<button class="e" data-a="j-rate" ${fid(p, b)} data-n="${n}" aria-pressed="${v === n}" aria-label="${n} of 5">${CIRCLE}${n}</button>`).join("")}<span class="small faint">&nbsp;1 rough, 5 great</span></div>`;
  },

  jar: (p, b) => {
    const d = D(p, b.k, { goal: "", name: "", entries: [] });
    const total = d.entries.reduce((s, e) => s + (parseFloat(e.amt) || 0), 0), goal = parseFloat(d.goal) || 0;
    const pct = goal ? Math.min(1, total / goal) : 0;
    const fillY = 88 - 62 * pct;
    return `<div class="jar">
      <svg viewBox="0 0 100 100" class="jar-svg" aria-hidden="true"><defs><clipPath id="jarclip-${p.id}"><path d="M28 28h44c4 0 6 3 6 7v46c0 5-3 8-8 8H30c-5 0-8-3-8-8V35c0-4 2-7 6-7z"/></clipPath></defs>
        <rect x="0" y="${fillY}" width="100" height="100" fill="var(--sage)" clip-path="url(#jarclip-${p.id})" opacity=".85"/>
        <path d="M28 28h44c4 0 6 3 6 7v46c0 5-3 8-8 8H30c-5 0-8-3-8-8V35c0-4 2-7 6-7z" fill="none" stroke="var(--ink)" stroke-width="2.4"/>
        <path d="M30 18h40v10H30z" fill="var(--marigold)" stroke="var(--ink)" stroke-width="2.4"/></svg>
      <div><p class="jar-num brush">£${total.toLocaleString("en-GB", { maximumFractionDigits: 2 })}${goal ? ` <span class="muted">of £${goal.toLocaleString("en-GB")}</span>` : ""}</p>
        <p class="small muted">${goal ? Math.round(pct * 100) + "% of the way" : "Set a goal to see the jar fill."}</p></div></div>
      <div class="two"><label class="field"><span>Saving for</span><input class="line" data-jt="jarf" ${fid(p, b)} data-f="name" value="${esc(d.name)}" maxlength="60"></label>
      <label class="field"><span>Goal (£)</span><input class="line" inputmode="decimal" data-jt="jarf" ${fid(p, b)} data-f="goal" value="${esc(d.goal)}" maxlength="9"></label></div>
      <h3 class="plabel">Deposits</h3><ul class="rows">${d.entries.map((e, i) => [e, i]).sort((a, b) => (a[0].date || "").localeCompare(b[0].date || "") || a[1] - b[1]).map(([e, i]) => `<li class="jrow jar-row"><span class="sig">+</span><span class="jar-what">£${esc(e.amt)} <span class="muted small">${esc(e.note || "")}</span></span>
        <input class="line bare jar-date" type="date" data-jt="jardate" ${fid(p, b, i)} value="${esc(e.date || "")}" aria-label="Date of the £${esc(e.amt)} deposit"><button class="rm" data-a="j-jrm" ${fid(p, b, i)} aria-label="Remove deposit">&times;</button></li>`).join("")}</ul>
      <form class="jadd jar-add" data-a="j-jadd" data-p="${p.id}" data-b="${b.k}"><input class="line ja-amt" name="amt" inputmode="decimal" placeholder="amount" maxlength="9" aria-label="Amount"><input class="line ja-date" type="date" name="date" value="${todayKey()}" aria-label="Date of the deposit"><input class="line ja-note" name="note" placeholder="note" maxlength="40" aria-label="Note"><button class="btn quiet ja-btn" type="submit">Add</button></form>`;
  },

  cover: (p, b) => {
    const d = D(p, b.k, { word: "", quote: "" });
    const name = periodKind(p.period) === "month" ? MONTHS[+p.period.slice(5) - 1] : p.title;
    return `<div class="cover"><p class="cover-m brush">${esc(name)}</p><p class="cover-y">${esc(p.period.slice(0, 4))}</p>
      <label class="field"><span>Word for the month</span><input class="line cover-w" data-jt="coverf" ${fid(p, b)} data-f="word" value="${esc(d.word)}" maxlength="30"></label>
      <label class="field"><span>A line to keep</span><textarea class="line area" rows="2" data-jt="coverf" ${fid(p, b)} data-f="quote">${esc(d.quote)}</textarea></label>
      <p class="small faint">Add stickers with the sticker button.</p></div>`;
  },

  shelf: (p, b) => {
    const rows = D(p, b.k, []);
    const cols = ["#BBA8DE", "#A3BFA0", "#EDB24A", "#F2A7A0", "#A9C8E8"];
    const read = rows.filter(r => r.status === "read");
    const spines = `<div class="shelf">${read.length ? read.map((r, i) => `<span class="spine" style="background:${cols[i % cols.length]}; height:${70 + (r.title || "").length % 4 * 8}px" title="${esc(r.title)}"><span>${esc(r.title || "untitled")}</span></span>`).join("") : `<span class="small faint">Books you mark as read go on the shelf.</span>`}</div>`;
    const tb = { k: b.k, cols: [{ k: "title", label: "Title", type: "text" }, { k: "author", label: "Author", type: "text" }, { k: "status", label: "Status", type: "select", opts: ["to read", "reading", "read"] }, { k: "stars", label: "Rating", type: "stars" }] };
    return spines + BLOCKS.table(p, tb);
  },

  meals: (p, b) => {
    const d = D(p, b.k, {}), mon = p.period.slice(2);
    let h = `<table class="jtable meals"><thead><tr><th></th><th>Breakfast</th><th>Lunch</th><th>Dinner</th></tr></thead><tbody>`;
    for (let i = 0; i < 7; i++) {
      const dk = addDays(mon, i);
      h += `<tr class="${dk === todayKey() ? "is-today" : ""}"><th>${DAYSHORT[isoDow(dk)]}</th>${["b", "l", "d"].map(m => `<td><input class="line bare" data-jt="meal" ${fid(p, b)} data-j="${dk}" data-f="${m}" value="${esc((d[dk] || {})[m] || "")}" aria-label="${DAYSHORT[isoDow(dk)]} ${m}"></td>`).join("")}</tr>`;
    }
    return h + `</tbody></table>`;
  },
};
function rowEditor(p, b, d) {
  const open = ui.rowEdit === p.id + b.k;
  if (!open) return `<p><button class="linkbtn" data-a="j-rows" ${fid(p, b)}>edit rows</button></p>`;
  return `<div class="confirm"><ul class="rows">${d.rows.map((r, i) => `<li class="jrow"><input class="line bare" data-jt="row" ${fid(p, b, i)} value="${esc(r)}" maxlength="24" aria-label="Row name"><button class="rm" data-a="j-rowrm" ${fid(p, b, i)} aria-label="Remove ${esc(r)}">&times;</button></li>`).join("")}</ul>
    ${d.rows.length < (b.mode === "month" ? 6 : 10) ? `<form class="jadd" data-a="j-rowadd" data-p="${p.id}" data-b="${b.k}"><span class="plus">+</span><input class="line" placeholder="add a row" maxlength="24" aria-label="Add a row"></form>` : `<p class="small faint">That's the most that fits on a phone.</p>`}
    <p><button class="linkbtn" data-a="j-rows" ${fid(p, b)}>done</button></p></div>`;
}
function sleepHours(bed, wake) {
  if (!bed || !wake) return 0;
  let m = mins(wake) - mins(bed); if (m <= 0) m += 1440; return m / 60;
}

/* ---------- events ---------- */
function journalClick(a, el) {
  const p = el.dataset.p ? pageById(el.dataset.p) : pageById(ui.pageId);
  const k = el.dataset.b, i = +el.dataset.i, j = el.dataset.j, f = el.dataset.f, n = +el.dataset.n;
  switch (a) {
    case "j-lib": ui.insert = { after: null, title: "", pos: "date", fromIndex: true }; ui.libFrom = BOOK[ui.loc] ? BOOK[ui.loc].route : "index"; ui.libPick = null; ui.view = "library"; history.pushState(null, "", "#library"); render(); window.scrollTo(0, 0); return true;
    case "j-insert": {
      const leaf = el.closest(".leaf"), route = leaf ? leaf.dataset.route : "end", d = BOOK[locOf(route)];
      const key = itemKeyForRoute(route), item = key && allItems().find(i => i.key === key);
      ui.insert = { after: key, title: item ? item.title + (item.kind === "day" ? "'s rituals" : "") : "the last page", pos: "after" };
      ui.libFrom = route; ui.libPick = null; ui.view = "library"; history.pushState(null, "", "#library"); render(); window.scrollTo(0, 0); return true;
    }
    case "j-inspos": ui.insert.pos = el.dataset.v; break;
    case "j-ixnow": { const sec = el.closest(".leaf, main") && el.closest(".leaf, main").querySelector(".ix-sec.is-now");
      if (sec) sec.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); return true; }
    case "j-ixsec": { const det = el.closest("details"); ui.ixOpen = ui.ixOpen || {}; ui.ixOpen[el.dataset.v] = !(det && det.open); break; }
    case "j-blank": {
      // straight onto a blank page after this one, no library
      const leaf = el.closest(".leaf"), route = el.dataset.v === "end" || !leaf ? "end" : leaf.dataset.route;   // from the Index: to the back of the book
      const key = route === "end" ? null : itemKeyForRoute(route), item = key && allItems().find(i => i.key === key);
      ui.insert = key ? { after: key, title: item ? item.title : "", pos: "after" } : { after: null, title: "", pos: "end" };
      const np = createPage("blank"); placeInserted(["page:" + np.id]); jumpTo("page/" + np.id, { instant: true }); return true;
    }
    case "j-insert-at": {
      const key = el.dataset.v, item = allItems().find(i => i.key === key);
      ui.insert = { after: key, title: item ? item.title + (item.kind === "day" ? "'s rituals" : "") : "", pos: el.dataset.pos || "after" };
      ui.libFrom = "index"; ui.libPick = null; ui.view = "library"; history.pushState(null, "", "#library"); render(); window.scrollTo(0, 0); return true;
    }
    case "j-libclose": { const back = ui.libFrom || "index"; ui.insert = null; jumpTo(back, { instant: true }); return true; }
    case "j-today": jumpTo("day/" + todayKey()); return true;
    case "j-new": {
      const t = TPL[el.dataset.v];
      if (ui.libPick === t.id) { ui.libPick = null; break; }
      if (t.id === "rituals" || (t.period && t.period !== "")) { ui.libPick = t.id; ui.ppLib = currentPeriod(t.period); ui.ritRange = null; break; }
      const np = createPage(t.id); ui.libPick = null; placeInserted(["page:" + np.id]); jumpTo("page/" + np.id, { instant: true }); return true;
    }
    case "j-libcancel": ui.libPick = null; break;
    case "j-create": { const np = createPage(el.dataset.v, ui.ppLib); ui.libPick = null; placeInserted(["page:" + np.id], "for " + periodLabel(np.period)); jumpTo("page/" + np.id, { instant: true }); return true; }
    case "j-ritadd": {
      const r = ui.ritRange || [mondayOf(todayKey()), addDays(mondayOf(todayKey()), 6)];
      let [a, z] = r; if (!a || !z) { toast("Pick both dates"); return true; } if (z < a) [a, z] = [z, a];
      if ((parseKey(z) - parseKey(a)) / 864e5 > 120) { toast("That's more than four months. Pick a shorter range."); return true; }
      const before = new Set(bookItems().map(i => i.key));
      S.planRanges = [...(S.planRanges || []), [a, z]];
      S.hidden = (S.hidden || []).filter(k => !(k.startsWith("day:") && k.slice(4) >= a && k.slice(4) <= z));
      save(); ui.libPick = null;
      placeInserted(bookItems().map(i => i.key).filter(k => !before.has(k)), "", "Ritual pages added");
      jumpTo("day/" + a, { instant: true }); return true;
    }
    case "j-redate": { if (!ui.ppPage || ui.ppPage.id !== p.id) break; p.period = ui.ppPage.v; ui.ppPage = null; save(); toast("Date changed to " + periodLabel(p.period)); render(); renderPageSheet(); return true; }
    case "j-rm": {
      const key = el.dataset.v;
      if (key.startsWith("page:")) { deletePageWithUndo(key.slice(5)); break; }
      hideItem(key); toast("Removed from the book. Put it back from the bottom of the Index."); break;
    }
    case "j-unhide": unhideItem(el.dataset.v); toast("Back in the book"); break;
    case "j-psheet": {
      const leaf = el.closest(".leaf"); if (!leaf) return true;
      const route = leaf.dataset.route; if (ui.psheet === route) { closePageSheet(); return true; }
      ui.psheet = route; ui.psMove = false; ui.psUndo = null; ui.pdel = false; ui.ppPage = null;
      if (route.startsWith("page/")) ui.pageId = route.slice(5);
      closeDrawer(); if (drw.on) setDrawing(false);
      renderPageSheet(); return true;
    }
    case "j-deldo": { const route = "page/" + p.id, order = bookPages().map(x => x.route), i = order.indexOf(route);
      const land = order[i + 1] && order[i + 1] !== "end" ? order[i + 1] : order[i - 1];
      closePageSheet(); if (!deletePageWithUndo(p.id)) return true;
      jumpTo(land && land !== "cover" ? land : "index", { instant: true }); return true; }
    case "j-next": { const np = carryForward(p); closePageSheet(); toast("Started " + periodLabel(np.period)); jumpTo("page/" + np.id); return true; }
    case "j-sig": { const it = p.data[k][i]; it.s = SIGS[(SIGS.indexOf(it.s) + 1) % SIGS.length]; save(); break; }
    case "j-check": { const it = p.data[k][i]; it.done = !it.done; save(); break; }
    case "j-tcheck": { const r = p.data[k][i]; r[f] = !r[f]; save(); break; }
    case "j-tstar": { const r = p.data[k][i]; r[f] = r[f] === n ? 0 : n; save(); break; }
    case "j-tadd": D(p, k, []).push({}); save(); break;
    case "j-trm": p.data[k].splice(i, 1); save(); break;
    case "j-mark": { const d = p.data[k], key = i + "|" + j; if (d.marks[key]) delete d.marks[key]; else d.marks[key] = 1; save(); break; }
    case "j-rows": ui.rowEdit = ui.rowEdit === p.id + k ? null : p.id + k; break;
    case "j-rowrm": { const d = p.data[k]; d.rows.splice(i, 1);
      const marks = {}; for (const [key, v] of Object.entries(d.marks)) { const [ri, day] = key.split("|"); const r = +ri; if (r < i) marks[key] = v; else if (r > i) marks[(r - 1) + "|" + day] = v; } d.marks = marks; save(); break; }
    case "j-px": ui.pxSel = (ui.pxSel && ui.pxSel.p === p.id && ui.pxSel.d === j) ? null : { p: p.id, d: j }; break;
    case "j-pxset": { const d = p.data[k]; if (n) d[j] = n; else delete d[j]; ui.pxSel = null; save(); break; }
    case "j-cal": ui.calSel = (ui.calSel && ui.calSel.p === p.id && ui.calSel.d === j) ? null : { p: p.id, d: j }; render(); { const c = document.getElementById("calinput"); if (c) c.focus(); } return true;
    case "j-glass": { const d = p.data[k]; d[j] = d[j] === n ? n - 1 : n; save(); break; }
    case "j-shuffle": { const d = p.data[k]; d.p = (d.p + 1 + Math.floor(Math.random() * (PROMPTS.length - 1))) % PROMPTS.length; save(); break; }
    case "j-rate": { p.data[k] = p.data[k] === n ? 0 : n; save(); break; }
    case "j-jrm": p.data[k].entries.splice(i, 1); save(); break;
    case "j-cpick": ui.cIdx = n; break;
    case "j-arrange": ui.arrange = !ui.arrange; break;
    case "j-mv": moveItem(el.dataset.v, n); break;
    case "j-order-reset": delete S.order; save(); toast("Back in date order"); break;
    case "j-cfill": { const d = D(p, k, {}), c = ui.cIdx ?? 0; if (c < 0) delete d[i]; else d[i] = FILL_COLOURS[c]; save();
      el.setAttribute("fill", c < 0 ? "transparent" : FILL_COLOURS[c]); return true; }
    default: return false;
  }
  render(); return true;
}

function journalSubmit(form) {
  const a = form.dataset.a; if (!a || !a.startsWith("j-")) return false;
  const p = pageById(form.dataset.p), k = form.dataset.b;
  if (a === "j-jadd") {
    const amt = form.elements.amt.value.trim().replace(/[£,]/g, ""); if (!amt || isNaN(parseFloat(amt))) { toast("Add an amount, like 25"); return true; }
    const date = /^\d{4}-\d{2}-\d{2}$/.test(form.elements.date.value) ? form.elements.date.value : todayKey();   // today unless you pick another day
    p.data[k].entries.push({ amt, note: form.elements.note.value.trim(), date }); save(); render(); return true;
  }
  const inp = form.querySelector("input"), text = inp.value.trim(); if (!text) return true;
  inp.value = "";   // taken: leaving the box afterwards must not add it again
  if (a === "j-add") D(p, k, []).push({ t: text, s: "open", ...tcNew() });
  if (a === "j-cadd") D(p, k, []).push({ t: text, done: false, ...tcNew() });
  if (a === "j-rowadd") p.data[k].rows.push(text);
  save(); render();
  const again = app.querySelector(`form[data-a="${a}"][data-b="${k}"] input`); if (again) again.focus();
  return true;
}

let jSaveTimer;
function journalInput(el) {
  const jt = el.dataset.jt; if (!jt && el.dataset.pf !== "title") return false;
  const p = pageById(el.dataset.p || ui.pageId); if (!p) return false;
  const k = el.dataset.b, i = +el.dataset.i, j = el.dataset.j, f = el.dataset.f, v = el.value;
  if (el.dataset.pf === "title") p.title = v.trim() || TPL[p.tpl].name;
  else if (jt === "text") p.data[k] = v;
  else if (jt === "item" || jt === "citem") p.data[k][i].t = v;
  else if (jt === "tcell") p.data[k][i][f] = v;
  else if (jt === "row") p.data[k].rows[i] = v;
  else if (jt === "cal") { const d = D(p, k, {}); if (v.trim()) d[j] = v; else delete d[j]; }
  else if (jt === "pd") { const d = D(p, k, {}); if (v.trim()) d[j] = v; else delete d[j]; }
  else if (jt === "sleep") { const d = D(p, k, {}); d[j] = { ...(d[j] || {}), [f]: v }; }
  else if (jt === "meal") { const d = D(p, k, {}); d[j] = { ...(d[j] || {}), [f]: v }; }
  else if (jt === "prompt") p.data[k].a = v;
  else if (jt === "jarf" || jt === "coverf") p.data[k][f] = v;
  else if (jt === "jardate") { if (/^\d{4}-\d{2}-\d{2}$/.test(v)) p.data[k].entries[i].date = v; }
  clearTimeout(jSaveTimer);
  jSaveTimer = setTimeout(() => { save(); const m = document.getElementById("savedmark"); if (m) m.textContent = storageOK ? "saved on this device" : ""; }, 350);
  return true;
}
// Text edits that change the drawn page (sleep hours, jar totals, cleared items) re-render on blur.
document.addEventListener("change", e => {
  const el = e.target, jt = el.dataset && el.dataset.jt;
  if (!jt) return;
  if (jt === "sleep" || jt === "jarf" || jt === "cal" || jt === "jardate" || (jt === "tcell" && el.tagName === "SELECT")) { save(); renderKeepFocus(); return; }
  if ((jt === "item" || jt === "citem") && !el.value.trim()) { const p = pageById(el.dataset.p); p.data[el.dataset.b].splice(+el.dataset.i, 1); save(); renderKeepFocus(); }
  if (jt === "row" && !el.value.trim()) { save(); }
});

// Redraw after a change without losing the field the person just moved to (keeps the iPad keyboard up).
function renderKeepFocus() {
  setTimeout(() => {
    const a = document.activeElement, keys = ["p", "b", "i", "j", "f", "jt", "pf", "close"];
    const sig = a && a !== document.body && document.getElementById("book").contains(a) || app.contains(a) ? keys.map(k => a.dataset[k] || "") .join("|") + "|" + (a.name || "") + "|" + (a.id || "") : null;
    const pos = sig && typeof a.selectionStart === "number" ? [a.selectionStart, a.selectionEnd] : null;
    render();
    if (!sig) return;
    const match = [...document.querySelectorAll("#book input,#book textarea,#book select,#app input,#app textarea,#app select")].find(x => keys.map(k => x.dataset[k] || "").join("|") + "|" + (x.name || "") + "|" + (x.id || "") === sig);
    if (match) { match.focus({ preventScroll: true }); if (pos) try { match.setSelectionRange(pos[0], pos[1]); } catch (_) {} }
  }, 0);
}

/* Leaving an add-a-line box (the keyboard's Done tick, or tapping elsewhere) keeps what was typed, as Enter does.
   The page redraws once any tap in progress has finished, so that tap still lands. */
let jPtrDown = false;
document.addEventListener("pointerdown", () => { jPtrDown = true; }, true);
["pointerup", "pointercancel"].forEach(t => document.addEventListener(t, () => setTimeout(() => { jPtrDown = false; }, 0), true));
document.addEventListener("focusout", e => {
  const el = e.target, f = el && el.form;
  if (!f || !/^j-(add|cadd|rowadd)$/.test(f.dataset.a || "") || el !== f.querySelector("input")) return;
  const text = el.value.trim(), p = pageById(f.dataset.p), k = f.dataset.b; if (!text || !p) return;
  el.value = "";
  if (f.dataset.a === "j-add") D(p, k, []).push({ t: text, s: "open", ...tcNew() });
  else if (f.dataset.a === "j-cadd") D(p, k, []).push({ t: text, done: false, ...tcNew() });
  else p.data[k].rows.push(text);
  save();
  (function redraw() { if (jPtrDown) return setTimeout(redraw, 60); renderKeepFocus(); })();
});

/* ---------- drag to reorder in the Index ---------- */
let ixDrag = null, ixHold = null, ixNoClick = false;
// positions are kept in page coordinates, so the page can scroll under a held row
function startIxDrag(li, rows, y, pointerId, capEl, keys) {
  const sy = window.scrollY, mids = rows.map(r => { const rr = r.getBoundingClientRect(); return rr.top + sy + rr.height / 2; });
  ixDrag = { key: li.dataset.key, keys, li, rows, mids, y0: y + sy, cy: y, from: rows.indexOf(li), to: rows.indexOf(li), h: li.getBoundingClientRect().height };
  li.classList.add("dragging");
  try { capEl.setPointerCapture(pointerId); } catch (_) {}
}
function ixDragTo(cy) {
  const d = ixDrag; if (!d) return; d.cy = cy;
  const dy = cy + window.scrollY - d.y0, centre = d.mids[d.from] + dy;
  d.li.style.transform = `translateY(${dy}px) rotate(-.6deg)`;
  d.to = d.mids.filter((m, i) => i !== d.from && m < centre).length;
  d.rows.forEach((r, i) => {
    if (r === d.li) return;
    let s = 0;
    if (d.from < d.to && i > d.from && i <= d.to) s = -d.h;
    if (d.from > d.to && i >= d.to && i < d.from) s = d.h;
    r.style.transform = s ? `translateY(${s}px)` : "";
  });
}
// near the top or bottom of the screen, the page scrolls while you hold
(function edgeScroll() {
  requestAnimationFrame(edgeScroll);
  const d = ixDrag; if (!d) return;
  const bottom = innerHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--tabbar")) || 64) - 40;
  const v = d.cy < 70 ? -Math.min(14, (70 - d.cy) / 4 + 2) : d.cy > bottom ? Math.min(14, (d.cy - bottom) / 4 + 2) : 0;
  if (v) { window.scrollBy(0, v); ixDragTo(d.cy); }
})();
document.addEventListener("pointerdown", e => {
  const hnd = e.target.closest("[data-drag]"); if (!hnd) return;
  e.preventDefault(); e.stopPropagation();
  const li = hnd.closest("li.ix"), rows = [...li.parentElement.children].filter(r => r.classList.contains("ix"));
  startIxDrag(li, rows, e.clientY, e.pointerId, hnd, null);
}, true);
document.addEventListener("pointermove", e => { if (ixDrag) ixDragTo(e.clientY); });
function endIxDrag() {
  if (!ixDrag) return;
  const d = ixDrag; ixDrag = null;
  d.rows.forEach(r => r.style.transform = ""); d.li.classList.remove("dragging");
  if (d.keys) {        // picked up by holding, in the Index as it is
    setTimeout(() => { ixNoClick = false; }, 400);
    if (!S.settings.ixHeld) { S.settings.ixHeld = 1; save(); }   // the tip has done its job
    if (d.to !== d.from) {
      const others = d.rows.filter(r => r !== d.li), at = others[d.to];
      if (at) placeKeys(d.keys, at.dataset.hold.split(" ")[0], "before");
      else placeKeys(d.keys, others[others.length - 1].dataset.hold.split(" ").pop(), "after");
    }
    renderKeepScroll(); return;
  }
  if (d.to !== d.from) { moveItem(d.key, d.to); render(); }
}
document.addEventListener("pointerup", endIxDrag);
document.addEventListener("pointercancel", endIxDrag);

/* Press and hold an Index entry to pick it up and move it, right where it is. Nothing else on the screen changes.
   In a grouped Index it moves within its own section (dated pages are filed by their date).
   Moving first means you're scrolling; a quick tap still opens the page. */
const IX_HOLD_MS = 450, IX_SLOP = 8;
document.addEventListener("pointerdown", e => {
  const li = e.target.closest("li.ix[data-hold]"); if (!li || ui.arrange || e.button > 0 || (typeof drw !== "undefined" && drw.on)) return;
  const x = e.clientX, y = e.clientY, id = e.pointerId;
  clearTimeout(ixHold && ixHold.t);
  ixHold = { x, y, id, lastY: y, t: setTimeout(() => {
    const h = ixHold; ixHold = null; if (!h || !li.isConnected) return;
    const rows = [...li.parentElement.children].filter(r => r.matches("li.ix[data-hold]"));
    if (rows.length < 2) return;                       // alone in its section: nothing to reorder
    ixNoClick = true;
    try { navigator.vibrate && navigator.vibrate(12); } catch (_) {}
    startIxDrag(li, rows, h.lastY, h.id, li, li.dataset.hold.split(" "));
  }, IX_HOLD_MS) };
});
document.addEventListener("pointermove", e => {
  if (!ixHold || e.pointerId !== ixHold.id) return;
  ixHold.lastY = e.clientY;
  if (Math.hypot(e.clientX - ixHold.x, e.clientY - ixHold.y) > IX_SLOP) { clearTimeout(ixHold.t); ixHold = null; }
});
["pointerup", "pointercancel"].forEach(t => document.addEventListener(t, () => { if (ixHold) { clearTimeout(ixHold.t); ixHold = null; } }));
// once a row is picked up, the finger drags it instead of scrolling the page
document.addEventListener("touchmove", e => { if (ixDrag) e.preventDefault(); }, { passive: false });
// the lifted finger mustn't also open the page; nor the phone's own long-press menu or link dragging
document.addEventListener("click", e => { if (ixNoClick) { ixNoClick = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
document.addEventListener("contextmenu", e => { if (e.target.closest && e.target.closest("li.ix[data-hold], li.ix[data-key]")) e.preventDefault(); });
document.addEventListener("dragstart", e => { if (e.target.closest && e.target.closest(".idx-items")) e.preventDefault(); });

/* ---------- period pickers ---------- */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-pp]"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const n = +b.dataset.n;
  if (b.dataset.pp === "lib") { const t = TPL[ui.libPick]; ui.ppLib = n === 0 ? currentPeriod(t.period) : stepPeriod(ui.ppLib, n); }
  if (b.dataset.pp === "page") { const p = pageById(ui.pageId); const cur = ui.ppPage && ui.ppPage.id === p.id ? ui.ppPage.v : p.period;
    ui.ppPage = { id: p.id, v: n === 0 ? currentPeriod(periodKind(p.period)) : stepPeriod(cur, n) }; renderPageSheet(); return; }
  renderKeepScroll();
}, true);
document.addEventListener("change", e => {
  const el = e.target;
  if (el.dataset.ppdate && el.value) {
    const v = currentPeriod(el.dataset.kind, el.value);
    if (el.dataset.ppdate === "lib") ui.ppLib = v;
    if (el.dataset.ppdate === "page") { ui.ppPage = { id: ui.pageId, v }; renderPageSheet(); return; }
    renderKeepScroll();
  }
  if (el.dataset.rit !== undefined && el.value) {
    const r = ui.ritRange ? [...ui.ritRange] : [mondayOf(todayKey()), addDays(mondayOf(todayKey()), 6)];
    r[+el.dataset.rit] = el.value; ui.ritRange = r;
  }
}, true);

function placeInserted(keys, what = "", done = "Added") {
  const ins = ui.insert; ui.insert = null;
  if (ins && ins.pos !== "date") placeKeys(keys, ins.pos === "end" ? null : ins.after, ins.pos);
  BOOK = bookPages();
  const first = keys[0], item = first && allItems().find(i => i.key === first), l = item ? locOf(item.pages[0].route) : -1;
  const order = bookItems().map(i => i.key), prev = first ? allItems().find(i => i.key === order[order.indexOf(first) - 1]) : null;
  toast(`${done}${what ? " " + what : ""}${l > 0 ? ` as page ${l}` : ""}${prev ? `, after ${prev.title}` : ""}`);
}
// Where would a new page land? Build the book with a stand-in page, read its position, then put things back.
function predictPlacement(tplId, period) {
  const fake = { id: "__new", tpl: tplId, title: TPL[tplId].name, period: period ?? currentPeriod(TPL[tplId].period), created: new Date().toISOString(), data: {} };
  const savedOrder = S.order; S.pages.push(fake);
  try {
    let keys = bookItems().map(i => i.key);
    const ins = ui.insert;
    if (ins && ins.pos !== "date") {
      keys = keys.filter(k => k !== "page:__new");
      let at = ins.pos === "end" || !ins.after ? -1 : keys.indexOf(ins.after);
      at = at < 0 ? keys.length : (ins.pos === "before" ? at : at + 1);
      keys.splice(at, 0, "page:__new");
    }
    const all = Object.fromEntries(allItems().map(x => [x.key, x]));
    let n = 1; for (const k of keys) { if (k === "page:__new") break; n += all[k] ? all[k].pages.length : 0; }
    const prev = keys[keys.indexOf("page:__new") - 1];
    return { page: n, after: prev && all[prev] ? all[prev].title : null };
  } finally { S.pages.pop(); S.order = savedOrder; }
}
