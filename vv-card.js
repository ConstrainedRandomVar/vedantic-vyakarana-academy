// vv-card.js — THE word gloss card shell for every reading view (CLAUDE.md #9b, 2026-11-23 stage H, Harsha's OK on PLANS
// «Pratīka buckets» batch 4 (g)). One function draws the stacked card: headword .tw · green-italic meaning .tm · labelled rows in
// ONE fixed order · the samāsa peel below the separator line. Before this file each renderer carried its own copy of the shell
// (build_unified #tip mulaHtml + its bhāṣya / ṭīkā branches, build_vc_reading_view html(d), vc_bhashya_render .gtip card,
// the PD-ṭīkā proof page's thtml, vs_build_reading tipHtml) — six copies that could drift apart.
//
// UMD: the browser gets window.VVCard (pages load <script src="vv-card.js">); Node gets module.exports (vs_build_reading.js renders
// its cards at BUILD time with the same function, so the Vicārasāgara page needs no copy of the shell either).
//
//   VVCard.html(d, o) → card HTML (string). Values must already be HTML-safe (a build-time escaped table, e.g. the ṭīkā lanes' GT).
//   VVCard.text(d, o) → the same card from PLAIN-TEXT values: every text field is escaped here, once (& < > ") — the mūla/bhāṣya
//     JSON tables, the commentary data-* attributes and the Vicārasāgara build all come this way (2026-11-24 round 8 stage S: before,
//     VS escaped at build time while the browser families inserted their raw text — one rule now, in this file).
//   d (each row only when its value is truthy, in this ONE order — #9b):
//     w        headword                      → <div class="tw">          (omitted when empty)
//     mng      meaning (English)             → <div class="tm">
//     p        पदच्छेद (sandhi split)         → row पदच्छेद
//     lemLabel+lem  the धातुः row (only when lemLabel === 'धातुः')
//     dnote    why this dhātu                → row टिप्पणी
//     g        source grammar                → row व्याकरणम्              (o.gLabel: another label — ONLY the PD-ṭīkā proof page,
//                                                                         analysis-data, not deployed; Harsha 2026-11-24: leave it)
//     pbh      पाठभेद / पाठदोष note          → row ⚑ पाठः                 (always here, right after व्याकरणम्)
//     (o.kv)   the व्युत्पत्तिः row, already rendered by the page's kvrow() (kosha_vyutpatti.js) — inserted here
//     role, sutra   kāraka (+ its सूत्र)     → row kāraka
//     sam      samāsa category               → row samāsa
//     note     ⚑ a source note               → row ⚑                     (wherever the data has one)
//     peel     [lines] samāsa peel           → <div class="peel"> lines joined by <br>
//     rows     [[label, value], …] further labelled rows (the monographs' term cards: group, passages, source …)
//     xq       [href, label] a cross-text link → row <a class="xqrow">
//   VVCard.row(label, value) → one labelled row (a page that inserts a row into a drawn card). VVCard.esc(s) → s escaped.
//   The jump rows (→ मूलम् / → भाष्यम् …) are appended by each page after the card, as before.
//
// Proof that a switched family renders exactly what it rendered before: proof_vv_card.mjs (headless Chrome, every carded word of
// every page, old build vs new build, light + dark, every पद/सन्धि and view state). Gate: assert_reading_conventions.js C12.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VVCard = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function row(lb, v) { return '<div class="row"><span class="lb">' + lb + '</span> ' + v + '</div>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function html(d, o) {
    o = o || {};
    var h = d.w ? '<div class="tw">' + d.w + '</div>' : '';
    if (d.mng) h += '<div class="tm">' + d.mng + '</div>';
    if (d.p) h += row('पदच्छेद', d.p);
    if (d.lemLabel === 'धातुः' && d.lem) h += row('धातुः', d.lem);
    if (d.dnote) h += row('टिप्पणी', d.dnote);
    if (d.g) h += row(o.gLabel || 'व्याकरणम्', d.g);
    if (d.pbh) h += row('⚑ पाठः', d.pbh);
    if (o.kv) h += o.kv;
    if (d.role || d.sutra) h += row('kāraka', (d.role || '—') + (d.sutra ? ' <span class="lb">सूत्र</span> ' + d.sutra : ''));
    if (d.sam) h += row('samāsa', d.sam);
    if (d.note) h += row('⚑', d.note);
    if (d.peel && d.peel.length) h += '<div class="peel">' + d.peel.join('<br>') + '</div>';
    if (d.rows) for (var i = 0; i < d.rows.length; i++) if (d.rows[i] && d.rows[i][1]) h += row(d.rows[i][0], d.rows[i][1]);
    if (d.xq) h += '<div class="row"><a class="xqrow" href="' + d.xq[0] + '">' + d.xq[1] + '</a></div>';
    return h;
  }
  // plain-text values → escaped once, then the same card
  var TEXT = ['w', 'mng', 'p', 'lem', 'dnote', 'g', 'pbh', 'role', 'sutra', 'sam', 'note'];
  function text(d, o) {
    var e = {}, k;
    for (k in d) if (Object.prototype.hasOwnProperty.call(d, k)) e[k] = d[k];
    for (var i = 0; i < TEXT.length; i++) if (e[TEXT[i]]) e[TEXT[i]] = esc(e[TEXT[i]]);
    if (e.peel && e.peel.length) e.peel = e.peel.map(esc);
    if (e.rows) e.rows = e.rows.map(function (r) { return [esc(r[0]), r[1] ? esc(r[1]) : r[1]]; });
    if (e.xq) e.xq = [esc(e.xq[0]), esc(e.xq[1])];
    return html(e, o);
  }
  // ---- सन्धि words (2026-12-06, Harsha: one mūla line per mode). In सन्धि mode the verse shows ONLY its printed lines (.vjoin); the पद
  // words (.vpada .w — cards, jump targets, ⚑ notes) are hidden there but stay in the page. Each printed word is a .jw whose data-pk lists
  // its पद pieces in order (data-k, or '#'+id for an unanalysed prakaraṇa anchor) — written at build time by sandhi_words.js from the
  // central sandhi library. Browser-only helpers (no DOM access at load):
  //   pieces(jw)  → the पद elements inside a printed word, in order
  //   jwOf(el)    → the printed word holding the पद element el (or null: no clean cut / no सन्धि line)
  //   stack(list) → several cards in the ONE card box, in order, a dashed line between (#9b)
  function vjoinOf(vp) { var p = vp && vp.previousElementSibling; return p && p.classList && p.classList.contains('vjoin') ? p : null; }
  function pieces(j) {
    var vj = j && j.closest && j.closest('.vjoin'), vp = vj && vj.nextElementSibling, out = [];
    if (!vp || !vp.classList.contains('vpada')) return out;
    var hs = String(j.getAttribute('data-pk') || '').split('|'), all = null;
    for (var i = 0; i < hs.length; i++) { var h = hs[i], e = null; if (!h) continue;
      if (h.charAt(0) === '#') { e = document.getElementById(h.slice(1)); if (e && !vp.contains(e)) e = null; }
      else { all = all || vp.querySelectorAll('[data-k]'); for (var k = 0; k < all.length; k++) if (all[k].getAttribute('data-k') === h) { e = all[k]; break; } }
      if (e) out.push(e); }
    return out;
  }
  function jwOf(el) {
    var vp = el && el.closest && el.closest('.vpada'), vj = vjoinOf(vp); if (!vj) return null;
    var h = el.getAttribute('data-k') || (el.id ? '#' + el.id : ''); if (!h) return null;
    var js = vj.querySelectorAll('.jw');
    for (var i = 0; i < js.length; i++) if (('|' + js[i].getAttribute('data-pk') + '|').indexOf('|' + h + '|') >= 0) return js[i];
    return null;
  }
  function stack(list) { var o = []; for (var i = 0; i < list.length; i++) if (list[i]) o.push(list[i]); return o.join('<div class="jwsep"></div>'); }
  // the element to scroll to / flash for a target el: el itself when it is on screen; a hidden पद word (सन्धि mode) → the printed word
  // holding it, else its whole सन्धि verse. Used by every jump, the sync follower and the search/insearch landings.
  if (typeof window !== 'undefined') window.__vvShown = function (el) {
    if (!el || el.offsetParent !== null) return el;
    var vp = el.closest && el.closest('.vpada'), vj = vjoinOf(vp);
    if (!vj || vj.offsetParent === null) return el;
    return jwOf(el) || vj;
  };
  return { html: html, text: text, row: row, esc: esc, pieces: pieces, jwOf: jwOf, stack: stack, version: 3 };
});
