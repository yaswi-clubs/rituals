"use strict";
/* =========================================================
   Settings: a short home screen that opens five sections.
   Home shows what each section is set to now, so most visits
   end there. Risky actions live at the bottom of Versions and backup.
   ========================================================= */

const SET_SECTIONS = [
  { id: "appearance", title: "Appearance", icon: "c-rainbow", desc: "Colours, paper, dots and lines, ink and handwriting" },
  { id: "cover", title: "Cover and title page", icon: "book", desc: "The outside of the journal and its first page" },
  { id: "rituals", title: "Rituals", icon: "c-sun", desc: "Your morning and evening routine" },
  { id: "daily", title: "Day page and reminder", icon: "pencil", desc: "Ticks, how rituals show, a daily reminder, Apple Pencil" },
  { id: "data", title: "Backups", icon: "c-clip", desc: "Backups to keep elsewhere, automatic copies, and recently deleted pages" },
];
const PRESETS = [
  { id: "classic", name: "Classic", look: { palette: "classic", paper: "cool", pattern: "dots", ink: "navy", font: "shantell", size: "m" } },
  { id: "pastel", name: "Soft pastel", look: { palette: "pastel", paper: "blush", pattern: "dots", ink: "plum", font: "patrick", size: "m" } },
  { id: "kraft", name: "Kraft notebook", look: { palette: "earthy", paper: "kraft", pattern: "grid", ink: "sepia", font: "kalam", size: "m" } },
  { id: "seaside", name: "Seaside", look: { palette: "ocean", paper: "mint", pattern: "lines", ink: "forest", font: "shantell", size: "m" } },
  { id: "minimal", name: "Minimal", look: { palette: "mono", paper: "ivory", pattern: "blank", ink: "black", font: "neat", size: "m" } },
];

function renderSettings() {
  const sec = ui.setSec;
  if (sec !== "rituals") { ui.rlib = null; ui.rlClearAsk = false; }   // coming back lands on your rituals, not mid-browse
  // inside ready-made routines, the only way back is to your rituals
  const back = sec === "rituals" && ui.rlib && ui.rlib.view ? "" : sec ? `<a class="linkbtn set-back" href="#edit">&lsaquo; Settings</a>` : `<a class="linkbtn set-back" href="#index">&lsaquo; Journal</a>`;
  const screen = { appearance: appearanceScreen, cover: coverScreen, rituals: ritualsScreen, data: dataScreen, daily: dailyScreen, trial: trialScreen }[sec] || settingsHome;
  app.innerHTML = `<div class="settings">${back}${screen()}</div>`;
}

/* ---------- home ---------- */
const optName = (key, v) => { const o = LOOK[key].opts[v]; return o ? o.name : v; };
function backupAge() {
  const t = S.settings.lastBackup; if (!t) return null;
  return Math.floor((Date.now() - new Date(t)) / 864e5);
}
function backupLine() {
  const d = backupAge();
  if (d === null) return "No backup downloaded yet";
  return d === 0 ? "Last backup today" : d === 1 ? "Last backup yesterday" : `Last backup ${d} days ago`;
}
function settingsHome() {
  const L = look(), C = cover(), snaps = getSnaps();
  const morning = liveHabits().filter(h => h.section === "morning").length, evening = liveHabits().length - morning;
  const summary = {
    appearance: `${optName("palette", L.palette)}, ${optName("paper", L.paper).toLowerCase()}, ${optName("pattern", L.pattern).toLowerCase()}`,
    cover: `"${C.title || "Rituals"}", ${C.colour} ${C.texture}`,
    rituals: `${morning + evening} rituals: ${morning} morning, ${evening} evening`,
    data: `${snaps.length} automatic ${snaps.length === 1 ? "copy" : "copies"}. ${backupLine()}`,
    daily: `${tickShape() === "box" ? "Boxes" : "Circles"}, ${S.settings.rows === "full" ? "full sentences" : "short names"}${S.settings.remindAt ? `, reminder at ${fmtTime(S.settings.remindAt)}` : ", no reminder yet"}`,
  };
  let h = `<h1>Settings</h1>`;
  if (loadProblem) h += `<a class="set-alert" href="#edit/data"><strong>${esc(loadProblem)}.</strong> The old data was set aside, not lost. Open Backups to restore it.</a>`;
  const age = backupAge();
  if (age === null || age > 7) h += `<div class="set-alert soft"><p>Everything lives only on this device. ${age === null ? "You haven't downloaded a backup yet." : `Your last backup was ${age} days ago.`}</p>
      <button class="btn" data-a="download">Download a backup</button></div>`;
  h += `<div class="set-quick"><span>Day or night</span><div class="seg" role="group" aria-label="Day or night">
      ${[["auto", "Match device"], ["day", "Day"], ["night", "Night"]].map(([v, l]) => `<button data-a="theme" data-v="${v}" aria-pressed="${S.settings.theme === v}">${l}</button>`).join("")}</div></div>`;
  h += `<ul class="set-list">${SET_SECTIONS.map(s => `<li><a class="set-row" href="#edit/${s.id}">
      <span class="set-ico">${STICKER_BY_ID[s.icon].svg}</span>
      <span class="set-txt"><span class="set-t">${s.title}</span><span class="set-s">${esc(summary[s.id])}</span></span>
      <span class="set-chev" aria-hidden="true">&rsaquo;</span></a></li>`).join("")}</ul>`;
  h += `<ul class="set-list set-minor"><li><a class="set-row" href="#edit/trial"><span class="set-ico">${STICKER_BY_ID["c-star"].svg}</span><span class="set-txt"><span class="set-t">Your four-week trial</span><span class="set-s">Private numbers: is it worth keeping?</span></span><span class="set-chev" aria-hidden="true">&rsaquo;</span></a></li>
    <li><a class="set-row" href="#why"><span class="set-ico">${STICKER_BY_ID.key.svg}</span><span class="set-txt"><span class="set-t">How this journal works</span><span class="set-s">The research behind each feature</span></span><span class="set-chev" aria-hidden="true">&rsaquo;</span></a></li></ul>`;
  h += `<p class="small faint set-foot">Works offline once loaded. No account, no tracking. Everything stays on this device.<span id="appver"></span></p>`;
  return h;
}

/* ---------- appearance ---------- */
function presetCard(p) {
  const pal = LOOK.palette.opts[p.look.palette].a, paper = LOOK.paper.opts[p.look.paper].c, ink = LOOK.ink.opts[p.look.ink].day, f = LOOK.font.opts[p.look.font];
  const L = look(), on = Object.entries(p.look).every(([k, v]) => L[k] === v);
  const pat = { dots: `radial-gradient(circle, ${ink}33 1px, transparent 1.4px) 0 0/9px 9px`, lines: `linear-gradient(transparent 11px, ${ink}2a 11px, ${ink}2a 12px) 0 0/100% 12px`,
    grid: `linear-gradient(${ink}22 1px, transparent 1px) 0 0/9px 9px, linear-gradient(90deg, ${ink}22 1px, transparent 1px) 0 0/9px 9px`, blank: "none" }[p.look.pattern];
  return `<button class="preset" data-preset="${p.id}" aria-pressed="${on}">
    <span class="preset-page" style="background:${pat === "none" ? "" : pat + ","} ${paper}; color:${ink}">
      <span class="preset-tape" style="background:${pal[0]}"></span><span class="preset-aa" style="font-family:${f.family}, cursive">Aa</span>
      <span class="preset-dots">${pal.map(c => `<i style="background:${c}"></i>`).join("")}</span></span>
    <span class="preset-name">${p.name}</span></button>`;
}
function appearanceScreen() {
  const L = look();
  return `<h1>Appearance</h1><p class="muted">Start from a ready-made look, then fine-tune. Changes apply straight away.</p>
    <div class="set-sticky">${lookPreview()}</div>
    <h3 class="set-h">Ready-made looks</h3><div class="presets">${PRESETS.map(presetCard).join("")}</div>
    <h3 class="set-h">Colours and paper</h3>${swatchRow("look", "palette", L.palette)}${swatchRow("look", "paper", L.paper)}${swatchRow("look", "pattern", L.pattern)}${swatchRow("look", "detail", L.detail)}
    <h3 class="set-h">Ink and handwriting</h3>${swatchRow("look", "ink", L.ink)}${swatchRow("look", "font", L.font)}${swatchRow("look", "size", L.size)}
    <h3 class="set-h">Night</h3>
    <div class="field"><span>Day or night</span><div class="seg" role="group" aria-label="Day or night">
      ${[["auto", "Match device"], ["day", "Day"], ["night", "Night"]].map(([v, l]) => `<button data-a="theme" data-v="${v}" aria-pressed="${S.settings.theme === v}">${l}</button>`).join("")}</div></div>
    ${swatchRow("look", "night", L.night)}
    <p class="set-reset"><button class="linkbtn" data-look="reset">Back to the original look</button></p>`;
}
/* ---------- day page and reminder ---------- */
function dailyScreen() {
  const t = S.settings.remindAt || "21:00";
  return `<h1>Day page and reminder</h1>
    <h3 class="set-h">Ticks</h3>
    <div class="field"><span>Tick in a</span><div class="seg" role="group" aria-label="Tick style">
      ${[["circle", "Circle"], ["box", "Box"]].map(([v, l]) => `<button data-a="tickstyle" data-v="${v}" aria-pressed="${tickShape() === v}">${l}</button>`).join("")}</div></div>
    <div class="field"><span>Rituals on the day page</span><div class="seg" role="group" aria-label="How rituals show on the day page">
      ${[["short", "Short names"], ["full", "Full sentences"]].map(([v, l]) => `<button data-a="rowstyle" data-v="${v}" aria-pressed="${(S.settings.rows === "full" ? "full" : "short") === v}">${l}</button>`).join("")}</div>
      <small class="muted">Short names still show the full "after…, I…" sentence on the one that's up next, on new rituals for their first two weeks, and when you tap one.</small></div>
    <h3 class="set-h">Apple Pencil</h3>
    <div class="field"><span>Write with the Pencil without tapping Draw</span><div class="seg" role="group" aria-label="Pencil writes on the page">
      ${[[1, "On"], [0, "Off"]].map(([v, l]) => `<button data-a="pencilwrites" data-v="${v}" aria-pressed="${(S.settings.pencilWrites !== 0) === !!v}">${l}</button>`).join("")}</div>
      <small class="muted">On blank paper the Pencil writes. On a tick, a button or a text box it taps and types as usual. Fingers scroll and turn pages.</small></div>
    <div class="field"><span>Eraser button</span><div class="seg" role="group" aria-label="Which side the eraser button sits">
      ${[["left", "Left side"], ["right", "Right side"]].map(([v, l]) => `<button data-a="eraserside" data-v="${v}" aria-pressed="${(S.settings.eraserSide === "right" ? "right" : "left") === v}">${l}</button>`).join("")}</div>
      <small class="muted">On an iPad, a round eraser button sits at the edge of the screen once you've used the Pencil. Tap it to switch to the eraser and again to go back, or hold it with your thumb while you rub out. Put it on the side of the hand that isn't holding the Pencil.</small></div>
    <h3 class="set-h">A daily reminder</h3>
    <p class="muted">A web journal can't send its own reminders on iPhone, so put one in the apps that can. One a day is enough: a nudge to open the journal, tied to a moment you already have.</p>
    <div class="field"><span>Remind me at</span><input class="line rem-time" type="time" id="remindAt" value="${esc(t)}"></div>
    <div class="btns"><button class="btn" data-a="remindics">Add to my calendar</button></div>
    <p class="small muted">Downloads a calendar event that repeats every day with an alert. Open it and tap Add.</p>
    <details class="rem-steps"><summary>Or use an iPhone Shortcut</summary>
      <ol><li>Open Shortcuts, then Automation, then New Automation.</li><li>Choose Time of Day, pick your time, and Run Immediately.</li>
      <li>Add the action Show Notification, with "Open Rituals".</li></ol>
      <p class="small muted">Open the journal from your Home Screen. A link opens Safari, which keeps a separate copy of the journal.</p></details>`;
}
function remindICS(t) {
  const [hh, mm] = t.split(":"), d = todayKey().replace(/-/g, "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rituals//Reminder//EN", "BEGIN:VEVENT", `UID:rituals-daily-${Date.now()}@rituals`, `DTSTAMP:${stamp}`,
    `DTSTART:${d}T${hh}${mm}00`, "DURATION:PT5M", "RRULE:FREQ=DAILY", "SUMMARY:Open Rituals", "DESCRIPTION:Tick what's next. The tiny version counts.",
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Open Rituals", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
document.addEventListener("click", e => {
  const b = e.target.closest('[data-a="remindics"]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const t = (document.getElementById("remindAt") || {}).value || "21:00";
  S.settings.remindAt = t; save();
  const u = URL.createObjectURL(new Blob([remindICS(t)], { type: "text/calendar" })), l = document.createElement("a");
  l.href = u; l.download = "rituals-reminder.ics"; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000);
  toast(`Reminder for ${fmtTime(t)} downloaded. Open it to add it to your calendar.`);
}, true);
function lookPreview() {
  return `<div class="lookprev" aria-hidden="true"><div class="lookprev-page">
      <span class="tape morning lp-tape">Morning</span>
      <div class="lp-row"><span class="lp-t">6:45</span><span class="bullet tick-${tickShape()} as-mark lp-x" data-on="true">${tickSVG("lp1")}</span><span><span class="cue">After I get up,</span> I do yoga.</span></div>
      <div class="lp-row"><span class="lp-t">7:00</span><span class="bullet tick-${tickShape()} as-mark lp-x" data-on="false">${tickSVG("lp2")}</span><span><span class="cue">After yoga,</span> I sit for ten minutes.</span></div>
      <span class="lp-note">One miss changes nothing.</span><span class="tape evening lp-tape3">Evening</span>
    </div></div>`;
}

/* ---------- cover ---------- */
function coverScreen() {
  const C = cover(), t = S.settings.titlepage || {}, uses = k => (COVER_USES[C.design] || COVER_USES.foil).includes(k);
  return `<h1>Cover and title page</h1><p class="muted">The cover is the outside of the journal. The title page is the first page inside it.</p>
    <div class="set-sticky cover-sticky"><div class="coverprev">${coverFace(true)}</div></div>
    <h3 class="set-h">Design</h3>${coverDesignPicker()}
    <h3 class="set-h">Words</h3>
    <div class="two"><label class="field"><span>Title</span><input class="line" data-coverf="title" value="${esc(C.title)}" maxlength="28"></label>
    <label class="field"><span>Under the title</span><input class="line" data-coverf="sub" value="${esc(C.sub)}" placeholder="${new Date().getFullYear()}" maxlength="28"></label></div>
    <h3 class="set-h">Material</h3>${swatchRow("cover", "colour", C.colour)}${uses("texture") ? swatchRow("cover", "texture", C.texture) : ""}${uses("foil") ? coverFoilRow(C.foil) : ""}
    <h3 class="set-h">Details</h3>${uses("emblem") ? swatchRow("cover", "emblem", C.emblem) : ""}${swatchRow("cover", "band", C.band)}${swatchRow("cover", "ribbon", C.ribbon)}
    <h3 class="set-h">When the journal opens</h3>
    <label class="checkrow"><input type="checkbox" data-coverf="openOnCover" ${C.openOnCover ? "checked" : ""}> Show the cover first, even when opened from a link to today</label>
    <h3 class="set-h">Title page</h3>
    <p class="muted small">${t.owner ? `Belongs to ${esc(t.owner)}.` : "Add your name and a line to keep."}</p>
    <p><a class="btn quiet" href="#title">Open the title page</a></p>`;
}

/* ---------- rituals ---------- */
function ritualsScreen() {
  if (ui.rlib && ui.rlib.view) return ritualLibraryView();     // ready-made routines and ideas open as their own view
  const live = liveHabits();
  let h = `<h1>Rituals</h1><p class="muted">${live.length ? "Tap a ritual to change it. They sort by time." : "No rituals yet. Start from a ready-made routine, or add your own below."}</p>
    <div class="rs-actions">
      <button class="btn" data-rl="view" data-v="person">Start from a ready-made routine</button>
      <button class="btn quiet" data-rl="view" data-v="goal">Ideas to add</button>
      ${live.length && !ui.rlClearAsk ? `<button class="linkbtn rs-clear" data-rl="clear-ask">Clear all</button>` : ""}
    </div>
    ${ui.rlClearAsk ? `<div class="confirm"><p>Remove all ${live.length} rituals from today? Past days stay as they were, and a version is kept first.</p>
      <div class="btns"><button class="btn danger" data-rl="clear">Clear all</button><button class="btn quiet" data-rl="clear-cancel">Keep them</button></div></div>` : ""}`;
  for (const [sec, title] of [["morning", "Morning"], ["evening", "Evening"]]) {
    h += `<div><h2 class="tape ${sec} ${sec === "evening" ? "alt" : ""}">${title}</h2></div><ul class="hlist">`;
    const hs = live.filter(x => x.section === sec).sort((a, b) => mins(a.time) - mins(b.time));
    for (const x of hs) {
      const open = ui.edit === x.id;
      h += `<li class="hitem"><button class="hsum" data-a="editopen" data-id="${x.id}" aria-expanded="${open}">
        <span class="t">${esc(fmtTime(x.time))}</span><span>${esc(x.label)}</span><span class="d">${esc(daysText(x.days))}</span></button>
        ${open ? editForm() : ""}</li>`;
    }
    if (ui.edit === "new:" + sec) h += `<li class="hitem">${editForm()}</li>`;
    h += `</ul><p><button class="linkbtn" data-a="addhabit" data-v="${sec}">+ add a ${sec} ritual</button></p>`;
  }
  if ((S.dayPlans || []).length) h += dayPlansSettings();
  return h;
}

/* ---------- versions and backup ---------- */
const fmtAt = at => new Date(at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const REASON = { "before replace": "Before changing routine", "before clear": "Before clearing rituals", daily: "Daily copy", "before erase": "Before erasing", "before reset": "Before resetting rituals", "before restore": "Before restoring", "before delete": "Before deleting a page" };
function versionRow(x, hidden) {
  const ask = ui.verAsk && ui.verAsk.at === x.at ? ui.verAsk.what : null;
  const label = `<span class="ver-txt"><span>${esc(fmtAt(x.at))}</span><span class="small muted">${esc(REASON[x.reason] || x.reason)}, ${esc(summarise(x.data))}</span></span>`;
  if (ask === "restore") return `<li class="ver is-asking">${label}<div class="confirm"><p>Go back to this copy? What's here now is saved first, so you can undo it.</p>
      <div class="btns"><button class="btn" data-ver="restore" data-v="${esc(x.at)}">Restore</button><button class="btn quiet" data-ver="cancel">Keep current</button></div></div></li>`;
  if (ask === "delete") return `<li class="ver is-asking">${label}<div class="confirm"><p>Delete this copy? This can't be undone.</p>
      <div class="btns"><button class="btn danger" data-ver="delete" data-v="${esc(x.at)}">Delete copy</button><button class="btn quiet" data-ver="cancel">Keep it</button></div></div></li>`;
  return `<li class="ver">${label}<span class="ver-acts">
      <button class="linkbtn" data-ver="ask-restore" data-v="${esc(x.at)}">go back to this</button>
      ${hidden ? `<button class="linkbtn" data-ver="unhide" data-v="${esc(x.at)}">show</button>` : ""}
      <button class="linkbtn ver-del" data-ver="ask-delete" data-v="${esc(x.at)}" aria-label="Delete the copy from ${esc(fmtAt(x.at))}">delete</button></span></li>`;
}
function dataScreen() {
  const all = getSnaps().slice().reverse(), shown = all.filter(x => !x.hidden), hidden = all.filter(x => x.hidden);
  const keep = S.settings.keepVersions || 6, limit = ui.verAll ? shown.length : 3, aside = setAsideList().reverse();
  let h = `<h1>Backups</h1>`;
  h += `<div class="set-card"><h3 class="set-h first">Keep a copy somewhere safe</h3>
    <p class="muted small">A backup is a file you keep somewhere else, like your email or cloud drive. It's the only copy that survives if this browser's data is cleared. ${esc(backupLine())}.</p>
    <div class="btns"><button class="btn" data-a="download">Download a backup</button><button class="btn quiet" data-a="copy">Copy as text</button><button class="btn quiet" data-a="restoreopen" aria-expanded="${!!ui.restore}">Restore from a backup</button></div>`;
  if (ui.restore) h += `<div class="confirm"><label class="field"><span>Choose a backup file, or paste one</span>
      <input type="file" id="restorefile" accept="application/json,.json" style="margin:6px 0;font-size:14px">
      <textarea class="box" id="restoretext" spellcheck="false" placeholder="or paste the text here">${esc(ui.restoreText)}</textarea></label>
      ${ui.errors ? `<p class="err">${esc(ui.errors)}</p>` : ""}
      <p class="small">Restoring replaces everything on this device. A version of what's here now is kept first.</p>
      <div class="btns"><button class="btn" data-a="restoredo">Replace with backup</button><button class="btn quiet" data-a="restorecancel">Cancel</button></div></div>`;
  h += `</div>`;
  h += `<div class="set-card"><h3 class="set-h first">Automatic copies on this phone</h3>
    <p class="muted small">The journal saves a copy of itself once a day, and before anything is erased or restored, so you can go back. The oldest copies are dropped as new ones arrive.</p>
    <div class="field"><span>Keep</span><div class="seg" role="group" aria-label="How many copies to keep">${[3, 6, 10].map(n => `<button data-ver="keep" data-v="${n}" aria-pressed="${keep === n}">${n} copies</button>`).join("")}</div></div>`;
  h += shown.length ? `<ul class="vers">${shown.slice(0, limit).map(x => versionRow(x, false)).join("")}</ul>` : `<p class="small faint">No copies yet.</p>`;
  if (shown.length > 3) h += `<p><button class="linkbtn" data-ver="all">${ui.verAll ? "Show fewer" : `Show all ${shown.length}`}</button></p>`;
  if (hidden.length) h += `<details class="ver-hidden" ${ui.verHiddenOpen ? "open" : ""}><summary data-ver="hidden-toggle">Hidden (${hidden.length})</summary><ul class="vers">${hidden.map(x => versionRow(x, true)).join("")}</ul></details>`;
  if (all.length > 1) h += ui.verAsk && ui.verAsk.what === "prune" ? `<div class="confirm"><p>Delete every copy except the newest? This can't be undone.</p><div class="btns"><button class="btn danger" data-ver="prune">Delete ${all.length - 1}</button><button class="btn quiet" data-ver="cancel">Keep them</button></div></div>`
    : `<p><button class="btn quiet" data-ver="ask-prune">Delete all but the newest</button></p>`;
  h += `</div>`;
  const bin = purgeBin(), kb = Math.max(1, Math.round(binBytes() / 1024)), days = binDays();
  h += `<div class="set-card" id="set-bin"><h3 class="set-h first">Recently deleted</h3>
    <p class="muted small">Deleted pages wait here with their stickers and drawings, then clear themselves. They aren't included in copies or backups. ${bin.length ? `${bin.length} ${bin.length === 1 ? "page" : "pages"}, about ${kb} KB.` : "Empty."}</p>
    <div class="field"><span>Keep deleted pages for</span><div class="seg" role="group" aria-label="How long to keep deleted pages">${[7, 30, 90].map(n => `<button data-bin="days" data-v="${n}" aria-pressed="${days === n}">${n} days</button>`).join("")}</div></div>
    ${binList("settings")}</div>`;
  if (aside.length) h += `<div class="set-card"><h3 class="set-h first">Couldn't be loaded</h3><p class="muted small">Saved data that failed to load, kept untouched in case it can be recovered.</p>
    <ul class="vers">${aside.map(k => { let raw = ""; try { raw = localStorage.getItem(k) || ""; } catch (e) {}
      const ask = ui.verAsk && ui.verAsk.at === k;
      return `<li class="ver ${ask ? "is-asking" : ""}"><span class="ver-txt"><span>${esc(fmtAt(k.slice(ASIDE_PREFIX.length)))}</span><span class="small muted">${esc(summarise(raw))}</span></span>
        ${ask ? `<div class="confirm"><p>Delete this set-aside copy? This can't be undone.</p><div class="btns"><button class="btn danger" data-ver="aside-delete" data-v="${esc(k)}">Delete</button><button class="btn quiet" data-ver="cancel">Keep it</button></div></div>`
          : `<span class="ver-acts"><button class="linkbtn" data-a="asidedo" data-v="${esc(k)}">go back to this</button><button class="linkbtn ver-del" data-ver="ask-aside" data-v="${esc(k)}">delete</button></span>`}</li>`; }).join("")}</ul></div>`;
  h += `<div class="set-card danger-zone"><h3 class="set-h first">Start again</h3>`;
  h += ui.eraseAsk ? `<div class="confirm"><p>Erase everything on this device: rituals, ticks, tasks, pages, stickers and drawings? A version is kept first, so you can restore it from the list above.</p><div class="btns"><button class="btn danger" data-a="erasedo">Erase everything</button><button class="btn quiet" data-a="erasecancel">Keep it</button></div></div>`
    : `<p class="muted small">Clears the journal on this device. Copies and backups are kept.</p><p><button class="btn quiet danger" data-a="eraseask">Erase everything</button></p>`;
  return h + `</div>`;
}

/* ---------- version actions ---------- */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-ver]"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const v = b.dataset.v, what = b.dataset.ver, list = getSnaps(), x = list.find(s => s.at === v);
  switch (what) {
    case "ask-restore": ui.verAsk = { at: v, what: "restore" }; break;
    case "ask-delete": ui.verAsk = { at: v, what: "delete" }; break;
    case "ask-prune": ui.verAsk = { at: null, what: "prune" }; break;
    case "ask-aside": ui.verAsk = { at: v, what: "aside" }; break;
    case "cancel": ui.verAsk = null; break;
    case "restore": { if (!x) break; const r = parseBackup(x.data); if (!r) { toast("That version couldn't be read"); break; }
      snapshot("before restore"); S = normalise(r); readOnly = false; loadProblem = null; save(); ui.verAsk = null; toast("Version restored"); break; }
    case "delete": putSnaps(list.filter(s => s.at !== v)); ui.verAsk = null; toast("Version deleted"); break;
    case "hide": if (x) { x.hidden = true; putSnaps(list); toast("Hidden. Find it under Hidden."); } break;
    case "unhide": if (x) { delete x.hidden; putSnaps(list); } break;
    case "prune": putSnaps(list.slice(-1)); ui.verAsk = null; ui.verAll = false; toast("Older copies deleted"); break;
    case "keep": { const n = +v; S.settings.keepVersions = n; save(); const l = getSnaps(); while (l.length > n) l.shift(); putSnaps(l); break; }
    case "all": ui.verAll = !ui.verAll; break;
    case "hidden-toggle": ui.verHiddenOpen = !ui.verHiddenOpen; break;
    case "aside-delete": try { localStorage.removeItem(v); } catch (_) {} ui.verAsk = null; toast("Deleted"); break;
  }
  renderKeepScroll();
}, true);
document.addEventListener("click", e => {
  const p = e.target.closest("[data-preset]"); if (!p) return;
  e.stopPropagation();
  const pr = PRESETS.find(x => x.id === p.dataset.preset);
  S.settings.look = { ...look(), ...pr.look }; save(); renderKeepScroll(); toast(pr.name + " look applied");
}, true);
