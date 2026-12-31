// vv-reader.js — personal reading tools on every reading page (Harsha 2026-10-11, feedback #6 #7 #9):
//   ☆  bookmark the verse you are at (pinned bar) · ☆ bookmark a selected passage (floating button on selection)
//   📝 study-notes drawer, one note per verse, auto-saved; verses with a note get a 📝 marker
//   ⇕  fold-out controls for collapsed-by-default commentary layers (defaults come from the dashboard ⚙)
//   legend / contents panels remember whether the reader left them open
// Data lives in VVStore (vv-store.js, loaded just before this file); the library page (library.html) lists it all.
// Purely additive: it never edits the text, never re-orders anything, and does nothing if VVStore is missing.
(function () {
  'use strict';
  var S = window.VVStore;
  if (!S || window.__vvReader) return;
  window.__vvReader = true;

  // a separately loaded commentary (lane-<page>-<side>.json) that could not be fetched — offline, it was left out when the text
  // was saved (☰ → Saved for offline lets the reader add it). Listening from the start: the page may ask for its lane while parsing.
  var laneNote = null;
  document.addEventListener('vv:lanefail', function (e) {
    var btn = document.querySelector('#sideseg button[data-side="' + e.detail + '"]');
    var name = btn ? btn.textContent.trim() : 'This commentary';
    if (laneNote) laneNote.remove();
    laneNote = document.createElement('div');
    laneNote.setAttribute('role', 'status');
    laneNote.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2050;max-width:min(520px,92vw);background:#292524;color:#fafaf9;'
      + 'border-radius:10px;padding:10px 14px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.3)';
    laneNote.innerHTML = '<span style="font-family:\'Noto Serif Devanagari\',serif">' + name.replace(/[&<>]/g, '') + '</span> '
      + (navigator.onLine ? 'could not be loaded — check your connection and choose it again.'
        : 'was not saved for offline reading. Connect to the internet to read it, or add it with ☰ → Saved for offline.');
    document.body.appendChild(laneNote);
    var n = laneNote; setTimeout(function () { if (n.isConnected) n.remove(); }, 8000);
    n.addEventListener('click', function () { n.remove(); });
  });

  // ---- commentary markers (⚙ Settings · "Commentary markers"): HIDDEN by default since 2026-10-21 (Harsha, feedback #5) —
  // '1' = shown; a reader's explicit earlier choice ('0'/'1') is kept. Applied at once — before the page settles — as an <html>
  // class; the legend keeps its swatches (with a "⚙ to show" note while off). vv-settings.js re-runs it live (__vvApplyPills).
  function applyPills() {
    var P = { vv_pill_praman: ['praman', '.prb'], vv_pill_abhyu: ['abhyu', '.dm-conc::after'], vv_pill_maha: ['maha', '.maha-mark'] }, css = '';
    var old = document.getElementById('vvr-pills'); if (old) old.remove();
    for (var k in P) {
      var on = false; try { on = localStorage.getItem(k) === '1'; } catch (e) {}
      document.documentElement.classList.toggle('vv-nopill-' + P[k][0], !on);
      if (on) continue;
      var sel = P[k][1].split('::'), base = sel[0] + ':not(.legend *)' + (sel[1] ? '::' + sel[1] : '');
      css += 'html.vv-nopill-' + P[k][0] + ' ' + base + '{' + (sel[1] ? 'content:none!important' : 'display:none!important') + '}';
    }
    if (css) { var st = document.createElement('style'); st.id = 'vvr-pills'; st.textContent = css; (document.head || document.documentElement).appendChild(st); }
    if (window.__vvLegendNotes) window.__vvLegendNotes();
  }
  applyPills();
  window.__vvApplyPills = applyPills;

  // ---- commentary links (⚙ Settings · "Commentary links", Harsha 2026-10-29): the dashed underline on words a commentary's
  // pratīka links to (CSS TKMCSS in build_unified_reading_view.js). ON by default; '0' = off → <html class="vv-notkm">. Applied at
  // once, like the markers above; vv-settings.js re-runs it live (__vvApplyTkm).
  function applyTkm() { var off = false; try { off = localStorage.getItem('vv_tkmark') === '0'; } catch (e) {}
    document.documentElement.classList.toggle('vv-notkm', off); }
  applyTkm();
  window.__vvApplyTkm = applyTkm;

  // ---- argument-role colours, BETA (⚙ Settings · "Argument roles", Swamiji via Harsha 2026-11-22): pūrvapakṣa / siddhānta /
  // ekadeśī colouring is machine-marked and NOT checked by hand — it can be wrong (BS bhāṣya, Bṛ 3.9.28.8), and a reader may rely on
  // it. ON by default (the beta tag was REMOVED 2026-11-23, Harsha, after the bhāṣya speaker review); '0' = off → <html class="vv-noroles">: the words take the plain
  // text colour, the role pills and role section borders go. The legend keeps its swatches.
  // Brahmasūtra pages: roles were DISABLED 2026-11-23 (role RCA) and RE-ENABLED the same day once all 665 BS bhāṣya zones were
  // speaker-reviewed adhikaraṇa by adhikaraṇa against the commentators (analysis-data/bhasya-speaker-spans.json, gate assert_speaker_spans.js).
  // ROLES_BS stays as the hook: set it back to the reading-bs test to switch BS off again without touching markup.
  var ROLES_BS = false;
  function rolesKey() { return 'vv_roles'; }
  function rolesOn() { if (ROLES_BS) return false; var v = null; try { v = localStorage.getItem('vv_roles'); } catch (e) {} return v !== '0'; }
  window.__vvRoles = { key: rolesKey, on: rolesOn, bs: ROLES_BS };
  function applyRoles() { var off = !rolesOn();
    document.documentElement.classList.toggle('vv-noroles', off);
    if (!document.getElementById('vvr-roles')) { var st = document.createElement('style'); st.id = 'vvr-roles';
      var R = ['.purvapaksha', '.siddhanta', '.ekadeshi', '.gw.r-purvapaksha', '.gw.r-siddhanta', '.gw.r-ekadeshi', '.gw.a-purvapaksha', '.gw.a-siddhanta', '.gw.a-ekadeshi'];
      st.textContent = R.map(function (s) { return 'html.vv-noroles ' + s + ':not(.legend *)'; }).join(',') + '{color:inherit!important}'
        + 'html.vv-noroles .rolepill:not(.legend *){display:none!important}'
        + 'html.vv-noroles .secband.r-purvapaksha,html.vv-noroles .secband.r-siddhanta{border-left-color:var(--line,#ddd)!important}'
        + '.vvr-beta{display:inline-block;font:700 9.5px/1.5 -apple-system,system-ui,sans-serif;letter-spacing:.03em;text-transform:uppercase;padding:0 5px;margin-inline-start:4px;border:1px solid currentColor;border-radius:8px;color:var(--muted,#7a6a55);vertical-align:1px;cursor:help}';
      (document.head || document.documentElement).appendChild(st); }
    if (window.__vvLegendNotes) window.__vvLegendNotes();
  }
  applyRoles();
  window.__vvApplyRoles = applyRoles;

  // ---- reading text size (⚙ Settings · "Text size", Harsha 2026-10-21 #3) — scales ALL page text, not the layout: every px
  // font-size in the page's styles (and inline style attributes) becomes calc(Npx * var(--vvfs)), and rem/em follow the root.
  // NOT CSS zoom: zoom also scales the coordinates the word cards / laser / bookmark button are placed with (measured
  // 2026-10-21: a card landed ~95px off at zoom 1.2); font scaling keeps every position measurement live and correct.
  var fsReady = false, fsBase = 0;
  function scaleDecl(st) { if (st && st.fontSize && /^[\d.]+px$/.test(st.fontSize)) st.fontSize = 'calc(' + st.fontSize + ' * var(--vvfs, 1))'; }
  function scaleRules(list) { [].forEach.call(list || [], function (r) { if (r.style) scaleDecl(r.style); if (r.cssRules) scaleRules(r.cssRules); }); }
  function textScale(s) {
    s = +s || 1; var root = document.documentElement;
    if (s !== 1 && !fsReady) {
      fsReady = true; fsBase = parseFloat(getComputedStyle(root).fontSize) || 16;
      [].forEach.call(document.styleSheets, function (sh) { try { scaleRules(sh.cssRules); } catch (e) {} });   // cross-origin sheets: skipped
      [].forEach.call(document.querySelectorAll('[style*="font-size"]'), function (e) { scaleDecl(e.style); });
      new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) {   // styles added later (cards, panels)
        if (n.tagName === 'STYLE' && n.sheet) { try { scaleRules(n.sheet.cssRules); } catch (e) {} } }); }); }).observe(document.head, { childList: true });
    }
    root.style.setProperty('--vvfs', s);
    if (fsReady) root.style.fontSize = s === 1 ? '' : (fsBase * s) + 'px';
  }
  window.__vvTextScale = textScale;
  function savedScale() { var v = 1; try { v = parseFloat(localStorage.getItem('vv_text_size')) || 1; } catch (e) {} return v; }

  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in (attrs || {})) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }

  var PAGE = (location.pathname.split('/').pop() || 'index.html');
  function textName() {
    var h = document.querySelector('h1');
    if (h) { h = h.cloneNode(true); [].forEach.call(h.querySelectorAll('button,script,style'), function (x) { x.remove(); }); }   // the ▶ recitation button
    var t = (h && h.textContent.trim()) || document.title;
    return t.split(/\s[—–|·]\s/)[0].replace(/\s+/g, ' ').trim().slice(0, 60);   // "केनोपनिषद् · खण्डः 1 — …" → "केनोपनिषद्"
  }

  // ---- where am I? the last visible verse anchor (#v-<ref>) whose top is above the bottom of the sticky bar ----
  function anchors() {
    return [].slice.call(document.querySelectorAll('[id^="v-"]')).filter(function (a) { return a.offsetParent !== null; });
  }
  function barBottom() { var b = document.getElementById('reading-nav'); if (!b) return 0; var r = b.getBoundingClientRect(); return Math.max(0, r.bottom); }

  // ---- reading mode (Harsha 2026-10-30; every screen size + one corner spot 2026-11-03): the faint round corner button (above the
  // page-report pill) hides the sticky bar (and the in-text search row) so the text fills the screen; the same spot, icon flipped, or Esc brings it back. Never remembered: a page opens with the header,
  // since the reader first picks the chapter and verse. The line under the bar stays where it was on screen.
  var ICON_OUT = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/></svg>';
  var ICON_IN = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 2v4H2M14 6h-4V2M10 14v-4h4M2 10h4v4"/></svg>';
  function readMode(on) {
    var root = document.documentElement;
    if (on === root.classList.contains('vv-readmode')) return;
    var probe = document.elementFromPoint(window.innerWidth / 2, barBottom() + 6);
    if (probe && probe.closest('#reading-nav,#vvs,.vvr-pop,.vvr-drawer,.vvr-read,.vvr-unread')) probe = null;
    var t0 = probe ? probe.getBoundingClientRect().top : 0;
    if (on) closePop();
    root.classList.toggle('vv-readmode', on);
    if (probe) window.scrollBy(0, probe.getBoundingClientRect().top - t0);
  }
  function currentRef() {
    var y = barBottom() + 12, list = anchors(), pick = null;
    for (var i = 0; i < list.length; i++) { if (list[i].getBoundingClientRect().top <= y) pick = list[i]; else break; }
    pick = pick || list[0];
    return pick ? pick.id.slice(2) : '';
  }
  function anchorOf(ref) { var a = document.getElementById('v-' + ref); return a; }
  function refOfNode(node) {   // the verse a DOM node belongs to: nearest #v- ancestor, else the last #v- before it
    var n = node && node.nodeType === 3 ? node.parentNode : node;
    var a = n && n.closest ? n.closest('[id^="v-"]') : null;
    if (a) return a.id.slice(2);
    var list = anchors(), pick = null;
    for (var i = 0; i < list.length; i++) { if (list[i].compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) pick = list[i]; else break; }
    return pick ? pick.id.slice(2) : currentRef();
  }
  function verseExcerpt(ref) {   // first ~200 chars of the verse's own text (the ref label itself stripped)
    var a = anchorOf(ref); if (!a) return '';
    var m = a.querySelector('.vjoin, .moola, .vpada, .sent, .mula');   // the verse/sentence text itself, in page order of preference
    if (m) return (m.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    var c = a.cloneNode(true);
    [].forEach.call(c.querySelectorAll('.rf, .refbadge, .zlabel, .mantra-hd, .vvr-nb, script, style, details, .trans-layer, .bhashya-layer, button'), function (x) { x.remove(); });
    return (c.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  }
  function verseUrl(ref) { return PAGE + (ref ? '#v-' + ref : ''); }

  // ---- styles (page tokens with fallbacks: academy pages use --card/--line, VS uses --bg/--rule) ----
  var CSS = ''
    + '.vv-credit{max-width:860px;margin:28px auto 18px;padding:10px 16px 0;border-top:1px solid var(--line,#e5ded0);font:12px/1.5 system-ui,-apple-system,sans-serif;color:var(--muted,#7a6a55);text-align:center}.vv-credit a{color:inherit;text-decoration:underline}'
    + '.vvr-tools{display:inline-flex;gap:4px;align-items:center;margin-left:auto}'
    + '#reading-nav .rn-picker+.vvr-tools{margin-left:6px}'
    + ':root.vv-readmode #reading-nav,:root.vv-readmode #vvs{display:none!important}'
    + '.vvr-read,.vvr-unread{display:none;position:fixed;right:14px;bottom:calc(60px + env(safe-area-inset-bottom,0px));z-index:950;width:38px;height:38px;padding:0;border-radius:50%;align-items:center;justify-content:center;border:1px solid var(--line,var(--rule,#ddd));background:var(--card,var(--bg,#fff));color:var(--ink,#222);opacity:.6;box-shadow:0 1px 6px rgba(0,0,0,.15);cursor:pointer}'
    + '.vvr-read{display:flex}:root.vv-readmode .vvr-read{display:none}:root.vv-readmode .vvr-unread{display:flex}.vvr-read svg,.vvr-unread svg{width:16px;height:16px}'
    + '.vvr-read:hover,.vvr-unread:hover{opacity:1}'
    + '.vvr-btn{font:inherit;font-size:15px;line-height:1;border:1px solid var(--line,var(--rule,#ddd));background:var(--card,var(--bg,#fff));color:var(--ink,#222);border-radius:8px;padding:4px 7px;cursor:pointer}'
    + '.vvr-btn:hover{border-color:var(--brand,#d97706)}.vvr-btn.on{color:var(--brand,#d97706)}'
    + '.vvr-float{position:fixed;right:14px;bottom:14px;z-index:900;display:flex;gap:6px;background:var(--card,var(--bg,#fff));border:1px solid var(--line,var(--rule,#ddd));border-radius:12px;padding:6px;box-shadow:0 2px 10px rgba(0,0,0,.12)}'
    + '.vvr-pop{position:absolute;z-index:1001;min-width:230px;max-width:min(340px,92vw);background:var(--card,var(--bg,#fff));color:var(--ink,#222);border:1px solid var(--line,var(--rule,#ddd));border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:10px 12px;font:14px/1.45 system-ui,sans-serif}'
    + '.vvr-pop h4{margin:0 0 6px;font-size:13px;color:var(--muted,#6b6455);font-weight:600}'
    + '.vvr-pop label{display:flex;gap:6px;align-items:center;margin:3px 0;cursor:pointer}'
    + '.vvr-pop .row{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;align-items:center}'
    + '.vvr-pop input[type=text]{flex:1;min-width:120px;font:inherit;padding:4px 6px;border:1px solid var(--line,var(--rule,#ccc));border-radius:6px;background:transparent;color:inherit}'
    + '.vvr-pop a,.vvr-drawer a{color:var(--brand,#b45309)}'
    + '.vvr-pop .fold{display:grid;grid-template-columns:1fr auto auto;gap:4px 6px;align-items:center;margin:4px 0}'
    + '.vvr-pop .fold small{display:block;color:var(--muted,#6b6455);font-size:11.5px}'
    + '.vvr-mini{font:12.5px system-ui,sans-serif;border:1px solid var(--line,var(--rule,#ccc));background:transparent;color:inherit;border-radius:6px;padding:3px 7px;cursor:pointer}'
    + '.vvr-mini:hover{border-color:var(--brand,#d97706)}'
    + '.vvr-sel{position:absolute;z-index:1000;font:13px system-ui,sans-serif;background:var(--brand,#d97706);color:#fff;border:0;border-radius:8px;padding:4px 9px;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25)}'
    + '.vvr-drawer{position:fixed;top:0;right:0;height:100%;width:min(420px,94vw);z-index:1002;background:var(--card,var(--bg,#fff));color:var(--ink,#222);border-left:1px solid var(--line,var(--rule,#ddd));box-shadow:-6px 0 24px rgba(0,0,0,.15);display:flex;flex-direction:column;font:14px/1.5 system-ui,sans-serif;transform:translateX(105%);transition:transform .18s ease}'
    + '.vvr-drawer.open{transform:none}'
    + '.vvr-drawer header{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--line,var(--rule,#ddd))}'
    + '.vvr-drawer header h3{margin:0;font-size:16px;flex:1;color:var(--brand,#b45309)}'
    + '.vvr-drawer .ref{padding:8px 14px 0;display:flex;gap:8px;align-items:center;flex-wrap:wrap}'
    + '.vvr-drawer .ref b{font-family:"Noto Serif Devanagari",serif;font-size:15px}'
    + '.vvr-drawer textarea{margin:8px 14px;flex:1;min-height:180px;resize:none;font:15px/1.55 "Noto Serif Devanagari",system-ui,serif;padding:10px;border:1px solid var(--line,var(--rule,#ccc));border-radius:8px;background:var(--bg,#fffdf8);color:inherit}'
    + '.vvr-drawer .vvr-ntags{padding:0 14px}.vvr-drawer .vvr-ntags input{width:100%;box-sizing:border-box;font:13px system-ui,sans-serif;padding:4px 6px;border:1px solid var(--line,var(--rule,#ccc));border-radius:6px;background:transparent;color:inherit}'
    + '.vvr-drawer .saved{padding:0 14px;color:var(--muted,#6b6455);font-size:12px;min-height:16px}'
    + '.vvr-drawer .others{padding:6px 14px;max-height:30vh;overflow:auto;border-top:1px solid var(--line,var(--rule,#ddd))}'
    + '.vvr-drawer .others h4{margin:4px 0;font-size:13px;color:var(--muted,#6b6455)}'
    + '.vvr-drawer .others a{display:block;text-decoration:none;padding:3px 0;color:inherit}'
    + '.vvr-drawer .others a b{color:var(--brand,#b45309);margin-right:6px}'
    + '.vvr-drawer footer{padding:10px 14px;border-top:1px solid var(--line,var(--rule,#ddd));font-size:12px;color:var(--muted,#6b6455)}'
    + '.vvr-nb{float:right;font-size:13px;line-height:1;border:0;background:transparent;cursor:pointer;padding:2px 4px;opacity:.85}'
    + '[data-vv-brand]{display:inline-flex;align-items:center;gap:5px}.vv-logo{height:1.3em;width:auto;flex:none}'
    + '[data-vv-brand]:hover .rn-bf,[data-vv-brand]:hover .rn-bs,a[data-vv-brand]:hover{text-decoration:underline;text-underline-offset:3px}'
    // passage highlights: ONE fixed style — a lime wash + ✎ mark. Lime (≈80–100°) is a FREE palette region (CLAUDE.md 9c audit
    // 2026-10-21): clear of the search-landing yellow (48°), role/brand ambers (17–45°), सिद्धान्तः green (142°), every blue/violet/pink.
    + ':root{--hl-wash:#ecfccb;--hl-mark:#4d7c0f}html[data-theme=dark]{--hl-wash:rgba(163,230,53,.2);--hl-mark:#a3e635}'
    + '@media(prefers-color-scheme:dark){html:not([data-theme=light]){--hl-wash:rgba(163,230,53,.2);--hl-mark:#a3e635}}'
    + 'mark.vvh{background:var(--hl-wash);color:inherit;border-radius:2px;padding:0;box-shadow:inset 0 -1px 0 var(--hl-mark)}'
    + '.vvh-pin{cursor:pointer}.vvh-pin::before{content:"✎";font:700 10px/1 system-ui,sans-serif;color:#fff;background:var(--hl-mark);border-radius:3px;padding:1px 3px;margin-right:2px;vertical-align:super}'
    + 'html[data-theme=dark] .vvh-pin::before{color:#1a2e05}'
    + '.vvr-sel{display:flex;gap:6px}.vvr-sel button{font:13px system-ui,sans-serif;background:var(--brand,#d97706);color:#fff;border:0;border-radius:8px;padding:4px 9px;cursor:pointer}'
    + '.vvr-sel button.hl{background:var(--hl-mark)}html[data-theme=dark] .vvr-sel button.hl{color:#1a2e05}'
    + '.vvr-pop .vvh-q{font-family:"Noto Serif Devanagari",serif;font-size:14px;background:var(--hl-wash);border-radius:6px;padding:4px 7px;margin:0 0 6px;max-height:5.5em;overflow:auto}'
    + '.vvr-pop textarea{width:100%;box-sizing:border-box;min-height:60px;font:14px/1.45 system-ui,sans-serif;border:1px solid var(--line,var(--rule,#ccc));border-radius:6px;padding:5px;background:transparent;color:inherit}'
    + '.vvh-chips{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}.vvh-chip{font:12px system-ui,sans-serif;border:1px solid var(--hl-mark);border-radius:10px;padding:1px 7px;background:transparent;color:inherit;cursor:pointer}'
    + '.vvh-chip.on{background:var(--hl-wash)}.vvh-chip.sug{opacity:.75;border-style:dashed}'
    + '.vvr-hint{font:13px/1.45 system-ui,sans-serif;color:var(--muted,#6b6455);margin:-4px 0 12px;display:flex;flex-wrap:wrap;gap:4px;align-items:center}'
    + '.vvr-hint a{color:var(--brand,#b45309)}.vvr-hint-x{border:0;background:transparent;color:inherit;cursor:pointer;font-size:12px;padding:0 4px;margin-left:2px}'
    + '.vvr-lnote{margin-left:6px;font:11px system-ui,sans-serif;color:var(--brand,#b45309);text-decoration:none;border:1px solid var(--line,#ddd);border-radius:6px;padding:0 5px}'
    // ✎ mark mode + verse-number menu (html.vvm-on)
    + 'html.vvm-on [id^="v-"] .refbadge,html.vvm-on [id^="v-"] .rf,html.vvm-on [id^="v-"] .avn{cursor:pointer;text-decoration:underline dotted;text-underline-offset:3px;text-decoration-thickness:1px}'
    + '.vvm-list{display:flex;flex-direction:column;gap:4px;min-width:230px}.vvm-list button{font:14px/1.3 system-ui,sans-serif;text-align:left;background:transparent;color:inherit;border:1px solid var(--line,var(--rule,#ddd));border-radius:8px;padding:8px 10px;cursor:pointer}'
    + '.vvm-list button:hover{background:var(--hl-wash)}'
    + 'html.vv-marking body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}html.vv-marking #tip,html.vv-marking .gtip,html.vv-marking .vvr-sel{display:none!important}'
    + '::highlight(vv-mark){background:rgba(217,119,6,.32);color:inherit}'
    + '.vvm-bar{position:fixed;left:8px;right:64px;bottom:12px;z-index:2147483000;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px;border-radius:12px;background:var(--card,var(--bg,#fff));color:var(--ink,inherit);border:1px solid var(--line,var(--rule,#ccc));box-shadow:0 6px 24px rgba(0,0,0,.25);font:14px/1.3 system-ui,sans-serif;max-width:640px}'
    + '.vvm-bar .vvm-t{flex:1 1 auto;min-width:150px}.vvm-bar button{font:14px system-ui,sans-serif;background:var(--brand,#d97706);color:#fff;border:0;border-radius:8px;padding:7px 10px;cursor:pointer;min-height:36px}'
    + '.vvm-bar button.hl{background:var(--hl-mark)}html[data-theme=dark] .vvm-bar button.hl{color:#1a2e05}.vvm-bar button.x{background:transparent;color:inherit;border:1px solid var(--line,#ccc);margin-left:auto}'
    + '.vvm-toast{position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:2147483001;background:#1f2937;color:#fff;font:13px system-ui,sans-serif;padding:7px 12px;border-radius:8px;opacity:0;pointer-events:none;transition:opacity .2s}.vvm-toast.on{opacity:.95}'
    + '@media print{.vvm-bar,.vvm-toast,.vvr-float,.vvr-read,.vvr-unread,.vvr-drawer,.vvr-nb,.vvr-sel,.vvr-pop,.vvr-hint,.vvr-lnote{display:none!important}}';

  var popEl = null;
  function closePop() { if (popEl) { popEl.remove(); popEl = null; } }
  function openPop(anchor, html, onMount) {
    closePop();
    popEl = el('div', { class: 'vvr-pop', role: 'dialog' }, html);
    document.body.appendChild(popEl);
    var r = anchor.getBoundingClientRect(), w = popEl.offsetWidth;
    popEl.style.top = (window.scrollY + r.bottom + 6) + 'px';
    popEl.style.left = Math.max(8, Math.min(window.scrollX + r.right - w, window.scrollX + document.documentElement.clientWidth - w - 8)) + 'px';
    if (onMount) onMount(popEl);
    return popEl;
  }
  document.addEventListener('mousedown', function (e) { if (popEl && !popEl.contains(e.target) && !(e.target.closest && e.target.closest('.vvr-btn,.vvr-sel'))) closePop(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closePop(); closeDrawer(); readMode(false); } });

  // ---- bookmark + "add to collection…" popover (shared by the bar ☆ and the selection ☆) ----
  function collectPopover(bid, anchor, isNew) {
    var b = S.bookmarks.get(bid); if (!b) return;
    var cols = S.collections.list(), inC = {};
    S.collections.of(bid).forEach(function (c) { inC[c.id] = 1; });
    var html = '<h4>' + (isNew ? '☆ Bookmarked' : '★ Already bookmarked') + ' · ' + esc(b.title || '') + '</h4>'
      + (b.excerpt ? '<div style="font-family:\'Noto Serif Devanagari\',serif;font-size:13px;color:var(--muted,#6b6455);max-height:4.5em;overflow:hidden">' + esc(b.excerpt) + '</div>' : '')
      + '<h4 style="margin-top:8px">add to collection…</h4>'
      + (cols.length ? cols.map(function (c) { return '<label><input type="checkbox" data-c="' + esc(c.id) + '"' + (inC[c.id] ? ' checked' : '') + '> ' + esc(c.name) + '</label>'; }).join('') : '<div style="color:var(--muted,#6b6455);font-size:12.5px">no collections yet</div>')
      + '<div class="row"><input type="text" placeholder="new collection…" maxlength="80"><button class="vvr-mini" data-act="new">＋</button></div>'
      + '<div class="row"><input type="text" data-note placeholder="note (optional)" maxlength="300" value="' + esc(b.note || '') + '"></div>'
      + '<div class="row"><input type="text" data-tagin placeholder="add a tag, then Enter" maxlength="60"></div><div class="vvh-chips"></div>'
      + '<div class="row" style="justify-content:space-between"><button class="vvr-mini" data-act="rm">remove bookmark</button><a href="library.html#bookmarks">★ library</a><button class="vvr-mini" data-act="ok">done</button></div>';
    openPop(anchor, html, function (p) {
      p.addEventListener('change', function (e) {
        var c = e.target.getAttribute && e.target.getAttribute('data-c'); if (!c) return;
        if (e.target.checked) S.collections.addItem(c, bid); else S.collections.removeItem(c, bid);
      });
      var nm = p.querySelector('input[type=text]:not([data-note]):not([data-tagin])'), note = p.querySelector('input[data-note]');
      tagPicker(p.querySelector('.vvh-chips'), p.querySelector('input[data-tagin]'), bid);
      function addNew() { var v = nm.value.trim(); if (!v) return; var cid = S.collections.create(v); S.collections.addItem(cid, bid); collectPopover(bid, anchor, isNew); }
      nm.addEventListener('keydown', function (e) { if (e.key === 'Enter') addNew(); });
      note.addEventListener('change', function () { S.bookmarks.update(bid, { note: note.value.trim() }); });
      p.addEventListener('click', function (e) {
        var act = e.target.getAttribute && e.target.getAttribute('data-act');
        if (act === 'new') addNew();
        else if (act === 'rm') { if (S.confirmDelete && !S.confirmDelete(bid, 'bookmark')) return; S.bookmarks.remove(bid); closePop(); refreshStar(); }   // asks only when it sits in a collection (2026-12-30)
        else if (act === 'ok') { S.bookmarks.update(bid, { note: note.value.trim() }); if (nm.value.trim()) { var c2 = S.collections.create(nm.value.trim()); S.collections.addItem(c2, bid); } closePop(); }   // a name typed but not ＋'d is still filed (reader report 2026-11-07: done used to drop it)
      });
      if (!cols.length) nm.focus();
    });
  }

  var starBtn = null;
  function verseBookmark(ref) { return { url: verseUrl(ref), title: textName() + (ref ? ' ' + ref : ''), ref: ref, excerpt: verseExcerpt(ref), src: 'reading' }; }
  function refreshStar() {
    if (!starBtn) return;
    var ref = currentRef(), b = verseBookmark(ref), hit = S.bookmarks.find(b.url, b.excerpt);
    starBtn.textContent = hit ? '★' : '☆'; starBtn.classList.toggle('on', !!hit);
    starBtn.title = (hit ? 'Bookmarked: ' : 'Bookmark ') + (b.title || 'this verse');
  }
  function onStar() {
    var ref = currentRef(), b = verseBookmark(ref), hit = S.bookmarks.find(b.url, b.excerpt);
    var bid = hit ? hit.id : S.bookmarks.add(b);
    refreshStar(); collectPopover(bid, starBtn, !hit);
  }

  // ---- selection ☆ : bookmark exactly the passage the reader selected (links back via ?hl= highlighter in sync.js) ----
  var selBtn = null;
  function hideSel() { if (selBtn) { selBtn.remove(); selBtn = null; } }
  // The selection menu (🖍 highlight · ☆ bookmark) NEVER pops up on its own after a mouse selection (Harsha 2026-10-21, option A):
  // an instructor selecting text while screen-sharing must not see it. It opens on a RIGHT-CLICK of the selection, or when
  // Cmd/Ctrl/Alt is held as the selection ends. Touch: a long-press selection shows it (no Zoom/hover concern there).
  function selInfo() {
    var sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    var txt = sel.toString().replace(/\s+/g, ' ').trim();
    if (txt.length < 2 || txt.length > 2000) return null;
    var range = sel.getRangeAt(0), host = range.commonAncestorContainer;
    host = host.nodeType === 3 ? host.parentNode : host;
    if (!host || host.closest('.vvr-drawer,.vvr-pop,input,textarea,select,#reading-nav,#tip,.gtip')) return null;
    return { range: range, txt: txt };
  }
  function showSelMenu(info, at) {   // at = {x, y} page coords, else under the selection
    hideSel();
    var range = info.range, txt = info.txt, r = range.getBoundingClientRect(); if (!at && (!r || (!r.width && !r.height))) return;
    selBtn = el('div', { class: 'vvr-sel', role: 'toolbar' }, '<button type="button" class="hl" title="Highlight this passage — then add a note or tags">🖍 highlight</button><button type="button" class="bm" title="Bookmark this passage">☆ bookmark</button>');
    selBtn.style.top = (at ? at.y + 4 : window.scrollY + r.bottom + 6) + 'px';
    selBtn.style.left = Math.max(window.scrollX + 8, Math.min(at ? at.x : window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - 230)) + 'px';
    selBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
    selBtn.querySelector('.hl').addEventListener('click', function () {
      var res = createHighlight(range), at2 = selBtn; selBtn = null;
      if (res.err) { at2.innerHTML = '<button type="button" disabled>' + esc(res.err) + '</button>'; setTimeout(function () { at2.remove(); }, 2200); return; }
      try { window.getSelection().removeAllRanges(); } catch (x) {}
      var pin = document.querySelector('.vvh-pin[data-hid="' + res.id + '"]'); editHighlight(res.id, pin || at2); at2.remove();
      hintUsed();
    });
    selBtn.querySelector('.bm').addEventListener('click', function () {
      var ref = refOfNode(range.startContainer);
      var hl = txt.split(' ').slice(0, 8).join(' ');
      var bid = S.bookmarks.add({ url: PAGE + '?hl=' + encodeURIComponent(hl) + (ref ? '#v-' + ref : ''), title: textName() + (ref ? ' ' + ref : ''), ref: ref, excerpt: txt.slice(0, 400), src: 'reading' });
      var at2 = selBtn; selBtn = null; collectPopover(bid, at2, true); at2.remove(); refreshStar();
    });
    document.body.appendChild(selBtn);
    if (window.VVParse) window.VVParse.decorate(selBtn, range);   // EXPERIMENTAL 🧩 parse this sentence (vv-parse.js, ⚙ Experimental, off by default)
  }
  function onSelectionEnd(e) {
    if (mk) return;   // mark mode owns taps
    var mouse = e && e.type === 'mouseup';
    if (mouse && e.button === 2) return;                                         // right-click: the contextmenu handler decides
    if (mouse && !(e.metaKey || e.ctrlKey || e.altKey)) { if (selBtn && !(e.target.closest && e.target.closest('.vvr-sel'))) hideSel(); return; }
    setTimeout(function () { var info = selInfo(); if (info) showSelMenu(info); else hideSel(); }, 0);
  }
  function onContextMenu(e) {   // right-click ON the selected text → our menu instead of the browser's; anywhere else → the browser's
    var info = selInfo(); if (!info) return;
    var t = e.target; if (!(t && (info.range.intersectsNode(t) || (t.nodeType === 1 && t.contains(info.range.commonAncestorContainer))))) return;
    e.preventDefault(); showSelMenu(info, { x: e.pageX, y: e.pageY });
  }

  // ---- ✎ MARK A PASSAGE BY TAPPING + the VERSE-NUMBER MENU (Harsha 2026-12-22, reader report from a phone: "trying to highlight a verse
  // and share it seems impossible"). Academy-only trial 2026-12-22, released to every site the same day (Harsha: "It is good").
  // Why: on a phone, dragging the selection handles past the screen edge auto-scrolls and the reader loses the start, and a word tap
  // opens its card. Mark mode: tap the first word, scroll the normal way, tap the last word (a tap before the start moves the start,
  // after it moves the end); while marking a tap never opens a card and the page text can't be selected. Then 🖍 · ☆ · 🔗, with
  // −/+ one word, "sentence" (out to the daṇḍas) and ↑ back to the start. The verse number (.refbadge / .rf / .avn) opens a menu:
  // 🔗 share the verse (the phone's share sheet; else copied) · ⧉ copy · ☆ bookmark · 🖍 highlight the whole verse · ✎ mark part of it.
  var MARK_ON = true;   // was the academy address only (trial)
  var VNUM = '.refbadge,.rf,.avn';
  var mk = null;   // {a: Range of the first word, b: Range of the last word (or null), bar}
  function absUrl(rel) { try { return new URL(rel, location.href).href; } catch (e) { return rel; } }
  var toastEl = null, toastT = null;
  function toast(msg) {
    if (!toastEl) { toastEl = el('div', { class: 'vvm-toast', role: 'status' }); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  }
  function copyText(t, msg) {
    function old() { var ta = el('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); toast(ok ? msg : 'Could not copy on this device'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast(msg); }, old); else old();
  }
  function shareText(title, text, url) {   // the device's own share sheet (WhatsApp, mail, messages …); without one, text + link are copied
    if (navigator.share) { navigator.share({ title: title, text: text, url: url }).catch(function (e) { if (!(e && e.name === 'AbortError')) copyText(text + '\n' + url, 'Copied — paste it anywhere'); }); return; }
    copyText(text + '\n' + url, 'Copied — paste it anywhere');
  }
  function verseTextEl(ref) {   // the verse's own text line that is showing (सन्धि or पद view)
    var a = anchorOf(ref); if (!a) return null;
    var c = a.querySelectorAll('.vjoin, .vpada, .moola, .sent, .mula');
    for (var i = 0; i < c.length; i++) if (c[i].offsetParent !== null) return c[i];
    return c[0] || null;
  }
  function verseFullText(ref) {
    var m = verseTextEl(ref); if (!m) return verseExcerpt(ref);
    function clean(e) { var c = e.cloneNode(true); [].forEach.call(c.querySelectorAll('button,script,style,.vvr-nb,.vvh-pin,.bhsp,sup,.vv-anuvada,.tr'), function (x) { x.remove(); });
      return (c.textContent || '').replace(/[ \t\u00a0]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim(); }
    var lines = m.querySelectorAll('.jl');
    return lines.length ? [].map.call(lines, clean).filter(Boolean).join('\n') : clean(m);
  }
  function verseMenu(ref, anchor) {
    var b = verseBookmark(ref), hit = S.bookmarks.find(b.url, b.excerpt), name = textName() + ' ' + ref;
    openPop(anchor, '<h4>' + esc(name) + '</h4><div class="vvm-list">'
      + '<button type="button" data-a="share">🔗 Share this verse</button>'
      + '<button type="button" data-a="copy">⧉ Copy the verse text</button>'
      + '<button type="button" data-a="bm">' + (hit ? '★ Bookmarked — notes / collections' : '☆ Bookmark this verse') + '</button>'
      + '<button type="button" data-a="hl">🖍 Highlight the whole verse</button>'
      + '<button type="button" data-a="mark">✎ Mark part of it — tap first and last word</button></div>', function (p) {
      p.addEventListener('click', function (e) {
        var bt = e.target.closest && e.target.closest('button[data-a]'); if (!bt) return;
        var a = bt.getAttribute('data-a'), link = absUrl(verseUrl(ref));
        if (a === 'share') { closePop(); shareText(name, verseFullText(ref) + '\n— ' + name, link); }
        else if (a === 'copy') { closePop(); copyText(verseFullText(ref) + '\n— ' + name + '\n' + link, 'Verse copied'); }
        else if (a === 'bm') { var bid = hit ? hit.id : S.bookmarks.add(b); refreshStar(); collectPopover(bid, anchor, !hit); }
        else if (a === 'hl') {
          closePop(); var m = verseTextEl(ref); if (!m) { toast('No verse text to highlight here'); return; }
          var r = document.createRange(); r.selectNodeContents(m); var res = createHighlight(r);
          if (res.err) { toast(res.err); return; }
          var pin = document.querySelector('.vvh-pin[data-hid="' + res.id + '"]'); editHighlight(res.id, pin || anchor); hintUsed();
        }
        else if (a === 'mark') { closePop(); startMark(); }
      });
    });
  }
  function onVnumClick(e) {
    if (mk || e.defaultPrevented) return;
    var t = e.target; if (!t.closest || t.closest('button,a,input,select,textarea')) return;
    var n = t.closest(VNUM), sec = n && n.closest('[id^="v-"]'); if (!sec) return;
    e.preventDefault(); verseMenu(sec.id.slice(2), n);
  }
  // ---- mark mode ----
  function caretAt(x, y) {
    if (document.caretRangeFromPoint) return document.caretRangeFromPoint(x, y);
    if (document.caretPositionFromPoint) { var p = document.caretPositionFromPoint(x, y); if (!p) return null; var r = document.createRange(); r.setStart(p.offsetNode, p.offset); return r; }
    return null;
  }
  var MK_NOT = '#reading-nav,.vvr-pop,.vvm-bar,#tip,.gtip,.vvr-drawer,.vvr-read,.vvr-unread,button,input,textarea,select,a[href],' + VNUM;
  function wordRangeAt(x, y) {   // the word under the tap: a word element whole, else the run of letters around the caret
    var t = document.elementFromPoint(x, y); if (!t || t.closest(MK_NOT)) return null;
    var r = document.createRange(), w = t.closest('.w,.jw,.gw');
    if (w) { r.selectNodeContents(w); return r; }
    var c = caretAt(x, y); if (!c || !c.startContainer || c.startContainer.nodeType !== 3) return null;
    var n = c.startContainer, s0 = n.nodeValue, i = c.startOffset, j = i;
    while (i > 0 && !/[\s।॥]/.test(s0[i - 1])) i--; while (j < s0.length && !/[\s।॥]/.test(s0[j])) j++;
    if (i === j || !n.parentElement || n.parentElement.closest(MK_NOT)) return null;
    r.setStart(n, i); r.setEnd(n, j); return r;
  }
  function markRange() { var r = document.createRange(), e = mk.b || mk.a; r.setStart(mk.a.startContainer, mk.a.startOffset); r.setEnd(e.endContainer, e.endOffset); return r; }
  function nodeEl(n) { return n && n.nodeType === 3 ? n.parentElement : n; }
  function paintMark() {
    var W = window.CSS;   // the file's own `var CSS` is the style string
    if (W && W.highlights && window.Highlight) { W.highlights.set('vv-mark', new window.Highlight(markRange())); return; }
    try { var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(markRange()); } catch (e) {}
  }
  function barHtml() {
    var h;
    if (!mk.a) h = '<span class="vvm-t">✎ Tap the <b>first</b> word</span>';
    else if (!mk.b) h = '<span class="vvm-t">Scroll, then tap the <b>last</b> word</span><button type="button" data-a="top" title="Back to the first word">↑ start</button>';
    else h = '<button type="button" data-a="hl" class="hl">🖍 Highlight</button><button type="button" data-a="bm">☆ Bookmark</button><button type="button" data-a="share">🔗 Share</button>'
      + '<button type="button" data-a="less" title="One word less">−</button><button type="button" data-a="more" title="One word more">+</button>'
      + '<button type="button" data-a="sent" title="Out to the daṇḍas on both sides">sentence</button><button type="button" data-a="top" title="Back to the first word">↑</button>';
    mk.bar.innerHTML = h + '<button type="button" data-a="x" class="x" aria-label="Stop marking" title="Stop marking">✕</button>';
  }
  function startMark() {
    endMark(); closePop(); hideSel();
    mk = { a: null, b: null, bar: el('div', { class: 'vvm-bar', role: 'toolbar', 'aria-label': 'Mark a passage' }) };
    document.documentElement.classList.add('vv-marking');
    mk.bar.addEventListener('click', onBarClick);
    document.body.appendChild(mk.bar); barHtml();
  }
  function endMark() {
    if (!mk) return;
    if (mk.bar) mk.bar.remove();
    if (window.CSS && window.CSS.highlights) window.CSS.highlights.delete('vv-mark'); else try { window.getSelection().removeAllRanges(); } catch (e) {}
    document.documentElement.classList.remove('vv-marking'); mk = null;
  }
  function onMarkTap(e) {
    if (!mk) return;
    var t = e.target; if (t.closest && t.closest('.vvm-bar,.vvr-pop,#reading-nav,.vvr-read,.vvr-unread')) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();   // no word card, no jump
    var r = wordRangeAt(e.clientX, e.clientY); if (!r) return;
    if (!mk.a) mk.a = r;
    else if (r.compareBoundaryPoints(Range.START_TO_START, mk.a) < 0) { if (!mk.b) mk.b = mk.a; mk.a = r; }   // before the start: a new start
    else mk.b = r;                                                                                              // after it: the (new) end
    paintMark(); barHtml();
  }
  function wordEls() { return [].filter.call(document.querySelectorAll('.w,.jw,.gw'), function (w) { return w.offsetParent !== null && !w.closest('.bhsp,#tip,.gtip'); }); }
  function cmpPt(n1, o1, n2, o2) { var x = document.createRange(); x.setStart(n1, o1); x.collapse(true); return x.comparePoint(n2, o2); }   // 1 = (n2,o2) is after (n1,o1)
  function stepEnd(dir) {   // −/+ one word at the end (word elements; the start never moves)
    var ws = wordEls(), r = markRange(), ec = r.endContainer, eo = r.endOffset, pick = null;
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i], wEnd = w.childNodes.length;
      if (dir > 0) { if (cmpPt(ec, eo, w, 0) >= 0 && cmpPt(ec, eo, w, wEnd) > 0) { pick = w; break; } }
      else if (cmpPt(ec, eo, w, wEnd) < 0 && cmpPt(mk.a.startContainer, mk.a.startOffset, w, 0) >= 0) pick = w;
    }
    if (!pick) { toast(dir > 0 ? 'No next word here' : 'That is the first word'); return; }
    var nr = document.createRange(); nr.selectNodeContents(pick); mk.b = nr; paintMark();
  }
  function blockOf(n, stop) {   // the nearest block box around a text node (a sentence div, a bhāṣya paragraph, a verse line group)
    var e = nodeEl(n);
    while (e && e !== stop && /^(inline|contents)/.test(getComputedStyle(e).display)) e = e.parentElement;
    return e || stop;
  }
  function toSentence() {   // out to the daṇḍa before the start and the one after the end, never leaving the text block each end is in
    var r = markRange(), va = verseOf(r.startContainer), vb = verseOf(r.endContainer);
    if (!va || !vb) { toast('No sentence marks here'); return; }
    var ok = function (n) { return !(n.parentElement && n.parentElement.closest(VNUM + ',.zlabel,.vvh-pin,.vv-anuvada')); };
    var hit = function (n) { return r.intersectsNode(n.parentElement && n.parentElement.closest('.bhsj') ? (n.parentElement.closest('.bhsj').parentElement || n) : n); };
    var V = textNodes(va).filter(ok).filter(hit); if (va !== vb) V = V.concat(textNodes(vb).filter(ok).filter(hit));
    if (!V.length) return;
    var sN = V[0], eN = V[V.length - 1], sO = sN === r.startContainer ? r.startOffset : 0, eO = eN === r.endContainer ? r.endOffset : eN.nodeValue.length;
    var bs = blockOf(sN, va), be = blockOf(eN, vb);
    var A = textNodes(bs).filter(ok), B = textNodes(be).filter(ok), k, q;
    var i = A.indexOf(sN), sn = A[0] || sN, so = 0;
    for (k = i; k >= 0; k--) { var tx = A[k].nodeValue, lim = k === i ? sO : tx.length; q = Math.max(tx.lastIndexOf('।', lim - 1), tx.lastIndexOf('॥', lim - 1));
      if (q >= 0) { sn = A[k]; so = q + 1; while (so < tx.length && /[\s॥।०-९]/.test(tx[so])) so++; break; } }
    var j = B.indexOf(eN), en = B[B.length - 1] || eN, eo = en.nodeValue.length;
    for (k = j < 0 ? B.length : j; k < B.length; k++) { var ty = B[k].nodeValue, from = k === j ? eO : 0, d1 = ty.indexOf('।', from), d2 = ty.indexOf('॥', from);
      q = d1 < 0 ? d2 : (d2 < 0 ? d1 : Math.min(d1, d2)); if (q >= 0) { en = B[k]; eo = q + 1; break; } }
    var na = document.createRange(), nb = document.createRange();
    na.setStart(sn, Math.min(so, sn.nodeValue.length)); na.collapse(true); nb.setStart(en, eo); nb.collapse(true);
    mk.a = na; mk.b = nb; paintMark();
  }
  function visibleText(r) {   // the text the reader sees in the range (no hidden पद copies / other view)
    var root = nodeEl(r.commonAncestorContainer); if (!root) return r.toString();
    var out = textNodes(root).filter(function (n) { return r.intersectsNode(n); }).map(function (n) {
      var v = n.nodeValue, s0 = n === r.startContainer ? r.startOffset : 0, e0 = n === r.endContainer ? r.endOffset : v.length; return v.slice(s0, e0); });
    return out.join('').replace(/\s+/g, ' ').trim();
  }
  function onBarClick(e) {
    var bt = e.target.closest && e.target.closest('button[data-a]'); if (!bt || !mk) return;
    var a = bt.getAttribute('data-a');
    if (a === 'x') { endMark(); return; }
    if (a === 'top') { var se = nodeEl(mk.a && mk.a.startContainer); if (se) se.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    if (a === 'less' || a === 'more') { stepEnd(a === 'more' ? 1 : -1); return; }
    if (a === 'sent') { toSentence(); return; }
    var r = markRange(), txt = visibleText(r), ref = refOfNode(r.startContainer), anc = nodeEl(r.startContainer);
    if (txt.length < 2) { toast('Mark a little more text'); return; }
    var hl = txt.split(' ').slice(0, 8).join(' '), url = PAGE + '?hl=' + encodeURIComponent(hl) + (ref ? '#v-' + ref : ''), name = textName() + (ref ? ' ' + ref : '');
    if (a === 'hl') {
      var res = createHighlight(r);
      if (res.err) { toast(res.err + (/one verse/.test(res.err) ? ' — bookmark or share it instead' : '')); return; }
      endMark(); var pin = document.querySelector('.vvh-pin[data-hid="' + res.id + '"]'); editHighlight(res.id, pin || anc); hintUsed();
    } else if (a === 'bm') {
      var bid = S.bookmarks.add({ url: url, title: name, ref: ref, excerpt: txt.slice(0, 400), src: 'reading' });
      endMark(); collectPopover(bid, anc, true); refreshStar();
    } else if (a === 'share') {
      endMark(); shareText(name, txt + '\n— ' + name, absUrl(url));
    }
  }

  // ---- 🖍 PASSAGE HIGHLIGHTS (Harsha 2026-10-21): a marked portion of text + optional note + tags, in ONE fixed style.
  // Anchor = verse (#v-<ref>) + the exact ORIGINAL text (Devanāgarī via translit.js VVTranslit.orig, whatever script is showing)
  // snapped to whole text nodes + a little context either side. Painting wraps those same nodes in <mark class="vvh"> (the nodes
  // themselves move, so translit and the gloss cards keep working). Not found (text changed in a rebuild) → never painted on a
  // guess: the record is marked unplaced and the library lists it (the CLAUDE.md 9e spirit). Data: VVStore.highlights. ----
  function origText(n) { return (window.VVTranslit && VVTranslit.orig) ? VVTranslit.orig(n) : n.nodeValue; }
  function canon(x) { return String(x || '').replace(/[\s‌‍]+/g, ''); }
  var HL_SKIP = '#tip,.gtip,.vvr-pop,.vvr-drawer,.vvr-sel,.vvr-hint,#vvs,.vvh-pin,script,style,.legend';
  function verseOf(node) { var e = node && (node.nodeType === 3 ? node.parentElement : node); return e && e.closest ? e.closest('[id^="v-"]') : null; }
  // mode (painting only): the verse's two lines, सन्धि .vjoin and पद .vpada, are shown one at a time since 2026-12-06 (before: पद mode hid
  // the सन्धि line, सन्धि mode showed both). A highlight is painted wherever its text is, in whichever line: 'both' = both lines, 'novj' =
  // the पद line only, 'novp' = the सन्धि line only — so a highlight made under either the old or the new view still finds its text
  function textNodes(root, mode) {   // visible text nodes in document order (whitespace-only ones included — they keep the wash continuous)
    var vis = new Map();
    function line(e) { if (!mode || !e.classList) return 0; if (e.classList.contains('vjoin')) return 1; if (e.classList.contains('vpada') && e.previousElementSibling && e.previousElementSibling.classList.contains('vjoin')) return 2; return 0; }
    function shown(e) { if (!e || e === root.parentNode) return true; if (vis.has(e)) return vis.get(e); var L = line(e);
      var v = (L ? (L === 1 ? mode !== 'novj' : mode !== 'novp') : getComputedStyle(e).display !== 'none') && shown(e.parentElement); vis.set(e, v); return v; }
    // a bhāṣya word carries a joined copy (.bhsj) and a split पद copy (.bhsp), one of them hidden by the view: ALWAYS anchor on the
    // joined copy (whichever view is showing), so a highlight made in पद view still paints in सन्धि view and vice versa
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, out = [];
    while ((n = w.nextNode())) {
      var p = n.parentElement; if (!p || p.closest(HL_SKIP) || p.closest('.bhsp')) continue;
      var j = p.closest('.bhsj');
      if (!shown(j ? (j.parentElement || p) : p)) continue;
      out.push(n);
    }
    return out;
  }
  function hitsRange(range, n) { var j = n.parentElement && n.parentElement.closest('.bhsj'); return range.intersectsNode(j ? (j.parentElement || n) : n); }
  function createHighlight(range) {
    var v = verseOf(range.startContainer);
    if (!v) return { err: 'highlights work inside a verse' };
    if (verseOf(range.endContainer) !== v) return { err: 'a highlight stays within one verse' };
    var all = textNodes(v), i = -1, j = -1;
    for (var k = 0; k < all.length; k++) if (hitsRange(range, all[k]) && canon(all[k].nodeValue)) { if (i < 0) i = k; j = k; }
    if (i < 0) return { err: 'nothing to highlight here' };
    var seg = all.slice(i, j + 1), quote = canon(seg.map(origText).join(''));
    if (quote.length < 2) return { err: 'select a little more text' };
    var pre = canon(all.slice(Math.max(0, i - 12), i).map(origText).join('')).slice(-40), post = canon(all.slice(j + 1, j + 13).map(origText).join('')).slice(0, 40);
    var ref = v.id.slice(2);
    var id = S.highlights.add({ url: PAGE, page: PAGE, ref: ref, title: textName() + ' ' + ref, quote: quote, prefix: pre, suffix: post,
      text: seg.map(origText).join('').replace(/\s+/g, ' ').trim().slice(0, 400), placed: true });
    paintOne(S.highlights.get(id));
    return { id: id };
  }
  function paintOne(h) {
    var v = document.getElementById('v-' + h.ref); if (!v) return false;
    var modes = [null, 'both', 'novj', 'novp'];
    for (var q = 0; q < modes.length; q++) if (paintIn(h, v, textNodes(v, modes[q]))) return true;
    return false;
  }
  function paintIn(h, v, all) {
    var T = all.map(function (n) { return canon(origText(n)); }), best = null;
    for (var i = 0; i < all.length; i++) {
      if (!T[i] || h.quote.indexOf(T[i]) !== 0) continue;
      var acc = '', j = i;
      for (; j < all.length && acc.length < h.quote.length; j++) { acc += T[j]; if (h.quote.indexOf(acc) !== 0) break; }
      if (acc !== h.quote) continue;
      // score = how much of the stored context still matches on each side (several occurrences in a verse → the right one)
      var before = T.slice(Math.max(0, i - 12), i).join(''), after = T.slice(j, j + 12).join(''), sc = 0;
      for (var a = 1; a <= Math.min(before.length, (h.prefix || '').length); a++) { if (before.slice(-a) === h.prefix.slice(-a)) sc = a; else break; }
      for (var b = 1; b <= Math.min(after.length, (h.suffix || '').length); b++) { if (after.slice(0, b) === h.suffix.slice(0, b)) sc++; else break; }
      if (!best || sc > best.sc) best = { i: i, j: j - 1, sc: sc };
    }
    if (!best) return false;
    var first = null;
    for (var k = best.i; k <= best.j; k++) {
      var n = all[k], m = document.createElement('mark'); m.className = 'vvh'; m.setAttribute('data-hid', h.id);
      n.parentNode.insertBefore(m, n); m.appendChild(n); if (!first) first = m;
      var jj = m.parentElement && m.parentElement.closest('.bhsj'), sp = jj && jj.nextElementSibling;   // wash the पद copy too
      if (sp && sp.classList.contains('bhsp') && !sp.querySelector('mark.vvh')) { var m2 = document.createElement('mark'); m2.className = 'vvh'; m2.setAttribute('data-hid', h.id); while (sp.firstChild) m2.appendChild(sp.firstChild); sp.appendChild(m2); }
    }
    var pin = el('span', { class: 'vvh-pin', 'data-hid': h.id, role: 'button', tabindex: '0', title: (h.note ? h.note + '\n' : '') + ((h.tags || []).length ? '#' + h.tags.join(' #') + '\n' : '') + 'highlight — click to add a note / tags' });
    var at = (first.parentElement && first.parentElement.closest('.bhsj')) ? first.parentElement.closest('.bhsj').parentElement : first;   // outside both copies → visible in either view
    at.parentNode.insertBefore(pin, at);
    return true;
  }
  function unpaintAll() {
    [].forEach.call(document.querySelectorAll('.vvh-pin'), function (p) { p.remove(); });
    [].forEach.call(document.querySelectorAll('mark.vvh'), function (m) { var p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); });
  }
  var paintRetry = null;
  function paintAll() {
    unpaintAll();
    var miss = [];
    S.highlights.onPage(PAGE).forEach(function (h) { if (paintOne(h)) S.highlights.setPlaced(h.id, true); else miss.push(h.id); });
    // commentary lanes can fill in after load → retry before calling a highlight "unplaced"; while a lazy lane is still out of
    // the page (.lzl placeholder — the reader is on another commentary, or it hasn't arrived) a miss is NOT final: paintLate()
    // runs again when a lane arrives (vv:lane). Since 2026-10-25 the ṭīkā itself is a lazy lane.
    clearTimeout(paintRetry);
    if (miss.length) paintRetry = setTimeout(paintLate, 2500);
  }
  function paintLate() {
    S.highlights.onPage(PAGE).forEach(function (h) {
      if (document.querySelector('.vvh-pin[data-hid="' + h.id + '"]')) return;
      var ok = paintOne(h);
      if (ok || !document.querySelector('.lzl')) S.highlights.setPlaced(h.id, ok);
    });
  }
  document.addEventListener('vv:lane', function () { paintLate(); });
  // ---- tag picker (highlights since 2026-10-21; bookmarks + notes since 2026-12-30): your tags as chips (× removes), up to 10
  // suggestions from the tags you already use anywhere, a box to type a new one. `iid` = collection item id (b… / h… / 'n:'+key). ----
  function tagPicker(box, inp, iidOrFn) {   // iidOrFn may be a function (the notes drawer moves between verses)
    var iid = typeof iidOrFn === 'function' ? iidOrFn : function () { return iidOrFn; };
    var mine = function () { return S.tagsOf(iid()); };
    var paint = function () {
      var m = mine(), sug = S.tags().map(function (t) { return t.tag; }).filter(function (t) { return m.indexOf(t) < 0; }).slice(0, 10);
      box.innerHTML = m.map(function (t) { return '<button class="vvh-chip on" data-t="' + esc(t) + '" title="remove this tag">#' + esc(t) + ' ×</button>'; }).join('')
        + sug.map(function (t) { return '<button class="vvh-chip sug" data-add="' + esc(t) + '" title="add this tag">+ ' + esc(t) + '</button>'; }).join('');
    };
    inp.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation();
      var v = S.cleanTags(inp.value); if (!v.length) return;
      S.setTags(iid(), mine().concat(v)); inp.value = ''; paint();
    });
    box.addEventListener('click', function (e) {
      var d = e.target.getAttribute('data-t'), a = e.target.getAttribute('data-add');
      if (d != null) S.setTags(iid(), mine().filter(function (x) { return x !== d; }));
      if (a != null) S.setTags(iid(), mine().concat([a]));
      paint();
    });
    paint();
    return paint;
  }
  function editHighlight(id, anchor) {
    var h = S.highlights.get(id); if (!h) return;
    openPop(anchor, '<h4>🖍 Highlight · ' + esc(h.title || h.ref) + '</h4><div class="vvh-q">' + esc(h.text || '') + '</div>'
      + '<textarea placeholder="Note (optional) — saved as you type"></textarea>'
      + '<div class="row"><input type="text" placeholder="add a tag, then Enter (e.g. for class)"></div><div class="vvh-chips"></div>'
      + '<div class="row" style="justify-content:space-between"><button class="vvr-mini" data-act="del">remove highlight</button><a href="library.html#highlights">All highlights →</a><button class="vvr-mini" data-act="ok">Done</button></div>', function (p) {
      var ta = p.querySelector('textarea'), inp = p.querySelector('input'), box = p.querySelector('.vvh-chips'), t = null;
      ta.value = h.note || ''; tagPicker(box, inp, id);
      ta.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { S.highlights.update(id, { note: ta.value.trim() }); }, 350); });
      p.addEventListener('click', function (e) {
        var act = e.target.getAttribute && e.target.getAttribute('data-act');
        if (act === 'del') { if (S.confirmDelete && !S.confirmDelete(id, 'highlight')) return; S.highlights.remove(id); closePop(); }   // asks only when it sits in a collection (2026-12-30)
        else if (act === 'ok') { clearTimeout(t); S.highlights.update(id, { note: ta.value.trim() }); closePop(); }
      });
    });
  }

  // ---- 📝 study-notes drawer ----
  var drawer = null, curNoteRef = null, saveT = null;
  function noteKey(ref) { return S.notes.key(PAGE, ref || ''); }
  function buildDrawer() {
    drawer = el('aside', { class: 'vvr-drawer', 'aria-label': 'Study notes' },
      '<header><h3>📝 Study notes</h3><button class="vvr-mini" data-act="close" title="Close (Esc)">✕</button></header>'
      + '<div class="ref"><b data-ref></b><button class="vvr-mini" data-act="here" title="Attach the note to the verse you are reading now">↻ verse I\'m at</button></div>'
      + '<textarea placeholder="Your note on this verse — saved automatically in this browser."></textarea>'
      + '<div class="vvr-ntags"><input type="text" data-tagin maxlength="60"><div class="vvh-chips"></div></div>'
      + '<div class="saved"></div><div class="others"></div>'
      + '<footer>Saved automatically in this browser only (not on any server). Clearing browser data deletes notes — use <a href="library.html#backup">Export</a> to keep a copy. <a href="library.html#notes">All my notes →</a></footer>');
    document.body.appendChild(drawer);
    var ta = drawer.querySelector('textarea');
    drawer.__tags = tagPicker(drawer.querySelector('.vvr-ntags .vvh-chips'), drawer.querySelector('.vvr-ntags input'), function () { return 'n:' + noteKey(curNoteRef); });
    ta.addEventListener('input', function () { clearTimeout(saveT); drawer.querySelector('.saved').textContent = '…'; saveT = setTimeout(saveNote, 400); });
    drawer.addEventListener('click', function (e) {
      var act = e.target.getAttribute && e.target.getAttribute('data-act');
      if (act === 'close') closeDrawer();
      else if (act === 'here') { saveNote(); bindNote(currentRef()); }
      var j = e.target.closest && e.target.closest('a[data-ref]');
      if (j) { e.preventDefault(); saveNote(); var r = j.getAttribute('data-ref'), a = anchorOf(r); if (a) a.scrollIntoView({ behavior: 'smooth', block: 'start' }); bindNote(r); }
    });
  }
  function saveNote() {
    if (!drawer || curNoteRef == null) return;
    var ta = drawer.querySelector('textarea');
    S.notes.set(noteKey(curNoteRef), { page: PAGE, ref: curNoteRef, url: verseUrl(curNoteRef), title: textName() + (curNoteRef ? ' ' + curNoteRef : ''), text: ta.value });
    drawer.querySelector('.saved').textContent = ta.value.trim() ? 'saved ✓' : '';
    noteTagsState();
  }
  function noteTagsState() {   // a note's tags need the note: an empty note is deleted (and its tags with it)
    var has = !!S.notes.get(noteKey(curNoteRef)), inp = drawer.querySelector('.vvr-ntags input');
    inp.disabled = !has; inp.placeholder = has ? 'add a tag, then Enter' : 'write the note first, then add tags';
    if (drawer.__tags) drawer.__tags();
  }
  function bindNote(ref) {
    curNoteRef = ref || '';
    var n = S.notes.get(noteKey(curNoteRef));
    drawer.querySelector('[data-ref]').textContent = textName() + (curNoteRef ? ' · ' + curNoteRef : '');
    drawer.querySelector('textarea').value = n ? n.text : '';
    drawer.querySelector('.saved').textContent = n ? 'saved ✓' : '';
    noteTagsState();
    renderOthers();
  }
  function renderOthers() {
    if (!drawer) return;
    var list = S.notes.onPage(PAGE).filter(function (n) { return n.ref !== curNoteRef; });
    drawer.querySelector('.others').innerHTML = list.length ? '<h4>Other notes on this page</h4>' + list.map(function (n) {
      return '<a href="#v-' + esc(n.ref) + '" data-ref="' + esc(n.ref) + '"><b>' + esc(n.ref) + '</b>' + esc(String(n.text).slice(0, 90)) + '</a>';
    }).join('') : '';
  }
  function openDrawer(ref) {
    if (!drawer) buildDrawer();
    bindNote(ref != null ? ref : currentRef());
    drawer.classList.add('open');
    setTimeout(function () { drawer.querySelector('textarea').focus(); }, 60);
  }
  function closeDrawer() { if (drawer && drawer.classList.contains('open')) { saveNote(); drawer.classList.remove('open'); } }

  function paintMarkers() {
    [].forEach.call(document.querySelectorAll('.vvr-nb'), function (x) { x.remove(); });
    S.notes.onPage(PAGE).forEach(function (n) {
      var a = anchorOf(n.ref); if (!a) return;
      var m = el('button', { class: 'vvr-nb', type: 'button', title: 'My note: ' + String(n.text).slice(0, 120) }, '📝');
      m.addEventListener('click', function (e) { e.stopPropagation(); openDrawer(n.ref); });
      a.insertBefore(m, a.firstChild);
    });
  }

  // ---- fold-out controls (registry in VVStore.folds; ⚙ default per type; per-page buttons don't change the default) ----
  function presentFolds() { return S.folds.list().filter(function (f) { return document.querySelector(f.selector); }); }
  function setFold(f, open) { [].forEach.call(document.querySelectorAll(f.selector), function (d) { if (d.open !== open) { d.__vvFold = 1; d.open = open; } }); }   // __vvFold: the reader's own choice (⚙ / ⇕) — tippani.js keeps such a run open
  function applyFoldDefaults() { presentFolds().forEach(function (f) { if (S.folds.get(f.key) === 'expanded') setFold(f, true); }); }
  document.addEventListener('vv:lane', function () { applyFoldDefaults(); });   // folds that arrive with a lazy lane (Pūrṇānandī in the Ratnaprabhā lane)
  function foldPopover(anchor) {
    var fs = presentFolds();
    openPop(anchor, '<h4>Commentary fold-outs on this page</h4>' + fs.map(function (f) {
      return '<div class="fold"><span>' + esc(f.label) + '<small>' + esc(f.sub || '') + '</small></span><button class="vvr-mini" data-k="' + esc(f.key) + '" data-o="1">▾ expand all</button><button class="vvr-mini" data-k="' + esc(f.key) + '" data-o="0">▸ collapse all</button></div>';
    }).join('') + '<div style="font-size:12px;color:var(--muted,#6b6455);margin-top:6px">This page only. The default for every page is set in ☰ → ⚙ Settings.</div>', function (p) {
      p.addEventListener('click', function (e) {
        var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (!k) return;
        var f = fs.filter(function (x) { return x.key === k; })[0]; if (f) setFold(f, e.target.getAttribute('data-o') === '1');
      });
    });
  }

  // ---- brand diya (Harsha 2026-10-21 #1/#13): the logo sits INSIDE the brand link, right of the text, so text + logo are one
  // home target. Added here at ready — AFTER nav.js has moved the brand into the bar (it rebuilds the link's innerHTML) —
  // and never on the sister site's own brand. Hover cue (underline) instead of a separate 🏠 (CLAUDE.md 9a). ----
  function brandLogo() {
    [].forEach.call(document.querySelectorAll('[data-vv-brand]'), function (b) {
      if (b.querySelector('.vv-logo') || /साहित्य|सा·व्या/.test(b.textContent)) return;
      b.appendChild(el('img', { class: 'vv-logo', src: 'diya-40.png', alt: '', width: '21', height: '20', 'aria-hidden': 'true' }));
    });
  }

  // ---- ⚙ Settings + 📖 dictionary (Harsha 2026-10-21 #6/#10): the SAME panel as the homepage ⚙, from vv-settings.js (loaded on first use) ----
  function withSettings(cb) {
    if (window.VVSettings) return cb();
    var sc = document.createElement('script'); sc.src = 'vv-settings.js'; sc.onload = cb; document.head.appendChild(sc);
  }
  // ---- first-time hint (Harsha 2026-10-21 #4): one muted line under the title. Gone for good once the reader clicks ✕, uses
  // the feature (peeks with Cmd/Ctrl/Alt, taps a word, opens ⚙) or has seen it on 5 reading pages. Never shown while
  // word cards are set to always show (quiet off). Per browser (VVStore prefs). ----
  var hintEl = null;
  function hintUsed() { try { S.prefs.set('hint:grammar-done', true); } catch (e) {} if (hintEl) { hintEl.remove(); hintEl = null; } }
  window.__vvHintUsed = hintUsed;
  function showHint() {
    var quiet = true; try { quiet = localStorage.getItem('vv_quiet_hover') !== '0'; } catch (e) {}
    var touch = window.matchMedia && !matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (S.prefs.get('hint:grammar-done', false) || (!quiet && !touch)) return;
    var n = +S.prefs.get('hint:grammar-n', 0) || 0;
    if (n >= 5) { hintUsed(); return; }
    var h1 = document.querySelector('h1'); if (!h1) return;
    if (!document.querySelector('#tip,.gtip')) return;   // a page with no word cards (the English-only Advaita Bodha Dīpikā) has no grammar to peek
    S.prefs.set('hint:grammar-n', n + 1);
    hintEl = el('div', { class: 'vvr-hint' }, (touch ? 'Tap a word to see its grammar · long-press to select and 🖍 highlight' : 'Hold <b>Cmd/Ctrl</b> (or <b>Alt</b>) over a word to see its grammar · select words and <b>right-click</b> to 🖍 highlight')
      + ' · <a href="#" class="vvr-hint-set">☰ ⚙ Settings for reading options</a> <button class="vvr-hint-x" type="button" aria-label="Dismiss">✕</button>');
    var after = (h1.nextElementSibling && /\bsub\b/.test(h1.nextElementSibling.className)) ? h1.nextElementSibling : h1;
    after.parentNode.insertBefore(hintEl, after.nextSibling);
    hintEl.querySelector('.vvr-hint-x').addEventListener('click', hintUsed);
    hintEl.querySelector('.vvr-hint-set').addEventListener('click', function (e) { e.preventDefault(); withSettings(function () { VVSettings.open(); }); });
    var peek = function (e) { if (hintEl && (e.metaKey || e.ctrlKey || e.altKey) && e.target.closest && e.target.closest('.w')) hintUsed(); };
    document.addEventListener('mouseover', peek); document.addEventListener('mousemove', peek, { passive: true });   // a peek = a modifier held over a word
    document.addEventListener('click', function (e) { if (hintEl && e.target.closest && e.target.closest('.w')) hintUsed(); });
  }
  // legend: a "⚙ to show" note on each commentary-marker entry while that marker is off (the swatch itself stays visible)
  function legendNotes() {
    var L = document.querySelector('details.legend'); if (!L) return;
    var M = [['vv_pill_praman', '.prb'], ['vv_pill_abhyu', 'sup'], ['vv_pill_maha', '.maha-mark']];
    M.forEach(function (m) {
      var it = [].filter.call(L.querySelectorAll('.item'), function (x) { var q = x.querySelector(m[1]); return q && (m[0] !== 'vv_pill_abhyu' || /अभ्यु/.test(q.textContent)); })[0];
      if (!it) return;
      var on = false; try { on = localStorage.getItem(m[0]) === '1'; } catch (e) {}
      var note = it.querySelector('.vvr-lnote');
      if (on) { if (note) note.remove(); return; }
      if (!note) { note = el('a', { class: 'vvr-lnote', href: '#', title: 'Commentary markers are off by default — turn this one on in ☰ → ⚙ Settings' }, '⚙ to show');
        note.addEventListener('click', function (e) { e.preventDefault(); withSettings(function () { VVSettings.open(); }); }); it.appendChild(note); }
    });
    // argument-role swatches (पूर्वपक्षः / सिद्धान्तः / एकदेशी): a BETA tag on each; while the colours are off, "⚙ off" after it
    var rolesOff = window.__vvRoles ? !window.__vvRoles.on() : false;
    [].forEach.call(L.querySelectorAll('.item'), function (it) {
      var sw = it.querySelector('.sw'), st = sw ? (sw.getAttribute('style') || '') : '';
      if (!/--(purva|sid|eka)\)/.test(st) && !it.querySelector('.rolepill,.purvapaksha,.siddhanta,.ekadeshi')) return;
      if (window.__vvRoles && window.__vvRoles.bs) { it.style.display = 'none'; return; }
      var note = it.querySelector('.vvr-lnote');
      if (!rolesOff) { if (note) note.remove(); return; }
      if (!note) { note = el('a', { class: 'vvr-lnote', href: '#', title: 'Argument-role colours are turned off — turn them back on in ☰ → ⚙ Settings' }, '⚙ off');
        note.addEventListener('click', function (e) { e.preventDefault(); withSettings(function () { VVSettings.open(); }); }); it.appendChild(note); }
    });
  }
  window.__vvLegendNotes = legendNotes;

  // ---- page furniture: legend / contents remember their last open state (no setting — Harsha 2026-10-11) ----
  function rememberPanels() {
    [].forEach.call(document.querySelectorAll('details.legend, details.toc'), function (d) {
      var k = 'panel:' + (d.classList.contains('toc') ? 'toc' : 'legend');
      var v = S.prefs.get(k, null); if (v != null) d.open = !!v;
      d.addEventListener('toggle', function () { S.prefs.set(k, d.open); });
    });
  }

  ready(function () {
    S.rememberSite();
    document.head.appendChild(el('style', { id: 'vvr-style' }, CSS));
    var bar = document.getElementById('reading-nav');
    var tools = el('span', { class: 'vvr-tools' });
    starBtn = el('button', { class: 'vvr-btn', type: 'button', 'aria-label': 'Bookmark this verse' }, '☆');
    starBtn.addEventListener('click', onStar);
    var noteBtn = el('button', { class: 'vvr-btn', type: 'button', title: 'Study notes for the verse you are at', 'aria-label': 'Study notes' }, '📝');
    noteBtn.addEventListener('click', function () { if (drawer && drawer.classList.contains('open')) closeDrawer(); else openDrawer(); });
    tools.appendChild(starBtn); tools.appendChild(noteBtn);
    // 📖 Sanskrit dictionary (sanskritkosha.com, new tab) — a selected word pre-fills the box (Harsha 2026-10-21 #10)
    var dictSel = '';
    var dictBtn = el('button', { class: 'vvr-btn vvr-dict', type: 'button', title: 'Look up a word in the Sanskrit dictionary (sanskritkosha.com)', 'aria-label': 'Dictionary' }, '📖');
    dictBtn.addEventListener('mousedown', function () { var x = window.getSelection(); dictSel = x ? x.toString() : ''; });
    dictBtn.addEventListener('click', function () { var pre = (dictSel.match(/[\u0900-\u097F]+/) || [''])[0]; withSettings(function () { VVSettings.dict(dictBtn, pre); }); });
    tools.appendChild(dictBtn);
    // ☰ menu (Harsha 2026-10-23): ⚙ Settings · ★ library · ⤓ save this text offline · help · sources — vv-settings.js VVSettings.menu
    var gearBtn = el('button', { class: 'vvr-btn vvr-gear', type: 'button', title: 'Menu — settings, library, save offline, help', 'aria-label': 'Menu', 'aria-haspopup': 'true' }, '☰');
    gearBtn.addEventListener('click', function () { withSettings(function () { VVSettings.menu(gearBtn); }); });
    tools.appendChild(gearBtn);
    if (bar) {
      var readBtn = el('button', { class: 'vvr-read', type: 'button', title: 'Reading mode — hide the header', 'aria-label': 'Reading mode' }, ICON_OUT);
      readBtn.addEventListener('click', function () { readMode(true); });
      document.body.appendChild(readBtn);   // enter and exit share one corner spot (only the icon flips), every screen size
      var unread = el('button', { class: 'vvr-unread', type: 'button', title: 'Show the header', 'aria-label': 'Show the header' }, ICON_IN);
      unread.addEventListener('click', function () { readMode(false); });
      document.body.appendChild(unread);
      // chapter pager (nav.js pagerHtml, 2026-12-06): «next / previous chapter» pressed IN reading mode opens the neighbour page in reading
      // mode too — a one-shot hand-over (sessionStorage, ≤ 1 min), not a remembered setting: any other arrival still opens with the header
      document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a.vv-pg');
        if (a && document.documentElement.classList.contains('vv-readmode')) try { sessionStorage.setItem('vv_pager_read', String(Date.now())); } catch (x) {}
      }, true);
      try { var pr = +sessionStorage.getItem('vv_pager_read'); if (pr) { sessionStorage.removeItem('vv_pager_read'); if (Date.now() - pr < 60000) document.documentElement.classList.add('vv-readmode'); } } catch (x) {}
    }
    // टीका ⇕ (before ☰) — on load if the page has fold-outs, and again when a lazy lane brings some (Pūrṇānandī arrives with the
    // Ratnaprabhā lane: the BS pages had no button at all — Harsha 2026-10-26)
    var foldBtn = null;
    function ensureFoldBtn() {
      if (foldBtn || !presentFolds().length) return;
      foldBtn = el('button', { class: 'vvr-btn', type: 'button', title: 'Expand / collapse the commentary fold-outs on this page' }, 'टीका ⇕');
      foldBtn.style.fontSize = '13px';
      foldBtn.addEventListener('click', function () { foldPopover(foldBtn); });
      tools.insertBefore(foldBtn, gearBtn);
    }
    ensureFoldBtn();
    document.addEventListener('vv:lane', ensureFoldBtn);
    if (bar) bar.appendChild(tools); else { var fl = el('div', { class: 'vvr-float' }); fl.appendChild(tools); document.body.appendChild(fl); }
    brandLogo();
    if (savedScale() !== 1) textScale(savedScale());
    showHint();
    legendNotes();
    // copyright / provenance line at the foot of every reading page (Harsha 2026-10-21, after Tamal Maharaj's disclaimer) —
    // not on the sister site, whose texts are not Sringeri's. Same wording as the homepage (app.js).
    if (S.SITE !== 'sahitya' && !document.querySelector('.vv-credit')) {
      // a page with the गोविन्दप्रसादिनी ṭippaṇī lane (tippani.js) also names its owner (Harsha 2026-10-30)
      var tpn = document.querySelector('button[data-side="tippani"]') ? ' The <span class="dv">गोविन्दप्रसादिनी</span> notes (Kailash Ashram editions of the Īśā, Kena, Kaṭha, Praśna, Muṇḍaka, Māṇḍūkya, Taittirīya, Aitareya, Chāndogya and Bṛhadāraṇyaka Upaniṣads) © Shri Kailash Ashram, Rishikesh.' : '';
      var cr = el('footer', { class: 'vv-credit' }); cr.innerHTML = 'Texts © their respective owners — principally Sri Sharada Peetham, Sringeri — see <a href="about.html">Sources</a>.' + tpn + ' Translations and grammatical apparatus are new (partly machine-made).';
      document.body.appendChild(cr); }
    // in-text search (🔍 next to ☆ 📝, 2026-10-13) — vv-insearch.js shows itself only on texts the search site indexes
    var isrc = document.createElement('script'); isrc.src = 'vv-insearch.js'; isrc.async = true; document.head.appendChild(isrc);
    // EXPERIMENTAL 🧩 parse a bhāṣya sentence (Harsha 2026-11-29): loaded ONLY when ⚙ Settings → Experimental turned it on (vv_x_parse = '1')
    window.__vvLoadParse = function () { if (window.VVParse || document.getElementById('vvp-js')) return; var p = document.createElement('script'); p.id = 'vvp-js'; p.src = 'vv-parse.js'; p.async = true; document.head.appendChild(p); };
    try { if (localStorage.getItem('vv_x_parse') === '1' && !(window.VV_PROFILE && (window.VV_PROFILE.omit || []).indexOf('experimental') >= 0)) window.__vvLoadParse(); } catch (x) {}
    // offline reading (vv-offline.js): register the service worker from reading pages too, and bring saved texts up to date
    var osrc = document.createElement('script'); osrc.src = 'vv-offline.js'; osrc.async = true;
    osrc.onload = function () { if (!window.VVOffline) return; VVOffline.register(); setTimeout(function () { VVOffline.refresh(); }, 4000); };
    document.head.appendChild(osrc);
    applyFoldDefaults();
    rememberPanels();
    paintMarkers();
    refreshStar();
    var t = null;
    window.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(refreshStar, 150); }, { passive: true });
    if (MARK_ON) {   // ✎ mark mode + verse-number menu
      document.documentElement.classList.add('vvm-on');
      window.addEventListener('click', onMarkTap, true);
      document.addEventListener('click', onVnumClick);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') endMark(); });
    }
    document.addEventListener('mouseup', onSelectionEnd);
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('touchend', onSelectionEnd);
    document.addEventListener('selectionchange', function () { var s = window.getSelection(); if (selBtn && (!s || s.isCollapsed)) hideSel(); });
    paintAll();
    document.addEventListener('click', function (e) { var p = e.target.closest && e.target.closest('.vvh-pin'); if (p) { e.preventDefault(); e.stopPropagation(); editHighlight(p.getAttribute('data-hid'), p); } }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('vvh-pin')) editHighlight(e.target.getAttribute('data-hid'), e.target); });
    var hlT = null;
    S.onChange(function (key) {
      if (key === S.NS + 'highlights') { clearTimeout(hlT); hlT = setTimeout(paintAll, 60); }   // another tab, a sync, an edit
      if (key === S.NS + 'notes') { paintMarkers(); renderOthers(); }
      if (key === S.NS + 'bookmarks') refreshStar();
    });
  });
})();

// ---- keep the reader's verse across the मूलम् ⇄ भाष्यम् switch (Harsha 2026-10-24: "it should stay in the same verse").
// The switch hides/shows every commentary block, so the old pixel offset lands somewhere else. Before the page's own toggle
// runs (capture phase), note the verse at the top line; after it has re-laid out, put that verse back there. Going to मूलम्
// puts the verse's start at the top; coming back to भाष्यम् on the same verse returns to the exact spot in its commentary.
// Unified views (#viewseg, body.moola-only) and prakaraṇa views (.viewbar, body.view-mula; VC's edition units vb-<ref>).
(function () {
  'use strict';
  if (window.__vvKeepVerse) return; window.__vvKeepVerse = true;
  var mem = null;   // {id, off}: where the reader was in the commentary view when they left it
  function line() { var n = document.getElementById('reading-nav'), b = 0; if (n) { var r = n.getBoundingClientRect(); if (r.bottom > 0) b = r.bottom; } return b + 4; }
  function shown(el) { return el && el.offsetParent !== null && el.getBoundingClientRect().height > 0; }
  function mulaMode() { var c = document.body.classList; return c.contains('moola-only') || c.contains('view-mula'); }
  function verses() { return [].slice.call(document.querySelectorAll('section[id^="v-"],section[id^="vb-"]')); }
  function atLine() { var y = line(), all = verses();
    for (var i = 0; i < all.length; i++) { if (!shown(all[i])) continue; var r = all[i].getBoundingClientRect(); if (r.bottom > y) return { id: all[i].id, off: r.top - y }; }
    return null; }
  function find(id) {   // the same verse in the new view; VC: v-<n> ⇄ vb-<n> / vb-<n-0.5> (half-verse edition units)
    var el = document.getElementById(id); if (shown(el)) return el;
    var m = /^(v|vb)-(.+)$/.exec(id); if (!m) return null; var n = parseFloat(m[2]), c = [];
    if (m[1] === 'v') c = ['vb-' + m[2], 'vb-' + (n - 0.5)]; else c = ['v-' + Math.floor(n), 'v-' + m[2]];
    for (var i = 0; i < c.length; i++) { el = document.getElementById(c[i]); if (shown(el)) return el; }
    el = document.getElementById(id);   // hidden in this view (e.g. a commentary-only intro): the next verse that is shown
    if (el) { var all = verses(), k = all.indexOf(el); for (var j = k + 1; j < all.length; j++) if (shown(all[j])) return all[j]; }
    return null; }
  function blockAt() {   // the text block under the top line (a verse word, a ṭīkā / vārttika paragraph…), to keep it exactly in place
    var y = line() + 2, x = Math.round(document.documentElement.clientWidth / 2), e = document.elementFromPoint(x, y);
    var b = e && e.closest && e.closest('.w,p,li,.vk-v,.tk-inline,.vc-pre,.side-zone,.mula-zone,.tika');
    return b && !/^(section|body|html)$/i.test(b.tagName) ? { el: b, off: b.getBoundingClientRect().top - y + 2 } : null; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#viewseg button,.viewbar button'); if (!b) return;
    var wasMula = mulaMode(), a = atLine(), k = blockAt(); if (!a) return;
    requestAnimationFrame(function () {
      if (mulaMode() === wasMula) return;   // the click did not change the view
      var back = wasMula && mem && mem.at === a.id, el, off;
      if (back) { el = find(mem.id); off = mem.off; }                       // back to the commentary: the exact spot the reader left
      else if (k && shown(k.el)) { el = k.el; off = k.off; }                // what the reader was looking at is in both views: keep it put
      else { el = find(a.id); off = Math.max(a.off, 0); }                   // otherwise: that verse at the top
      if (!el) return;
      window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - line() - off, behavior: 'instant' });
      var v = el.closest ? el.closest('section[id^="v-"],section[id^="vb-"]') : null;
      mem = wasMula ? null : { id: a.id, off: a.off, at: (v || el).id };   // leaving the commentary: remember the spot and the verse we landed on
    });
  }, true);
})();

// ---- ⚑ REPORT AN ISSUE WITH THIS WORD (Harsha 2026-10-25): a row at the foot of every PINNED word card — #tip (mūla) and .gtip
// (commentary), the two cards peek.js controls, on every reading page and every renderer (all mark a pinned card .pinned). Added here
// at run time so no builder changes. The report carries what the reader saw: the word (as printed, whatever script is showing), the
// card's own text (meaning, grammar, peel, any ⚑ editorial note), the verse, the layer, the word's key (data-k) and a link back.
// Sent to our Google Apps Script relay (plain fetch, no third-party script — offline-safe); if it does not confirm, the reader's
// mail app opens with the same text.
// ALWAYS shown (Harsha 2026-11-03): ⚙ "floating ⚑ Report button" (html.vv-no-report) hides only the page/gym buttons — this row
// appears only on a card the reader pinned, so it never clutters the page (a reader who hid the floating button lost it unawares).
(function () {
  'use strict';
  if (window.__vvWordReport) return; window.__vvWordReport = true;
  var MAIL = 'narayanamurthysharma@gmail.com';
  // Report delivery (Harsha 2026-11-03): our Google Apps Script relay (narayanamurthysharma@'s "adhyayana-sahakari reports" script —
  // emails the full report as "[vv-report] <subject>", keeps a Sheet copy, answers {ok:true}) with a 15 s limit; if it does not
  // confirm, the reader's mail app opens with the same text. FormSubmit was dropped (outage 2026-11-03 left phones hanging) and
  // Formspree too (over its free cap it answers success but only holds the report). Same in reporter.js + app.js — keep in step.
  var RELAY = 'https://script.google.com/macros/s/AKfycbx5m6cln3vbabv_wMq2Rlg6phAzdd1gMJXsf5jmb7OVC_62ULg3wPafuLK6i7593cFwAw/exec';
  function post(url, opt, ms) {   // fetch with a hard time limit
    var c = window.AbortController ? new AbortController() : null, t;
    if (c) opt.signal = c.signal;
    return Promise.race([fetch(url, opt), new Promise(function (_, no) { t = setTimeout(function () { if (c) c.abort(); no(new Error('timeout')); }, ms); })])
      .then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; });
  }
  function sendReport(d) {   // d = {name, email, subject, message} → resolves once the relay confirmed it; rejects otherwise
    return post(RELAY, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ name: d.name || '', email: d.email || '', subject: d.subject, page: location.href, message: d.message }) }, 15000)
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) { if (!(j && j.ok === true)) throw new Error('not accepted'); });
  }

  var NAME_KEY = 'sandhiQuizReporterName', EMAIL_KEY = 'sandhiQuizReporterEmail';   // the same keys as the gym's reporter (app.js)
  var KINDS = ['Meaning', 'Grammar (vibhakti, kāraka, dhātu …)', 'Samāsa vigraha', 'The text itself (a misprint, a wrong reading)', 'A link that lands in the wrong place', 'Something else'];
  var lastWord = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch (e) { return ''; } }
  function orig(n) { return (window.VVTranslit && VVTranslit.orig) ? VVTranslit.orig(n) : n.nodeValue; }
  // text of an element as printed (Devanāgarī even when another script is showing), one line per block; our own row left out
  function textOf(root) {
    var out = '';
    (function walk(e) {
      for (var c = e.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { out += orig(c); continue; }
        if (c.nodeType !== 1 || (c.classList && c.classList.contains('vvrep-row'))) continue;
        var d = getComputedStyle(c).display; if (d === 'none') continue;
        var blk = c.tagName === 'BR' || !/^inline/.test(d);   // block, flex, grid, list-item, table-row … = its own line
        if (blk) out += '\n'; else out += ' '; walk(c); if (blk) out += '\n'; else out += ' ';
      }
    })(root);
    return out.replace(/[ \t]+/g, ' ').replace(/ *\n[ \n]*/g, '\n').trim();
  }
  function refOf(w) {
    var v = w && w.closest('[id^="v-"],[id^="vb-"]'); if (v) return v.id.replace(/^vb?-/, '');
    var k = w && w.getAttribute('data-k'), m = k && /^[^:]+:([^:]+):/.exec(k); return m ? m[1] : '';
  }
  function layerOf(w) {
    if (!w) return '';
    var lab = w.closest('[data-label]'); if (lab) return lab.getAttribute('data-label');
    if (w.closest('.mula-zone')) return 'मूलम्';
    if (w.closest('.bh-zone')) return 'भाष्यम्';
    // a lane container (ṭīkā / TippaNi block) — NOT <body>/<html>, whose data-side is the page's current VIEW, not the word's layer
    // (a bhāṣya word tapped in the TippaNi view was reported as "tippani", 2026-11-06)
    var sd = w.parentElement && w.parentElement.closest('[data-side]:not(body):not(html):not(button)'); if (sd) return sd.getAttribute('data-side');
    // else the word's key says it: Slug:ref:bN / ibN = bhāṣya (ib = intro), Slug:ref:N = mūla, Slug:ref:t<lane>_… = that lane
    var k = w.getAttribute('data-k') || '', km = /:(i?b\d|\d+$|t([a-z]+)_)/.exec(k);
    if (km) return km[2] || (/^i?b/.test(km[1]) ? 'भाष्यम्' : 'मूलम्');
    // no named layer on this page: report where the word sits (its containers' classes), never a guessed name
    var chain = [], e = w.parentElement;
    while (e && e !== document.body && chain.length < 4) { if (e.className && typeof e.className === 'string' && !/^v$/.test(e.className)) chain.unshift(e.className.split(' ')[0]); if (e.id && /^vb?-/.test(e.id)) break; e = e.parentElement; }
    return chain.length ? 'in ' + chain.join(' > ') : '';
  }
  function pageUrl() { return location.href.split('#')[0].split('?')[0]; }
  function device() {
    var u = navigator.userAgent || '';
    var os = /Android/i.test(u) ? 'Android' : /iPhone|iPod/i.test(u) ? 'iOS' : /iPad/i.test(u) ? 'iPadOS' : /Windows/i.test(u) ? 'Windows' : /Mac OS X|Macintosh/i.test(u) ? 'macOS' : /Linux/i.test(u) ? 'Linux' : 'other';
    var br = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Version\/.*Safari/.test(u) ? 'Safari' : 'other';
    return os + ' · ' + br + ' · ' + (window.innerWidth || 0) + '×' + (window.innerHeight || 0) + ((navigator.serviceWorker && navigator.serviceWorker.controller) ? ' · offline cache' : '');
  }
  function context(card) {
    var w = lastWord, word = w ? textOf(w) : '', ref = refOf(w), layer = layerOf(w);
    var title = (document.title || '').replace(/\s+/g, ' ').trim();
    return {
      word: word, ref: ref, layer: layer, title: title,
      link: pageUrl() + (word ? '?hl=' + encodeURIComponent(word) : '') + (ref ? '#v-' + ref : ''),
      key: (w && (w.getAttribute('data-k') || w.getAttribute('data-pk'))) || '',
      card: textOf(card), device: device()
    };
  }
  function details(c) {
    return ['word: ' + (c.word || '(unknown)'), 'text: ' + c.title, 'verse: ' + (c.ref || '(n/a)'), 'layer: ' + (c.layer || '(n/a)'),
      'word key: ' + (c.key || '(n/a)'), 'open: ' + c.link, '', 'what the card showed:', c.card || '(empty)', '', 'device: ' + c.device].join('\n');
  }

  var css = document.createElement('style');
  css.textContent =
    '.vvrep-row{margin-top:8px;padding-top:6px;border-top:1px solid var(--tipline,rgba(128,128,128,.35));text-align:right}' +
    '.vvrep-row button{font:12px/1.3 system-ui,sans-serif;background:none;border:0;padding:2px 0;color:inherit;opacity:.72;cursor:pointer}' +   // the card's own ink: cards invert against the page theme
    '.vvrep-row button:hover{opacity:1;text-decoration:underline}' +
    '#vvrep-ov{position:fixed;inset:0;z-index:4000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px}' +
    '#vvrep-box{background:var(--card,#fff);color:var(--ink,#111);border:1px solid var(--line,#ddd);border-radius:14px;max-width:460px;width:100%;max-height:92vh;overflow:auto;padding:18px;box-shadow:0 12px 40px rgba(0,0,0,.35);font:14px/1.45 system-ui,sans-serif;box-sizing:border-box}' +
    '#vvrep-box h3{margin:0 0 2px;font-size:16px}#vvrep-box .w0{font:600 18px/1.4 "Noto Serif Devanagari",serif;margin:0 0 2px}' +
    '#vvrep-box .sub{margin:0 0 10px;font-size:12px;color:var(--muted,#6b7280)}' +
    '#vvrep-box label{display:block;font-size:12px;color:var(--muted,#6b7280);margin:8px 0 3px}' +
    '#vvrep-box select,#vvrep-box textarea,#vvrep-box input{width:100%;box-sizing:border-box;font:inherit;color:var(--ink,#111);background:var(--bg,#fafafa);border:1px solid var(--line,#ddd);border-radius:8px;padding:7px 9px}' +
    '#vvrep-box textarea{min-height:84px;resize:vertical}#vvrep-box .two{display:flex;gap:8px}#vvrep-box .two>div{flex:1}' +
    '#vvrep-box details{margin-top:10px;font-size:12px;color:var(--muted,#6b7280)}#vvrep-box pre{white-space:pre-wrap;font:11px/1.5 ui-monospace,monospace;background:var(--bg,#fafafa);border:1px solid var(--line,#ddd);border-radius:8px;padding:8px;max-height:160px;overflow:auto;margin:6px 0 0}' +
    '#vvrep-box .row{display:flex;gap:10px;justify-content:flex-end;align-items:center;margin-top:12px}#vvrep-box .st{flex:1;font-size:12px;color:var(--muted,#6b7280)}' +
    '#vvrep-box button{font:inherit;font-size:13px;border-radius:8px;padding:7px 14px;cursor:pointer;border:1px solid var(--line,#ddd);background:var(--card,#fff);color:var(--ink,#111)}' +
    '#vvrep-box button.go{background:var(--ink,#111);color:var(--bg,#fff)}#vvrep-box .hp{position:absolute;left:-9999px}';
  (document.head || document.documentElement).appendChild(css);

  function openForm(card) {
    var c = context(card), old = document.getElementById('vvrep-ov'); if (old) old.remove();
    var ov = document.createElement('div'); ov.id = 'vvrep-ov';
    ov.innerHTML = '<div id="vvrep-box" role="dialog" aria-modal="true" aria-labelledby="vvrep-h"><h3 id="vvrep-h">Report an issue with this word</h3>' +
      '<p class="w0">' + esc(c.word || '') + '</p><p class="sub">' + esc([c.title, c.ref, c.layer].filter(Boolean).join(' · ')) + '</p>' +
      '<label for="vvrep-k">What is wrong?</label><select id="vvrep-k">' + KINDS.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select>' +
      '<label for="vvrep-t">Details</label><textarea id="vvrep-t" placeholder="What should it be? A source or reason helps."></textarea>' +
      '<div class="two"><div><label for="vvrep-n">Name (optional)</label><input id="vvrep-n" autocomplete="name"></div>' +
      '<div><label for="vvrep-e">Email, for a reply (optional)</label><input id="vvrep-e" type="email" autocomplete="email"></div></div>' +
      '<input class="hp" id="vvrep-hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<details><summary>Sent with your report</summary><pre>' + esc(details(c)) + '</pre></details>' +
      '<div class="row"><span class="st" id="vvrep-st"></span><button type="button" id="vvrep-x">Cancel</button><button type="button" class="go" id="vvrep-go">Send</button></div></div>';
    document.body.appendChild(ov);
    var $ = function (id) { return document.getElementById(id); };
    $('vvrep-n').value = ls(NAME_KEY); $('vvrep-e').value = ls(EMAIL_KEY);
    function close() { ov.remove(); document.removeEventListener('keydown', onKey, true); }
    function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
    document.addEventListener('keydown', onKey, true);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    $('vvrep-x').addEventListener('click', close);
    $('vvrep-t').focus();
    $('vvrep-go').addEventListener('click', function () {
      var go = $('vvrep-go'), st = $('vvrep-st'), kind = $('vvrep-k').value, note = $('vvrep-t').value.trim();
      var name = $('vvrep-n').value.trim(), email = $('vvrep-e').value.trim();
      ls(NAME_KEY, name); ls(EMAIL_KEY, email);
      var subject = 'Reading report: ' + (c.word || 'word') + ' — ' + c.title + (c.ref ? ' ' + c.ref : '') + ' (' + kind.split(' (')[0] + ')';
      var message = 'Problem: ' + kind + '\n' + (note ? 'Details: ' + note + '\n' : '') + '\n' + details(c);
      if ($('vvrep-hp').value) { close(); return; }   // a bot filled the hidden field
      go.disabled = true; st.textContent = 'Sending…';
      sendReport({ name: name, email: email, subject: subject, message: message }).then(function () {
        st.textContent = 'Sent — thank you.'; go.style.display = 'none'; $('vvrep-x').textContent = 'Close';
      }).catch(function () {
        // offline or the form service refused: hand the same report to the reader's mail app
        st.textContent = 'Could not send from here — opening your mail app instead.';
        location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent((name ? 'From: ' + name + (email ? ' <' + email + '>' : '') + '\n\n' : '') + message);
        go.disabled = false;
      });
    });
  }

  function decorate(card) {
    if (!card.classList.contains('pinned') || card.querySelector('.vvrep-row')) return;
    var row = document.createElement('div'); row.className = 'vvrep-row';
    row.innerHTML = '<button type="button" title="Tell us what looks wrong on this card">⚑ report an issue with this word</button>';
    row.querySelector('button').addEventListener('click', function (e) { e.stopPropagation(); openForm(card); });
    card.appendChild(row);
  }
  var watched = [];
  function watch(card) {
    if (watched.indexOf(card) >= 0) return; watched.push(card);
    new MutationObserver(function () { decorate(card); }).observe(card, { attributes: true, attributeFilter: ['class'], childList: true });
    decorate(card);
  }
  function scan() { [].forEach.call(document.querySelectorAll('#tip,.gtip'), watch); }
  // the word whose card is being pinned (cards are filled by the page's own click handler, after this capture listener)
  document.addEventListener('click', function (e) {
    var w = e.target.closest && e.target.closest('.w,.gw,.jw');   // .jw = a printed सन्धि word (its card = its पद pieces' cards)
    if (w && !w.closest('#tip,.gtip,#vvrep-ov')) lastWord = w;
  }, true);
  function start() {
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true });   // .gtip is created by the page's script at load
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

// ---- keep an open page up to date (Harsha 2026-11-21): a reading page left open across classes kept showing what it had when it
// was opened (Bṛhad 2.5.19 pratīka colouring, fixed 11-05, still old on a screen on 11-12). Nothing reloads a reading page by itself
// — the service worker only updates in the background. So: on load, note this page's fingerprint in offline.json (build_deploy.js
// §7 "pages": the page + its kv snippets + its lanes + its text's gloss); check again when the tab comes back into view, when the
// browser comes back online and every 15 minutes; when it has changed, reload — but only
//   · once the server really serves the new files (each changed file is fetched afresh and its hash checked: GitHub's CDN can lag),
//   · when nothing would be lost: not while typing (a focused box, or a key in the last 30 s), with a selection, an open popover /
//     notes drawer / ⚙ / dictionary / pinned word card, a share-reading session, a Drive sign-in or sync, or an offline save running,
//   · at most once per hour per page (localStorage vv_autoreload:<url>).
// Before reloading it notes the verse at the top line (and reading mode) in sessionStorage and puts the reader back there after.
// window.__vvUpdate = { state: 'checking' | 'current' | 'waiting' | 'off', src } — ⚙ shows it with the site version.
(function () {
  'use strict';
  if (window.__vvUpdate) return;
  var PAGE = location.pathname.split('/').pop() || '';
  if (!/^reading-.*\.html$/.test(PAGE)) return;
  var BASE = location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, '');
  var HOUR = 3600000, EVERY = 15 * 60000, RETRY = 15000, TYPING = 30000;
  var LS = 'vv_autoreload:' + BASE + PAGE, POS = 'vv_autoreload_pos';
  var U = window.__vvUpdate = { state: 'checking', src: null };
  var m0 = null, lastKey = 0, retryT = null, checking = false;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function manifest() {
    return fetch(BASE + 'offline.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('offline.json ' + r.status); return r.json(); });
  }
  // this page's files in a manifest: { name: hash }
  function filesOf(m) {
    var out = {}, base = PAGE.replace(/^reading-/, '').replace(/\.html$/, ''), key = base.replace(/-\d+$/, ''), t = m.texts && m.texts[key];
    if (!t) return out;
    t.files.forEach(function (r) { if (r[0] === PAGE || r[0] === 'kv-' + base + '.json' || r[0] === 'gloss-' + key + '.json') out[r[0]] = r[2]; });
    (t.parts || []).forEach(function (p) { p.files.forEach(function (r) { if (r[0] === 'lane-' + base + '-' + p.id + '.json') out[r[0]] = r[2]; }); });
    return out;
  }
  function fp(m) { return m && m.pages && m.pages[PAGE] ? m.pages[PAGE][0] : null; }
  function hex10(buf) { return crypto.subtle.digest('SHA-256', buf).then(function (d) { return [].map.call(new Uint8Array(d).slice(0, 5), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }); }
  // fetch each changed file afresh (also refreshes the browser's HTTP cache, so the reload gets these bytes) and check its hash
  function serverReady(m1) {
    var a = filesOf(m0), b = filesOf(m1), changed = Object.keys(b).filter(function (f) { return a[f] !== b[f]; });
    if (!window.crypto || !crypto.subtle) return Promise.resolve(true);
    return Promise.all(changed.map(function (f) {
      return fetch(BASE + f, { cache: 'reload' }).then(function (r) { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); })
        .then(hex10).then(function (h) { return h === b[f]; });
    })).then(function (ok) { return ok.every(Boolean); }, function () { return false; });
  }
  function onScreen(e) {   // laid out AND inside the window (the closed notes drawer is only slid off-screen)
    var r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < window.innerWidth && r.top < window.innerHeight && getComputedStyle(e).visibility !== 'hidden';
  }
  function shown(sel) { return [].some.call(document.querySelectorAll(sel), onScreen); }
  function busy() {
    var a = document.activeElement;
    if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return 'typing';
    if (Date.now() - lastKey < TYPING) return 'typing';
    var s = window.getSelection && window.getSelection(); if (s && !s.isCollapsed && String(s).trim()) return 'selection';
    if ([].some.call(document.querySelectorAll('textarea'), function (t) { return t.value.trim() && onScreen(t); })) return 'unsent text';
    if (shown('.vvr-pop,.vvr-drawer.open,.vvr-sel,#vvset-ov.on,.vvset-dict,#tip.pinned,.gtip.pinned,dialog[open],#vvsync')) return 'open panel';
    if (window.__vvPresenting) return 'share reading';
    if (lsGet('vvsync:auth') || lsGet('vvsync:code')) return 'sign-in';
    if (window.VVSync && VVSync.status && VVSync.status().busy) return 'syncing';
    if (window.VVOffline && VVOffline.busy && VVOffline.busy()) return 'offline save';
    return '';
  }
  function line() { var n = document.getElementById('reading-nav'), b = 0; if (n) { var r = n.getBoundingClientRect(); if (r.bottom > 0) b = r.bottom; } return b + 12; }
  function topAnchor() {
    var y = line(), pick = null, list = [].slice.call(document.querySelectorAll('[id^="v-"]')).filter(function (a) { return a.getClientRects().length > 0; });
    for (var i = 0; i < list.length; i++) { if (list[i].getBoundingClientRect().top <= y) pick = list[i]; else break; }
    pick = pick || list[0];
    return pick ? { id: pick.id, off: Math.round(pick.getBoundingClientRect().top - y) } : null;
  }
  function reloadNow() {
    var at = topAnchor();
    try { sessionStorage.setItem(POS, JSON.stringify({ page: PAGE, id: at && at.id, off: at ? at.off : 0, y: window.scrollY, read: document.documentElement.classList.contains('vv-readmode'), t: Date.now() })); } catch (e) {}
    try { localStorage.setItem(LS, String(Date.now())); } catch (e) {}
    try { history.scrollRestoration = 'manual'; } catch (e) {}
    location.reload();
  }
  function tryReload() {
    clearTimeout(retryT);
    var since = Date.now() - (parseInt(lsGet(LS), 10) || 0);
    if (since < HOUR) { retryT = setTimeout(tryReload, HOUR - since + 1000); return; }
    if (busy()) { retryT = setTimeout(tryReload, RETRY); return; }
    reloadNow();
  }
  function check() {
    if (checking || U.state === 'waiting' || !navigator.onLine) return;
    checking = true;
    manifest().then(function (m1) {
      U.src = m1.src || null;
      if (!m0 || !fp(m0)) { m0 = m1; U.state = fp(m1) ? 'current' : 'off'; return; }
      if (!fp(m1) || fp(m1) === fp(m0)) { U.state = 'current'; return; }
      return serverReady(m1).then(function (ok) {
        if (!ok) return;                       // the CDN still serves the old files — try again at the next check
        U.state = 'waiting'; tryReload();
      });
    }).catch(function () {}).then(function () { checking = false; });
  }

  // after an auto-reload: back to the verse at the top line (lanes and fonts settle after load, so put it back a few times,
  // unless the reader has started moving)
  function restore() {
    var p = null;
    try { p = JSON.parse(sessionStorage.getItem(POS) || 'null'); sessionStorage.removeItem(POS); } catch (e) {}
    try { history.scrollRestoration = 'auto'; } catch (e) {}
    if (!p || p.page !== PAGE || Date.now() - p.t > 120000) return;
    if (p.read) document.documentElement.classList.add('vv-readmode');
    var moved = false, stop = function () { moved = true; };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, stop, { once: true, passive: true }); });
    function put() {
      if (moved) return;
      var a = p.id && document.getElementById(p.id);
      if (a && a.getClientRects().length) window.scrollBy(0, a.getBoundingClientRect().top - line() - p.off);
      else window.scrollTo(0, p.y || 0);
    }
    put(); [300, 1000, 2500].forEach(function (ms) { setTimeout(put, ms); });
  }

  function start() {
    restore();
    document.addEventListener('keydown', function () { lastKey = Date.now(); }, true);
    document.addEventListener('input', function () { lastKey = Date.now(); }, true);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { check(); if (U.state === 'waiting') tryReload(); } });
    window.addEventListener('online', check);
    setInterval(function () { if (!document.hidden) check(); }, EVERY);
    check();
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
