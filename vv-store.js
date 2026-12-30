// vv-store.js — the ONE personal-data store shared by every site on constrainedrandomvar.github.io (the academy
// अध्ययन-सहकारी, its public twin, साहित्य-व्याकरणम्, and the prasthanatrayi-search page). localStorage is per-ORIGIN,
// so all of them read and write the same keys: a passage bookmarked from search shows up in the academy's library.
// Everything stays in the reader's browser — unless the reader turns on sync with THEIR OWN Google Drive (vv-sync.js).
// Export/Import (and share links) are the backup.
//
// Rules that keep sister sites from tripping over each other (Harsha 2026-10-11):
//   • every key is namespaced `vvd1:` and every record carries `site` + an ABSOLUTE `url`;
//   • a page does in-page work (markers, scroll targets) only for records whose `site` is its own — sister-site
//     records are listed as plain cards (title · excerpt · note · link), never parsed;
//   • unknown fields / unknown record kinds are preserved untouched (forward compatibility), never dropped.
//
// API: window.VVStore — bookmarks · collections · notes · highlights · history · prefs · folds · exportAll/importAll · share ·
//      tombstones + merge (for the optional Google-Drive sync, vv-sync.js — the reader's OWN Drive; 2026-10-21, revived 2026-11-06).
(function (root) {
  'use strict';
  var NS = 'vvd1:';
  var K = { bm: NS + 'bookmarks', col: NS + 'collections', notes: NS + 'notes', hl: NS + 'highlights', tomb: NS + 'tombstones', hist: NS + 'searchHistory', prefs: NS + 'prefs', site: NS + 'lastSite' };
  var HIST_MAX = 30;
  var PERSONAL = {}; [K.bm, K.col, K.notes, K.hl].forEach(function (k) { PERSONAL[k] = 1; });   // the reader's own records (a refused write warns)

  // ---- site identity (first path segment on github.io; anything else = local dev) ----
  var SITES = { 'vedantic-vyakarana-academy': 'academy', 'adhyayana-sahakari': 'public', 'sahitya-vyakaranam': 'sahitya', 'prasthanatrayi-search': 'search' };
  var SITE_NAMES = { academy: 'अध्ययन-सहकारी', public: 'अध्ययन-सहकारी (public)', sahitya: 'साहित्य-व्याकरणम्', search: 'अन्वेषण · search', local: 'local' };
  function siteOf(href) {
    try {
      var u = new URL(href, root.location && root.location.href);
      var seg = u.pathname.split('/')[1] || '';
      return SITES[seg] || 'local';
    } catch (e) { return 'local'; }
  }
  var SITE = root.location ? siteOf(root.location.href) : 'local';
  function siteBase() {   // e.g. https://constrainedrandomvar.github.io/vedantic-vyakarana-academy/
    if (!root.location) return '';
    var p = root.location.pathname, seg = p.split('/')[1] || '';
    return root.location.origin + (SITES[seg] ? '/' + seg + '/' : p.replace(/[^/]*$/, ''));
  }

  // ---- raw JSON storage (never throws). A write the browser REFUSES (storage full, or site storage blocked) is kept in memory for
  // this page — and read back from there, so the page keeps showing it — and the reader is WARNED (storageWarn) that it will be
  // lost when the page closes. Never a silent loss (2026-11-07). ----
  var mem = {};
  function load(key, dflt) {
    if (Object.prototype.hasOwnProperty.call(mem, key)) return JSON.parse(mem[key]);
    try { var s = root.localStorage.getItem(key); if (s) return JSON.parse(s); } catch (e) {}
    return dflt;
  }
  function save(key, val) {
    var s = JSON.stringify(val);
    try { root.localStorage.setItem(key, s); delete mem[key]; } catch (e) { mem[key] = s; if (PERSONAL[key]) storageWarn(e); }
    fire(key);
  }
  // ---- warn when a save didn't stick: one banner per page, bottom-left (the bottom-right corner holds the page's own buttons) ----
  var storageFailed = null;
  function noticeCss() {
    var d = root.document; if (!d || d.getElementById('vvn-css')) return;
    var st = d.createElement('style'); st.id = 'vvn-css';
    st.textContent = '.vvn{position:fixed;left:14px;bottom:14px;z-index:1500;max-width:440px;box-sizing:border-box;font:13.5px/1.5 system-ui,sans-serif;'
      + 'background:#fffbeb;color:#3f3a2e;border:1px solid #e7c873;border-left:4px solid #d97706;border-radius:10px;padding:10px 32px 10px 12px;box-shadow:0 4px 16px rgba(0,0,0,.15)}'
      + '.vvn.err{background:#fef2f2;border-color:#f0b4b4;border-left-color:#b91c1c}'
      + '.vvn a{color:#b45309;font-weight:600}.vvn.err a{color:#b91c1c}'
      + '.vvn .x{position:absolute;top:4px;right:6px;border:0;background:transparent;color:inherit;font-size:15px;cursor:pointer;padding:2px 6px}'
      + '.vvn .acts{margin-top:6px;display:flex;flex-wrap:wrap;gap:6px}.vvn .acts button{font:inherit;font-size:13px;border-radius:7px;padding:3px 10px;cursor:pointer;'
      + 'border:1px solid #d97706;background:#d97706;color:#fff}.vvn .acts button.lt{background:transparent;color:inherit;border-color:#cbbf9f}'
      + '@media(max-width:640px){.vvn{left:8px;right:8px;bottom:70px;max-width:none}}'
      + '@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .vvn{background:#2a2414;color:#ece6d6;border-color:#6b5a2a}'
      + ':root:not([data-theme=light]) .vvn.err{background:#2c1616;border-color:#6b2a2a}:root:not([data-theme=light]) .vvn a{color:#fbbf5a}'
      + ':root:not([data-theme=light]) .vvn.err a{color:#fca5a5}:root:not([data-theme=light]) .vvn .acts button.lt{border-color:#6b5a2a}}'
      + ':root[data-theme=dark] .vvn{background:#2a2414;color:#ece6d6;border-color:#6b5a2a}:root[data-theme=dark] .vvn.err{background:#2c1616;border-color:#6b2a2a}'
      + ':root[data-theme=dark] .vvn a{color:#fbbf5a}:root[data-theme=dark] .vvn.err a{color:#fca5a5}:root[data-theme=dark] .vvn .acts button.lt{border-color:#6b5a2a}'
      + '@media print{.vvn{display:none!important}}';
    (d.head || d.documentElement).appendChild(st);
  }
  function notice(cls, html) {
    var d = root.document; if (!d || !d.body) return null;
    noticeCss();
    var n = d.createElement('div'); n.className = 'vvn ' + cls; n.setAttribute('role', cls === 'err' ? 'alert' : 'status');
    n.innerHTML = html + '<button type="button" class="x" aria-label="Dismiss">✕</button>';
    n.querySelector('.x').addEventListener('click', function () { n.remove(); });
    d.body.appendChild(n); return n;
  }
  function libraryHref() { if (SITE !== 'search') return 'library.html'; var l = lastSite(); return l && l.base ? l.base + 'library.html' : ''; }
  function storageWarn(e) {
    if (storageFailed) return;
    var full = e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014);
    storageFailed = full ? 'full' : 'blocked';
    var lib = libraryHref();
    var html = '<b>⚠ Not saved.</b> ' + (full
      ? 'This browser’s storage for our sites is full, so what you just saved is kept only until you close this page.'
        + (lib ? ' Export a backup from <a href="' + lib + '#backup"' + (/library\.html$/.test((root.location && root.location.pathname) || '') ? '' : ' target="_blank" rel="noopener"') + '>★ Library → Backup</a>, then delete items you no longer need.' : '')
      : 'This browser is blocking storage for this site (site data or cookies switched off, or a restricted private window), so what you save here lasts only until you close this page.');
    var show = function () { notice('err', html); };
    if (root.document && root.document.body) show(); else if (root.addEventListener) root.addEventListener('DOMContentLoaded', show);
  }
  var subs = [];
  // subscribers get (key, external): external = the write happened in ANOTHER tab of this browser (storage event) — vv-sync.js
  // uploads only this tab's own edits (the other tab syncs its own)
  function fire(key, external) { for (var i = 0; i < subs.length; i++) try { subs[i](key, !!external); } catch (e) {} }
  if (root.addEventListener) root.addEventListener('storage', function (e) { if (e.key && e.key.indexOf(NS) === 0) fire(e.key, true); });
  function onChange(cb) { subs.push(cb); return function () { subs = subs.filter(function (f) { return f !== cb; }); }; }

  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function now() { return new Date().toISOString(); }
  function absUrl(u) { try { return new URL(u, root.location && root.location.href).href; } catch (e) { return u; } }
  function db(key) { var d = load(key, null); if (!d || typeof d !== 'object') d = { v: 1, items: {} }; if (!d.items) d.items = {}; return d; }
  // deletions leave a TOMBSTONE (kind:id → time) so a sync can tell "deleted here" from "never seen here" (vv-sync.js merge)
  function tomb(kind, id) { var d = db(K.tomb); d.items[kind + ':' + id] = now(); save(K.tomb, d); }
  // ---- which records THIS copy shows (Harsha 2026-11-07, beta report): the academy and the public site share one browser library
  // (same origin) but each shows only what was saved on it — plus records from the shared search site (it has no library of its own)
  // and untagged ones. The search site shows everything. `list()` = visible here; `all()` = every record (export and sync read the raw
  // store, so nothing is ever dropped — the other copy's records reappear there). ----
  function visible(r) { if (!r) return false; if (SITE === 'search') return true; var s = r.site; return !s || s === SITE || s === 'search'; }
  function vis(a) { return a.filter(visible); }

  // ---- bookmarks: { id, site, url, title, ref, excerpt, note, src:'reading'|'search', query, created, updated } ----
  var bookmarks = {
    all: function () { var d = db(K.bm), a = []; for (var k in d.items) a.push(d.items[k]); return a.sort(function (x, y) { return (y.created || '').localeCompare(x.created || ''); }); },
    list: function () { return vis(bookmarks.all()); },
    get: function (id) { return db(K.bm).items[id] || null; },
    find: function (url, excerpt) {   // same place + same excerpt = same bookmark (re-☆ doesn't duplicate)
      url = absUrl(url); var d = db(K.bm);
      for (var k in d.items) { var b = d.items[k]; if (b.url === url && (b.excerpt || '') === (excerpt || '')) return b; }
      return null;
    },
    add: function (b) {
      var ex = bookmarks.find(b.url, b.excerpt); if (ex) return ex.id;
      var d = db(K.bm), id = uid('b'), url = absUrl(b.url);
      d.items[id] = Object.assign({}, b, { id: id, url: url, site: b.site || siteOf(url), created: now(), updated: now() });
      save(K.bm, d); return id;
    },
    update: function (id, patch) { var d = db(K.bm); if (!d.items[id]) return; Object.assign(d.items[id], patch, { updated: now() }); save(K.bm, d); },
    remove: function (id) {
      var d = db(K.bm); delete d.items[id]; save(K.bm, d); tomb('bookmarks', id); dropFromCols(id);
    },
  };

  // a deleted bookmark / highlight / note leaves every collection that held it
  function dropFromCols(id) {
    var c = db(K.col), touched = false;
    for (var k in c.items) { var it = c.items[k].items || []; var j = it.indexOf(id); if (j >= 0) { it.splice(j, 1); c.items[k].updated = now(); touched = true; } }
    if (touched) save(K.col, c);
  }
  // ---- collections: { id, name, desc, items:[itemId…] (ordered), created, updated } — an item may sit in several.
  // itemId (2026-12-23): a bookmark id (b…), a highlight id (h…), or 'n:' + a note key. Copies of the site from before then read
  // every item as a bookmark id and skip what they can't find, so a mixed collection never breaks them. ----
  function itemId(kind, rec) { return kind === 'n' ? 'n:' + rec.key : rec.id; }
  function resolve(id) {
    if (!id) return null;
    if (id.slice(0, 2) === 'n:') { var n = notes.get(id.slice(2)); return n ? { kind: 'n', id: id, rec: n } : null; }
    var b = bookmarks.get(id); if (b) return { kind: 'b', id: id, rec: b };
    var h = highlights.get(id); return h ? { kind: 'h', id: id, rec: h } : null;
  }
  var collections = {
    itemId: itemId,
    resolve: resolve,
    entries: function (id) { var c = collections.get(id); return c ? (c.items || []).map(resolve).filter(function (e) { return e && visible(e.rec); }) : []; },
    update: function (id, patch) { var d = db(K.col); if (!d.items[id]) return; Object.assign(d.items[id], patch, { updated: now() }); save(K.col, d); },
    restore: function (rec) {   // undo a delete: the same record back, newer than its tombstone (so a sync keeps it), tombstone cleared
      if (!rec || !rec.id) return; var d = db(K.col); d.items[rec.id] = Object.assign({}, rec, { updated: now() }); save(K.col, d);
      var t = db(K.tomb); if (t.items['collections:' + rec.id]) { delete t.items['collections:' + rec.id]; save(K.tomb, t); }
    },
    all: function () { var d = db(K.col), a = []; for (var k in d.items) a.push(d.items[k]); return a.sort(function (x, y) { return (x.name || '').localeCompare(y.name || ''); }); },
    list: function () { return vis(collections.all()); },   // a collection made on one copy shows only there; untagged (pre-2026-11-07) ones show on both
    get: function (id) { return db(K.col).items[id] || null; },
    byName: function (name) { var l = collections.list(); for (var i = 0; i < l.length; i++) if (l[i].name === name) return l[i]; return null; },
    create: function (name) { var ex = collections.byName(name); if (ex) return ex.id; var d = db(K.col), id = uid('c'); d.items[id] = { id: id, name: name, site: SITE, items: [], created: now(), updated: now() }; save(K.col, d); return id; },
    rename: function (id, name) { var d = db(K.col); if (!d.items[id]) return; d.items[id].name = name; d.items[id].updated = now(); save(K.col, d); },
    remove: function (id) { var d = db(K.col); delete d.items[id]; save(K.col, d); tomb('collections', id); },   // bookmarks themselves stay
    addItem: function (id, bid) { var d = db(K.col), c = d.items[id]; if (!c) return; c.items = c.items || []; if (c.items.indexOf(bid) < 0) { c.items.push(bid); c.updated = now(); save(K.col, d); } },
    removeItem: function (id, bid) { var d = db(K.col), c = d.items[id]; if (!c) return; var j = (c.items || []).indexOf(bid); if (j >= 0) { c.items.splice(j, 1); c.updated = now(); save(K.col, d); } },
    move: function (id, bid, to) { var d = db(K.col), c = d.items[id]; if (!c) return; var j = c.items.indexOf(bid); if (j < 0) return; c.items.splice(j, 1); c.items.splice(Math.max(0, Math.min(to, c.items.length)), 0, bid); c.updated = now(); save(K.col, d); },
    of: function (bid) { return collections.list().filter(function (c) { return (c.items || []).indexOf(bid) >= 0; }); },
    unsorted: function () { var inAny = {}; collections.list().forEach(function (c) { (c.items || []).forEach(function (b) { inAny[b] = 1; }); }); return bookmarks.list().filter(function (b) { return !inAny[b.id]; }); },
  };

  // ---- study notes, one per verse: key = site|page|ref ; { key, site, url, page, ref, title, text, updated } ----
  function noteKey(page, ref) { return SITE + '|' + page + '|' + ref; }
  var notes = {
    key: noteKey,
    get: function (key) { return db(K.notes).items[key] || null; },
    set: function (key, rec) {
      var d = db(K.notes);
      if (!rec.text || !String(rec.text).trim()) { if (d.items[key]) { delete d.items[key]; save(K.notes, d); tomb('notes', key); dropFromCols('n:' + key); } return; }
      d.items[key] = Object.assign({}, d.items[key] || {}, rec, { key: key, site: rec.site || SITE, url: absUrl(rec.url), updated: now() });
      save(K.notes, d);
    },
    remove: function (key) { var d = db(K.notes); delete d.items[key]; save(K.notes, d); tomb('notes', key); dropFromCols('n:' + key); },
    all: function () { var d = db(K.notes), a = []; for (var k in d.items) a.push(d.items[k]); return a.sort(function (x, y) { return (y.updated || '').localeCompare(x.updated || ''); }); },
    list: function () { return vis(notes.all()); },
    onPage: function (page) { return notes.list().filter(function (n) { return n.site === SITE && n.page === page; }); },
  };

  // ---- passage highlights (Harsha 2026-10-21): a marked PORTION of text + optional note + tags. No colours — one fixed style.
  // { id, site, url (page, absolute, no #), page, ref, title, quote, prefix, suffix, text, note, tags:[], placed, created, updated }
  // quote/prefix/suffix = the ORIGINAL (Devanāgarī) text with whitespace/ZWJ removed, snapped to whole text nodes (vv-reader.js);
  // placed = did the last page visit find the words (false → listed as "unplaced", never painted on a guess). ----
  var highlights = {
    all: function () { var d = db(K.hl), a = []; for (var k in d.items) a.push(d.items[k]); return a.sort(function (x, y) { return (y.created || '').localeCompare(x.created || ''); }); },
    list: function () { return vis(highlights.all()); },
    get: function (id) { return db(K.hl).items[id] || null; },
    onPage: function (page) { return highlights.list().filter(function (h) { return h.site === SITE && h.page === page; }); },
    add: function (h) {
      var d = db(K.hl), id = uid('h'), url = absUrl(h.url);
      d.items[id] = Object.assign({ tags: [], note: '' }, h, { id: id, url: url, site: h.site || siteOf(url), created: now(), updated: now() });
      save(K.hl, d); return id;
    },
    update: function (id, patch) { var d = db(K.hl); if (!d.items[id]) return; Object.assign(d.items[id], patch, { updated: now() }); save(K.hl, d); },
    setPlaced: function (id, ok) { var d = db(K.hl); if (!d.items[id] || d.items[id].placed === ok) return; d.items[id].placed = ok; save(K.hl, d); },   // status only — not an edit
    remove: function (id) { var d = db(K.hl); delete d.items[id]; save(K.hl, d); tomb('highlights', id); dropFromCols(id); },
    tags: function () { return allTags(); },   // the picker suggests every tag in use, on any kind (2026-12-30)
  };
  // ---- tags (highlights since 2026-10-21; bookmarks + notes too since 2026-12-30, Harsha): `tags:[…]` on any record. One vocabulary:
  // every tag in use on a bookmark, note or highlight → count, most used first (the tag pickers + the library's tag filter). ----
  function allTags() {
    var c = {};
    [bookmarks.list(), notes.list(), highlights.list()].forEach(function (l) { l.forEach(function (r) { (r.tags || []).forEach(function (t) { c[t] = (c[t] || 0) + 1; }); }); });
    return Object.keys(c).sort(function (a, b) { return c[b] - c[a] || a.localeCompare(b); }).map(function (t) { return { tag: t, n: c[t] }; });
  }
  function cleanTags(v) {   // "a, #b, a" or ['a','#b'] → ['a','b']
    var l = Array.isArray(v) ? v : String(v || '').split(',');
    return l.map(function (x) { return String(x).trim().replace(/^#/, ''); }).filter(Boolean).filter(function (x, i, a) { return a.indexOf(x) === i; });
  }
  // set the tags of one item, by collection item id: a bookmark id (b…), a highlight id (h…), or 'n:' + a note key
  function setTags(iid, tags) {
    tags = cleanTags(tags);
    if (iid.slice(0, 2) === 'n:') { var n = notes.get(iid.slice(2)); if (n) notes.set(n.key, Object.assign({}, n, { tags: tags })); return; }
    if (bookmarks.get(iid)) bookmarks.update(iid, { tags: tags }); else if (highlights.get(iid)) highlights.update(iid, { tags: tags });
  }
  function tagsOf(iid) { var e = resolve(iid); return (e && e.rec.tags) || []; }

  // ---- search history (newest first, max 30, deduped by query+filters) : { q, filters, label, ts } ----
  var history = {
    list: function () { var h = load(K.hist, []); return Array.isArray(h) ? h : []; },
    push: function (e) {
      if (!e || !String(e.q || '').trim()) return;
      var sig = JSON.stringify([e.q, e.filters || null]);
      var h = history.list().filter(function (x) { return JSON.stringify([x.q, x.filters || null]) !== sig; });
      h.unshift(Object.assign({}, e, { ts: now() }));
      save(K.hist, h.slice(0, HIST_MAX));
    },
    remove: function (i) { var h = history.list(); h.splice(i, 1); save(K.hist, h); },
    clear: function () { save(K.hist, []); },
  };

  // ---- prefs (small key→value bag shared across sites, e.g. fold defaults) ----
  // ---- reusable tabs (Harsha 2026-10-21 batch 2 #2): searches open ONE search tab (reused for every later search) and the
  // dictionary ONE kosha tab, so a reader ends up with site · search · kosha. This tab names itself vv-site-<id> first, so the
  // search site can send a result back HERE (it reads opener.name — same github.io origin) instead of opening a 4th tab. ----
  // iOS home-screen app (navigator.standalone is iOS-only): window.open there leaves the app for a Safari view with SAFARI's
  // storage (search history / bookmarks made there never reach the app's library) — so stay in the app's own window instead.
  var IOS_APP = !!(root.navigator && root.navigator.standalone === true);
  function openTab(url, name) {
    if (IOS_APP) { root.location.href = url; return null; }
    try { if (!/^vv-site-/.test(root.name || '')) root.name = 'vv-site-' + Math.random().toString(36).slice(2, 8); } catch (e) {}
    var w = root.open(url, name);
    if (w && name === 'vv-kosha') try { w.opener = null; } catch (e) {}   // external site: no handle back to us
    if (w) try { w.focus(); } catch (e) {}
    return w;
  }
  var SEARCH_TAB = 'vv-search', KOSHA_TAB = 'vv-kosha';

  // ---- page controls the reader can hide (⚙ Settings, Harsha 2026-10-21 batch 2): the floating ⚑/🚩 report buttons — page + gym, NOT the word-card ⚑ row (SHOWN by
  // default; vv_show_report='0' hides) and the ⇉ Share reading starter (HIDDEN by default; vv_show_share='1' shows — a presenter
  // link ?session=…&role=present always shows it, so a class in progress is never cut off). CSS classes on <html>. ----
  function applyChrome() {
    var d = root.document; if (!d || !d.documentElement) return;
    var g = function (k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } };
    var present = /[?&]role=(present|p)(&|$)/.test((root.location && root.location.search) || '');
    d.documentElement.classList.toggle('vv-no-report', g('vv_show_report') === '0');
    d.documentElement.classList.toggle('vv-no-share', g('vv_show_share') !== '1' && !present);
    if (!d.getElementById('vv-chrome-css')) { var st = d.createElement('style'); st.id = 'vv-chrome-css';
      st.textContent = 'html.vv-no-report #rpt-btn,html.vv-no-report #tutReportBtn,html.vv-no-report #reportCurrentBtn,html.vv-no-report #reportPreviousBtn{display:none!important}'
        + 'html.vv-no-share #vvstart,html.vv-no-share #vvstart-pop{display:none!important}';
      (d.head || d.documentElement).appendChild(st); }
  }
  if (root.document) applyChrome();

  var prefs = {
    get: function (k, dflt) { var p = load(K.prefs, {}); return (p && k in p) ? p[k] : dflt; },
    set: function (k, v) { var p = load(K.prefs, {}) || {}; p[k] = v; save(K.prefs, p); },
  };

  // ---- FOLD REGISTRY: every commentary layer collapsed by default (CLAUDE.md fold rule). Each gets a ⚙ Collapsed/
  // Expanded default + a per-page control. Page furniture (About / legend / contents) is deliberately NOT here.
  // A NEW collapsed-by-default text layer must be added here or assert_reading_conventions fails. ----
  var FOLDS = [
    { key: 'brha-shastraprakashika', label: 'शास्त्रप्रकाशिका', sub: 'वार्तिक-टीका · Bṛhad', selector: 'details.vk-tk:not(.vs-tk):not(.vs-fold)' },
    { key: 'brha-laghusangraha', label: 'लघुसङ्ग्रहा टीका', sub: 'वार्तिकसार-टीका · Bṛhad', selector: 'details.vs-tk' },
    { key: 'brha-vartikasara', label: 'वार्तिकसारः', sub: 'block (with its ṭīkā) · Bṛhad', selector: 'details.vs-fold' },
    { key: 'tippani', label: 'गोविन्दप्रसादिनी notes', sub: 'टिप्पणी runs · Upaniṣads (folded = a thin bar)', selector: 'details.tpn-run' },
    { key: 'narendrapuri', label: 'नरेन्द्रपुरी-टिप्पणम्', sub: 'Narendrapurī’s ṭippaṇa · Chāndogya (folded = a thin bar)', selector: 'details.npt-run' },
    { key: 'mrifn', label: 'शास्त्रि-टिप्पणी (MRI)', sub: 'S. Subrahmanya Shastri’s footnotes · Upaniṣads (folded = a thin bar)', selector: 'details.mfn-run' },
    { key: 'anubhuti-mitaprakasha', label: 'मितप्रकाशविवृतिः', sub: 'अनुभूतिप्रकाश-टीका · Upaniṣads', selector: 'details.ap-tk' },
    { key: 'bs-purnanandi', label: 'पूर्णानन्दी', sub: 'रत्नप्रभा-टीका · Brahmasūtra', selector: 'details.tk-sub[data-sub="purnanandi"]' },
    { key: 'sad-bhumika', label: 'सद्दर्शनभाष्यभूमिका', sub: 'Kapālī Śāstrī’s introduction · Saddarśanam', selector: 'details.bh-intro:not(.bh-intro-rg)' },
    { key: 'rg-pithika', label: 'श्रीरमणगीताप्रकाशपीठिका', sub: 'Kapālī Śāstrī’s introduction · Ramaṇa Gītā', selector: 'details.bh-intro-rg' },
  ];
  var folds = {
    list: function () { return FOLDS.slice(); },
    get: function (key) { return prefs.get('fold:' + key, 'collapsed'); },   // 'collapsed' | 'expanded'
    set: function (key, v) { prefs.set('fold:' + key, v === 'expanded' ? 'expanded' : 'collapsed'); },
  };

  // remember which reading site the reader last used, so the shared search page links results back to THAT site
  function rememberSite() { if (SITE !== 'search' && SITE !== 'local') { try { root.localStorage.setItem(K.site, JSON.stringify({ site: SITE, base: siteBase() })); } catch (e) {} } }
  function lastSite() { return load(K.site, null); }
  rememberSite();   // on EVERY page that loads the store (the dashboard has no vv-reader.js) — else search links a stale site

  // ---- export / import (backup + device transfer). Import MERGES: same id → newer `updated` wins; nothing deleted ----
  function exportAll() {
    return { kind: 'vvd-export', v: 1, exported: now(), bookmarks: db(K.bm), collections: db(K.col), notes: db(K.notes), highlights: db(K.hl), tombstones: db(K.tomb), searchHistory: history.list() };
  }
  function importAll(o) {
    if (!o || o.kind !== 'vvd-export') throw new Error('not a अध्ययन-सहकारी export file');
    var r = bringBack(o, true);
    (o.searchHistory || []).slice().reverse().forEach(function (e) { history.push(e); });
    return r.items + r.links;
  }
  // ---- bring records back from an OLDER copy (an export file, or an earlier version of the Drive file — vv-sync.js versions()) ----
  // (Swamiji's report 2026-12-30: highlights deleted after syncing; the collection that held them emptied too, and neither Import nor
  // the Drive copy could bring them back.) For each record in `src`:
  //   • missing here (deleted, or never seen) → added. A record deleted here, or anything when restoring (`restore`), is stamped
  //     `updated` = now and its tombstone cleared — otherwise the next sync's merge deletes it again (tombstone ≥ updated).
  //   • present here → kept as it is now; with `newerWins` (Import) the more recently edited copy wins, as before.
  //   • collections: every item the old copy held that exists now (or comes back) and is no longer in the collection is put back in its
  //     old place. Nothing present here is ever removed.
  // `dry` = only count. Returns { items, links } (records brought back · collection entries put back).
  var BRING = [['bookmarks', K.bm], ['notes', K.notes], ['highlights', K.hl], ['collections', K.col]];
  function bringBack(src, newerWins, dry, restore) {
    src = src || {};
    var T = db(K.tomb), tDirty = false, stamp = now(), out = { items: 0, links: 0 }, dbs = {};
    BRING.forEach(function (p) {
      var from = (src[p[0]] || {}).items || {}, d = db(p[1]), changed = false;
      for (var k in from) {
        var a = d.items[k], b = from[k], tk = p[0] + ':' + k;
        if (!b || typeof b !== 'object') continue;
        if (!a) {
          var rec = JSON.parse(JSON.stringify(b));
          if (T.items[tk] || restore) { rec.updated = stamp; if (T.items[tk]) { delete T.items[tk]; tDirty = true; } }
          d.items[k] = rec; changed = true; out.items++;
        } else if (newerWins && (b.updated || '') > (a.updated || '')) {
          var keep = (a.items || []).slice(); d.items[k] = JSON.parse(JSON.stringify(b)); changed = true; out.items++;
          if (p[0] === 'collections') keep.forEach(function (x) { if (d.items[k].items.indexOf(x) < 0) d.items[k].items.push(x); });   // nothing here removed
        }
      }
      dbs[p[0]] = { d: d, changed: changed };
    });
    var has = function (id) {
      if (id.slice(0, 2) === 'n:') return !!dbs.notes.d.items[id.slice(2)];
      return !!(dbs.bookmarks.d.items[id] || dbs.highlights.d.items[id]);
    };
    var srcCols = (src.collections || {}).items || {}, C = dbs.collections;
    for (var cid in srcCols) {
      var c = C.d.items[cid], old = (srcCols[cid] && srcCols[cid].items) || [];
      if (!c) continue;
      c.items = c.items || [];
      var put = false;
      old.forEach(function (id, i) {
        if (!id || c.items.indexOf(id) >= 0 || !has(id)) return;
        var at = 0;   // after the nearest earlier item of the old order that is still here
        for (var j = i - 1; j >= 0; j--) { var q = c.items.indexOf(old[j]); if (q >= 0) { at = q + 1; break; } }
        c.items.splice(at, 0, id); put = true; out.links++;
      });
      if (put) { c.updated = stamp; C.changed = true; }
    }
    if (!dry) {
      if (tDirty) save(K.tomb, T);   // tombstones first: a sync started by the saves below must not see the old ones
      BRING.forEach(function (p) { if (dbs[p[0]].changed) save(p[1], dbs[p[0]].d); });
    }
    return out;
  }
  function restoreFrom(src, dry) { return bringBack(src, false, dry, true); }
  // ---- delete confirmation (Harsha 2026-12-30): deleting a bookmark / highlight / note also takes it out of every collection that
  // holds it — so when it sits in one, SAY SO and ask. Returns true to go ahead. `ask` = ask even when it is in no collection. ----
  function confirmDelete(iid, what, ask) {
    var cs = collections.all().filter(function (c) { return (c.items || []).indexOf(iid) >= 0; });
    var cf = root.confirm ? function (m) { return root.confirm(m); } : function () { return true; };
    if (!cs.length) return ask ? cf('Delete this ' + what + '?') : true;
    var names = cs.map(function (c) { return '“' + c.name + '”'; }).join(', ');
    var empty = cs.filter(function (c) { return (c.items || []).length === 1; }).map(function (c) { return '“' + c.name + '”'; });
    return cf('This ' + what + ' is in the collection' + (cs.length > 1 ? 's ' : ' ') + names + '. Deleting it also takes it out of '
      + (cs.length > 1 ? 'those collections' : 'that collection') + '.'
      + (empty.length ? ' ' + empty.join(', ') + ' will then be empty.' : '')
      + '\n\nDelete it?');
  }

  // ---- SYNC MERGE (vv-sync.js; pure — unit-tested in Node). Two snapshots {bookmarks, collections, notes, highlights,
  // tombstones} → one: per record the newer `updated` wins; tombstones union (latest time); a record is dropped when its
  // tombstone is at/after its `updated` (a later edit on another device revives it). Unknown fields ride along untouched. ----
  var SYNC_KINDS = ['bookmarks', 'collections', 'notes', 'highlights'];
  function syncSnapshot() { return { kind: 'vvd-sync', v: 1, bookmarks: db(K.bm), collections: db(K.col), notes: db(K.notes), highlights: db(K.hl), tombstones: db(K.tomb) }; }
  function mergeData(a, b) {
    a = a || {}; b = b || {};
    var out = { kind: 'vvd-sync', v: 1 }, T = {};
    [a, b].forEach(function (x) { var t = (x.tombstones || {}).items || {}; for (var k in t) if (!T[k] || t[k] > T[k]) T[k] = t[k]; });
    out.tombstones = { v: 1, items: T };
    SYNC_KINDS.forEach(function (kind) {
      var A = (a[kind] || {}).items || {}, B = (b[kind] || {}).items || {}, R = {}, k;
      for (k in A) R[k] = A[k];
      for (k in B) if (!R[k] || (B[k].updated || '') > (R[k].updated || '')) R[k] = B[k];
      for (k in R) { var ts = T[kind + ':' + k]; if (ts && ts >= (R[k].updated || '')) delete R[k]; }
      out[kind] = { v: 1, items: R };
    });
    return out;
  }
  function applySnapshot(m) {   // write a merged snapshot back (only the stores that changed → fewer storage events)
    [['bookmarks', K.bm], ['collections', K.col], ['notes', K.notes], ['highlights', K.hl], ['tombstones', K.tomb]].forEach(function (p) {
      var nv = m[p[0]] || { v: 1, items: {} };
      if (JSON.stringify(db(p[1]).items) !== JSON.stringify(nv.items || {})) save(p[1], { v: 1, items: nv.items || {} });
    });
  }

  // ---- share links: a collection → a self-contained snapshot in the URL fragment (deflate + base64url; no server) ----
  function b64u(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var bin = atob(s), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
  function pipe(bytes, Stream, mode) { return new Response(new Blob([bytes]).stream().pipeThrough(new Stream(mode))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function snapshot(id) {
    var c = collections.get(id); if (!c) return null;
    var snap = { kind: 'vvd-collection', v: 1, name: c.name, items: collections.entries(id).map(function (e) {
      var r = e.rec;
      if (e.kind === 'h') return { kind: 'h', url: r.url, site: r.site, page: r.page, title: r.title, ref: r.ref, text: r.text, quote: r.quote, prefix: r.prefix, suffix: r.suffix, note: r.note, tags: r.tags };
      // tags ride along for every kind (2026-12-30; an older copy of the site ignores the field — the link still opens there)
      var tg = r.tags && r.tags.length ? r.tags.slice() : undefined;
      if (e.kind === 'n') return { kind: 'n', url: r.url, site: r.site, page: r.page, title: r.title, ref: r.ref, text: r.text, tags: tg };
      return { url: r.url, site: r.site, title: r.title, ref: r.ref, excerpt: r.excerpt, note: r.note, src: r.src, query: r.query, tags: tg };
    }) };
    if (c.desc) snap.desc = c.desc;
    return snap;
  }
  // Short form (code 'y', 2026-12-20): what every item repeats is written once — the site address, the site, the text name — and
  // what the item already carries is rebuilt: the verse anchor (#v-<ref>), the title (<text name> <ref>), and the ?hl= highlight,
  // which for a selected passage is the opening words of its excerpt (stored as a letter count, not ~9 characters per letter).
  // Row: [page, ref, excerpt, hl, title, src, note, query, tail, site, tags] — trailing defaults dropped. (tags = slot 10, added
  // 2026-12-30 at the END, so an older copy of the site, which reads slots 0–9 only, still opens the link — just without tags.) The encoder decodes its own
  // output and keeps an item's full address/title when the rebuilt one differs, so nothing is ever lost; whole snapshot differs →
  // the old 'z' form. Halves a typical link (RG 10 verses: 2,513 → 1,343 characters).
  function shortPack(snap) {
    var its = snap.items || [], u0 = its.length && its[0].url || '', m = /^https?:\/\/[^?#]*\//.exec(u0);
    var b = m ? m[0] : '', site = its.length ? its[0].site : undefined, names = [];
    var rows = its.map(function (it) {
      var ref = it.ref || '', exc = it.excerpt || '', url = it.url || '', row;
      var tn = ref && it.title && it.title.slice(-(ref.length + 1)) === ' ' + ref ? it.title.slice(0, -(ref.length + 1)) : null, ti;
      if (tn !== null) { ti = names.indexOf(tn); if (ti < 0) { ti = names.length; names.push(tn); } } else ti = it.title == null ? '' : String(it.title);
      var tg = it.tags && it.tags.length ? it.tags.slice() : 0;
      var full = function () { return ['!' + url, ref, exc, -1, ti, it.src === 'reading' ? 0 : (it.src || ''), it.note || '', it.query == null ? 0 : it.query, 0, it.site === site ? 0 : (it.site || ''), tg]; };
      if (b && url.indexOf(b) === 0) {
        var rel = url.slice(b.length), pm = /^([^?#]*)(.*)$/.exec(rel), page = pm[1], rest = pm[2], h = -1, hm = /^\?hl=([^&#]*)/.exec(rest);
        if (hm) { var hv = null; try { hv = decodeURIComponent(hm[1]); } catch (e) {}
          if (hv !== null && exc.indexOf(hv) === 0 && encodeURIComponent(hv) === hm[1]) { h = hv.length; rest = rest.slice(hm[0].length); } }
        var tail = rest === (ref ? '#v-' + ref : '') ? 0 : rest;
        if (/^reading-[^/.]*\.html$/.test(page)) page = '~' + page.slice(8, -5);
        row = [page, ref, exc, h, ti, it.src === 'reading' ? 0 : (it.src || ''), it.note || '', it.query == null ? 0 : it.query, tail, it.site === site ? 0 : (it.site || ''), tg];
        if (shortRow(row, b, site, names).url !== url) row = full();
      } else row = full();
      while (row.length > 4 && (row[row.length - 1] === 0 || row[row.length - 1] === '')) row.pop();
      return row;
    });
    var out = { v: 2, n: snap.name, b: b, s: site, t: names, i: rows }; if (snap.desc) out.d = snap.desc; return out;
  }
  function shortRow(r, b, site, names) {
    var page = r[0], ref = r[1] || '', exc = r[2] || '', h = r[3] == null ? -1 : r[3], ti = r[4] == null ? 0 : r[4], tail = r[8] || 0, url;
    if (page.charAt(0) === '!') url = page.slice(1);
    else {
      var hl = typeof h === 'number' && h >= 0 ? '?hl=' + encodeURIComponent(exc.slice(0, h)) : '';
      url = b + (page.charAt(0) === '~' ? 'reading-' + page.slice(1) + '.html' : page) + hl + (tail === 0 ? (ref ? '#v-' + ref : '') : tail);
    }
    return { url: url, site: r[9] ? r[9] : site, title: typeof ti === 'number' ? names[ti] + ' ' + ref : ti, ref: r[1], excerpt: r[2],
      note: r[6] || '', src: r[5] ? r[5] : 'reading', query: r[7] === 0 || r[7] == null ? undefined : r[7], tags: Array.isArray(r[10]) && r[10].length ? r[10] : undefined };
  }
  function shortUnpack(p) {
    if (!p || p.v !== 2 || !Array.isArray(p.i)) throw new Error('not a shared collection');
    var o = { kind: 'vvd-collection', v: 1, name: p.n, items: p.i.map(function (r) { return shortRow(r, p.b || '', p.s, p.t || []); }) }; if (p.d) o.desc = p.d; return o;
  }
  function sameSnap(a, c) {   // the fields a shared item carries; '' and missing count as the same
    var f = ['url', 'site', 'title', 'ref', 'excerpt', 'note', 'src', 'query', 'tags'], n = function (x) { return x == null ? '' : Array.isArray(x) ? (x.length ? JSON.stringify(x) : '') : x; };
    if (a.name !== c.name || (a.desc || '') !== (c.desc || '') || a.items.length !== c.items.length) return false;
    for (var j = 0; j < c.items.length; j++) if (c.items[j].kind) return false;   // highlights / notes ride only in the full form
    for (var i = 0; i < a.items.length; i++) for (var k = 0; k < f.length; k++) if (n(a.items[i][f[k]]) !== n(c.items[i][f[k]])) return false;
    return true;
  }
  function encodeShare(id) {
    var snap = snapshot(id); if (!snap) return Promise.reject(new Error('no such collection'));
    var bytes = new TextEncoder().encode(JSON.stringify(snap));
    if (typeof CompressionStream === 'undefined') return Promise.resolve('j' + b64u(bytes));
    var old = pipe(bytes, CompressionStream, 'deflate-raw').then(function (z) { return 'z' + b64u(z); });
    var packed = null; try { packed = shortPack(snap); if (!sameSnap(shortUnpack(JSON.parse(JSON.stringify(packed))), snap)) packed = null; } catch (e) { packed = null; }
    if (!packed) return old;
    var sh = pipe(new TextEncoder().encode(JSON.stringify(packed)), CompressionStream, 'deflate-raw').then(function (z) { return 'y' + b64u(z); });
    return Promise.all([old, sh]).then(function (c) { return c[1].length < c[0].length ? c[1] : c[0]; });
  }
  // A cut-off link fails to decompress (the compressed stream has an end marker) or to parse; an unknown first letter is a link
  // made by a NEWER site version — the two get different messages (library.html), never a wrong or partial collection.
  function decodeShare(code) {
    var kind = code.charAt(0);
    if (kind !== 'z' && kind !== 'y' && kind !== 'j') { var e0 = new Error('unknown share-link format'); e0.vvKind = 'format'; return Promise.reject(e0); }
    var p;
    try { var bytes = unb64u(code.slice(1)); p = kind === 'j' ? Promise.resolve(bytes) : pipe(bytes, DecompressionStream, 'deflate-raw'); }
    catch (e) { p = Promise.reject(e); }
    return p.then(function (b) {
      var o = JSON.parse(new TextDecoder().decode(b));
      if (kind === 'y') o = shortUnpack(o);
      if (!o || o.kind !== 'vvd-collection') throw new Error('not a shared collection');
      return o;
    }).catch(function (e) { var w = new Error(e && e.message || 'damaged'); w.vvKind = 'damaged'; throw w; });
  }
  // save a shared snapshot: mode 'new' (always a fresh collection; name gets a suffix if taken) | 'merge' (into same-named)
  function importShared(snap, mode) {
    var name = snap.name || 'shared';
    var id;
    if (mode === 'merge' && collections.byName(name)) id = collections.byName(name).id;
    else { var nm = name, i = 2; while (collections.byName(nm)) nm = name + ' (' + (i++) + ')'; id = collections.create(nm); }
    if (snap.desc && !(collections.get(id) || {}).desc) collections.update(id, { desc: snap.desc });
    (snap.items || []).forEach(function (it) {
      if (it.kind === 'h') {   // same page + same words = the reader's own highlight (never duplicated, their note kept)
        var hs = highlights.all(), ex = null, url = absUrl(it.url);
        for (var i = 0; i < hs.length; i++) if (hs[i].url === url && (hs[i].quote || hs[i].text) === (it.quote || it.text)) { ex = hs[i]; break; }
        var c = { url: it.url, site: it.site, page: it.page, title: it.title, ref: it.ref, text: it.text, quote: it.quote, prefix: it.prefix, suffix: it.suffix, note: it.note || '', tags: it.tags || [] };
        if (ex && !(ex.tags || []).length && c.tags.length) highlights.update(ex.id, { tags: cleanTags(c.tags) });   // the reader's own highlight keeps its tags, unless it had none
        collections.addItem(id, ex ? ex.id : highlights.add(c)); return;
      }
      if (it.kind === 'n') {   // a shared note never overwrites one the reader already has for that verse
        var key = (it.site || SITE) + '|' + it.page + '|' + it.ref;
        if (!notes.get(key)) notes.set(key, { url: it.url, site: it.site, page: it.page, ref: it.ref, title: it.title, text: it.text, tags: cleanTags(it.tags || []) });
        if (notes.get(key)) collections.addItem(id, 'n:' + key); return;
      }
      var had = bookmarks.find(it.url, it.excerpt), bid = bookmarks.add(Object.assign({}, it, { tags: cleanTags(it.tags || []) }));   // the reader's own bookmark keeps its own tags
      if (it.note && !bookmarks.get(bid).note) bookmarks.update(bid, { note: it.note });
      if (had && !(had.tags || []).length && (it.tags || []).length) bookmarks.update(bid, { tags: cleanTags(it.tags) });   // …unless it had none
      collections.addItem(id, bid);
    });
    return id;
  }

  root.VVStore = {
    NS: NS, SITE: SITE, SITE_NAMES: SITE_NAMES, visible: visible, siteOf: siteOf, siteBase: siteBase, rememberSite: rememberSite, lastSite: lastSite,
    restoreFrom: restoreFrom, confirmDelete: confirmDelete, tags: allTags, setTags: setTags, tagsOf: tagsOf, cleanTags: cleanTags,
    bookmarks: bookmarks, collections: collections, notes: notes, highlights: highlights, history: history, prefs: prefs, folds: folds, openTab: openTab, applyChrome: applyChrome, SEARCH_TAB: SEARCH_TAB, KOSHA_TAB: KOSHA_TAB,
    syncSnapshot: syncSnapshot, mergeData: mergeData, applySnapshot: applySnapshot,
    exportAll: exportAll, importAll: importAll, encodeShare: encodeShare, decodeShare: decodeShare, shortPack: shortPack, shortUnpack: shortUnpack, importShared: importShared, snapshot: snapshot,
    onChange: onChange,
  };
  // OPTIONAL Google-Drive sync (vv-sync.js, the reader's OWN Drive; revived 2026-11-06): loaded on every page of a browser where
  // the reader switched it on (⚙ Settings → Sync), or where a Google sign-in is coming back (vvsync:code). Not on the shared
  // search site (it has no vv-sync.js), never in Node.
  if (root.document && SITE !== 'search') { try { var ls = root.localStorage; if (ls.getItem('vvsync:on') === '1' || ls.getItem('vvsync:code')) { var sc = root.document.createElement('script'); sc.src = 'vv-sync.js'; sc.async = true; (root.document.head || root.document.documentElement).appendChild(sc); } } catch (e) {} }
  // ask the browser to keep this origin's storage (the library) under storage pressure instead of evicting it — Safari 17+ /
  // Chrome; a no-op where unsupported or already granted. Matters most for an iOS home-screen app, whose storage is its own.
  try { var ns = root.navigator && root.navigator.storage; if (ns && ns.persist && ns.persisted) ns.persisted().then(function (p) { if (!p) ns.persist(); }).catch(function () {}); } catch (e) {}
  // ---- Safari's 7-day rule (2026-11-07): Safari (and every iPhone/iPad browser — all WebKit) deletes a site's stored data after 7 days
  // of browsing without a visit. A reader there who has saved something and has NOT turned on Drive sync gets one small card
  // suggesting sync (it keeps their data safe, even on a single device) or an export. "Not now" hides it for 30 days. Not shown in
  // a home-screen app (exempt — its storage is its own), on the shared search site (no sync there), or in a live class session. ----
  function itpNudge() {
    var d = root.document, nav = root.navigator; if (!d || !d.body || !nav || SITE === 'search' || storageFailed) return;
    var ua = nav.userAgent || '';
    var ios = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1);
    var macSafari = /Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS/.test(ua);
    if (!ios && !macSafari) return;
    if (nav.standalone === true || (root.matchMedia && root.matchMedia('(display-mode: standalone)').matches)) return;
    if (/[?&]session=/.test((root.location && root.location.search) || '')) return;
    try { if (root.localStorage.getItem('vvsync:on') === '1') return; } catch (e) { return; }
    var until = prefs.get('nudge:itp-until', ''); if (until && until > now()) return;
    var n = bookmarks.list().length + notes.list().length + highlights.list().length; if (!n) return;
    var who = ios && /CriOS|FxiOS|EdgiOS/.test(ua) ? 'On iPhone and iPad, this browser' : 'Safari';
    var lib = libraryHref();
    var box = notice('', '<b>Keep your ' + n + ' saved item' + (n > 1 ? 's' : '') + ' safe.</b> ' + who + ' may delete what you’ve saved here (bookmarks, highlights, notes) '
      + 'if 7 days of browsing go by without a visit to this site. Syncing with your own Google Drive keeps a safe copy, even if you only ever use this device'
      + (lib ? '; or <a href="' + lib + '#backup">export a backup</a>.' : '.')
      + '<div class="acts"><button type="button" data-a="sync">☁ Turn on sync</button><button type="button" class="lt" data-a="later">Not now</button></div>');
    if (!box) return;
    var snooze = function () { prefs.set('nudge:itp-until', new Date(Date.now() + 30 * 864e5).toISOString()); box.remove(); };
    box.querySelector('.x').addEventListener('click', snooze);
    box.querySelector('[data-a=later]').addEventListener('click', snooze);
    box.querySelector('[data-a=sync]').addEventListener('click', function () {
      box.remove();
      var go = function () { if (!root.VVSettings) return; root.VVSettings.open(); var s = d.getElementById('vvset-sync'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'center' }); };
      if (root.VVSettings) go(); else { var sc = d.createElement('script'); sc.src = 'vv-settings.js'; sc.onload = go; d.head.appendChild(sc); }
    });
  }
  if (root.document && root.setTimeout) {
    var later = function () { root.setTimeout(function () { try { itpNudge(); } catch (e) {} }, 4000); };
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', later); else later();
  }
  root.VVStore.storageStatus = function () { return storageFailed || 'ok'; };
  root.VVStore._itpNudge = itpNudge;   // for testing
  if (typeof module !== 'undefined' && module.exports) module.exports = root.VVStore;
})(typeof window !== 'undefined' ? window : globalThis);
