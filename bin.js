"use strict";
/* =========================================================
   Recently deleted. A deleted page, with its stickers and drawings,
   moves here for a while instead of vanishing.
   - Kept under its own storage key, so it is written only when you
     delete, restore or empty, and never copied into versions or backups.
   - Nothing here is drawn or counted while you use the journal.
   - Pages older than the keep period (7, 30 or 90 days) are cleared on
     launch, and the bin holds at most BIN_MAX pages, dropping the oldest.
   ========================================================= */
const BIN_KEY = "rituals.bin", BIN_MAX = 30;
const binDays = () => (S.settings && S.settings.binDays) || 30;
function getBin() { try { const l = JSON.parse(localStorage.getItem(BIN_KEY) || "[]"); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function putBin(l) {
  for (;;) {
    try { if (!l.length) localStorage.removeItem(BIN_KEY); else localStorage.setItem(BIN_KEY, JSON.stringify(l)); return true; }
    catch (e) { if (l.length <= 1) return false; l.shift(); }   // short of room: let the oldest go first
  }
}
function binBytes() { try { return (localStorage.getItem(BIN_KEY) || "").length * 2; } catch (e) { return 0; } }
function purgeBin() {
  const cut = Date.now() - binDays() * 864e5, l = getBin();
  const keep = l.filter(x => Date.parse(x.at) >= cut).slice(-BIN_MAX);
  if (keep.length !== l.length) putBin(keep);
  return keep;
}
// Move a journal page to the bin. Returns the bin entry, or null.
function binPage(id) {
  if (readOnly) { toast("Not deleted: this tab is read-only. Reload the page."); return null; }
  const p = pageById(id); if (!p) return null;
  const key = "page:" + id, order = bookItems().map(i => i.key), i = order.indexOf(key);
  const entry = { at: new Date().toISOString(), page: p, stickers: S.stickers[key] || null, ink: (S.ink && S.ink[key]) || null, prev: i > 0 ? order[i - 1] : null };
  const l = getBin(); l.push(entry); while (l.length > BIN_MAX) l.shift();
  if (!putBin(l)) snapshot("before delete");          // no room for the bin: fall back to a version
  S.pages = S.pages.filter(x => x.id !== id); delete S.stickers[key]; if (S.ink) delete S.ink[key];
  if (Array.isArray(S.order)) S.order = S.order.filter(k => k !== key);
  if (Array.isArray(S.hidden)) S.hidden = S.hidden.filter(k => k !== key);
  save();
  return entry;
}
// Put a page back where it was: after the same neighbour if that's still in the book, otherwise by its date.
function restoreFromBin(at) {
  const l = getBin(), i = l.findIndex(x => x.at === at); if (i < 0) return null;
  const x = l[i], key = "page:" + x.page.id;
  l.splice(i, 1); putBin(l);
  if (pageById(x.page.id)) { toast(`"${x.page.title}" is already in the journal`); return x.page; }
  S.pages.push(x.page);
  if (x.stickers) S.stickers[key] = x.stickers;
  if (x.ink) { S.ink = S.ink || {}; S.ink[key] = x.ink; }
  if (Array.isArray(S.order) && S.order.length && x.prev && bookItems().some(it => it.key === x.prev)) placeKeys([key], x.prev, "after");
  save();
  return x.page;
}
function deletePageWithUndo(id) {
  const e = binPage(id); if (!e) return null;
  toast(`Moved "${e.page.title}" to Recently deleted`, { label: "Undo", fn: () => { const p = restoreFromBin(e.at); if (p) { toast("Put back"); jumpTo("page/" + p.id); } } });
  return e;
}
const agoDays = at => Math.floor((Date.now() - Date.parse(at)) / 864e5);
function binLeft(at) { const n = binDays() - agoDays(at); return n <= 1 ? "goes within a day" : `${n} days left`; }
function binDeleted(at) { const d = agoDays(at); return d === 0 ? "deleted today" : d === 1 ? "deleted yesterday" : `deleted ${d} days ago`; }

// The list, shared by the Index and Settings.
function binList(where) {
  const l = purgeBin().slice().reverse(); if (!l.length) return "";
  const rows = l.map(x => {
    const t = TPL[x.page.tpl] || {};
    return `<li class="jrow bin-row"><span class="idx-ico">${(STICKER_BY_ID[t.icon] || STICKER_BY_ID.book).svg}</span>
      <span class="bin-t">${esc(x.page.title)} <span class="small muted">${esc(periodLabel(x.page.period))}</span><span class="small faint">${binDeleted(x.at)}, ${binLeft(x.at)}</span></span>
      <span class="ver-acts"><button class="linkbtn" data-bin="restore" data-v="${esc(x.at)}">restore</button><button class="linkbtn ver-del" data-bin="ask" data-v="${esc(x.at)}">delete now</button></span>
      ${ui.binAsk === x.at ? `<div class="confirm"><p>Delete "${esc(x.page.title)}" for good? This can't be undone.</p><div class="btns"><button class="btn danger" data-bin="purge" data-v="${esc(x.at)}">Delete for good</button><button class="btn quiet" data-bin="cancel">Keep it</button></div></div>` : ""}</li>`;
  }).join("");
  const empty = ui.binAsk === "*" ? `<div class="confirm"><p>Delete all ${l.length} for good? This can't be undone.</p><div class="btns"><button class="btn danger" data-bin="empty">Empty</button><button class="btn quiet" data-bin="cancel">Keep them</button></div></div>`
    : `<button class="btn quiet" data-bin="ask-empty">Empty Recently deleted</button>`;
  const note = where === "index" ? `<p class="small muted">Deleted pages stay here for ${binDays()} days, with their stickers and drawings. <a href="#edit/data">Change how long</a></p>` : "";
  return `<ul class="rows">${rows}</ul>${note}<div class="btns">${empty}</div>`;
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-bin]"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const v = b.dataset.v;
  switch (b.dataset.bin) {
    case "restore": { const p = restoreFromBin(v); ui.binAsk = null; if (p) { const it = allItems().find(i => i.key === "page:" + p.id), l = it ? locOf(it.pages[0].route) : -1; toast(`Put back "${p.title}"${l > 0 ? ` as page ${l}` : ""}`); } break; }
    case "ask": ui.binAsk = v; break;
    case "ask-empty": ui.binAsk = "*"; break;
    case "cancel": ui.binAsk = null; break;
    case "purge": putBin(getBin().filter(x => x.at !== v)); ui.binAsk = null; toast("Deleted for good"); break;
    case "empty": putBin([]); ui.binAsk = null; toast("Recently deleted is empty"); break;
    case "days": S.settings.binDays = +v; save(); purgeBin(); break;
    case "toggle": ui.binOpen = !ui.binOpen; break;
  }
  renderKeepScroll();
}, true);
