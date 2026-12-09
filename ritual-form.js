/* Ritual form: one sentence, mostly taps.
   Keeps the parts that do the work: a cue tied to something you already do (implementation intention),
   one clear action, a tiny version for hard days, a fixed time, and the weekend-drift warning.
   Everything else is filled in for you and shown, so it can be changed. */

const RF_ANCHORS = {
  morning: ["When my alarm goes", "After I get up", "After I brush my teeth", "After my first drink", "After breakfast"],
  evening: ["When I finish work", "After dinner", "After I brush my teeth", "When I get into bed"],
};
const RF_NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30, forty: 40, "forty-five": 45, sixty: 60 };
const RF_N = "\\d+|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty-five|forty|sixty";
const rfNum = s => /^\d+$/.test(s) ? +s : (RF_NUMW[String(s).toLowerCase()] || 0);
const rfLib = a => { const t = (a || "").trim().toLowerCase(); return t ? RLIB.find(r => r.action.toLowerCase() === t) : null; };
const rfSecOf = t => (t && mins(t) < 14 * 60) ? "morning" : "evening";
const RF_DAYS = [["all", "Every day", [1, 2, 3, 4, 5, 6, 7]], ["wk", "Weekdays", [1, 2, 3, 4, 5]], ["we", "Weekends", [6, 7]]];
const rfPreset = ds => { const s = [...ds].sort((a, b) => a - b).join(); const p = RF_DAYS.find(x => x[2].join() === s); return p ? p[0] : null; };
const rfOne = w => /(ss|sh|ch|x)es$/i.test(w) ? w.slice(0, -2) : w.replace(/s$/i, "");

/* the smallest version that still counts */
function tinyFor(a) {
  a = (a || "").trim(); if (!a) return "";
  const lib = rfLib(a); if (lib) return lib.tiny;
  let m = a.match(new RegExp(`\\b(${RF_N})(\\s+to\\s+(${RF_N}))?\\s+(minutes?|mins?)\\b`, "i"));
  if (m) return a.replace(m[0], rfNum(m[1]) > 2 ? "two minutes" : "one minute");
  m = a.match(new RegExp(`\\b(${RF_N}|an|a)(\\s+to\\s+(${RF_N}))?\\s+hours?\\b`, "i"));
  if (m) return a.replace(m[0], "ten minutes");
  m = a.match(new RegExp(`\\b(${RF_N})\\s+(pages|lines|glasses|push-ups|press-ups|squats|words|breaths|laps|chapters|songs|exercises|things|items|sentences)\\b`, "i"));
  if (m && rfNum(m[1]) > 1) return a.replace(m[0], "one " + rfOne(m[2]));
  return "just start, for two minutes";
}

/* a short name for the week grid */
function autoLabel(a) {
  a = (a || "").trim(); if (!a) return "";
  const lib = rfLib(a); if (lib) return lib.label;
  let s = a.toLowerCase().split(/[,;.]|\s+and\s+|\s+then\s+/)[0].trim();
  s = s.replace(/^(do|have|take|go for|spend)\s+/, "");
  s = s.replace(/\s+for\s+.*$/, "");
  s = s.replace(/^(a|an|the|my|some)\s+(?=\d|one|two|three|four|five|ten|fifteen|twenty|thirty)/, "");
  s = s.replace(new RegExp(`^(${RF_N}|a|an)(\\s+to\\s+(${RF_N}))?\\s+(minutes?|mins?|hours?)(\\s+of)?\\s+`), "");
  s = s.replace(/^(a|an|the|my|some)\s+/, "");
  const w = s.split(/\s+/).filter(Boolean).slice(0, 3);
  while (w.length > 1 && /^(a|an|the|of|my|for|to|and|with|in|on|at|full|few|some)$/.test(w[w.length - 1])) w.pop();
  s = w.join(" ").slice(0, 24);
  return s ? s[0].toUpperCase() + s.slice(1) : "";
}

function rfCueChips(d) {
  const t = d.time ? mins(d.time) : 0;
  const prev = liveHabits().filter(h => h.section === d.section && h.id !== d.id && mins(h.time) <= t).sort((a, b) => mins(a.time) - mins(b.time)).pop();
  const out = []; if (prev) out.push("After " + prev.label.charAt(0).toLowerCase() + prev.label.slice(1));
  out.push(...(RF_ANCHORS[d.section] || []));
  if (d.time) out.push("At " + fmtTime(d.time));
  const cur = (d.cue || "").trim().toLowerCase(), seen = new Set();
  return out.filter(c => { const k = c.toLowerCase(); if (seen.has(k) || k === cur) return false; seen.add(k); return true; }).slice(0, 6);
}
function rfSuggest(d) {
  const q = (d.action || "").trim().toLowerCase(); if (q.length < 2 || rfLib(q)) return [];
  const re = new RegExp("\\b" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), mine = new Set(liveHabits().map(h => h.action.toLowerCase()));
  return RLIB.filter(r => !mine.has(r.action.toLowerCase()) && (re.test(r.label) || re.test(r.action))).slice(0, 3);
}

/* the parts that change while typing, redrawn without touching the inputs */
const rfPrevHTML = d => {
  const cue = d.cue || (d.time ? "At " + fmtTime(d.time) : ""), tiny = d.tiny || tinyFor(d.action);
  return `<span class="rf-pt">${esc(fmtTime(d.time))}</span><span class="intent"><span class="cue">${esc(cue)},</span> I ${d.action ? esc(d.action) : `<span class="faint">…</span>`}.${tiny ? `<small>Hard day: I ${esc(tiny)}.</small>` : ""}</span>`;
};
const rfCueHTML = d => rfCueChips(d).map(c => `<button type="button" class="stk-chip rf-chip" data-rf="cue" data-v="${esc(c)}">${esc(c)}</button>`).join("");
const rfSuggHTML = d => rfSuggest(d).map(r => `<button type="button" class="stk-chip rf-chip rf-lib" data-rf="pick" data-v="${r.id}"><b>${esc(r.label)}</b> <span>${esc(r.action)}</span></button>`).join("");
const rfName = d => (d.labelSet ? d.label : autoLabel(d.action)) || "";
const rfMetaHTML = d => `Shows under ${d.section === "morning" ? "Morning" : "Evening"}${rfName(d) ? `, called “${esc(rfName(d))}”` : ""}, ${d.track === false ? "as a cue with no tick" : "ticked each day"}.`;

function rfRefresh() {
  const f = app.querySelector("form.rf"); if (!f || !ui.draft) return;
  const d = ui.draft, q = s => f.querySelector(s);
  q("#rf-prev").innerHTML = rfPrevHTML(d);
  q("#rf-cues").innerHTML = rfCueHTML(d);
  q("#rf-sugg").innerHTML = rfSuggHTML(d);
  const tiny = f.elements.tiny, sug = tinyFor(d.action);
  tiny.placeholder = sug || "put my trainers on";
  q("#rf-tinyhint").hidden = !!d.tiny || !sug;
  q("#rf-meta-txt").innerHTML = rfMetaHTML(d);
}

function editForm() {
  const d = ui.draft, isNew = String(ui.edit).startsWith("new:");
  if (!d._rf) { d._rf = 1; d.labelSet = !isNew && !!d.label; d.secSet = !isNew && d.section !== rfSecOf(d.time); d.pickDays = !rfPreset(d.days); }
  const preset = d.pickDays ? null : rfPreset(d.days), hasWeekend = d.days.includes(6) || d.days.includes(7), wkOpen = hasWeekend && (d.weekendTime || d.wkOpen);
  let gap = "";
  if (d.weekendTime && d.time && hasWeekend) {
    const g = mins(d.weekendTime) - mins(d.time);
    if (Math.abs(g) > 60) gap = `<p class="warn">That's ${Math.floor(Math.abs(g) / 60)}h ${pad(Math.abs(g) % 60)}m ${g > 0 ? "later" : "earlier"} than weekdays. More than an hour of drift is social-jetlag territory (see Why).</p>`;
  }
  const sug = tinyFor(d.action);
  return `<form class="form rf" data-a="editsave">
    <p class="rf-prev" id="rf-prev" aria-live="polite">${rfPrevHTML(d)}</p>
    <div class="field"><span>When</span>
      <div class="rf-when"><input class="line rf-time" type="time" name="time" value="${esc(d.time)}" required aria-label="Time">
        <input class="line" name="cue" value="${esc(d.cue)}" maxlength="80" placeholder="After I…" aria-label="After or when">
      </div>
      <div class="rf-chips" id="rf-cues" role="group" aria-label="Things you already do">${rfCueHTML(d)}</div></div>
    <label class="field"><span>I will</span><input class="line" name="action" value="${esc(d.action)}" maxlength="140" placeholder="do 15 minutes of yoga" autocomplete="off"></label>
    <div class="rf-chips" id="rf-sugg" role="group" aria-label="From the ideas">${rfSuggHTML(d)}</div>
    <label class="field"><span>On a hard day, at least I</span><input class="line" name="tiny" value="${esc(d.tiny)}" maxlength="140" placeholder="${esc(sug || "put my trainers on")}" autocomplete="off"></label>
    <p class="small faint rf-hint" id="rf-tinyhint" ${d.tiny || !sug ? "hidden" : ""}>Leave it empty to use the suggestion.</p>
    <div class="field"><span>Days</span><div class="seg rf-days" role="group" aria-label="Days">
      ${RF_DAYS.map(([k, l]) => `<button type="button" data-rf="days" data-v="${k}" aria-pressed="${preset === k}">${l}</button>`).join("")}
      <button type="button" data-rf="days" data-v="pick" aria-pressed="${!preset}">Pick days</button></div>
      ${preset ? "" : `<div class="days" role="group" aria-label="Pick days">${ALL.map(n => `<button type="button" data-a="dday" data-v="${n}" aria-pressed="${d.days.includes(n)}" aria-label="${DAYSHORT[n]}">${DAYLETTER[n]}</button>`).join("")}</div>`}</div>
    ${!hasWeekend ? "" : wkOpen
      ? `<div class="rf-wk"><label class="field"><span>Weekend time</span><input class="line rf-time" type="time" name="weekendTime" value="${esc(d.weekendTime)}"></label>
          <button type="button" class="linkbtn" data-rf="wkoff">Same as weekdays</button></div>`
      : `<p class="rf-line"><button type="button" class="linkbtn" data-rf="wk">A different time at weekends</button></p>`}
    ${gap}
    <p class="rf-meta"><span id="rf-meta-txt">${rfMetaHTML(d)}</span> <button type="button" class="linkbtn" data-rf="more" aria-expanded="${!!d.more}">${d.more ? "Done" : "Change"}</button></p>
    ${d.more ? `<div class="rf-more">
      <div class="field"><span>Part of the day</span><div class="seg" role="group">
        <button type="button" data-rf="sec" data-v="morning" aria-pressed="${d.section === "morning"}">Morning</button>
        <button type="button" data-rf="sec" data-v="evening" aria-pressed="${d.section === "evening"}">Evening</button></div></div>
      <div class="field"><span>Each day</span><div class="seg" role="group" aria-label="Tick it or keep it as a cue">
        <button type="button" data-rf="track" data-v="on" aria-pressed="${d.track !== false}">Tick it</button>
        <button type="button" data-rf="track" data-v="off" aria-pressed="${d.track === false}">Just a cue</button></div>
        <small class="muted">Tick what you're still learning. Something already automatic can stay as a cue for the next ritual.</small></div>
      <label class="field"><span>Name in the week grid</span><input class="line" name="label" value="${esc(rfName(d))}" maxlength="24"></label></div>` : ""}
    ${ui.errors ? `<p class="err">${esc(ui.errors)}</p>` : ""}
    <div class="btns"><button class="btn" type="submit">Save</button>
      ${isNew ? `<button class="btn quiet" type="submit" data-next="1">Save and add the next one</button>` : ""}
      <button class="btn quiet" type="button" data-a="editcancel">Cancel</button>
      ${isNew ? "" : `<button class="btn quiet danger" type="button" data-a="delask">Delete</button>`}</div>
    ${ui.confirm === ui.edit ? `<div class="confirm"><p>Delete "${esc(d.label)}"? Past ticks stay in your log but won't show in the grid.</p>
      <div class="btns"><button class="btn danger" type="button" data-a="deldo">Delete it</button><button class="btn quiet" type="button" data-a="delcancel">Keep it</button></div></div>` : ""}
  </form>`;
}

function rfFocus(name) {
  setTimeout(() => {
    const f = app.querySelector("form.rf"); if (!f) return;
    const el = f.elements[name]; if (!el) return;
    const r = f.getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight * 0.6) f.scrollIntoView({ block: "start", behavior: "smooth" });
    try { el.focus({ preventScroll: true }); } catch (_) { el.focus(); }
  }, 0);
}

document.addEventListener("click", e => {
  const add = e.target.closest('[data-a="addhabit"]'); if (add) { rfFocus("action"); return; }
  const b = e.target.closest("[data-rf]"); if (!b || !ui.draft) return;
  e.preventDefault(); e.stopPropagation(); readDraft();
  const d = ui.draft, v = b.dataset.v; let focus = null;
  switch (b.dataset.rf) {
    case "cue": d.cue = v; if (!d.action) focus = "action"; break;
    case "pick": { const r = RLIB_BY_ID[v]; if (!r) return; d.action = r.action; if (!d.tiny) d.tiny = r.tiny;
      if (!d.cue || /^at\s/i.test(d.cue)) d.cue = r.cue; break; }
    case "days": if (v === "pick") d.pickDays = true; else { d.pickDays = false; d.days = [...RF_DAYS.find(x => x[0] === v)[2]]; } break;
    case "wk": d.wkOpen = true; focus = "weekendTime"; break;
    case "wkoff": d.weekendTime = ""; d.wkOpen = false; break;
    case "more": if (!d.more && !d.labelSet) d.label = autoLabel(d.action); d.more = !d.more; break;
    case "sec": d.section = v; d.secSet = true; break;
    case "track": d.track = v === "off" ? false : undefined; break;
    default: return;
  }
  renderKeepScroll(); if (focus) rfFocus(focus);
}, true);

document.addEventListener("input", e => {
  const el = e.target, f = el.form; if (!f || !f.classList.contains("rf") || !ui.draft) return;
  readDraft(); const d = ui.draft;
  if (el.name === "label") d.labelSet = !!el.value.trim();
  if (el.name === "time" && !d.secSet && d.time) d.section = rfSecOf(d.time);   // app.js redraws after a time change
  if (el.name !== "time" && el.name !== "weekendTime") rfRefresh();
});
