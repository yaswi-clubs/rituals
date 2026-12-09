"use strict";
/* =========================================================
   Your four-week trial: private measures, kept on this device only.
   It counts opens, the taps and seconds from opening to the first tick,
   and which features get used each day. Nothing leaves the device.
   ========================================================= */
const TRIAL = { at: performance.now(), taps: 0, ticked: false };
const TRIAL_FEATS = {
  tick: "Ticks", tickas: "Ticks", wtick: "Week view", low: "Low-battery day", capture: "Rapid log", addtask: "Rapid log",
  energy: "Close the day", closemore: "Close the day", openrow: "Ritual details", "de-open": "Change this day",
  trackpick: "Choose what to tick", download: "Backup", remindics: "Reminder",
};
function trialDay(k) {
  S.trial = S.trial || { start: todayKey(), days: {} };
  return S.trial.days[k] = S.trial.days[k] || {};
}
let trialSaveT;
function trialMark(name) {
  const d = trialDay(todayKey()); d.f = d.f || [];
  if (!d.f.includes(name)) d.f.push(name);
  clearTimeout(trialSaveT); trialSaveT = setTimeout(() => save(), 800);
}
function trialOpened() {
  TRIAL.at = performance.now(); TRIAL.taps = 0; TRIAL.ticked = false;
  const d = trialDay(todayKey()); d.o = (d.o || 0) + 1;
  clearTimeout(trialSaveT); trialSaveT = setTimeout(() => save(), 800);
}
document.addEventListener("pointerdown", () => { TRIAL.taps++; }, true);
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-a],[data-de]"); if (!b) return;
  const a = b.dataset.a || ("de-" + b.dataset.de);
  if (TRIAL_FEATS[a]) trialMark(TRIAL_FEATS[a]);
  if (a === "tick" && !TRIAL.ticked) {
    TRIAL.ticked = true;
    const d = trialDay(todayKey());
    d.ft = (d.ft || []).concat([[TRIAL.taps, Math.round((performance.now() - TRIAL.at) / 100) / 10]]).slice(-6);
  }
}, true);
document.addEventListener("submit", e => { const a = e.target.dataset && e.target.dataset.a; if (TRIAL_FEATS[a]) trialMark(TRIAL_FEATS[a]); }, true);
addEventListener("hashchange", () => {
  const h = location.hash;
  if (/^#week/.test(h)) trialMark("Week view");
  else if (/^#page\//.test(h)) trialMark("Journal pages");
  else if (/^#library/.test(h)) trialMark("Library");
});
// coming back to the app after a while counts as a new open
let trialHidden = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) trialHidden = Date.now();
  else if (trialHidden && Date.now() - trialHidden > 10 * 60 * 1000) trialOpened();
});

/* ---------- the trial screen in Settings ---------- */
const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
function trialScreen() {
  const T = S.trial || { start: todayKey(), days: {} }, today = todayKey();
  const dayN = Math.max(1, Math.round((parseKey(today) - parseKey(T.start)) / 864e5) + 1);
  const last = n => Array.from({ length: n }, (_, i) => addDays(today, -i));
  const ticked = k => { const L = peekLog(k); return !!(L && Object.keys(L.done || {}).length); };
  const d28 = last(28).filter(ticked).length, d7 = last(7).filter(ticked).length;
  const ft = last(14).flatMap(k => (T.days[k] && T.days[k].ft) || []);
  const mt = median(ft.map(x => x[0])), ms = median(ft.map(x => x[1]));
  const rows14 = liveHabits().filter(tracked).map(h => {
    const due = last(14).filter(k => k >= (h.since || S.startDate) && appliesOn(h, k) && !skippedOn(h, k));
    const got = due.filter(k => doneState(k, h.id)).length;
    return [h, got, due.length];
  }).filter(r => r[2]);
  const strong = rows14.filter(r => r[1] / r[2] >= .6).length;
  const closes = last(7).filter(k => { const L = peekLog(k); return L && L.close && ((L.close.good || []).some(g => g && g.trim()) || L.close.energy); }).length;
  const feats = {}; for (const k of last(28)) for (const f of ((T.days[k] && T.days[k].f) || [])) feats[f] = (feats[f] || 0) + 1;
  const ok = (good, txt) => `<span class="tr-${good === null ? "na" : good ? "ok" : "off"}">${txt}</span>`;
  const row = (m, v, target, good) => `<tr><th scope="row">${m}</th><td>${v}</td><td>${target}</td><td>${ok(good, good === null ? "too early" : good ? "on track" : "off track")}</td></tr>`;
  let h = `<h1>Your four-week trial</h1>
    <p class="muted">Day ${dayN} of 28, counted from ${esc(parseKey(T.start).toLocaleDateString("en-GB", { day: "numeric", month: "short" }))}. These numbers stay on this device. They answer one question: is this worth keeping, and is it more than a personal tool?</p>
    <table class="trial"><thead><tr><th>Measure</th><th>Now</th><th>Keep going if</th><th></th></tr></thead><tbody>
    ${row("Days with a tick", `${d28} of 28; ${d7} of the last 7`, "20 of 28, and 5 of the last 7", dayN < 7 ? null : d7 >= 5 && (dayN < 28 || d28 >= 20))}
    ${row("Opening to first tick", mt === null ? "not measured yet" : `${mt} ${mt === 1 ? "tap" : "taps"}, ${ms} seconds`, "2 taps or fewer, under 5 seconds", mt === null ? null : mt <= 2 && ms <= 5)}
    ${row("Rituals you tick, over 14 days", rows14.length ? rows14.map(([x, g, d]) => `${esc(x.label)} ${Math.round(100 * g / d)}%`).join(", ") : "none yet", "each above 30%; 3 or more above 60%", dayN < 14 ? null : rows14.length ? rows14.every(r => r[1] / r[2] > .3) && strong >= Math.min(3, rows14.length) : null)}
    ${row("Close the day, last 7 days", `${closes}`, "3 or more a week", dayN < 14 ? null : closes >= 3)}
    </tbody></table>
    <h3 class="set-h">What you used, last 28 days</h3>
    <ul class="trial-feats">${Object.keys(feats).length ? Object.entries(feats).sort((a, b) => b[1] - a[1]).map(([f, n]) => `<li class="trial-feat"><span>${esc(f)}</span><span class="small ${n >= 3 ? "muted" : "faint"}">${n} ${n === 1 ? "day" : "days"}${n < 3 ? ", a candidate to hide" : ""}</span></li>`).join("") : `<li class="trial-feat"><span class="muted">Nothing yet. Use the journal as you normally would.</span></li>`}</ul>
    <h3 class="set-h">If it passes</h3>
    <p class="muted small">The next test is three other busy people using it 4 or more days a week for 2 weeks without help. Only then is it worth building sync and reminders for strangers.</p>`;
  return h;
}
