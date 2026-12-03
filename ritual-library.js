"use strict";
/* =========================================================
   Ritual collections: ready-made rituals, grouped two ways:
   by the kind of day someone has (person) and by what they want
   more of (goal). Every ritual is written as an implementation
   intention with a tiny version, like the user's own. Adding copies
   them into S.habits, where they can be edited or deleted.
   ========================================================= */
const WK = [1, 2, 3, 4, 5], EVERY = [1, 2, 3, 4, 5, 6, 7];
// [id, section, time, label, cue, action, tiny, days, goals]
const RLIB = [
  ["water", "morning", "06:45", "Water", "When I get up", "drink a full glass of water", "take three sips", EVERY, ["energy"]],
  ["phonelater", "morning", "06:40", "Phone later", "When I wake up", "leave my phone on the charger until I'm dressed", "put the phone face down", EVERY, ["calm", "focus"]],
  ["makebed", "morning", "06:55", "Make the bed", "After I get out of bed", "make the bed", "pull the duvet straight", EVERY, ["home"]],
  ["stretch", "morning", "06:50", "Stretch", "After I get out of bed", "stretch for five minutes", "reach up tall once", EVERY, ["movement", "energy"]],
  ["daylight", "morning", "07:00", "Daylight", "After my first drink", "get ten minutes of daylight outside or by an open window", "open the curtains wide", EVERY, ["energy", "sleep"]],
  ["breathe", "morning", "07:05", "Breathe", "After I sit down with my drink", "do two minutes of slow breathing", "take three slow breaths", EVERY, ["calm"]],
  ["quiethour", "morning", "06:00", "Quiet hour", "Before anyone else is up", "spend 30 minutes on something just for me", "sit with a cup of tea for five minutes", EVERY, ["joy", "calm"]],
  ["pages", "morning", "07:15", "Morning pages", "With my first coffee", "write three pages by hand without stopping to edit", "write one line", EVERY, ["calm", "joy"]],
  ["walk", "morning", "07:30", "Morning walk", "After breakfast", "walk for 15 minutes", "walk to the end of the road and back", EVERY, ["movement", "calm"]],
  ["kidsbreakfast", "morning", "07:30", "Breakfast together", "When breakfast is on the table", "sit down with the kids, phones away", "sit with them for five minutes", EVERY, ["connection"]],
  ["schoolbags", "morning", "08:10", "Out-the-door check", "Before we put our shoes on", "check bags, water bottles and keys by the door", "check the keys", WK, ["home"]],
  ["commute", "morning", "08:15", "Commute reset", "When I sit down on the train or bus", "read or listen to something I enjoy instead of email", "listen to one song", WK, ["calm", "joy"]],
  ["studyplan", "morning", "08:30", "Plan study", "After breakfast", "pick two study blocks for today and put them in my calendar", "pick one study block", WK, ["focus"]],
  ["top3", "morning", "08:45", "Top three", "Before I open email", "write down the three things that matter most today", "write down the one thing that matters most", WK, ["focus"]],
  ["deskstart", "morning", "09:00", "Desk start", "When I sit down to work or study", "close everything except the one task I'm starting with", "close one tab", WK, ["focus"]],
  ["shiftwake", "morning", "10:00", "Wake anchor", "Whenever I wake, whatever the shift", "drink water and get ten minutes of bright light", "turn the lights on full", EVERY, ["energy", "sleep"]],
  ["shiftmeal", "morning", "12:30", "Pre-shift meal", "Two hours before my shift", "eat a proper meal and pack a snack", "pack one snack", EVERY, ["energy"]],
  ["workstop", "evening", "17:30", "Hard stop", "At the end of my work day", "write tomorrow's first task, then close the laptop", "write tomorrow's first task", WK, ["focus", "calm"]],
  ["callsomeone", "evening", "18:00", "Reach out", "On my way home", "call or message a friend or family member", "send one message", EVERY, ["connection"]],
  ["move", "evening", "18:00", "Move", "After work", "go to the gym, a class or a run", "put my trainers on and do ten squats", [1, 3, 5], ["movement", "energy"]],
  ["restfirst", "evening", "18:30", "Rest first", "When I get home", "lie down for 15 minutes with no screen", "sit down and close my eyes for one minute", EVERY, ["energy", "calm"]],
  ["tidy10", "evening", "19:30", "Ten-minute tidy", "After dinner", "set a timer and tidy for ten minutes", "clear one surface", EVERY, ["home"]],
  ["review", "evening", "19:30", "Review notes", "After dinner", "spend 20 minutes going over today's notes", "read one page of notes", WK, ["focus"]],
  ["make", "evening", "20:00", "Make something", "After dinner", "spend 30 minutes on my creative project", "open the project and do one small thing", EVERY, ["joy"]],
  ["lamps", "evening", "20:00", "Lamps only", "After dinner", "switch to lamps and turn off the big lights", "turn off the big light", EVERY, ["sleep", "calm"]],
  ["layout", "evening", "20:30", "Ready for tomorrow", "After the kids are in bed", "lay out clothes, bags and keys for tomorrow", "put my keys by the door", WK, ["home"]],
  ["checkin", "evening", "20:45", "Check in", "When the house is quiet", "ask my partner or housemate about their day, telly off", "ask one question and listen", EVERY, ["connection"]],
  ["warmshower", "evening", "21:15", "Warm shower", "An hour before bed", "have a warm shower or bath", "wash my face with warm water", EVERY, ["sleep"]],
  ["screens", "evening", "21:30", "Screens off", "At 9:30", "put my phone on charge outside the bedroom", "put the phone across the room", EVERY, ["sleep", "calm"]],
  ["worry", "evening", "21:45", "Worry list", "Before I brush my teeth", "write down what's on my mind and one next step for each", "write one worry down", EVERY, ["calm", "sleep"]],
  ["evestretch", "evening", "21:45", "Evening stretch", "After I brush my teeth", "do five minutes of gentle stretching", "do one long stretch", EVERY, ["movement", "sleep"]],
  ["packbag", "evening", "22:00", "Pack my bag", "Before I brush my teeth", "pack my bag and charge my laptop", "plug the laptop in", WK, ["home", "focus"]],
  ["read", "evening", "22:00", "Read in bed", "After I get into bed", "read a paper book for 20 minutes", "read one page", EVERY, ["sleep", "joy"]],
  ["shiftwind", "evening", "23:00", "Shift wind-down", "When I get home from a late shift", "have a warm drink with the lights low and no screens", "dim the lights", EVERY, ["sleep", "calm"]],
].map(([id, section, time, label, cue, action, tiny, days, goals]) => ({ id, section, time, label, cue, action, tiny, days, goals }));
const RLIB_BY_ID = Object.fromEntries(RLIB.map(r => [r.id, r]));

const RPERSONAS = [
  ["original", "Original", "The routine this journal came with.", "book", null],
  ["parent", "Busy parent", "Calmer mornings and evenings around the school run.", "c-house", ["phonelater", "kidsbreakfast", "schoolbags", "tidy10", "layout", "checkin", "screens"]],
  ["office", "Office or hybrid", "A clear start, a real finish, and a commute that's yours.", "laptop", ["daylight", "commute", "top3", "deskstart", "workstop", "move", "screens"]],
  ["student", "Student", "Study blocks that happen, and a bag that's packed.", "c-books", ["water", "studyplan", "deskstart", "review", "packbag", "screens", "read"]],
  ["early", "Early bird", "Use the quiet before everyone else is up.", "c-sun", ["quiethour", "water", "stretch", "walk", "lamps", "read"]],
  ["sleep", "Better sleep", "Light in the morning, a slow wind-down at night.", "c-moon", ["daylight", "phonelater", "lamps", "warmshower", "screens", "worry", "read"]],
  ["shift", "Late shifts", "Anchors that move with your shifts, not the clock.", "clock", ["shiftwake", "shiftmeal", "walk", "shiftwind", "worry"]],
  ["gentle", "Gentle days", "Small, kind rituals for low-energy seasons.", "c-tea", ["water", "breathe", "daylight", "restfirst", "lamps", "read"]],
  ["creative", "Creative", "Make room for making things.", "pencil", ["phonelater", "pages", "walk", "make", "read"]],
  ["mover", "Moving more", "Movement that fits around a normal day.", "shoe", ["water", "stretch", "walk", "move", "evestretch"]],
].map(([id, name, line, icon, items]) => ({ id, name, line, icon, items }));
const RGOALS = [["sleep", "Sleep"], ["energy", "Energy"], ["calm", "Calm"], ["focus", "Focus"], ["movement", "Movement"], ["connection", "Connection"], ["home", "Home"], ["joy", "Joy"]];

const normAct = s => (s || "").toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
const alreadyYours = r => liveHabits().some(h => normAct(h.action) === normAct(r.action));
// "Original": the routine the journal came with, offered as a ready-made routine like the others
function originalIds() {
  return DEFAULT_HABITS.map(h => {
    const id = "o-" + h.id;
    if (!RLIB_BY_ID[id]) RLIB_BY_ID[id] = { id, section: h.section, time: h.time, weekendTime: h.weekendTime || "", label: h.label, cue: h.cue, action: h.action, tiny: h.tiny || "", days: [...h.days], goals: [] };
    return id;
  });
}
const habitFrom = r => ({ id: uid(), section: r.section, label: r.label, cue: (r.cue || "").trim() || "At " + fmtTime(r.time), action: r.action.trim(), tiny: (r.tiny || "").trim(), time: r.time || "07:00", weekendTime: r.weekendTime || "", days: [...r.days].sort() });
// Use a new set of rituals from today. The old ones retire from today (a ritual added today just goes),
// so past pages still show what you did. A version is kept first, and Undo puts everything back.
function replaceRoutine(newOnes, msg) {
  const before = JSON.parse(JSON.stringify(S.habits)), today = todayKey();
  snapshot(newOnes.length ? "before replace" : "before clear");
  S.habits = S.habits.filter(h => h.retired || existedBefore(h)).map(h => h.retired ? h : { ...h, retired: today });
  for (const n of newOnes) S.habits.push({ ...n, since: today });
  ui.edit = null; save();
  toast(msg, { label: "Undo", fn: () => { S.habits = before; save(); renderKeepScroll(); toast("Put back"); } });
}
// your version of a ritual from the collection: the original with any changes you've made before adding it
const rlibVal = r => ({ ...r, ...((ui.rlib && ui.rlib.edits && ui.rlib.edits[r.id]) || {}) });
const rlibEdited = r => !!(ui.rlib && ui.rlib.edits && ui.rlib.edits[r.id] && Object.keys(ui.rlib.edits[r.id]).length);
function rlibEdit(id, field, value) {
  const v = ui.rlib; v.edits = v.edits || {}; const e = v.edits[id] = v.edits[id] || {};
  const orig = RLIB_BY_ID[id][field];
  if (JSON.stringify(value) === JSON.stringify(orig)) delete e[field]; else e[field] = value;
  if (!Object.keys(e).length) delete v.edits[id];
  if (v.sel && (v.by === "person" || !alreadyYours(rlibVal(RLIB_BY_ID[id])))) v.sel.add(id);   // customising one means you want it
}
function rlibItems() {
  const v = ui.rlib; if (!v || !v.id) return [];
  const ids = v.by === "goal" ? RLIB.filter(r => r.goals.includes(v.id)).map(r => r.id) : v.id === "original" ? originalIds() : (RPERSONAS.find(p => p.id === v.id) || { items: [] }).items;
  return ids.map(id => RLIB_BY_ID[id]).filter(Boolean).sort((a, b) => (a.section === b.section ? 0 : a.section === "morning" ? -1 : 1) || mins(a.time) - mins(b.time));
}
function rlibPick(by, id) {
  ui.rlib = { view: true, by, id, sel: new Set() };
  // a routine is a whole set, so all of it is picked; ideas skip what you already have
  for (const r of rlibItems()) if (by === "person" || !alreadyYours(r)) ui.rlib.sel.add(r.id);
  ui.rlib.edits = {}; ui.rlib.open = null;
}
function rlibForm(r) {
  const v = rlibVal(r), id = r.id;
  return `<div class="rl-form">
    <div class="field"><span>When</span><div class="seg" role="group" aria-label="Morning or evening">${[["morning", "Morning"], ["evening", "Evening"]].map(([k, l]) => `<button data-rl="sec" data-v="${id}:${k}" aria-pressed="${v.section === k}">${l}</button>`).join("")}</div></div>
    <label class="field"><span>Time</span><input class="line" type="time" data-rl-f="time" data-v="${id}" value="${esc(v.time)}"></label>
    <label class="field"><span>Cue: after or at…</span><input class="line" data-rl-f="cue" data-v="${id}" value="${esc(v.cue)}" maxlength="80"></label>
    <label class="field"><span>I…</span><input class="line" data-rl-f="action" data-v="${id}" value="${esc(v.action)}" maxlength="140"></label>
    <label class="field"><span>Tiny version: I…</span><input class="line" data-rl-f="tiny" data-v="${id}" value="${esc(v.tiny)}" maxlength="140"></label>
    <div class="field"><span>Days</span><div class="days" role="group" aria-label="Days">${ALL.map(n => `<button type="button" data-rl="day" data-v="${id}:${n}" aria-pressed="${v.days.includes(n)}" aria-label="${DAYSHORT[n]}">${DAYLETTER[n]}</button>`).join("")}</div></div>
    <div class="btns"><button class="btn quiet" data-rl="edit" data-v="${id}">Done</button><button class="linkbtn" data-rl="reset" data-v="${id}" ${rlibEdited(r) ? "" : "hidden"}>undo my changes</button></div>
  </div>`;
}
function ritualLibraryView() {
  const v = ui.rlib, routine = v.by !== "goal";
  let h = `<p><button class="linkbtn set-back" data-rl="close">&lsaquo; Your rituals</button></p>
    <h1>${routine ? "Ready-made routines" : "Ideas to add"}</h1>
    <p class="muted">${routine ? "Pick one to start from. Change anything in it, untick what you don't want, then use it instead of yours, or add it to yours." : "Pick what you want more of, choose the rituals you like, and add them to yours."}</p>
    <div class="field"><div class="seg" role="group" aria-label="Browse">${[["person", "Routines"], ["goal", "Ideas by goal"]].map(([k, l]) =>
      `<button data-rl="by" data-v="${k}" aria-pressed="${v.by === k}">${l}</button>`).join("")}</div></div>`;
  if (!routine) h += `<div class="rl-goals">${RGOALS.map(([k, l]) => `<button class="stk-chip" data-rl="goal" data-v="${k}" aria-current="${v.id === k}">${l}</button>`).join("")}</div>`;
  else h += `<div class="rl-people">${RPERSONAS.map(p => `<button class="rl-person" data-rl="person" data-v="${p.id}" aria-pressed="${v.id === p.id}">
      <span class="rl-ico">${(STICKER_BY_ID[p.icon] || STICKER_BY_ID.sparkles).svg}</span><span class="rl-name">${esc(p.name)}</span><span class="rl-line">${esc(p.line)}</span></button>`).join("")}</div>`;
  const items = rlibItems();
  if (items.length) {
    h += `<ul class="rl-list">${items.map(r0 => {
      const r = rlibVal(r0), mine = alreadyYours(r), block = mine && !routine, on = !block && v.sel && v.sel.has(r.id), open = v.open === r.id, edited = rlibEdited(r0);
      return `<li class="rl-item ${block ? "is-mine" : ""}"><button class="bullet tick-${tickShape()}" data-rl="toggle" data-v="${r.id}" aria-pressed="${on}" ${block ? "disabled" : ""} aria-label="${esc(r.label)}: ${block ? "already in your rituals" : on ? "included" : "left out"}">${tickSVG("rl" + r.id)}</button>
        <span class="rl-t">${esc(fmtTime(r.time))}<small>${r.section === "morning" ? "morning" : "evening"}</small></span>
        ${open ? `<span class="rl-what"><b>Your version</b><small>Change anything below. It's used as you leave it.</small></span>` : `<span class="rl-what"><span class="cue">${esc(r.cue)},</span> I ${esc(r.action)}.<small>Tiny version: I ${esc(r.tiny)}. ${esc(cap(daysText(r.days)))}.${mine ? ` <span class="daytag">${routine ? "you have this" : "already yours"}</span>` : ""}${edited ? ` <span class="daytag">your version</span>` : ""}</small>
          ${block ? "" : `<button class="linkbtn rl-cust" data-rl="edit" data-v="${r.id}" aria-expanded="false">customise</button>`}</span>`}
        ${open ? rlibForm(r0) : ""}</li>`;
    }).join("")}</ul>`;
    const n = v.sel ? [...v.sel].filter(id => items.some(r => r.id === id)).length : 0, nowN = liveHabits().length;
    if (routine && v.ask) h += `<div class="confirm"><p>Use these ${n} rituals instead of your ${nowN}, from today? Past days stay as they were, and a version is kept first.</p>
      <div class="btns"><button class="btn" data-rl="replace">Use these instead</button><button class="btn quiet" data-rl="replace-cancel">Cancel</button></div></div>`;
    else if (routine) h += `<div class="btns rl-actions"><button class="btn" data-rl="${nowN ? "replace-ask" : "replace"}" ${n ? "" : "disabled"}>${nowN ? `Use these ${n} instead of mine` : `Use these ${n}`}</button>${nowN ? `<button class="btn quiet" data-rl="add" ${n ? "" : "disabled"}>Add to mine</button>` : ""}</div>`;
    else h += `<div class="btns rl-actions"><button class="btn" data-rl="add" ${n ? "" : "disabled"}>${n ? `Add ${n} to mine` : "Pick rituals to add"}</button></div>`;
  }
  return h;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-rl]"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const v = b.dataset.v;
  switch (b.dataset.rl) {
    case "view": ui.rlib = { view: true, by: v }; ui.rlClearAsk = false; window.scrollTo(0, 0); break;
    case "close": ui.rlib = null; window.scrollTo(0, 0); break;
    case "by": ui.rlib = { view: true, by: v }; break;
    case "person": if (ui.rlib && ui.rlib.id === v) ui.rlib = { view: true, by: "person" }; else rlibPick("person", v); break;
    case "goal": if (ui.rlib && ui.rlib.id === v) ui.rlib = { view: true, by: "goal" }; else rlibPick("goal", v); break;
    case "replace-ask": ui.rlib.ask = true; break;
    case "replace-cancel": ui.rlib.ask = false; break;
    case "replace": {
      const picked = rlibItems().filter(r => ui.rlib.sel.has(r.id)).map(rlibVal).filter(r => r.action.trim() && r.days.length).map(habitFrom);
      const name = ui.rlib.id === "original" ? "the original routine" : ((RPERSONAS.find(p => p.id === ui.rlib.id) || {}).name || "this routine");
      replaceRoutine(picked, `Now using ${name}: ${picked.length} rituals from today`);
      ui.rlib = null; window.scrollTo(0, 0); break;
    }
    case "clear-ask": ui.rlClearAsk = true; break;
    case "clear-cancel": ui.rlClearAsk = false; break;
    case "clear": replaceRoutine([], "Cleared. Add your own, or start from a ready-made routine."); ui.rlClearAsk = false; break;
    case "toggle": { const s = ui.rlib.sel; s.has(v) ? s.delete(v) : s.add(v); break; }
    case "edit": ui.rlib.open = ui.rlib.open === v ? null : v; break;
    case "reset": if (ui.rlib.edits) delete ui.rlib.edits[v]; break;
    case "sec": { const [id, sec] = v.split(":"); rlibEdit(id, "section", sec); break; }
    case "day": { const [id, n] = v.split(":"), cur = rlibVal(RLIB_BY_ID[id]).days, d = +n;
      const next = cur.includes(d) ? cur.filter(x => x !== d) : [...cur, d].sort();
      if (!next.length) { toast("Keep at least one day"); break; }
      rlibEdit(id, "days", next); break; }
    case "add": {
      const added = [];
      for (const r0 of rlibItems()) { const r = rlibVal(r0); if (!ui.rlib.sel.has(r.id) || alreadyYours(r) || !r.action.trim() || !r.days.length) continue;
        const h = habitFrom(r); S.habits.push(h); added.push(h.id);
      }
      save(); ui.rlib = null; window.scrollTo(0, 0);
      toast(added.length ? `Added ${added.length} ${added.length === 1 ? "ritual" : "rituals"} to yours` : "Nothing new to add: you have those already", added.length ? { label: "Undo", fn: () => { S.habits = S.habits.filter(h => !added.includes(h.id)); save(); renderKeepScroll(); toast("Removed again"); } } : undefined);
      break;
    }
  }
  renderKeepScroll();
  // show the list straight after picking a person or goal
  if ((b.dataset.rl === "person" || b.dataset.rl === "goal") && ui.rlib && ui.rlib.id) {
    const l = document.querySelector(".rl-list"); if (l) l.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
}, true);
// typing in a ritual's details: keep your version as you go (no redraw, so the cursor stays put)
document.addEventListener("input", e => {
  const el = e.target.closest && e.target.closest("[data-rl-f]"); if (!el || !ui.rlib) return;
  const before = ui.rlib.sel ? ui.rlib.sel.size : 0;
  rlibEdit(el.dataset.v, el.dataset.rlF, el.value);
  if (ui.rlib.sel && ui.rlib.sel.size !== before) renderKeepFocus();   // only when customising picked it
  const tick = document.querySelector(`[data-rl="toggle"][data-v="${el.dataset.v}"]`); if (tick) tick.setAttribute("aria-pressed", "true");
  const undo = document.querySelector(`[data-rl="reset"][data-v="${el.dataset.v}"]`); if (undo) undo.hidden = !rlibEdited(RLIB_BY_ID[el.dataset.v]);
}, true);
