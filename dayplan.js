"use strict";
/* =========================================================
   Change this day: edit a whole day's rituals in one go.
   - Edits happen in a draft (ui.dayDraft) and are written only on Save,
     as that day's changes (S.log[day].ov and .extra). Settings are never touched.
   - "Move all" shifts every time in a section, and keeps cues like "At 6:30" in step.
   - Start from your usual rituals, from yesterday, or from a saved day plan.
   - Day plans (S.dayPlans) are saved from any day and applied to any other.
   ========================================================= */
const SECS = ["morning", "evening"];
const toMin = t => { const [h, m] = (t || "0:0").split(":").map(Number); return h * 60 + m; };
const toTime = m => { m = Math.max(0, Math.min(23 * 60 + 59, m)); return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
const dayShort = k => parseKey(k).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

// the day as it stands now: usual rituals with this day's changes, plus one-offs
function draftOf(k) {
  const rows = [];
  for (const sec of SECS) {
    for (const h of S.habits.filter(h => h.section === sec && appliesOn(h, k))) {
      const e = effective(h, k);
      rows.push({ from: h.id, label: h.label, sec, on: !skippedOn(h, k), time: timeOn(e, k), cue: e.cue || "", action: e.action || "", tiny: e.tiny || "" });
    }
    for (const x of dayExtra(k).filter(x => x.section === sec)) rows.push({ from: null, extraId: x.id, label: x.label, sec, on: true, time: x.time, cue: x.cue || "", action: x.action || "", tiny: x.tiny || "" });
  }
  return rows;
}
// the usual rituals for that day, ignoring any changes
function draftUsual(k) {
  return SECS.flatMap(sec => S.habits.filter(h => h.section === sec && appliesOn(h, k))
    .map(h => ({ from: h.id, label: h.label, sec, on: true, time: timeOn(h, k), cue: h.cue || "", action: h.action || "", tiny: h.tiny || "" })));
}
// another day's or a plan's rows, fitted onto day k
function fitRows(src, k, came) {
  const out = [], seen = new Set();
  for (const r of src) {
    const h = r.from && S.habits.find(x => x.id === r.from);
    if (h && appliesOn(h, k)) { out.push({ ...r, extraId: undefined }); seen.add(h.id); }
    // not usually on this day: it comes in as a one-off, keeping its own name, marked so you can see where it came from
    else if (r.on) out.push({ ...r, label: r.label || (h && h.label) || autoLabel(r.action), from: null, extraId: undefined, came });
  }
  // usual rituals the source didn't have are off for this day
  for (const h of S.habits.filter(h => appliesOn(h, k) && !seen.has(h.id))) out.push({ from: h.id, label: h.label, sec: h.section, on: false, time: timeOn(h, k), cue: h.cue || "", action: h.action || "", tiny: h.tiny || "", came });
  return out;
}
function sortRows(rows) { return rows.slice().sort((a, b) => SECS.indexOf(a.sec) - SECS.indexOf(b.sec) || toMin(a.time) - toMin(b.time)); }

// write a draft as that day's changes
function saveDayDraft(k, rows) {
  const L = dayLog(k), ov = {}, extra = [], had = new Map(dayExtra(k).map(x => [x.id, x]));
  for (const h of S.habits.filter(h => appliesOn(h, k))) {
    const r = rows.find(r => r.from === h.id);
    if (!r || !r.on) { ov[h.id] = { skip: true }; continue; }
    const base = { time: timeOn(h, k), cue: h.cue || "", action: h.action || "", tiny: h.tiny || "" }, o = {};
    for (const f of DAY_FIELDS) if ((r[f] || "").trim() && r[f].trim() !== base[f]) o[f] = r[f].trim();
    if (Object.keys(o).length) ov[h.id] = o;
  }
  for (const r of rows) {
    const usualHere = r.from && S.habits.some(h => h.id === r.from && appliesOn(h, k));
    if (usualHere || !r.on || !(r.action || "").trim()) continue;
    const id = r.extraId && had.has(r.extraId) ? r.extraId : uid(), action = r.action.trim();
    extra.push({ id, section: r.sec, time: r.time || "12:00", cue: (r.cue || "").trim() || "At " + fmtTime(r.time || "12:00"), action, tiny: (r.tiny || "").trim() || tinyFor(action), label: (r.label || "").trim() || autoLabel(action) || action.split(" ").slice(0, 3).join(" ") });
  }
  if (Object.keys(ov).length) L.ov = ov; else delete L.ov;
  if (extra.length) L.extra = extra; else delete L.extra;
  for (const id of had.keys()) if (!extra.some(x => x.id === id)) delete L.done[id];   // a removed one-off takes its tick with it
}
const dayChanged = k => !!(Object.keys(dayOv(k)).length || dayExtra(k).length);
function changeCount(k) { return Object.keys(dayOv(k)).length + dayExtra(k).length; }

/* ---------- the editor ---------- */
function dayToolsBar(k) {
  const n = changeCount(k);
  return `<div class="daytools">
    <button class="linkbtn de-open" data-de="open">${k === todayKey() ? "Change today" : "Change this day"}</button>
    ${n ? `<span class="small muted">${n} ${n === 1 ? "change" : "changes"} for this day</span><button class="linkbtn" data-de="usual-now">back to usual</button>` : ""}
  </div>`;
}
function dayEditor(k) {
  const d = ui.dayDraft, plans = S.dayPlans || [], when = dayShort(k);
  const yest = addDays(k, -1);
  let h = `<section class="dayedit" data-anc="s:edit" aria-label="Change ${esc(when)}">
    <div class="de-head"><p><b>Changing ${esc(when)} only.</b> Your usual rituals stay as they are.</p>
      <div class="de-start" role="group" aria-label="Start from"><span class="small muted">Start from</span>
        <button class="stk-chip" data-de="from" data-v="usual">Usual</button>
        <button class="stk-chip" data-de="from" data-v="yesterday" title="${esc(dayShort(yest))}">Same as yesterday</button>
        ${plans.map(p => `<button class="stk-chip" data-de="from" data-v="plan:${p.id}">${esc(p.name)}</button>`).join("")}
      </div></div>`;
  for (const sec of SECS) {
    const rows = d.rows.map((r, i) => [r, i]).filter(([r]) => r.sec === sec).sort((a, b) => toMin(a[0].time) - toMin(b[0].time));
    h += `<div class="de-sec"><div class="de-sechead"><h2 class="tape ${sec} ${sec === "evening" ? "alt" : ""}">${sec === "morning" ? "Morning" : "Evening"}</h2>
      <div class="de-shift" role="group" aria-label="Move all ${sec} times"><span class="small muted">Shift all</span>${[-30, -15, 15, 30].map(m => `<button class="de-nudge" data-de="shift" data-v="${sec}:${m}" aria-label="${m < 0 ? "Earlier" : "Later"} by ${Math.abs(m)} minutes">${m < 0 ? "−" : "+"}${Math.abs(m)}</button>`).join("")}</div></div>
      <ul class="de-rows">${rows.map(([r, i]) => { const open = ui.deOpen === i, name = r.label || autoLabel(r.action) || "New ritual";
        return `<li class="de-row ${r.on ? "" : "is-off"} ${open ? "is-open" : ""}">
        <button class="de-on" role="switch" data-de="on" data-r="${i}" aria-checked="${r.on}" aria-label="${esc(name)} on this day"><span></span></button>
        <input class="line de-time" type="time" data-de-f="time" data-r="${i}" value="${esc(r.time)}" aria-label="${esc(name)} time" ${r.on ? "" : "disabled"}>
        <button class="de-name" data-de="row" data-r="${i}" aria-expanded="${open}"><span class="de-n">${esc(name)}</span>${r.came ? ` <span class="daytag">${esc(r.came)}</span>` : r.from ? "" : ` <span class="daytag">one-off</span>`}</button>
        ${r.from ? "<span></span>" : `<button class="rm" data-de="rm" data-r="${i}" aria-label="Remove ${esc(name)}">&times;</button>`}
        ${open ? `<div class="de-more"><input class="line de-cue" data-de-f="cue" data-r="${i}" value="${esc(r.cue)}" placeholder="After I…" maxlength="80" aria-label="After…" ${r.on ? "" : "disabled"}>
          <span class="de-actline"><span class="de-i">I</span><input class="line de-act" data-de-f="action" data-r="${i}" value="${esc(r.action)}" placeholder="what you'll do" maxlength="140" aria-label="I…" ${r.on ? "" : "disabled"}></span></div>` : ""}
      </li>`; }).join("")}</ul>
      <button class="linkbtn de-add" data-de="add" data-v="${sec}">+ add a ritual for this day</button></div>`;
  }
  h += `<div class="de-foot"><div class="btns"><button class="btn" data-de="save">Save for ${esc(when)}</button><button class="btn quiet" data-de="cancel">Cancel</button></div>
    ${ui.dePlanName != null ? `<form class="de-plan" data-de-form="plan"><input class="line" name="name" value="${esc(ui.dePlanName)}" placeholder="Name it, like Holiday" maxlength="30" aria-label="Plan name" autofocus><button class="btn quiet" type="submit">Save plan</button></form>`
      : `<button class="linkbtn" data-de="plan">Reuse this on other days</button>`}</div></section>`;
  return h;
}

/* ---------- actions ---------- */
function deRerender() { renderKeepScroll(); }
document.addEventListener("click", e => {
  const b = e.target.closest("[data-de]"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  // the day this button sits on (two day pages can be open side by side)
  const leaf = b.closest(".leaf[data-route]"), here = leaf && /^day\//.test(leaf.dataset.route) ? leaf.dataset.route.slice(4) : ui.day;
  ui.day = here;
  const k = ui.dayDraft ? ui.dayDraft.k : here, v = b.dataset.v, d = ui.dayDraft;
  switch (b.dataset.de) {
    case "open": ui.dayDraft = { k: here, rows: sortRows(draftOf(here)) }; ui.dePlanName = null; ui.open = null; ui.dayEdit = null; ui.deOpen = null; break;
    case "cancel": ui.dayDraft = null; ui.dePlanName = null; break;
    case "usual-now": { const L = dayLog(here), had = dayExtra(here).map(x => x.id); delete L.ov; delete L.extra; had.forEach(id => delete L.done[id]); save(); toast("Back to your usual rituals"); break; }
    case "from": {
      const yShort = parseKey(addDays(k, -1)).toLocaleDateString("en-GB", { weekday: "short" });
      const src = v === "usual" ? draftUsual(k) : v === "yesterday" ? fitRows(draftOf(addDays(k, -1)), k, "from " + yShort) : fitRows(((S.dayPlans || []).find(p => "plan:" + p.id === v) || { rows: [] }).rows, k, "from " + b.textContent.trim());
      ui.deOpen = null;
      d.rows = sortRows(src);
      toast(v === "usual" ? "Started from your usual rituals" : v === "yesterday" ? "Started from yesterday" : "Started from " + b.textContent.trim());
      break;
    }
    case "shift": {
      const [sec, m] = v.split(":"), dm = +m;
      for (const r of d.rows) if (r.sec === sec && r.on) {
        const old = r.time, nt = toTime(toMin(old) + dm);
        if (r.cue && r.cue.includes(fmtTime(old))) r.cue = r.cue.split(fmtTime(old)).join(fmtTime(nt));
        r.time = nt;
      }
      break;
    }
    case "on": { const r = d.rows[+b.dataset.r]; r.on = !r.on; break; }
    case "rm": d.rows.splice(+b.dataset.r, 1); ui.deOpen = null; break;
    case "row": ui.deOpen = ui.deOpen === +b.dataset.r ? null : +b.dataset.r; break;
    case "add": {
      const same = d.rows.filter(r => r.sec === v && r.on), last = same.length ? Math.max(...same.map(r => toMin(r.time))) : (v === "morning" ? 7 * 60 : 20 * 60);
      d.rows.push({ from: null, sec: v, on: true, time: toTime(last + 15), cue: "", action: "", tiny: "" }); ui.deOpen = d.rows.length - 1;
      ui.deFocusNew = true; break;
    }
    case "save": {
      const missing = d.rows.find(r => r.on && !r.from && !(r.action || "").trim());
      if (missing) { d.rows = d.rows.filter(r => r.from || (r.action || "").trim()); }
      saveDayDraft(d.k, d.rows); save(); const when = dayShort(d.k);
      ui.dayDraft = null; ui.dePlanName = null;
      toast(`Saved for ${when}`); break;
    }
    case "plan": ui.dePlanName = ""; break;
  }
  deRerender();
  if (ui.deFocusNew) { ui.deFocusNew = false; const all = document.querySelectorAll(".dayedit .de-act"); const el = [...all].find(x => !x.value); if (el) el.focus(); }
  if (b.dataset.de === "plan") { const el = document.querySelector(".de-plan input"); if (el) el.focus(); }
}, true);
document.addEventListener("input", e => {
  const el = e.target.closest && e.target.closest("[data-de-f]"); if (!el || !ui.dayDraft) return;
  const r = ui.dayDraft.rows[+el.dataset.r]; if (r) r[el.dataset.deF] = el.value;
}, true);
document.addEventListener("submit", e => {
  const f = e.target.closest("[data-de-form]"); if (!f) return;
  e.preventDefault(); e.stopPropagation();
  const name = (f.elements.name.value || "").trim(); if (!name || !ui.dayDraft) return;
  S.dayPlans = (S.dayPlans || []).filter(p => p.name.toLowerCase() !== name.toLowerCase());
  S.dayPlans.push({ id: uid(), name, rows: ui.dayDraft.rows.map(({ extraId, ...r }) => ({ ...r })) });
  save(); ui.dePlanName = null; deRerender(); toast(`Saved "${name}". Use it from Start from on any day.`);
}, true);

/* ---------- Settings: your day plans ---------- */
function dayPlansSettings() {
  const plans = S.dayPlans || [];
  return `<h3 class="set-h">Day plans</h3>
    <p class="muted small">${plans.length ? "Days you've saved to reuse. Pick one from Start from when you change a day." : "When a day runs differently, tap Change today on the day page, then Reuse this on other days. It will show here."}</p>
    ${plans.length ? `<ul class="set-list">${plans.map(p => `<li class="set-row"><span>${esc(p.name)} <small class="muted">${p.rows.filter(r => r.on).length} rituals</small></span><button class="linkbtn ver-del" data-de-plan-rm="${p.id}">delete</button></li>`).join("")}</ul>` : ""}`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-de-plan-rm]"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const p = (S.dayPlans || []).find(x => x.id === b.dataset.dePlanRm); if (!p) return;
  S.dayPlans = S.dayPlans.filter(x => x !== p); save(); renderKeepScroll();
  toast(`Deleted "${p.name}"`, { label: "Undo", fn: () => { S.dayPlans.push(p); save(); renderKeepScroll(); } });
}, true);
