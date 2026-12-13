"use strict";
/* ---------- constants ---------- */
const KEY = "rituals.v1";
const ALL = [1,2,3,4,5,6,7];           // ISO weekdays, Mon=1
const WEEKDAYS = [1,2,3,4,5];
const DAYLETTER = ["","M","T","W","T","F","S","S"];
const DAYSHORT = ["","Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

const DEFAULT_HABITS = [
  // a light starter routine: three to learn (ticked), three cues to hang them on (no tick)
  {id:"wake",  section:"morning", label:"Wake",        time:"07:00", weekendTime:"08:00", days:ALL, track:false,
   cue:"When my alarm goes", action:"get up and open the curtains", tiny:"sit up and put both feet on the floor"},
  {id:"stretch", section:"morning", label:"Stretch",   time:"07:05", weekendTime:"08:05", days:ALL,
   cue:"After I open the curtains", action:"stretch for five minutes", tiny:"do one long stretch"},
  {id:"plan",  section:"morning", label:"Plan the day", time:"09:00", weekendTime:"", days:WEEKDAYS,
   cue:"When I sit down to start work", action:"pick the one thing that matters most today", tiny:"write down one thing"},
  {id:"stop",  section:"evening", label:"Finish work", time:"18:00", weekendTime:"", days:WEEKDAYS, track:false,
   cue:"When I finish work", action:"close the laptop and note tomorrow's first task", tiny:"close the laptop"},
  {id:"dinner",section:"evening", label:"Dinner",      time:"19:00", weekendTime:"", days:ALL, track:false,
   cue:"When dinner's on the table", action:"eat at the table with phones away", tiny:"put my phone in another room"},
  {id:"screens",section:"evening", label:"Screens off", time:"21:30", weekendTime:"", days:ALL,
   cue:"After I brush my teeth", action:"put my phone on charge outside the bedroom and read", tiny:"put my phone across the room"},
];

/* ---------- date helpers (local time) ---------- */
const pad = n => String(n).padStart(2,"0");
const keyOf = d => d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const parseKey = k => { const [y,m,d]=k.split("-").map(Number); return new Date(y,m-1,d,12); };
const addDays = (k,n) => { const d=parseKey(k); d.setDate(d.getDate()+n); return keyOf(d); };
const isoDow = k => { const g=parseKey(k).getDay(); return g===0?7:g; };
const isWeekend = k => isoDow(k) >= 6;
const todayKey = () => keyOf(new Date());
const mondayOf = k => addDays(k, 1 - isoDow(k));
const fmtTime = t => { if(!t) return ""; const [h,m]=t.split(":").map(Number); const h12 = h%12===0?12:h%12; return h12+":"+pad(m); };
const mins = t => { const [h,m]=t.split(":").map(Number); return h*60+m; };
const longDate = k => parseKey(k).toLocaleDateString("en-GB",{day:"numeric",month:"long"});
const weekdayName = k => parseKey(k).toLocaleDateString("en-GB",{weekday:"long"});
const esc = s => String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = () => Math.random().toString(36).slice(2,9);

/* ---------- state ---------- */
const DATA_VERSION = 3;
const SNAP_KEY = "rituals.snaps", ASIDE_PREFIX = "rituals.setaside.";
function freshState(){
  return { version:DATA_VERSION, startDate: todayKey(), habits: DEFAULT_HABITS.map(h=>({...h, days:[...h.days]})),
           log:{}, tasks:[], pages:[], stickers:{}, ink:{}, settings:{theme:"auto"} };
}
let storageOK = true, readOnly = false, loadProblem = null;
// Never write over data that failed to load: set it aside first, then start fresh.
function setAside(raw, why){
  try{ localStorage.setItem(ASIDE_PREFIX + new Date().toISOString(), raw); loadProblem = why; }
  catch(e){ readOnly = true; loadProblem = why + " (and there was no room to set it aside, so nothing will be saved until you restore or erase it)"; }
}
function load(){
  let raw = null;
  try{ raw = localStorage.getItem(KEY); }catch(e){ storageOK = false; return freshState(); }
  if(!raw) return freshState();
  let s;
  try{ s = JSON.parse(raw); }catch(e){ setAside(raw, "The saved journal couldn't be read"); return freshState(); }
  if(!validState(s)){ setAside(raw, "The saved journal wasn't in a shape this app recognises"); return freshState(); }
  if(s.version > DATA_VERSION){ readOnly = true; loadProblem = "This journal was saved by a newer version of the app. Reload the page to update; nothing will be saved from this tab."; }
  try{ return normalise(s); }catch(e){ setAside(raw, "The saved journal couldn't be loaded"); return freshState(); }
}
function validState(s){
  return s && typeof s==="object" && Array.isArray(s.habits) && s.log && typeof s.log==="object" && Array.isArray(s.tasks);
}
function normalise(s){
  s.version = Math.max(s.version||0, DATA_VERSION); s.pages = Array.isArray(s.pages) ? s.pages : []; s.stickers = (s.stickers && typeof s.stickers==="object") ? s.stickers : {};
  s.ink = (s.ink && typeof s.ink==="object") ? s.ink : {};
  s.settings = s.settings || {theme:"auto"}; s.startDate = s.startDate || todayKey();
  s.habits.forEach(h=>{ h.days = Array.isArray(h.days)?h.days.map(Number):[...ALL]; h.weekendTime = h.weekendTime||""; h.tiny = h.tiny||""; h.cue=h.cue||""; h.label=h.label||h.action||"Ritual"; });
  return s;
}
let S = load();
function save(){
  if(readOnly){ toast("Not saved: this tab is read-only. Reload the page."); return; }
  try{ localStorage.setItem(KEY, JSON.stringify(S)); storageOK = true; }
  catch(e){ storageOK = false; trimSnaps(2); storageWarn(); try{ localStorage.setItem(KEY, JSON.stringify(S)); storageOK = true; }catch(_){ toast("Couldn't save on this device. Download a backup from Settings."); } }
}
/* ---------- snapshots: the last few days, kept on this device ---------- */
function getSnaps(){ try{ return JSON.parse(localStorage.getItem(SNAP_KEY)||"[]"); }catch(e){ return []; } }
function putSnaps(list){ let dropped=0; for(;;){ try{ localStorage.setItem(SNAP_KEY, JSON.stringify(list)); if(dropped) storageWarn(); return true; }catch(e){ if(!list.length){ storageWarn(); return false; } list.shift(); dropped++; } } }
/* When the device runs short of room, older saved versions are the first to go: say so, once a day. */
function storageWarn(){
  try{ if(localStorage.getItem("rituals.warned")===todayKey()) return; localStorage.setItem("rituals.warned", todayKey()); }catch(_){}
  setTimeout(()=>toast("This device is running out of room for your journal, so older saved versions were dropped. Download a backup from Settings."), 600);
}
function trimSnaps(keep){ const l=getSnaps(); while(l.length>keep) l.shift(); putSnaps(l); }
function snapshot(reason){
  let raw; try{ raw = localStorage.getItem(KEY); }catch(e){ return; }
  if(!raw) return;
  const l = getSnaps().filter(x=>!(reason==="daily" && x.reason==="daily" && x.day===todayKey()));
  l.push({at:new Date().toISOString(), day:todayKey(), reason, data:raw});
  const keep = (S && S.settings && S.settings.keepVersions) || 6;
  while(l.length>keep) l.shift();
  putSnaps(l);
}
function dailySnapshot(){ if(!getSnaps().some(x=>x.reason==="daily" && x.day===todayKey())) snapshot("daily"); }
function setAsideList(){ const out=[]; try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k && k.startsWith(ASIDE_PREFIX)) out.push(k); } }catch(e){} return out.sort(); }
function summarise(raw){ try{ const s=JSON.parse(raw); return `${(s.pages||[]).length} pages, ${Object.keys(s.log||{}).length} days ticked`; }catch(e){ return "unreadable"; } }
const dayLog = k => (S.log[k] = S.log[k] || {done:{}, low:false, close:{good:["","",""], line:"", energy:0}});
const peekLog = k => S.log[k];

/* ---------- habit helpers ---------- */
/* A ritual's life: h.since is the first day it's part of your routine, h.retired the first day it isn't.
   Replacing or clearing your routine retires the old rituals from today, so past pages keep what you did. */
const appliesOn = (h,k) => h.days.includes(isoDow(k)) && !(h.since && k < h.since) && !(h.retired && k >= h.retired);
const liveHabits = () => S.habits.filter(h => !h.retired);
// was this ritual part of your routine on any day before today? then its past pages must keep it
const existedBefore = h => (h.since || S.startDate || todayKey()) < todayKey();
const timeOn = (h,k) => (isWeekend(k) && h.weekendTime) ? h.weekendTime : h.time;
/* A single day can differ from the usual rituals without touching them:
   S.log[day].ov[habitId] = {time?, cue?, action?, tiny?, skip?} changes or skips one ritual that day;
   S.log[day].extra = [{id, section, time, cue, action, tiny, label}] adds one-offs for that day. */
const dayOv = k => (peekLog(k) && peekLog(k).ov) || {};
const dayExtra = k => (peekLog(k) && peekLog(k).extra) || [];
const skippedOn = (h,k) => !!(dayOv(k)[h.id] && dayOv(k)[h.id].skip);
const scheduledOn = (h,k) => appliesOn(h,k) && !skippedOn(h,k);
const DAY_FIELDS = ["time","cue","action","tiny"];
function effective(h,k){
  const o = dayOv(k)[h.id];
  if(!o || !DAY_FIELDS.some(f=>o[f])) return h;
  const x = {...h, time: o.time || timeOn(h,k), weekendTime:"", changed:true};
  for(const f of ["cue","action","tiny"]) if(o[f]) x[f] = o[f];
  return x;
}
function habitsFor(k, section){
  const list = S.habits.filter(h=>h.section===section && scheduledOn(h,k)).map(h=>effective(h,k));
  for(const x of dayExtra(k)) if(x.section===section) list.push({...x, days:[...ALL], weekendTime:"", extra:true});
  return list.sort((a,b)=>mins(timeOn(a,k))-mins(timeOn(b,k)));
}
const doneState = (k,id) => (peekLog(k) && peekLog(k).done[id]) || null;
/* Habits you're building get a tick box; things that happen anyway (track:false) show as plain lines, with no tick.
   Existing rituals count as ticked until you choose. */
const tracked = h => h.track !== false;
/* never miss twice: scheduled yesterday, not done yesterday, scheduled today */
function missedYesterday(k){
  const y = addDays(k,-1);
  if(y < S.startDate) return [];
  return S.habits.filter(h => tracked(h) && scheduledOn(h,y) && !doneState(y,h.id) && scheduledOn(h,k));
}

/* ---------- ui state ---------- */
const ui = { tab:"today", day: todayKey(), week: mondayOf(todayKey()), open:null, taskOpen:null,
             edit:null, draft:null, confirm:null, restore:false, restoreText:"", resetAsk:false, eraseAsk:false, errors:null,
             pageId:null, lib:false, pmenu:false, pdel:false, pxSel:null, calSel:null, rowEdit:null,
             view:"book", loc:0, activeLoc:0, kind:null };
let justTicked = null;
let app = document.getElementById("app");

/* ---------- theme ---------- */
function applyTheme(){
  const t = S.settings.theme;
  const night = t==="night" || (t==="auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = night ? "night" : "day";
  applyLook(night);
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);

/* ---------- svg bits ---------- */
const TICK_PATH = "M6.4 12.8 C7.9 14.1 9.2 15.5 10.3 17 C12.4 12.9 15.2 9.3 18.4 6.6";
const tickShape = () => (S.settings && S.settings.tick === "box") ? "box" : "circle";
function tickSVG(seedKey){
  const r = seeded(seedKey || "t"), j = () => (r()-.5)*1.2;
  const ring = tickShape()==="box"
    ? `<path class="ring" d="M${4+j()} ${4.4+j()} L${20+j()} ${4+j()} L${19.8+j()} ${20+j()} L${4.2+j()} ${19.8+j()} Z"/>`
    : `<path class="ring" d="M12.6 3.4 C17.8 3.6 20.9 7.4 20.6 12.4 C20.3 17.4 16.6 20.7 11.8 20.5 C7 20.3 3.3 16.8 3.5 11.8 C3.7 7.3 7 3.9 13.4 3.7"/>`;
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${ring}<path class="tk" pathLength="1" d="${TICK_PATH}"/></svg>`;
}
const CELL_X = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="x" d="M5.2 5.6 C8.6 9 13.4 13.9 18.9 18.7"/><path class="x" d="M18.6 5.1 C14.8 9.2 10.1 14 5.4 18.9"/></svg>`;
const DOODLE = {
  morning:`<svg class="doodle" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="6.2"/><path d="M17 4.5v3.8M17 25.7v3.8M4.5 17h3.8M25.7 17h3.8M8.2 8.2l2.6 2.6M23.2 23.2l2.6 2.6M8.2 25.8l2.6-2.6M23.2 10.8l2.6-2.6"/></svg>`,
  evening:`<svg class="doodle" viewBox="0 0 34 34" aria-hidden="true"><path d="M21.5 6.5c-6.8 1.2-10.6 8.4-7.6 14.6 2.3 4.7 7.8 6.8 12.6 5-3 3.2-8 4.3-12.3 2.4C8 26 5.4 18.8 8.2 12.9c2.4-5 8-7.6 13.3-6.4z"/><path d="M26 9.5v4M24 11.5h4"/><path d="M28.5 18.5v2.6M27.2 19.8h2.6"/></svg>`,
  tasks:`<svg class="doodle" viewBox="0 0 34 34" aria-hidden="true"><path d="M8 29C12 22 16 14 26 5"/><path d="M13.5 20.5c-3.8-.2-6.3-2.5-6.8-5.6 3.3-.2 6.2 1.6 6.8 5.6z"/><path d="M17.8 14c.3-3.8 2.8-6.2 5.9-6.6.1 3.3-1.8 6.1-5.9 6.6z"/><path d="M16.6 16.8c3.6-1.1 6.8.1 8.4 2.8-3 1.4-6.3.8-8.4-2.8z"/><path d="M11.4 24.2c-3.7.8-6.6-.6-7.8-3.4 3.2-1.1 6.3-.1 7.8 3.4z"/></svg>`,
  close:`<svg class="doodle" viewBox="0 0 34 34" aria-hidden="true"><path d="M12 6.5c.6 3.6 1.9 4.9 5.5 5.5-3.6.6-4.9 1.9-5.5 5.5-.6-3.6-1.9-4.9-5.5-5.5 3.6-.6 4.9-1.9 5.5-5.5z"/><path d="M24.5 16c.4 2.4 1.3 3.3 3.7 3.7-2.4.4-3.3 1.3-3.7 3.7-.4-2.4-1.3-3.3-3.7-3.7 2.4-.4 3.3-1.3 3.7-3.7z"/><path d="M13 24.5c.3 1.7.9 2.3 2.6 2.6-1.7.3-2.3.9-2.6 2.6-.3-1.7-.9-2.3-2.6-2.6 1.7-.3 2.3-.9 2.6-2.6z"/></svg>`
};
const BATTERY = `<svg class="battery" viewBox="0 0 58 30" aria-hidden="true"><path d="M4.5 5.2C17 4.4 33 4.6 47.2 5.1c.9 6.4.8 13.4.2 19.8-14 .7-29.4.6-42.8 0-.8-6.6-.9-13.2-.1-19.7z"/><path d="M49.5 11.2c1.8-.1 3.2 0 4 .2.3 2.6.2 5-.1 7.4-.9.2-2.3.2-3.9.1"/><rect class="bar b1" x="8" y="8.5" width="9" height="13" rx="1.5"/><rect class="bar" x="19.5" y="8.5" width="9" height="13" rx="1.5"/><rect class="bar" x="31" y="8.5" width="9" height="13" rx="1.5"/></svg>`;
const RING = `<svg viewBox="0 0 76 76" aria-hidden="true"><path d="M44 6.5C61 9 71.5 23 69.5 40.5 67.4 58.6 52 70.4 35 69.2 17.5 68 5.6 53.4 6.6 36.4 7.6 19.6 21 7 39.5 6.2 45 6 49.5 7.2 52 8.4"/></svg>`;
const MINIRING = `<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M17 3.4c7 .9 11 6.6 10 13.4-1 7-7.3 11.2-13.6 10.2C6.8 26 2.7 20.1 3.5 13.6 4.4 6.9 10.2 2.6 17.8 3.2c2 .2 3.5.8 4.5 1.4"/></svg>`;
function seeded(str){ let h=2166136261; for(const c of str){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return ()=>{ h^=h<<13; h^=h>>>17; h^=h<<5; return ((h>>>0)%1000)/1000; }; }
function wobblyBox(key, kind){
  const r=seeded(key), j=()=> (r()-.5)*1.6;
  const pts=[[4+j(),4+j()],[20+j(),4+j()],[20+j(),20+j()],[4+j(),20+j()]];
  const d=`M${pts[0]} L${pts[1]} L${pts[2]} L${pts[3]} Z`.replace(/,/g," ");
  let inner="";
  if(kind==="done") inner=`<path class="x" d="${TICK_PATH}"/>`;
  if(kind==="tiny") inner=`<path class="x" transform="translate(12 12) scale(.7) translate(-12 -12)" d="${TICK_PATH}"/>`;
  if(kind==="na") inner=`<path class="hatch" d="M6 11 L11 6 M6 16 L16 6 M6 20 L20 6 M11 20 L20 11 M16 20 L20 16"/>`;
  return `<svg class="wb ${kind==="future"?"future":""}" viewBox="0 0 24 24" aria-hidden="true"><path class="box" d="${d}"/>${inner}</svg>`;
}
const isoWeek = k => { const d=parseKey(k); const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())); const dn=t.getUTCDay()||7; t.setUTCDate(t.getUTCDate()+4-dn); const y0=new Date(Date.UTC(t.getUTCFullYear(),0,1)); return Math.ceil(((t-y0)/864e5+1)/7); };
const dayOfYear = k => { const d=parseKey(k); return Math.round((d - new Date(d.getFullYear(),0,1,12))/864e5)+1; };
const CIRCLE = `<svg viewBox="0 0 42 42" aria-hidden="true"><path d="M21 4.5 C31 3.8 38.4 10.6 37.8 21.2 C37.2 31 29.6 37.9 20.2 37.4 C10.4 36.9 4.2 29.5 4.6 20.3 C5 11.6 11.5 5.6 22.6 5.2"/></svg>`;

/* ---------- render: today ---------- */
function renderToday(){
  const k = ui.day, today = todayKey(), isToday = k===today, future = k>today;
  const L = peekLog(k) || {done:{}, low:false, close:{good:["","",""],line:"",energy:0}};
  const missed = (k<=today) ? missedYesterday(k).filter(h=>!doneState(k,h.id)) : [];
  const dd = parseKey(k);
  let h = `<header class="dayhead">
    <div class="datebig"><h1><span class="daynum" aria-hidden="true">${RING}${dd.getDate()}</span>
      <span class="dname" aria-hidden="true"><span class="wd">${esc(weekdayName(k))}</span><span class="mo">${esc(dd.toLocaleDateString("en-GB",{month:"long"}))}${isToday?` <span class="todaytag">today</span>`:""}</span></span>
      <span class="sr">${esc(weekdayName(k))} ${dd.getDate()} ${esc(dd.toLocaleDateString("en-GB",{month:"long"}))}</span></h1></div>
    ${isToday?"":`<div class="daynav"><a class="linkbtn" href="#today">to today</a></div>`}</header><div class="squiggle" aria-hidden="true"></div>`;
  if(!storageOK) h += `<p class="err">This browser isn't letting the page save. Ticks will be lost when you close it.</p>`;

  const editingDay = ui.dayDraft && ui.dayDraft.k===k;
  h += `<div class="daybar"><button class="switchrow compact" role="switch" aria-checked="${L.low?"true":"false"}" data-a="low" ${future?"disabled":""} aria-label="Low-battery day: show the tiny versions">
    ${BATTERY}<span class="lbl">Low-battery day</span></button>${editingDay ? "" : dayToolsBar(k)}</div>
    ${L.low ? `<p class="lowsay">Taking it easy: the tiny versions are showing, and each one counts.</p>` : ""}`;

  if(!editingDay) h += captureLine(k);
  if(isToday && ui.trackPick && !editingDay){ h += trackPicker(); h += tasksBlock(k, isToday); app.innerHTML = h; justTicked = null; return; }
  // One message at a time above the rituals, the most useful first; the rest wait their turn.
  let note = "";
  const away = awayDays(k), anyToday = Object.keys(L.done||{}).length > 0;
  const tickedN = liveHabits().filter(tracked).length;
  const age = S.settings.lastBackup ? Math.floor((Date.now()-new Date(S.settings.lastBackup))/864e5) : null;
  if(!isToday || editingDay) note = "";
  else if(away >= 2 && !anyToday && S.settings.freshDone !== k){
    const old = S.tasks.filter(t=>t.date<k && t.status==="open").length;
    note = `<div class="fresh"><p class="fresh-h">Welcome back.</p><p>No catching up needed. Just start with what's next${L.low?"":", even a tiny version counts"}.</p>
      <div class="btns">${L.low?"":`<button class="btn" data-a="freshlow">Take it easy today</button>`}${old?`<button class="btn quiet" data-a="freshtasks">Clear ${old} old ${old===1?"task":"tasks"}</button>`:""}<button class="linkbtn" data-a="freshok">OK</button></div></div>`;
  }
  else if(tickedN > 3 && !S.settings.trackKeepAll)
    note = `<div class="trackcard"><p class="tc-h">Does everything need a tick box?</p><p>Some things happen anyway, like waking up or eating dinner. Give tick boxes only to the few habits you're building, and keep the rest as plain lines.</p>
      <div class="btns"><button class="btn" data-a="trackpick">Choose which get a tick box</button><button class="btn quiet" data-a="trackall">Keep them all</button></div></div>`;
  else if(missed.length)
    note = `<p class="nudge-line">Yesterday didn't go to plan. That's fine: today is a fresh go${L.low?"":", and a tiny version still counts"}.</p>`;
  else if(isoDow(k)===7)
    note = `<p class="nudge-line"><a class="linkbtn" href="#week">See how your week went</a></p>`;
  h += note;
  const backupDue = isToday && !editingDay && S.startDate <= addDays(k,-7) && (age===null || age>7) && !(S.settings.backupSnooze && S.settings.backupSnooze > k);
  const markRows = missed.length<=3;

  if(editingDay) h += dayEditor(k);
  else {
    h += section("morning","Morning", k, L, markRows?missed:[], future);
    h += section("evening","Evening", k, L, markRows?missed:[], future);
  }
  h += tasksBlock(k, isToday);
  h += closeBlock(k, L, future);
  if(backupDue) h += `<p class="backup-line">Your journal is only saved on this phone. <button class="linkbtn" data-a="download">Save a backup copy</button> <button class="linkbtn faint" data-a="backupsnooze">not now</button></p>`;
  app.innerHTML = h;
  justTicked = null;
}
function cap(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
/* Rapid logging, as in a paper bullet journal: • a task, – a note. Start with "-" to make a note. */
function captureLine(k){
  const note = ui.capKind === "note";
  return `<form class="capture" data-a="capture" aria-label="Add to today">
    <button type="button" class="capkind" data-a="capkind" aria-label="${note?"Writing a note. Tap to write a task":"Writing a task. Tap to write a note"}">${note?"–":"•"}</button>
    <label class="sr" for="capture">${note?"Add a note":"Add a task"}</label>
    <input id="capture" class="line" autocomplete="off" enterkeyhint="done" maxlength="200" placeholder="${note?"Add a note (tap – for a task)":"Add a task (tap • for a note)"}">
  </form>`;
}
/* After two or more days away: no tally of what was missed; a fresh page instead. */
function awayDays(k){
  if(k!==todayKey()) return 0;
  let n=0, d=addDays(k,-1);
  while(d >= S.startDate && n < 60){ const L=peekLog(d); if(L && Object.keys(L.done||{}).length) break; n++; d=addDays(d,-1); }
  return d < S.startDate ? 0 : n;
}
function trackPicker(){
  const sel = ui.trackSel || new Set(), rows = sec => liveHabits().filter(h=>h.section===sec).sort((a,b)=>mins(a.time)-mins(b.time));
  const group = (sec, title) => { const r = rows(sec); return r.length ? `<h3 class="tp-h">${title}</h3><ul class="tp-list">${r.map(h=>`<li><button class="tp-item" data-a="tracktoggle" data-id="${h.id}" aria-pressed="${sel.has(h.id)}">
      <span class="bullet tick-${tickShape()}" aria-hidden="true">${tickSVG("tp"+h.id)}</span><span class="tp-t">${esc(fmtTime(h.time))}</span><span class="tp-n">${esc(h.label)}</span></button></li>`).join("")}</ul>` : ""; };
  return `<section class="trackpick" aria-label="Choose what to tick">
    <h2 class="tape morning">Which habits are you building?</h2>
    <p class="small muted">These get a tick box. Everything else stays on your page as a plain line, in the same order. Two or three is plenty, and you can change it any time.</p>
    ${group("morning","Morning")}${group("evening","Evening")}
    <div class="btns tp-actions"><button class="btn" data-a="tracksave" ${sel.size?"":"disabled"}>${sel.size ? `Give ${sel.size === 1 ? "this one" : "these " + sel.size} a tick box` : "Pick at least one"}</button><button class="btn quiet" data-a="trackcancel">Cancel</button></div>
  </section>`;
}
/* Rows are short entries, like rapid logging. The full "after…, I…" sentence shows where it does its work:
   on the ritual that's up next, on a ritual still being learned (its first two weeks), and when you tap a row. */
const fullRows = () => S.settings.rows === "full";
const nowMins = () => { const d = new Date(); return d.getHours()*60 + d.getMinutes(); };
const learning = (x,k) => !!x.since && k >= x.since && k < addDays(x.since, 14);
function nextUpId(k){
  if(k!==todayKey()) return null;
  const L = peekLog(k) || {done:{}}, n = nowMins();
  const open = [...habitsFor(k,"morning"), ...habitsFor(k,"evening")].filter(x=>tracked(x) && !L.done[x.id]).sort((a,b)=>mins(timeOn(a,k))-mins(timeOn(b,k)));
  const x = open.find(x=>mins(timeOn(x,k)) >= n-30); return x ? x.id : null;
}
const inkOnDay = (k, ids) => ((S.ink||{})["day:"+k] || []).some(st=>st.a && ids.includes(st.a));
/* Today only: the part of the day that isn't now folds to one line. Anything you open stays open;
   a part with your handwriting on it never folds. */
function isFolded(k, part, ids, busy){
  if(k!==todayKey() || busy) return false;
  const key = k+":"+part; if(ui.fold && key in ui.fold) return ui.fold[key];
  const hr = new Date().getHours();
  const auto = part==="evening" ? hr<14 : part==="morning" ? hr>=14 : part==="close" ? hr<17 : false;
  return auto && !inkOnDay(k, ids);
}
function section(sec, title, k, L, missed, future){
  const list = habitsFor(k, sec), ticks = list.filter(tracked), done = ticks.filter(x=>L.done[x.id]).length;
  const subs = [isWeekend(k) && sec==="morning" ? "weekend" : "", !future && done ? `${done} of ${ticks.length}` : ""].filter(Boolean).join(", ");
  let h = `<div class="sechead" data-anc="s:${sec}"><h2 class="tape ${sec} ${sec==="evening"?"alt":""}">${title}${subs?`<span class="tape-sub">${subs}</span>`:""}</h2>${DOODLE[sec]}</div>`;
  const busy = list.some(x=>ui.open===x.id || (ui.dayEdit && ui.dayEdit.k===k && ui.dayEdit.id===x.id)) || (ui.dayEdit && ui.dayEdit.k===k && ui.dayEdit.id==="new:"+sec);
  if(list.length && isFolded(k, sec, list.map(x=>"h:"+x.id), busy)){
    const say = done ? `${done} of ${ticks.length} done` : `${list.length} ${list.length===1?"ritual":"rituals"}, from ${fmtTime(timeOn(list[0],k))}`;
    return h + `<button class="foldline" data-a="fold" data-v="${sec}" aria-expanded="false">${esc(say)}<span class="foldmore">show</span></button>`;
  }
  h += `<ul class="rows">`;
  const nextId = nextUpId(k), full = fullRows();
  if(!list.length) h += `<li class="empty">Nothing set for this day.</li>`;
  for(const x of list){
    if(!tracked(x)){                     // a cue: the anchor the next ritual hangs off; nothing to tick
      const editingA = ui.dayEdit && ui.dayEdit.k===k && ui.dayEdit.id===x.id;
      h += `<li class="row anchor${full?"":" short"}" data-anc="h:${x.id}">
        <span class="time">${esc(fmtTime(timeOn(x,k)))}</span>
        <span class="anchor-mark" aria-hidden="true"></span>
        <button class="intent" data-a="openrow" data-id="${x.id}" aria-expanded="${ui.open===x.id}" aria-label="${esc(x.label)}, no tick box">
          ${full ? `<span class="cue">${esc(x.cue)},</span> <span class="what">I ${esc(x.action)}.</span>` : `<span class="what">${esc(x.label)}</span>`}
          ${x.changed||x.extra?` <span class="daytag">${x.extra?"just this day":"changed for this day"}</span>`:""}
          ${!full && ui.open===x.id ? `<span class="say"><span class="cue">${esc(x.cue)},</span> I ${esc(x.action)}.</span>` : ""}
        </button>
        ${editingA ? dayForm(x,k) : ui.open===x.id ? rowMore(x,null,false,true,k) + `<p class="small muted anchor-say">No tick box: this one happens anyway. <button class="linkbtn" data-a="trackon" data-id="${x.id}">Give it a tick box</button></p>` : ""}
      </li>`;
      continue;
    }
    const d = L.done[x.id] || null;
    const showTiny = L.low && x.tiny;
    const action = showTiny ? x.tiny : x.action;
    const isMissed = missed.some(m=>m.id===x.id) && !d;
    const draw = justTicked===x.id ? " draw" : "";
    const editing = ui.dayEdit && ui.dayEdit.k===k && ui.dayEdit.id===x.id;
    const tag = x.extra ? "just this day" : x.changed ? "changed for this day" : "";
    const sentence = `<span class="cue">${esc(x.cue)},</span> I ${esc(action)}.`;
    const ovAction = ((dayOv(k)||{})[x.id]||{}).action;   // changed for this day: name it by what it is today
    const name = ovAction ? (autoLabel(ovAction) || x.label) : x.label;
    const say = !full && (!d && (x.id===nextId || learning(x,k) || showTiny || x.changed) || ui.open===x.id);
    h += `<li class="row ${d?"done":""} ${x.changed||x.extra?"is-day":""}${x.id===nextId?" next":""}${full?"":" short"}" data-anc="h:${x.id}">
      <span class="time">${esc(fmtTime(timeOn(x,k)))}</span>
      <button class="bullet tick-${tickShape()}${d==="tiny"?" tinydone":""}${draw}" aria-pressed="${d?"true":"false"}" data-a="tick" data-id="${x.id}" ${future?"disabled":""}
        aria-label="${esc(x.label)}${d?(d==="tiny"?", done (tiny version)":", done"):", not done"}">${tickSVG(x.id)}</button>
      <button class="intent" data-a="openrow" data-id="${x.id}" aria-expanded="${ui.open===x.id}">
        ${full ? `<span class="cue">${esc(x.cue)},</span> <span class="what">I ${esc(action)}.</span>` : `<span class="what">${esc(name)}</span>`}
        ${d==="tiny"?` <span class="tinytag">tiny version</span>`:""}
        ${tag?` <span class="daytag">${tag}</span>`:""}
        ${isMissed?`<span class="note"><span class="again">again today</span></span>`:""}
        ${say ? `<span class="say">${sentence}</span>` : ""}
      </button>
      ${editing ? dayForm(x,k) : ui.open===x.id?rowMore(x,d,showTiny,future,k):""}
    </li>`;
  }
  const adding = ui.dayEdit && ui.dayEdit.k===k && ui.dayEdit.id==="new:"+sec;
  if(adding) h += `<li class="row is-day">${dayForm(null,k,sec)}</li>`;
  h += `</ul>`;
  const skipped = S.habits.filter(x=>x.section===sec && appliesOn(x,k) && skippedOn(x,k));
  if(skipped.length) h += `<p class="skipline small muted">Skipped ${esc(dayWord(k))}: ${skipped.map(x=>`<span class="skipitem">${esc(x.label)} <button class="linkbtn" data-a="dayunskip" data-id="${x.id}">put back</button></span>`).join(" ")}</p>`;
  if(!adding) h += `<p class="dayadd"><button class="linkbtn" data-a="dayadd" data-v="${sec}">+ add a ritual ${esc(dayWord(k))}</button></p>`;
  return h;
}
const dayWord = k => k===todayKey() ? "today" : k===addDays(todayKey(),1) ? "tomorrow" : k===addDays(todayKey(),-1) ? "yesterday" : "on " + parseKey(k).toLocaleDateString("en-GB",{weekday:"short", day:"numeric", month:"short"});
function dayForm(x,k,sec){
  const isNew = !x, o = x ? (dayOv(k)[x.id]||{}) : {};
  const v = isNew ? {time: sec==="morning"?"07:00":"20:00", cue:"", action:"", tiny:""} : {time: timeOn(x,k), cue:x.cue, action:x.action, tiny:x.tiny||""};
  return `<form class="form dayform" data-a="daysave" data-id="${isNew?"new:"+sec:x.id}">
    <p class="small muted">${isNew ? `A one-off for ${esc(dayWord(k).replace(/^on /,""))}. Your usual rituals stay as they are.` : x.extra ? `Only on ${esc(dayWord(k).replace(/^on /,""))}.` : `Changes ${esc(dayWord(k).replace(/^on /,""))} only. Your usual ritual stays as it is.`}</p>
    ${ui.errors?`<p class="err">${esc(ui.errors)}</p>`:""}
    <label class="field"><span>Time</span><input class="line" type="time" name="time" value="${esc(v.time)}" required></label>
    <label class="field"><span>Cue: after or at…</span><input class="line" name="cue" value="${esc(v.cue)}" maxlength="80" placeholder="After I get up"></label>
    <label class="field"><span>I…</span><input class="line" name="action" value="${esc(v.action)}" maxlength="140" placeholder="go for a run"></label>
    <label class="field"><span>Tiny version: I…</span><input class="line" name="tiny" value="${esc(v.tiny)}" maxlength="140" placeholder="put my trainers on"></label>
    <div class="btns"><button class="btn" type="submit">${isNew?"Add":"Save"} for ${esc(dayWord(k).replace(/^on /,""))}</button><button type="button" class="btn quiet" data-a="daycancel">Cancel</button></div>
  </form>`;
}
function rowMore(x,d,showTiny,future,k){
  const other = showTiny ? `Full version: I ${x.action}.` : (x.tiny?`Tiny version: I ${x.tiny}.`:"No tiny version set yet.");
  let a = "";
  if(!future){
    if(!showTiny && x.tiny && d!=="tiny") a += `<button class="linkbtn" data-a="tickas" data-id="${x.id}" data-v="tiny">I did the tiny version</button>`;
    if(showTiny && d!=="full") a += `<button class="linkbtn" data-a="tickas" data-id="${x.id}" data-v="full">I did the full version</button>`;
    if(d) a += `<button class="linkbtn" data-a="tickas" data-id="${x.id}" data-v="">untick</button>`;
  }
  const w = esc(dayWord(k));
  a += `<button class="linkbtn" data-a="dayedit" data-id="${x.id}">change it ${w==="today"?"just for today":"for "+w}</button>`;
  if(x.extra) a += `<button class="linkbtn" data-a="dayrm" data-id="${x.id}">remove</button>`;
  else {
    a += `<button class="linkbtn" data-a="dayskip" data-id="${x.id}">skip ${w}</button>`;
    if(x.changed) a += `<button class="linkbtn" data-a="dayreset" data-id="${x.id}">back to usual</button>`;
    a += `<button class="linkbtn" data-a="editfrom" data-id="${x.id}">change it for every day</button>`;
  }
  return `<div class="more muted">${esc(other)}<div class="actions">${a}</div></div>`;
}

/* tasks */
const SIG = {open:"•", done:"×", moved:">", dropped:"–"};
const taskMark = t => t.status==="open"||t.status==="done" ? `<span class="bullet tick-${tickShape()} as-mark" aria-hidden="true" data-on="${t.status==="done"}">${tickSVG(t.id)}</span>` : SIG[t.status];
const SIGNAME = {open:"open", done:"done", moved:"moved to tomorrow", dropped:"let go"};
function tasksBlock(k, isToday){
  const list = S.tasks.filter(t=>t.date===k);
  const earlier = isToday ? S.tasks.filter(t=>t.date<k && t.status==="open") : [];
  let h = `<div class="sechead" data-anc="s:tasks"><h2 class="tape tasks">Also today</h2>${DOODLE.tasks}</div><ul class="rows">`;
  for(const t of list){
    if(t.status==="note"){
      h += `<li class="row task note" data-anc="t:${t.id}"><span class="time"></span><span class="sig" aria-hidden="true">–</span>
        <button class="intent" data-a="opentask" data-id="${t.id}" aria-expanded="${ui.taskOpen===t.id}"><span class="what">${esc(t.text)}</span></button>
        ${ui.taskOpen===t.id?`<div class="more"><div class="actions"><button class="linkbtn" data-a="notetask" data-id="${t.id}">make it a task</button><button class="linkbtn" data-a="taskdel" data-id="${t.id}">remove</button></div></div>`:""}</li>`;
      continue;
    }
    h += `<li class="row task ${t.status}" data-anc="t:${t.id}">
      <span class="time"></span>
      <button class="sig" data-a="tasktoggle" data-id="${t.id}" aria-label="${esc(t.text)}: ${SIGNAME[t.status]}">${taskMark(t)}</button>
      <button class="intent" data-a="opentask" data-id="${t.id}" aria-expanded="${ui.taskOpen===t.id}"><span class="what">${esc(t.text)}</span>${t.from?` <span class="tinytag">moved from ${esc(DAYSHORT[isoDow(t.from)])}</span>`:""}</button>
      ${ui.taskOpen===t.id?`<div class="more"><div class="actions">
        ${t.status!=="done"?`<button class="linkbtn" data-a="taskset" data-id="${t.id}" data-v="done">✓ done</button>`:""}
        ${t.status!=="moved"?`<button class="linkbtn" data-a="taskset" data-id="${t.id}" data-v="moved">&gt; tomorrow</button>`:""}
        ${t.status!=="dropped"?`<button class="linkbtn" data-a="taskset" data-id="${t.id}" data-v="dropped">– let go</button>`:""}
        ${t.status!=="open"?`<button class="linkbtn" data-a="taskset" data-id="${t.id}" data-v="open">reopen</button>`:""}
        <button class="linkbtn" data-a="taskdel" data-id="${t.id}">remove</button>
      </div></div>`:""}
    </li>`;
  }
  h += `</ul>`;
  if(earlier.length) h += `<p class="small muted" style="padding-left:92px">${earlier.length} unfinished from earlier days. <button class="linkbtn" data-a="migrate">move ${earlier.length===1?"it":"them"} to today</button></p>`;
  if(!list.length) h += `<p class="small muted empty-log">Nothing logged yet. Use the line at the top of the page.</p>`;
  if(list.some(t=>t.status!=="note")) h += `<details class="key"><summary>What the marks mean</summary><span>${tickShape()==="box"?"☐":"○"} to do</span><span>✓ done</span><span>&gt; moved to tomorrow</span><span><s>crossed out</s>: let go</span><span>– a note</span></details>`;
  return h;
}

/* close the day */
function closeBlock(k, L, future){
  if(future) return "";
  const c = L.close || {good:["","",""],line:"",energy:0};
  const head = `<div class="sechead" data-anc="s:close"><h2 class="tape evening alt">Close the day</h2>${DOODLE.close}</div>`;
  const empty = !(c.good||[]).some(g=>g&&g.trim()) && !(c.line||"").trim() && !c.energy;
  if(empty && isFolded(k, "close", ["s:close","close"], false))
    return head + `<button class="foldline" data-a="fold" data-v="close" aria-expanded="false">Tonight: one good thing and your energy<span class="foldmore">show</span></button>`;
  const more = ui.closeMore || [1,2].some(i=>(c.good[i]||"").trim()) || (c.line||"").trim();
  let h = `${head}<div class="closeday" data-anc="close">
    <label class="field"><span>One good thing today</span><input id="g0" class="line" data-close="good" data-i="0" value="${esc(c.good[0]||"")}" maxlength="200" autocomplete="off"></label>
    <div class="field"><span id="energylbl">Energy today</span><div class="energy" role="group" aria-labelledby="energylbl">`;
  for(let n=1;n<=5;n++) h += `<button class="e" data-a="energy" data-n="${n}" aria-pressed="${c.energy===n}" aria-label="Energy ${n} of 5">${CIRCLE}${n}</button>`;
  h += `<span class="small faint">&nbsp;1 flat, 5 bright</span></div></div>`;
  if(more){
    for(let i=1;i<3;i++) h += `<label class="field"><span>${i===1?"Another good thing":"And one more"}</span><input id="g${i}" class="line" data-close="good" data-i="${i}" value="${esc(c.good[i]||"")}" maxlength="200" autocomplete="off"></label>`;
    h += `<label class="field"><span>One line about today</span><input class="line" data-close="line" value="${esc(c.line||"")}" maxlength="280" autocomplete="off"></label>`;
  } else h += `<p class="close-more"><button class="linkbtn" data-a="closemore">+ more good things, or a line about today</button></p>`;
  if((c.good[0]||"").trim() && c.energy){
    const tmr = addDays(k,1), first = [...habitsFor(tmr,"morning"), ...habitsFor(tmr,"evening")].find(tracked);
    h += `<p class="closed-mark">Day closed.${first?` Tomorrow starts with ${esc(first.label.toLowerCase())} at ${esc(fmtTime(timeOn(first,tmr)))}.`:""}</p>`;
  }
  h += `<div class="savedmark" id="savedmark" aria-live="polite"></div></div>`;
  return h;
}

/* A week in a minute: counted from what's already ticked, nothing extra to log. */
function weekSummary(days, today){
  const past = days.filter(d=>d<=today); if(!past.length) return "";
  const hs = S.habits.filter(x=>tracked(x) && days.some(d=>appliesOn(x,d)));
  let due=0, got=0, tiny=0; const per=[];
  for(const x of hs){ let dx=0, gx=0; for(const d of past){ if(!appliesOn(x,d) || skippedOn(x,d)) continue; dx++; const st=doneState(d,x.id); if(st){ gx++; if(st==="tiny") tiny++; } } due+=dx; got+=gx; if(dx) per.push([x,gx,dx]); }
  const en = past.map(d=>{ const L=peekLog(d); return L&&L.close&&L.close.energy||0; }).filter(Boolean);
  // only say something once there's enough of the week to say it about, and name at most three
  const steady = per.filter(([,g,d])=>d>=4 && g/d>=.7).sort((a,b)=>b[1]/b[2]-a[1]/a[2]).slice(0,3).map(([x])=>x.label);
  const shaky = got ? per.filter(([,g,d])=>d>=4 && g/d<.4).sort((a,b)=>a[1]/a[2]-b[1]/b[2]).slice(0,3).map(([x])=>x.label) : [];
  const parts = [];
  if(due) parts.push(`${got} of ${due} ticked${tiny?`, ${tiny} of them tiny`:""}`);
  if(en.length) parts.push(`energy averaged ${(en.reduce((a,b)=>a+b,0)/en.length).toFixed(1)}`);
  let h = `<div class="wsum"><p>${esc(cap(parts.join("; ")||"Nothing ticked yet"))}.</p>`;
  if(steady.length) h += `<p class="small muted">Going well: ${esc(steady.join(", "))}. If one happens without thinking now, it may not need a tick box.</p>`;
  if(shaky.length) h += `<p class="small muted">Hard to keep: ${esc(shaky.join(", "))}. Try a smaller version, or doing it straight after something you already do.</p>`;
  return h + `</div>`;
}

/* ---------- render: week ---------- */
function renderWeek(){
  const mon = ui.week, today = todayKey();
  const days = [0,1,2,3,4,5,6].map(i=>addDays(mon,i));
  const sun = days[6];
  const range = parseKey(mon).toLocaleDateString("en-GB",{day:"numeric",month:"short"})+" to "+parseKey(sun).toLocaleDateString("en-GB",{day:"numeric",month:"short"});
  let h = `<header class="weekhead"><span></span>
    <div style="text-align:center"><h1 style="font-size:30px">Week ${isoWeek(mon)}</h1><div class="weekno">${esc(range)}</div></div>
    <span></span></header>`;
  h += weekSummary(days, today);
  h += `<table class="grid"><thead><tr><th class="label"><span class="sr">Ritual</span></th>${days.map((d,i)=>`<th class="${d===today?"today":""}" scope="col">${d===today?MINIRING:""}<span aria-hidden="true">${DAYLETTER[i+1]}</span><span class="sr">${DAYSHORT[i+1]}</span></th>`).join("")}</tr></thead><tbody>`;
  for(const [sec,title] of [["morning","Morning"],["evening","Evening"]]){
    const hs = S.habits.filter(x=>tracked(x) && x.section===sec && days.some(d=>appliesOn(x,d)) ).sort((a,b)=>mins(a.time)-mins(b.time));
    if(!hs.length) continue;
    h += `<tr class="sect"><td colspan="8">${title}</td></tr>`;
    for(const x of hs){
      const due = days.filter(d=>d<=today && appliesOn(x,d) && !skippedOn(x,d)), got = due.filter(d=>doneState(d,x.id)).length;
      h += `<tr data-anc="w:${x.id}"><th class="label" scope="row" title="${esc(x.label)}">${esc(x.label)}${due.length?` <span class="wcount">${got}/${due.length}</span>`:""}</th>`;
      for(const d of days){
        const st = doneState(d,x.id);
        let cell;
        // past days and today can be ticked from here: tap once for done, again for the tiny version, again to clear
        const tap = (inner, label) => d<=today && appliesOn(x,d) && !skippedOn(x,d)
          ? `<button class="wcell" data-a="wtick" data-id="${x.id}" data-v="${d}" aria-label="${esc(x.label)}, ${esc(DAYSHORT[isoDow(d)])}: ${label}">${inner}</button>` : inner;
        if(st) cell = tap(`<span title="${st==="tiny"?"tiny version":"done"}">${wobblyBox(x.id+d, st==="tiny"?"tiny":"done")}</span>`, st==="tiny"?"done, tiny":"done");
        else if(!appliesOn(x,d)) cell = `${wobblyBox(x.id+d,"na")}<span class="sr">not scheduled</span>`;
        else if(skippedOn(x,d)) cell = `<span title="skipped that day">${wobblyBox(x.id+d,"na")}<span class="sr">skipped that day</span></span>`;
        else cell = tap(wobblyBox(x.id+d, d>today?"future":"open"), d>today?"to come":"not ticked");
        h += `<td>${cell}</td>`;
      }
      h += `</tr>`;
    }
    for(const d of days) for(const x of dayExtra(d).filter(e=>e.section===sec)){
      h += `<tr class="oneoff"><th class="label" scope="row" title="${esc(x.label)}, one-off">${esc(x.label)} <span class="daytag">${esc(DAYSHORT[isoDow(d)])}</span></th>`;
      for(const c of days){
        const st = c===d ? doneState(d,x.id) : null;
        h += `<td>${c!==d ? `<span class="na">·</span>` : st ? wobblyBox(x.id+d, st==="tiny"?"tiny":"done") + `<span class="sr">done</span>` : wobblyBox(x.id+d, d>today?"future":"open") + `<span class="sr">${d>today?"to come":"not ticked"}</span>`}</td>`;
      }
      h += `</tr>`;
    }
  }
  h += `<tr class="sect"><td colspan="8">Close the day</td></tr>`;
  h += `<tr><th class="label" scope="row">Energy</th>${days.map(d=>{const e=(peekLog(d)&&peekLog(d).close&&peekLog(d).close.energy)||0;return `<td>${e?`<span class="edot" style="background:color-mix(in srgb, var(--marigold) ${12+e*15}%, transparent)">${e}</span>`:`<span class="na">·</span>`}</td>`;}).join("")}</tr>`;
  h += `<tr><th class="label" scope="row">Low battery</th>${days.map(d=>`<td>${peekLog(d)&&peekLog(d).low?`<span class="num">lo</span>`:`<span class="na">·</span>`}</td>`).join("")}</tr>`;
  h += `<tr><th class="label" scope="row">Good things</th>${days.map(d=>{const g=peekLog(d)&&peekLog(d).close?peekLog(d).close.good.filter(s=>s&&s.trim()).length:0;return `<td class="num">${g||`<span class="na">·</span>`}</td>`;}).join("")}</tr>`;
  h += `</tbody></table>
  <p class="legend">Tap a box to tick it: once for done, again for the tiny version (it counts). Hatched means not scheduled or skipped. No streaks, on purpose.</p>`;
  app.innerHTML = h;
}

/* ---------- render: why ---------- */
function renderWhy(){
  app.innerHTML = `<div class="why">
  <h1>Why it works like this</h1>
  <p class="muted">Each feature maps to one piece of research. Plain-English summaries, not medical advice.</p>

  <h2>Rituals are written as plans</h2>
  <p>Every ritual reads "After or at [cue], I [action]". That if-then shape is an implementation intention: the cue does the remembering for you. A meta-analysis of 94 independent tests, with more than 8,000 participants, found a medium-to-large effect on reaching goals (d = 0.65).</p>
  <p class="cite">Gollwitzer, P. M. &amp; Sheeran, P. (2006). Implementation intentions and goal achievement: A meta-analysis of effects and processes. Advances in Experimental Social Psychology, 38, 69–119.</p>

  <h2>Tiny versions and low-battery days</h2>
  <p>BJ Fogg's method anchors a new behaviour to something you already do ("After I…, I will…") and shrinks it until it's easy, like flossing one tooth or doing two push-ups. A low-battery day swaps in every tiny version, and a tiny version ticks the box in full. The aim is to keep the link between cue and action alive, not to hit a quota. Fogg pairs it with a small moment of celebration; here that's the tick you draw.</p>
  <p class="cite">Fogg, B. J. (2019). Tiny Habits: The Small Changes That Change Everything. Houghton Mifflin Harcourt.</p>

  <h2>No streaks, and never miss twice</h2>
  <p>A study followed 96 volunteers adding one daily behaviour for 84 days. The median time to reach a plateau of automaticity was 66 days, ranging from 18 to 254. Missing one opportunity did not materially affect the process. A 2024 review of later studies found medians of 59 to 66 days but averages of 106 to 154, and individuals anywhere from 4 to 335 days, so plan for months, not weeks. That's why tick boxes are only for the habits you're building. Things that happen anyway, like waking up, stay on the page as plain lines. There's no streak counter to break and nothing to feel bad about. The only rule is not to miss twice: if something slipped yesterday, today says so once, gently.</p>
  <p class="cite">Lally, P., van Jaarsveld, C. H. M., Potts, H. W. W. &amp; Wardle, J. (2010). How are habits formed: Modelling habit formation in the real world. European Journal of Social Psychology, 40, 998–1009.</p>
  <p class="cite">Time to form a habit: A systematic review and meta-analysis of health behaviour habit formation and its determinants (2024). Healthcare, 12(23), 2488.</p>

  <h2>Weekends close to weekdays</h2>
  <p>"Social jetlag" is the gap between your body clock and your social schedule, seen in the shift in sleep timing between work days and free days. Researchers found it associated with poorer sleep quality and wellbeing. The defaults keep weekend mornings one hour later, and Edit flags a weekend time that drifts further than that. The one-hour line is a working rule of thumb, not a figure from this paper.</p>
  <p class="cite">Wittmann, M., Dinich, J., Merrow, M. &amp; Roenneberg, T. (2006). Social jetlag: Misalignment of biological and social time. Chronobiology International, 23(1–2), 497–509.</p>

  <h2>One good thing</h2>
  <p>In a randomised, placebo-controlled study, people wrote down three things that went well each day, and why, for one week. They were happier and less depressed than at the start one month later, and still were at three and six months. Those who kept it up on their own did best. Later evidence is more modest: a 2020 meta-analysis of 27 studies found gratitude exercises only slightly better than neutral writing for low mood and anxiety. So Close the day asks for just one good thing and a 1 to 5 energy rating, with more there if you want it; the week view then shows how you're actually running.</p>
  <p class="cite">Seligman, M. E. P., Steen, T. A., Park, N. &amp; Peterson, C. (2005). Positive psychology progress: Empirical validation of interventions. American Psychologist, 60(5), 410–421.</p>
  <p class="cite">Cregg, D. R. &amp; Cheavens, J. S. (2020). Gratitude interventions: Effective self-help? A meta-analysis of the impact on symptoms of depression and anxiety. Journal of Happiness Studies.</p>

  <h2>It's yours to change</h2>
  <p>Self-determination theory holds that motivation lasts when it feels self-endorsed, and names three needs: autonomy, competence and relatedness. So everything is editable: each ritual, its time, its tiny version and the days it applies. The defaults are a starting point, not a prescription.</p>
  <p class="cite">Ryan, R. M. &amp; Deci, E. L. (2000). Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being. American Psychologist, 55(1), 68–78.</p>
  </div>`;
}

/* ---------- render: edit ---------- */
function renderEdit(){ renderSettings(); }
function daysText(d){
  const s=[...d].sort((a,b)=>a-b).join(",");
  if(s==="1,2,3,4,5,6,7") return "every day";
  if(s==="1,2,3,4,5") return "weekdays";
  if(s==="6,7") return "weekends";
  return [...d].sort((a,b)=>a-b).map(n=>DAYSHORT[n]).join(" ");
}
function readDraft(){
  const f = app.querySelector("form.form"); if(!f) return;
  for(const n of ["label","cue","action","tiny","time","weekendTime"]) if(f.elements[n]) ui.draft[n] = f.elements[n].value.trim();
}

/* ---------- render dispatch ---------- */
function render(){
  applyTheme();
  const book = bookEl(), sheet = sheetEl();
  const showBook = ui.view==="book";
  book.hidden = !showBook; sheet.hidden = showBook;
  if(showBook){ renderBook(); }
  else { app = sheet; (ui.view==="edit" ? renderEdit : renderLibrary)(); }
  const d = showBook ? BOOK[ui.loc] : null, vis = showBook ? visibleLocs(ui.loc).filter(x=>x!==null && x>=0).map(x=>BOOK[x]) : [];
  const on = {
    today: vis.some(x=>x.kind==="day" && x.key===todayKey()),
    week: vis.some(x=>x.kind==="week" && x.key===mondayOf(todayKey())),
    journal: vis.some(x=>x.kind==="index") || ui.view==="library",
    edit: ui.view==="edit" };
  document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-current", on[b.dataset.tab]?"page":"false"));
  document.getElementById("stkfab").disabled = !showBook || ui.loc===0;
  if(typeof renderEraseFab==="function") renderEraseFab();
  if(ui.view==="edit") fillVersion();
  const canDraw = showBook && ui.loc!==0;
  document.getElementById("drawtab").disabled = !canDraw;
  if(!canDraw && drw.on) setDrawing(false); else renderToolbar();
  renderPageSheet();
}
const TABS = ["today","week","journal","why","edit"];
function go(tab){
  closeDrawer(); stk.sel=null;
  if(tab==="edit"){ ui.view="edit"; if(location.hash!=="#edit") history.pushState(null,"","#edit"); render(); window.scrollTo(0,0); return; }
  if(tab==="today" && (S.hidden||[]).includes("day:"+todayKey())){ unhideItem("day:"+todayKey()); toast("Today's page is back in the book"); }
  if(tab==="week" && (S.hidden||[]).includes("week:"+mondayOf(todayKey()))){ unhideItem("week:"+mondayOf(todayKey())); }
  const route = {today:"day/"+todayKey(), week:"week/"+mondayOf(todayKey()), journal:"index", why:"why"}[tab];
  jumpTo(route);
}
let toastTimer;
function toast(msg, action){
  const t=document.getElementById("toast"); t.textContent=msg; t.hidden=false;
  if(action){ const b=document.createElement("button"); b.className="toast-act"; b.textContent=action.label;
    b.addEventListener("click", e=>{ e.stopPropagation(); t.hidden=true; action.fn(); }); t.append(" ", b); }
  t.classList.toggle("has-act", !!action);
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.hidden=true, action ? 7000 : 2600);
}

/* ---------- actions ---------- */
function setTick(id, val){
  const L = dayLog(ui.day);
  if(val) L.done[id] = val; else delete L.done[id];
  if(val) justTicked = id;
  save();
}
function moveTask(t){
  t.status = "moved";
  const next = addDays(t.date,1);
  if(!S.tasks.some(x=>x.origin===t.id)) S.tasks.push({id:uid(), text:t.text, date:next, status:"open", from:t.date, origin:t.id});
}
const backupJSON = () => JSON.stringify({app:"rituals", version:2, exported:new Date().toISOString(), data:S}, null, 2);

document.addEventListener("click", e=>{
  const tab = e.target.closest(".tab"); if(tab){ if(tab.dataset.tab) go(tab.dataset.tab); return; }
  const b = e.target.closest("[data-a]"); if(!b || b.tagName==="FORM") return;
  const a = b.dataset.a, id = b.dataset.id, v = b.dataset.v;
  if(a.startsWith("j-")){ e.preventDefault(); journalClick(a, b); return; }
  switch(a){
    case "day": ui.day = addDays(ui.day, +b.dataset.n); ui.open=null; ui.dayEdit=null; break;
    case "today": ui.day = todayKey(); break;
    case "low": { const L=dayLog(ui.day); L.low=!L.low; save(); break; }
    case "pencilwrites": S.settings.pencilWrites = v==="0" ? 0 : 1; save(); renderKeepScroll(); return;
    case "eraserside": S.settings.eraserSide = v==="right" ? "right" : "left"; save(); renderKeepScroll(); return;
    case "tickstyle": S.settings.tick = v==="box" ? "box" : "circle"; save(); renderKeepScroll(); return;
    case "tick": { const L=dayLog(ui.day); const cur=L.done[id]; setTick(id, cur?null:(L.low?"tiny":"full")); break; }
    case "tickas": setTick(id, v||null); break;
    case "openrow": ui.open = ui.open===id?null:id; ui.dayEdit=null; break;
    case "fold": ui.fold = ui.fold || {}; ui.fold[ui.day+":"+v] = false; break;
    case "trackon": case "trackoff": { const h0 = S.habits.find(h=>h.id===id); if(!h0) break; if(a==="trackon") delete h0.track; else h0.track = false; save(); ui.open=null; toast(a==="trackon" ? `“${h0.label}” has a tick box again` : `“${h0.label}” no longer has a tick box`); break; }
    case "trackpick": ui.trackPick = true; ui.trackSel = new Set(); break;
    case "trackall": S.settings.trackKeepAll = 1; save(); break;
    case "tracktoggle": { const sel = ui.trackSel || new Set(); sel.has(id) ? sel.delete(id) : sel.add(id); ui.trackSel = sel; break; }
    case "trackcancel": ui.trackPick = false; break;
    case "tracksave": { const sel = ui.trackSel || new Set(); for(const h0 of liveHabits()){ if(sel.has(h0.id)) delete h0.track; else h0.track = false; }
      ui.trackPick = false; save(); toast(`Done. Only ${sel.size === 1 ? "that one has" : "those " + sel.size + " have"} a tick box now.`); break; }
    case "rowstyle": S.settings.rows = v==="full" ? "full" : "short"; save(); renderKeepScroll(); return;
    case "dayedit": ui.dayEdit = {k:ui.day, id}; ui.errors=null; break;
    case "dayadd": ui.dayEdit = {k:ui.day, id:"new:"+v}; ui.open=null; ui.errors=null; break;
    case "daycancel": ui.dayEdit = null; ui.errors=null; break;
    case "dayskip": { const L=dayLog(ui.day); L.ov=L.ov||{}; L.ov[id]={...(L.ov[id]||{}), skip:true}; ui.open=null; save(); const x=S.habits.find(h=>h.id===id); toast(`Skipped ${x?x.label:"it"} ${dayWord(ui.day)}`); break; }
    case "dayunskip": { const L=dayLog(ui.day); if(L.ov&&L.ov[id]){ delete L.ov[id].skip; if(!Object.keys(L.ov[id]).length) delete L.ov[id]; } save(); break; }
    case "dayreset": { const L=dayLog(ui.day); if(L.ov) delete L.ov[id]; ui.open=null; save(); toast("Back to the usual"); break; }
    case "dayrm": { const L=dayLog(ui.day); L.extra=(L.extra||[]).filter(x=>x.id!==id); delete L.done[id]; ui.open=null; save(); toast("Removed"); break; }
    case "editfrom": { const x=S.habits.find(h=>h.id===id); ui.view="edit"; ui.setSec="rituals"; ui.edit=id; ui.draft={...x, days:[...x.days]}; ui.errors=null; ui.confirm=null; history.pushState(null,"","#edit/rituals"); render(); const el=app.querySelector("form.form"); if(el) el.scrollIntoView({block:"start"}); return; }
    case "tasktoggle": { const t=S.tasks.find(x=>x.id===id); t.status = t.status==="open"?"done":"open"; save(); break; }
    case "opentask": ui.taskOpen = ui.taskOpen===id?null:id; break;
    case "wtick": { const L=dayLog(v), cur=L.done[id]; if(!cur) L.done[id]="full"; else if(cur==="full") L.done[id]="tiny"; else delete L.done[id]; save(); renderKeepScroll(); return; }
    case "backupsnooze": S.settings.backupSnooze = addDays(todayKey(), 7); save(); break;
    case "notetask": { const t=S.tasks.find(x=>x.id===id); if(t){ t.status="open"; } ui.taskOpen=null; save(); break; }
    case "capkind": { ui.capKind = ui.capKind==="note" ? "task" : "note"; const val=(document.getElementById("capture")||{}).value||""; render(); const c=document.getElementById("capture"); if(c){ c.value=val; c.focus(); } return; }
    case "freshlow": { const L=dayLog(ui.day); L.low=true; S.settings.freshDone=ui.day; save(); toast("Low-battery day: tiny versions showing"); break; }
    case "freshtasks": { S.tasks.filter(t=>t.date<ui.day && t.status==="open").forEach(t=>t.status="dropped"); save(); toast("Old tasks let go"); break; }
    case "freshok": S.settings.freshDone=ui.day; save(); break;
    case "closemore": ui.closeMore = true; break;
    case "taskset": { const t=S.tasks.find(x=>x.id===id); if(v==="moved") moveTask(t); else t.status=v; ui.taskOpen=null; save(); if(v==="moved") toast("Moved to tomorrow"); break; }
    case "taskdel": S.tasks = S.tasks.filter(x=>x.id!==id); ui.taskOpen=null; save(); break;
    case "migrate": { const k=ui.day; S.tasks.filter(t=>t.date<k && t.status==="open").forEach(t=>{ t.status="moved"; S.tasks.push({id:uid(), text:t.text, date:k, status:"open", from:t.date, origin:t.id}); }); save(); break; }
    case "energy": { const L=dayLog(ui.day); const n=+b.dataset.n; L.close.energy = L.close.energy===n?0:n; save(); break; }
    case "week": ui.week = addDays(ui.week, +b.dataset.n); break;
    case "thisweek": ui.week = mondayOf(todayKey()); break;
    case "editopen": { if(ui.edit===id){ ui.edit=null; break; } const x=S.habits.find(h=>h.id===id); ui.edit=id; ui.draft={...x, days:[...x.days]}; ui.errors=null; ui.confirm=null; break; }
    case "addhabit": ui.edit="new:"+v; ui.draft={id:uid(), section:v, label:"", cue:"", action:"", tiny:"", time:v==="morning"?"07:00":"20:00", weekendTime:"", days:[...ALL]}; ui.errors=null; ui.confirm=null; break;
    case "dsec": readDraft(); ui.draft.section=v; break;
    case "dday": { readDraft(); const n=+v; const ds=ui.draft.days; ui.draft.days = ds.includes(n)?ds.filter(x=>x!==n):[...ds,n]; break; }
    case "editcancel": ui.edit=null; ui.draft=null; ui.errors=null; break;
    case "delask": readDraft(); ui.confirm=ui.edit; break;
    case "delcancel": ui.confirm=null; break;
    case "deldo": { const label = ui.draft.label, id0 = ui.edit;
      const h0 = S.habits.find(h=>h.id===id0);
      if(h0 && existedBefore(h0)) S.habits = S.habits.map(h => h.id===id0 ? {...h, retired: todayKey()} : h);
      else S.habits = S.habits.filter(h=>h.id!==id0);
      ui.edit=null; ui.confirm=null; save(); toast(`Deleted "${label}" from today on. Past days stay as they were.`); break; }
    case "theme": S.settings.theme=v; save(); break;
    case "copy": copyText(backupJSON()); S.settings.lastBackup=new Date().toISOString(); save(); return;
    case "download": { const blob=new Blob([backupJSON()],{type:"application/json"}); const u=URL.createObjectURL(blob); const l=document.createElement("a"); l.href=u; l.download="rituals-backup-"+todayKey()+".json"; document.body.appendChild(l); l.click(); l.remove(); setTimeout(()=>URL.revokeObjectURL(u),1000); toast("Backup downloaded"); S.settings.lastBackup=new Date().toISOString(); save(); renderKeepScroll(); return; }
    case "snapask": ui.snapAsk=v; break;
    case "snapno": ui.snapAsk=null; break;
    case "snapdo": { const x=getSnaps().find(s=>s.at===v); if(!x) break; const r=parseBackup(x.data); if(!r){ toast("That snapshot couldn't be read"); break; }
      snapshot("before restore"); S=normalise(r); readOnly=false; save(); ui.snapAsk=null; toast("Snapshot restored"); break; }
    case "asidedo": { let raw=null; try{ raw=localStorage.getItem(v); }catch(e){} const r=raw && parseBackup(raw); if(!r){ toast("That data can't be read, so it was left as it is"); break; }
      snapshot("before restore"); S=normalise(r); readOnly=false; loadProblem=null; save(); toast("Restored"); break; }
    case "restoreopen": ui.restore=!ui.restore; ui.errors=null; break;
    case "restorecancel": ui.restore=false; ui.restoreText=""; ui.errors=null; break;
    case "restoredo": { snapshot("before restore"); const txt=(document.getElementById("restoretext")||{}).value||""; ui.restoreText=txt; const r=parseBackup(txt); if(!r){ ui.errors="That doesn't look like a Rituals backup. Nothing was changed."; break; } S=normalise(r); save(); ui.restore=false; ui.restoreText=""; ui.errors=null; toast("Backup restored"); break; }
    case "resetask": ui.resetAsk=true; break;
    case "resetcancel": ui.resetAsk=false; break;
    case "resetdo": snapshot("before reset"); S.habits = DEFAULT_HABITS.map(h=>({...h, days:[...h.days]})); ui.resetAsk=false; ui.edit=null; save(); toast("Rituals reset to defaults"); break;
    case "eraseask": ui.eraseAsk=true; break;
    case "erasecancel": ui.eraseAsk=false; break;
    case "erasedo": snapshot("before erase"); S=freshState(); save(); ui.eraseAsk=false; ui.edit=null; toast("Everything erased"); BOOK=bookPages(); ui.loc=Math.max(0,locOf("day/"+todayKey())); break;
    default: return;
  }
  render();
});

function parseBackup(txt){
  try{ const o=JSON.parse(txt); const d = o && o.data ? o.data : o; return validState(d) ? d : null; }catch(e){ return null; }
}
function copyText(s){
  const done = ()=>toast("Backup copied. Paste it somewhere safe.");
  if(navigator.clipboard && window.isSecureContext){ navigator.clipboard.writeText(s).then(done, ()=>fallbackCopy(s,done)); }
  else fallbackCopy(s,done);
}
function fallbackCopy(s,done){
  const t=document.createElement("textarea"); t.value=s; t.setAttribute("readonly",""); t.style.position="fixed"; t.style.opacity="0";
  document.body.appendChild(t); t.select(); let ok=false; try{ ok=document.execCommand("copy"); }catch(e){} t.remove();
  ok ? done() : toast("Couldn't copy. Use Download instead.");
}

document.addEventListener("submit", e=>{
  const f = e.target; e.preventDefault();
  if(journalSubmit(f)) return;
  if(f.dataset.a==="addtask" || f.dataset.a==="capture"){
    const inp=f.querySelector("input"); let text=inp.value.trim(); if(!text) return;
    let note = ui.capKind==="note";
    if(/^[-–—]\s*/.test(text)){ note = true; text = text.replace(/^[-–—]\s*/,""); if(!text) return; }
    S.tasks.push({id:uid(), text, date:ui.day, status: note?"note":"open"}); save(); render();
    const n=document.getElementById("capture"); if(n) n.focus();
    toast(note ? "Noted" : "Added to today", ); 
  }
  if(f.dataset.a==="daysave"){
    const k=ui.day, id=f.dataset.id, g=n=>(f.elements[n].value||"").trim();
    const val={time:g("time"), cue:g("cue"), action:g("action"), tiny:g("tiny")};
    if(!val.time){ ui.errors="Add a time."; render(); return; }
    if(!val.action){ ui.errors="Add what you'll do, the 'I…' part."; render(); return; }
    const L=dayLog(k);
    if(id.startsWith("new:")){
      if(!val.cue) val.cue = "At "+fmtTime(val.time);
      L.extra=L.extra||[]; L.extra.push({id:uid(), section:id.slice(4), label:val.action.split(" ").slice(0,3).join(" "), ...val});
    } else {
      const ex=(L.extra||[]).find(x=>x.id===id);
      if(ex){ Object.assign(ex, val, {label:val.action.split(" ").slice(0,3).join(" ")}); }
      else {
        const h=S.habits.find(x=>x.id===id); if(!h) return;
        const base={time:timeOn(h,k), cue:h.cue, action:h.action, tiny:h.tiny||""}, o={};
        for(const n of DAY_FIELDS) if(val[n] && val[n]!==base[n]) o[n]=val[n];
        L.ov=L.ov||{}; const skip=L.ov[id]&&L.ov[id].skip;
        if(Object.keys(o).length) L.ov[id]={...o, ...(skip?{skip:true}:{})}; else if(skip) L.ov[id]={skip:true}; else delete L.ov[id];
      }
    }
    ui.dayEdit=null; ui.open=null; ui.errors=null; save(); render(); toast(`Saved for ${dayWord(k).replace(/^on /,"")}`);
    return;
  }
  if(f.dataset.a==="editsave"){
    readDraft(); const d=ui.draft, next = !!(e.submitter && e.submitter.dataset.next);
    if(!d.action){ ui.errors="Write what you'll do, after “I will”."; render(); return; }
    if(!d.time){ ui.errors="Add a time."; render(); return; }
    if(!d.days.length){ ui.errors="Pick at least one day."; render(); return; }
    if(!d.labelSet || !d.label) d.label = autoLabel(d.action) || d.action.split(" ").slice(0,3).join(" ");
    if(!d.cue) d.cue = "At "+fmtTime(d.time);
    if(!d.tiny) d.tiny = tinyFor(d.action);
    const clean = {id:d.id, section:d.section, label:d.label, cue:d.cue, action:d.action, tiny:d.tiny, time:d.time, weekendTime:d.weekendTime, days:[...d.days].sort((a,b)=>a-b), track: d.track === false ? false : undefined};
    const i = S.habits.findIndex(h=>h.id===d.id);
    if(i>=0){ S.habits[i]={...S.habits[i], ...clean}; if(clean.track===undefined) delete S.habits[i].track; } else { const n={...clean, since: todayKey()}; if(n.track===undefined) delete n.track; S.habits.push(n); }   // keep its start date; a new one starts today
    save(); ui.errors=null;
    if(next){
      const later = t => { if(!t) return ""; const m=Math.min(mins(t)+15, 23*60+45); return pad(Math.floor(m/60))+":"+pad(m%60); };
      ui.edit="new:"+clean.section; ui.draft={id:uid(), section:clean.section, label:"", cue:"After "+clean.label.charAt(0).toLowerCase()+clean.label.slice(1), action:"", tiny:"", time:later(clean.time), weekendTime:later(clean.weekendTime), days:[...clean.days]};
      render(); rfFocus("action"); toast(`Saved “${clean.label}”. The next one follows it.`); return;
    }
    ui.edit=null; ui.draft=null; render(); toast("Saved");
  }
});

let saveTimer;
document.addEventListener("input", e=>{
  const el=e.target;
  if(journalInput(el)) return;
  if(el.dataset.close){
    const L=dayLog(ui.day);
    if(el.dataset.close==="good") L.close.good[+el.dataset.i]=el.value; else L.close.line=el.value;
    clearTimeout(saveTimer); saveTimer=setTimeout(()=>{ save(); const m=document.getElementById("savedmark"); if(m) m.textContent = storageOK?"saved on this device":""; }, 400);
  }
  if(el.form && el.form.dataset.a==="editsave" && (el.name==="time"||el.name==="weekendTime")){
    readDraft(); const pos = el.name; render(); const again = app.querySelector(`form.form [name="${pos}"]`); if(again) again.focus();
  }
});
document.addEventListener("change", e=>{
  if(e.target.id==="restorefile" && e.target.files[0]){
    e.target.files[0].text().then(t=>{ ui.restoreText=t; const ta=document.getElementById("restoretext"); if(ta) ta.value=t; });
  }
});

/* day rollover */
let lastToday = todayKey();
document.addEventListener("visibilitychange", ()=>{
  if(document.visibilityState!=="visible") return;
  const t=todayKey();
  if(t!==lastToday){
    const onOldToday = ui.view==="book" && visibleLocs(ui.loc).some(l=>l!==null && l>=0 && BOOK[l] && BOOK[l].route==="day/"+lastToday);
    lastToday=t;
    if(onOldToday) jumpTo("day/"+t, {instant:true}); else render();
  }
});
window.addEventListener("storage", e=>{ if(e.key===KEY){ S=load(); render(); } });

bookBoot();

if("serviceWorker" in navigator && location.protocol==="https:"){
  navigator.serviceWorker.register("sw.js").catch(()=>{});
}

// Settings shows which version this device is running, read from the offline copy's name (e.g. rituals-v59).
function fillVersion(){
  const el=document.getElementById("appver"); if(!el || !window.caches) return;
  ("serviceWorker" in navigator && location.protocol==="https:" ? navigator.serviceWorker.ready : Promise.resolve()).then(()=>caches.keys()).then(keys=>{
    const v=keys.map(k=>/^rituals-v(\d+)$/.exec(k)).filter(Boolean).map(m=>+m[1]).sort((a,b)=>b-a)[0];
    if(v && document.body.contains(el)) el.textContent=` Version ${v}.`;
  }).catch(()=>{});
}
