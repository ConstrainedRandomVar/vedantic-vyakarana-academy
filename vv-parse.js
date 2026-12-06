// vv-parse.js — EXPERIMENTAL "🧩 parse this sentence" on bhāṣya reading pages (Harsha 2026-11-29).
// Off by default: ⚙ Settings → Experimental → "🧩 Parse a bhāṣya sentence" (localStorage vv_x_parse = '1'). vv-reader.js loads this file
// only when that is on, and calls VVParse.decorate(menu, range) whenever its selection menu (🖍 highlight · ☆ bookmark) opens.
// The 🧩 item appears ONLY when the selection covers ≥ 2 padas (a joined printed word counts its पद pieces) of bhāṣya, inside one
// sentence (never across a daṇḍa — a .bhd span or a plain-text । / ॥). An analysed sentence opens the panel; an un-analysed one shows a
// disabled "not analysed yet" (trial feedback). Data: parse-<page-base>.json (build_bhasya_parse.js — fidelity-checked against this page).
// Panel = ONE-SCREEN explanation (clauses AS PRINTED with word groups / governor / न-scope shown in place — 2026-11-30, the machine prose order is retired, glosses folded, Sanskrit role tags, meaning — the English line is a running
// translation, class vv-anuvada, hidden on the public site) + the step-by-step practice behind "practise". Tapping a word pins the page's
// own word card (the ONE card, CLAUDE.md #9b). Colours only from the page's named tokens (#9c), so light/dark follow the site theme (#9l).
(function () {
  'use strict';
  if (window.VVParse) return;
  var KEY = 'vv_x_parse';
  function on() { try { if (window.VV_PROFILE && (window.VV_PROFILE.omit || []).indexOf('experimental') >= 0) return false; return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  var PAGE = (location.pathname.split('/').pop() || ''), BASE = PAGE.replace(/^reading-|\.html$/g, '');
  var BH = /:(?::pre:|:post:)?b\d+$|:intro:ib\d+-\d+$/;   // bhāṣya word keys (same rule as the builder)
  var data = null, loading = null;
  function load() {
    if (data || loading) return loading;
    loading = fetch('parse-' + BASE + '.json').then(function (r) { return r.ok ? r.json() : { sentences: {}, keyIndex: {} }; })
      .catch(function () { return { sentences: {}, keyIndex: {} }; }).then(function (d) { data = d; return d; });
    return loading;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------- the selection rule ----------
  function padas(w) { var p = w.querySelector('.bhsp'); return p ? p.textContent.trim().split(/\s+/).filter(Boolean).length : 1; }
  function selWords(range) {
    var host = range.commonAncestorContainer; host = host.nodeType === 3 ? host.parentNode : host;
    if (!host || !host.closest) return [];
    var w0 = host.closest('.w[data-k]'); if (w0) return [w0];
    return [].filter.call(host.querySelectorAll('.w[data-k]'), function (w) { return range.intersectsNode(w); });
  }
  function check(range) {
    var ws = selWords(range); if (!ws.length) return null;
    if (!ws.every(function (w) { return BH.test(w.dataset.k); })) return null;            // mūla words → not this tool
    var n = 0; ws.forEach(function (w) { n += padas(w); }); if (n < 2) return null;     // at least two padas
    if (ws.length > 1) { var r2 = document.createRange(); r2.setStartAfter(ws[0]); r2.setEndBefore(ws[ws.length - 1]); if (/[।॥]/.test(r2.toString())) return null; }   // never across a daṇḍa
    return ws;
  }
  function decorate(menu, range) {
    if (!on() || !menu || menu.querySelector('.vvp-sel')) return;
    var ws = check(range); if (!ws) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'vvp-sel'; b.textContent = '🧩 …'; b.disabled = true; menu.appendChild(b);
    load().then(function (d) {
      var ids = ws.map(function (w) { return d.keyIndex[w.dataset.k]; });
      var id = ids[0];
      if (!id || !ids.every(function (x) { return x === id; })) {
        if (ids.some(Boolean)) { b.remove(); return; }   // spans two analysed sentences without a daṇḍa (verse boundary) → nothing
        b.textContent = '🧩 not analysed yet'; b.title = 'This sentence has no analysis yet (trial: Kena, Kaṭha, Muṇḍaka, Īśa and Gītā 3/6/8/11/13/15).'; return;
      }
      b.disabled = false; b.textContent = '🧩 parse this sentence';
      b.addEventListener('click', function () { menu.remove(); try { getSelection().removeAllRanges(); } catch (e) {} open(id); });
    });
  }

  // ---------- panel ----------
  var CSS = ''
    + '#vvp{position:fixed;top:0;right:0;bottom:0;width:min(46rem,96vw);background:var(--card,#fff);color:var(--ink,#222);z-index:1500;box-shadow:-8px 0 30px rgba(0,0,0,.25);transform:translateX(105%);transition:transform .22s;overflow:auto;padding:0 1.1rem 2rem;box-sizing:border-box;font:16px/1.65 "Noto Serif Devanagari",serif}'
    + '#vvp.open{transform:none}'
    + '#vvp .hd{position:sticky;top:0;background:var(--card,#fff);z-index:2;display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;padding:.65rem 0 .45rem;border-bottom:1px solid var(--line,#ddd);margin-bottom:.5rem}'
    + '#vvp .hd b{color:var(--brand,#d97706);font:700 15px system-ui,sans-serif}#vvp .hd .x{margin-left:auto;font:18px system-ui;border:0;background:none;color:inherit;cursor:pointer}'
    + '#vvp .sm,#vvp .note,#vvp .hint,#vvp .lab{font:13px/1.45 system-ui,sans-serif;color:var(--muted,#6b7280)}#vvp .lab{font-weight:700;font-size:11px;text-transform:uppercase;letter-spacing:.06em}'
    + '#vvp .rep{font:12px system-ui;color:var(--muted);border:1px solid var(--line);background:none;border-radius:6px;padding:.1rem .5rem;cursor:pointer}'
    + '#vvp .cl{border-left:3px solid var(--line);padding:.2rem .7rem;margin:.4rem 0;border-radius:0 8px 8px 0;background:var(--mulatint,transparent)}'
    + '#vvp .cl.main{border-color:var(--brand)}#vvp .cl.quotation{border-color:var(--cite)}#vvp .cl.nominal{border-color:var(--sid)}#vvp .cl.relative,#vvp .cl.correlative{border-color:var(--sam)}'
    + '#vvp .tag{font:11px system-ui;color:var(--card,#fff);background:var(--muted);border-radius:4px;padding:0 .35rem;margin-right:.4rem}'
    + '#vvp .cl.main .tag{background:var(--brand)}#vvp .cl.quotation .tag{background:var(--cite)}#vvp .cl.nominal .tag{background:var(--sid)}#vvp .cl.relative .tag,#vvp .cl.correlative .tag{background:var(--sam)}'
    + '#vvp .xw{display:inline-block;padding:0 .12em;border-radius:4px;cursor:pointer}#vvp .xw.q{color:var(--mula);font-weight:600}#vvp .xw.g{color:var(--import)}#vvp .eqm{color:var(--import);font-weight:700;padding:0 .1em 0 .2em}#vvp .eqof{font-weight:400;font-size:.8em}#vvp .xw.hot{background:var(--tipacc)}'
    + '#vvp .rt{font:11px system-ui;color:var(--card,#fff);background:var(--role);border-radius:4px;padding:0 .3rem;vertical-align:super;margin-left:.1em}'
    + '#vvp .slot{display:inline-flex;flex-direction:column;align-items:center;vertical-align:top;margin:0 .15em}#vvp .slot .sub{font-size:.75em;color:var(--import);line-height:1.2}'
    + '#vvp .elided{font:13px system-ui;color:var(--sid);border:1px dashed var(--sid);border-radius:4px;padding:0 .3rem;margin-left:.3rem}'
    + '#vvp .en{font:14px/1.5 system-ui,sans-serif;color:var(--muted)}#vvp .prose{line-height:2.5}'
    // structure in place (2026-11-30): one underline colour per word group, the kriyā in brand bold, hover = group + governor
    + '#vvp{--grp1:#4f46e5;--grp2:#db2777;--grp3:#65a30d;--grp4:#7c4a1e}'
    + '@media(prefers-color-scheme:dark){:root:not([data-theme=light]) #vvp{--grp1:#a5b4fc;--grp2:#f9a8d4;--grp3:#bef264;--grp4:#e0b48a}}:root[data-theme=dark] #vvp{--grp1:#a5b4fc;--grp2:#f9a8d4;--grp3:#bef264;--grp4:#e0b48a}'
    + '#vvp .xw.g1{border-bottom:2px solid var(--grp1)}#vvp .xw.g2{border-bottom:2px solid var(--grp2)}#vvp .xw.g3{border-bottom:2px solid var(--grp3)}#vvp .xw.g4{border-bottom:2px solid var(--grp4)}'
    + '#vvp .xw.kv{font-weight:700;color:var(--brand)}#vvp .xw.gh{background:var(--tipacc)}#vvp .xw.gv{outline:2px dashed var(--brand);outline-offset:1px}'
    + '#vvp .gl{font:12px/1.4 system-ui,sans-serif;color:var(--muted);margin:.15rem 0 .4rem}#vvp .gl .xw{cursor:default;padding:0 .2em}'
    + '#vvp .steps{display:flex;gap:.3rem;flex-wrap:wrap;margin:.4rem 0}#vvp .steps button{font:13px system-ui;border:1px solid var(--line);background:none;color:inherit;border-radius:999px;padding:.15rem .7rem;cursor:pointer}'
    + '#vvp .steps button.on{background:var(--brand);color:var(--card,#fff);border-color:var(--brand)}'
    + '#vvp .ask{border:1px solid var(--line);border-radius:8px;padding:.5rem .8rem;margin:.5rem 0}#vvp .qq{font-weight:600;margin-top:.35rem}'
    + '#vvp .opt{font:inherit;font-size:.95rem;margin:.15rem;border:1px solid var(--line);background:none;color:inherit;border-radius:6px;padding:0 .5rem;cursor:pointer}'
    + '#vvp .opt.ok{border-color:var(--sid);box-shadow:inset 0 0 0 2px var(--sid)}#vvp .opt.no{border-color:var(--purva);box-shadow:inset 0 0 0 2px var(--purva)}'
    + '#vvp .rq{font:600 12px system-ui;color:var(--card,#fff);background:var(--role);border-radius:4px;padding:.05rem .4rem;margin-right:.3rem}'
    + '#vvp .prac{font:600 14px system-ui;border:1px solid var(--brand);color:var(--card,#fff);background:var(--brand);border-radius:8px;padding:.45rem .9rem;cursor:pointer;margin-top:.5rem}'
    + '#vvp .back{font:13px system-ui;color:var(--brand);cursor:pointer;text-decoration:underline;display:inline-block;margin:.1rem 0 .3rem}'
    + '.vvp-on{outline:2px solid var(--brand,#d97706);outline-offset:2px;border-radius:3px}.vvp-hot{background:var(--tipacc,#a7f3d0)!important}'
    + '.vvr-sel .vvp-sel[disabled]{opacity:.65;cursor:default}'
    + '@media(max-width:640px){#vvp{top:auto;left:0;width:100vw;height:80vh;border-radius:14px 14px 0 0;transform:translateY(105%)}#vvp.open{transform:none}}';
  var panel = null, cur = null, onWords = [];
  function build() {
    if (panel) return panel;
    var st = document.createElement('style'); st.id = 'vvp-css'; st.textContent = CSS; document.head.appendChild(st);
    panel = document.createElement('div'); panel.id = 'vvp'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Parse this sentence');
    panel.innerHTML = '<div class="hd"><b>🧩 parse this sentence</b><span class="sm vvp-ref"></span><span class="sm">· experimental</span>'
      + '<button type="button" class="rep" title="Tell us what looks wrong in this analysis">⚑ something looks wrong</button><button type="button" class="x" title="Close (Esc)">✕</button></div><div class="bd"></div>';
    document.body.appendChild(panel);
    panel.querySelector('.x').addEventListener('click', close);
    panel.querySelector('.rep').addEventListener('click', report);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) close(); });
    // panel word ⇄ page word (shared data-k)
    panel.addEventListener('mouseover', function (e) { var x = e.target.closest('.xw[data-k]'); hot(x ? x.getAttribute('data-k') : null); structHot(x && x.closest('.prose') ? +x.getAttribute('data-n') : 0); });
    panel.addEventListener('mouseout', function (e) { if (e.target.closest('.xw[data-k]')) { hot(null); structHot(0); } });
    document.addEventListener('mouseover', function (e) { if (!panel.classList.contains('open')) return; var w = e.target.closest && e.target.closest('.w[data-k]');
      [].forEach.call(panel.querySelectorAll('.xw.hot'), function (x) { x.classList.remove('hot'); });
      if (w && cur && cur.keys.indexOf(w.dataset.k) >= 0) [].forEach.call(panel.querySelectorAll('.xw[data-k="' + w.dataset.k + '"]'), function (x) { x.classList.add('hot'); }); });
    // tap a panel word → pin the page's own card for that word (the ONE card, #9b)
    panel.addEventListener('click', function (e) { var x = e.target.closest('.xw[data-k]'); if (!x) return; if (x.closest('.prose')) structHot(+x.getAttribute('data-n')); var w = pageWord(x.getAttribute('data-k')); if (!w) return;
      var r = w.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 40) w.scrollIntoView({ block: 'center' }); setTimeout(function () { w.click(); }, 60); });
    return panel;
  }
  function pageWord(k) { return document.querySelector('.w[data-k="' + k.replace(/"/g, '') + '"]'); }
  function hot(k) { onWords.forEach(function (w) { w.classList.remove('vvp-hot'); }); if (!k) return; var w = pageWord(k); if (w) w.classList.add('vvp-hot'); }
  function open(id) {
    var s = data && data.sentences[id]; if (!s) return;
    build(); cur = s;
    onWords.forEach(function (w) { w.classList.remove('vvp-on', 'vvp-hot'); });
    onWords = s.keys.map(pageWord).filter(Boolean); onWords.forEach(function (w) { w.classList.add('vvp-on'); });
    panel.querySelector('.vvp-ref').textContent = s.kind === 'introduction' ? 'introduction' : (s.kind && s.kind !== 'bhāṣya' ? s.kind + ' · ' : 'on ') + s.ref;
    explain(s); panel.classList.add('open'); panel.scrollTop = 0;
  }
  function close() { if (!panel) return; panel.classList.remove('open'); onWords.forEach(function (w) { w.classList.remove('vvp-on', 'vvp-hot'); }); onWords = []; }
  function report() {
    var s = cur, step = panel.querySelector('.steps button.on'), view = panel.querySelector('.vvp-tut') ? 'practice step ' + (step ? step.textContent : '?') : 'explanation';
    var txt = '🧩 parse trial — ' + PAGE + ' · sentence ' + (s ? s.id : '?') + ' · ' + view + '\n«' + (s ? s.text : '') + '»\nWhat looks wrong: ';
    var btn = document.getElementById('rpt-btn'), ta = document.getElementById('rpt-txt');
    if (btn && ta) { btn.click(); setTimeout(function () { ta.value = txt; ta.focus(); ta.setSelectionRange(txt.length, txt.length); }, 50); }
    else alert(txt);
  }

  // ---------- rendering (ported from the reviewed mock-up, work/bhasya-karaka-pilot/build_exercise_demo.js) ----------
  var UPA = { 'अन्तरेण': 'without', 'अन्तरा': 'between / without', 'विना': 'without', 'पृथक्': 'apart from', 'नाना': 'apart from', 'सह': 'together with', 'साकम्': 'together with', 'सार्धम्': 'together with',
    'ऋते': 'except / without', 'अन्यः': 'other than', 'अन्ये': 'other than', 'अन्यत्': 'other than', 'इतरः': 'other than', 'नमः': 'salutation to', 'स्वस्ति': 'well-being to', 'प्रति': 'towards / with regard to', 'अनु': 'after / along', 'अभि': 'towards' };
  var TAGGED = { 'कर्ता': 1, 'कर्म': 1, 'करणम्': 1, 'सम्प्रदानम्': 1, 'तादर्थ्यम्': 1, 'अपादानम्': 1, 'अधिकरणम्': 1, 'हेतुः': 1, 'अवधारणम्': 1, 'समानाधिकरणम्': 1, 'भावलक्षणसप्तमी': 1 };
  var RQ = { 'कर्ता': ['कर्ता', 'who / what does it?'], 'कर्म': ['कर्म', 'what is acted upon?'], 'सम्प्रदानम्': ['सम्प्रदानम्', 'to / for whom?'], 'तादर्थ्यम्': ['तादर्थ्यम्', 'for what purpose?'],
    'करणम्': ['करणम्', 'by what means?'], 'अपादानम्': ['अपादानम्', 'from what?'], 'अधिकरणम्': ['अधिकरणम्', 'where / in what?'], 'हेतुः': ['हेतुः', 'why — for what reason?'],
    'भावलक्षणसप्तमी': ['सति-सप्तमी', 'when / while what happens?'], 'समानाधिकरणम्': ['= same thing', 'what is it said to be?'], 'उपपदविभक्तिः': ['governed word', ''], 'कर्मप्रवचनीययुक्ते द्वितीया': ['governed word', ''] };
  var S;   // current sentence during render
  function tOf(n) { return S.T[n - 1]; }
  function verbless(t) { var c = S.clauses.filter(function (c) { return c.words.indexOf(t.n) >= 0; })[0]; return c && !c.verb; }
  function tagOf(t) {
    if (t.off) return '';   // the model mis-read this word (echo ≠ print): its analysis is not shown
    if (t.role === 'अभिहितकर्ता') return 'क्रिया';
    if (t.refute) return 'निषेधः · “no”';
    if (t.negTo && tOf(t.negTo)) return 'न → ' + tOf(t.negTo).w;   // what this न negates, when that word is not right after it
    if (t.role === 'उपपदम्') return 'उपपदम्' + (UPA[t.w] ? ' · ' + UPA[t.w] : '');
    if (t.role === 'कर्ता' && verbless(t)) return 'उद्देश्यम्';
    return TAGGED[t.role] ? t.role : '';
  }
  function bandIdx() { var seen = {}, out = {}, k = 0; S.T.forEach(function (t) { if (!t.gloss) seen[t.band] = (seen[t.band] || 0) + 1; }); Object.keys(seen).forEach(function (b) { if (seen[b] > 1) out[b] = (k++ % 4) + 1; }); return out; }
  function word(t, o) {
    o = o || {}; var lab = o.role ? o.role(t) : '';
    var cls = (t.quote ? ' q' : '') + (t.gloss ? ' g' : '') + (o.st && t.grp ? ' g' + (((t.grp - 1) % 4) + 1) : '') + (o.st && S.kv && S.kv[t.n] ? ' kv' : '');
    return '<span class="xw' + cls + '" data-k="' + esc(t.k) + '" data-n="' + t.n + '"' + (t.off ? ' title="analysis not shown for this word"' : '') + '>' + esc(t.w) + (lab ? '<span class="rt">' + esc(lab) + '</span>' : '') + '</span>';
  }
  function slotHtml(t, o) {
    var gl = S.T.filter(function (x) { return x.gloss && x.slot === t.n; }); if (!gl.length) return word(t, o);
    return '<span class="slot"><span>' + word(t, o) + '</span><span class="sub">= ' + gl.map(function (g) { return esc(g.w); }).join(' = ') + '</span></span>';
  }
  function line(ns, fold, o) { return ns.map(tOf).filter(Boolean).filter(function (t) { return !(fold && t.gloss); }).map(function (t) { return fold ? slotHtml(t, o) : word(t, o); }).join(' '); }
  function asPrinted(c) { return c.words.slice().sort(function (a, b) { return a - b; }); }   // always printed order (prose re-ordering retired 2026-11-30)
  function kvSet(s) { var o = {}; s.clauses.forEach(function (c) { if (c.verb) { o[c.verb] = 1; (c.neg || []).forEach(function (n) { o[n] = 1; }); } }); return o; }
  // hover / tap a panel word: light its word group and outline the word it depends on (its governor)
  function structHot(n) {
    if (!panel) return; [].forEach.call(panel.querySelectorAll('.prose .xw.gh,.prose .xw.gv'), function (x) { x.classList.remove('gh', 'gv'); });
    var t = n && S && tOf(n); if (!t) return;
    var mark = function (m, c) { [].forEach.call(panel.querySelectorAll('.bd .prose .xw[data-n="' + m + '"]'), function (x) { x.classList.add(c); }); };
    if (t.grp) S.T.forEach(function (u) { if (u.grp === t.grp) mark(u.n, 'gh'); }); else mark(t.n, 'gh');
    if (t.gov > 0) mark(t.gov, 'gv');
  }
  // glosses inline: «= gloss» only when the word it explains is the word shown right before it (or an earlier gloss of that word);
  // otherwise the chip names the word it glosses — «=(X) gloss» — so «=» never points at the wrong word (review 3)
  function printed(ns) {
    var ts = ns.map(tOf).filter(Boolean);
    return ts.map(function (t, i) {
      if (!t.gloss) return word(t, { role: tagOf, st: true });
      var prev = i > 0 ? ts[i - 1] : null, adj = prev && (prev.n === t.slot || prev.n === t.gov || (prev.gloss && prev.slot === t.slot));
      var head = tOf(t.slot) || tOf(t.gov);
      return '<span class="eqm">=' + (adj || !head ? '' : '<span class="eqof">(' + esc(head.w) + ')</span>') + '</span>' + word(t, { st: true });
    }).join(' ');
  }
  function clauseBox(c, inner, en) { return '<div class="cl ' + esc(c.type) + '"><span class="tag">' + esc(c.type) + (c.sub ? ' → ' + c.sub : '') + '</span>' + inner + (c.elided.length ? '<span class="elided">+ ' + esc(c.elided.join(', ')) + '</span>' : '') + (en && c.gloss ? '<div class="en vv-anuvada">' + esc(c.gloss) + '</div>' : '') + '</div>'; }

  function explain(s) {
    S = s; var bd = panel.querySelector('.bd'), h = '';
    // ORDER: always exactly as printed (the machine prose order was retired 2026-11-30 after six reviews: every misleading case came from moving
    // words). Structure is shown in place instead: word groups, the kriyā, «न → X», governor on hover. Glosses inline, marked «= …».
    S.kv = kvSet(s);
    h += '<div class="note" style="margin:.1rem 0 .3rem">Each box is one clause, its words exactly as printed, with the role of the main words. <span style="color:var(--import)">= …</span> is the commentator’s gloss of the word before it. Tap a word for its card.</div>'
      + '<div class="gl"><span class="xw kv">kriyā</span> the verb (with its own न) · <span class="xw g1">same</span> <span class="xw g1">colour</span> = one phrase (describing words with their noun) · point at a word: its phrase lights up and <span class="xw gv">the word it depends on</span> is outlined</div>';
    s.clauses.forEach(function (c) { h += clauseBox(c, '<div class="prose">' + printed(asPrinted(c)) + '</div>', true); });
    if (s.conj) { var ok = s.conj.opts ? (s.conj.opts.filter(function (o) { return o[1]; })[0] || [''])[0] : '';
      h += '<div class="note" style="margin:.3rem 0">' + esc(s.conj.note || ((s.conj.q || '').replace(/ — .*$/, '') + ' joins ' + ok)) + '</div>'; }
    // MACHINE ANVAYA (2026-12-06, Harsha): folded, labelled, opt-in — the printed boxes above stay the text. Only sentences whose machine anvaya
    // passed every code check carry s.anv (build_bhasya_parse.js); a clause the checks left alone is shown as printed.
    if (s.anv) h += '<details class="vvp-anv" style="margin:.5rem 0"><summary class="hint" style="cursor:pointer">🔀 machine anvaya (prose order) — may mislead</summary>'
      + '<div class="prose" style="margin:.3rem 0">' + s.anv.map(function (ws) { return ws.map(function (n) { var t = tOf(n); return t ? esc(t.w) : ''; }).join(' '); }).join(' <span class="sm">‖</span> ') + '</div>'
      + '<p class="note">The same words re-ordered into prose order by a machine, clause by clause. It passed automatic checks but is not reviewed sentence by sentence — the boxes above are the text as printed. ⚑ tells us where it misleads.</p></details>';
    var vcl = s.clauses.filter(function (c) { return c.verb; });
    if (vcl.length) {
      h += '<details style="margin:.6rem 0"><summary class="hint" style="cursor:pointer">✔ check yourself — which word is the kriyā?</summary>';
      vcl.forEach(function (c) { var neg = c.neg && c.neg.length ? 'न ' : '';
        var ws = c.words.map(tOf).filter(function (t) { return t && !t.gloss && ['प्रतिषेधः', 'समुच्चयद्योतकः'].indexOf(t.role) < 0; });
        h += '<div style="margin:.3rem 0"><span class="lab">clause ' + c.id + '</span> ' + ws.map(function (t) { return '<button type="button" class="opt" data-ok="' + (t.n === c.verb) + '">' + esc(t.n === c.verb ? neg + t.w : t.w) + '</button>'; }).join('') + '</div>'; });
      h += '</details>';
    }
    h += '<button type="button" class="prac">🎯 practise parsing this sentence, step by step →</button>';
    h += '<p class="note" style="margin-top:1rem">Machine analysis (trial), not yet reviewed — use it as a guide. ⚑ tells us where it is wrong.</p>';
    bd.innerHTML = h;
    bd.querySelector('.prac').addEventListener('click', function () { tutorial(s, 1); });
  }

  var STEPS = ['1 · पदच्छेदः', '2 · set the glosses aside (=)', '3 · clauses', '4 · find the kriyā', '5 · ask the questions', '6 · structure + meaning'];
  function tutorial(s, step) {
    S = s; var bd = panel.querySelector('.bd');
    bd.innerHTML = '<div class="vvp-tut"><a class="back">← back to the explanation</a><div class="steps">' + STEPS.map(function (x, i) { return '<button type="button" data-s="' + (i + 1) + '">' + x + '</button>'; }).join('') + '</div><div class="body"></div></div>';
    bd.querySelector('.back').addEventListener('click', function () { explain(s); });
    [].forEach.call(bd.querySelectorAll('.steps button'), function (b) { b.addEventListener('click', function () { renderStep(+b.getAttribute('data-s')); }); });
    renderStep(step);
  }
  function renderStep(step) {
    var el = panel.querySelector('.vvp-tut .body'), all = S.T.map(function (t) { return t.n; });
    if (step === 1) el.innerHTML = '<div class="lab">words separated (पदच्छेदः)</div><div>' + line(all, false) + '</div>';
    if (step === 2) el.innerHTML = '<div class="lab">each gloss folded under the word it explains</div><div style="line-height:2.6">' + line(all, true) + '</div><p class="note">' + S.T.filter(function (t) { return t.gloss; }).length + ' words are the commentator’s glosses. Read only the top line: that is the skeleton he is explaining.</p>';
    if (step === 3) el.innerHTML = '<div class="lab">the clauses (one kriyā, or one “X is Y”, each)</div>' + S.clauses.map(function (c) { return clauseBox(c, line(c.words, true), false); }).join('');
    if (step === 4 || step === 5) { el.innerHTML = ask(step === 4); }
    if (step === 6) { S.kv = kvSet(S); el.innerHTML = '<div class="lab">structure and meaning — words as printed; one colour = one phrase; point at a word to see what it depends on</div>' + S.clauses.map(function (c) { return clauseBox(c, '<div class="prose">' + printed(asPrinted(c)) + '</div>', true); }).join(''); }
    [].forEach.call(panel.querySelectorAll('.vvp-tut .steps button'), function (b) { b.classList.toggle('on', +b.getAttribute('data-s') === step); });
  }
  function ask(verbOnly) {
    var h = '';
    S.clauses.forEach(function (c) {
      var PART = ['प्रतिषेधः', 'समुच्चयद्योतकः'];
      var ws = c.words.map(tOf).filter(function (t) { return t && !t.gloss && PART.indexOf(t.role) < 0 && ['ह', 'वै', 'एव', 'इव', 'इति'].indexOf(t.w) < 0; });
      var v = c.verb ? tOf(c.verb) : null, neg = v && c.neg && c.neg.length ? 'न ' : '';
      h += '<div class="ask"><div class="lab">clause ' + c.id + '</div><div>' + line(c.words, true) + '</div>';
      if (c.verbHidden) h += '<div class="hint">(the analysis of this clause’s verb is not shown — the machine mis-read the word)</div>';
      else if (v) h += '<div class="qq">Which word is the kriyā (verb)?</div>' + ws.map(function (t) { return '<button type="button" class="opt" data-ok="' + (t.n === v.n) + '">' + esc(t.n === v.n ? neg + t.w : t.w) + '</button>'; }).join('') + (neg ? '<div class="hint">न belongs to the kriyā: the clause says this does NOT happen.</div>' : '');
      else h += '<div class="qq">No finite verb here — what is understood? <span class="elided">' + esc(c.elided.join(', ') || 'अस्ति') + '</span></div>';
      if (!verbOnly) c.qs.forEach(function (n) {
        var t = tOf(n), q = (t.q || '').replace(/\?$/, ''); if (!q) return;
        var gl = S.T.filter(function (x) { return x.gloss && x.slot === t.n; }).map(function (x) { return x.n; });
        var gw = t.gov > 0 ? tOf(t.gov) : null, viaGov = (t.role === 'उपपदविभक्तिः' || t.role === 'कर्मप्रवचनीययुक्ते द्वितीया') && gw, subj = t.role === 'समानाधिकरणम्' && gw ? gw.w : '';
        var vv = v ? neg + v.w : (c.elided[0] || 'अस्ति');
        var qtext = subj ? esc(subj) + ' ' + esc(q) : viaGov ? esc(q) + ' ' + esc(gw.w) : esc(q) + ' ' + esc(vv);
        var rq = RQ[t.role] || [t.role, ''], hint = rq[1];
        if (viaGov) hint = (UPA[gw.w] ? '“' + gw.w + '” = ' + UPA[gw.w] + ' — ' : '') + 'which word does “' + gw.w + '” govern?';
        if (t.role === 'कर्ता' && v && v.voice === 'कर्मणि') hint = 'by whom? (passive verb — the doer is in तृतीया)';
        if (t.role === 'कर्म' && v && v.voice === 'कर्मणि') hint = 'what is acted upon? (passive verb — the object is in प्रथमा)';
        if (t.role === 'कर्ता' && !v) hint = 'what is the sentence about?';
        if (v && v.mean && v.voice !== 'कर्मणि') { var m = v.mean.replace(/^(I shall|we shall|they would|he would|it would|I|we|they|he|she|it|you)\s+/i, ''); if (t.role === 'कर्ता') hint = 'who / what ' + m + '?'; if (t.role === 'कर्म') hint = m + ' — what?'; }
        if (neg && !viaGov && !subj && !/\bnot\b/.test(hint)) { var h2 = hint.replace(/\b(is|are|was|were|can|does|do|will|would)\b/, '$1 not'); hint = h2 !== hint ? h2 : hint + ' (negated — न)'; }
        h += '<div class="qq"><span class="rq">' + esc(rq[0]) + '</span> ' + qtext + '? <span class="hint">' + esc(hint) + '</span></div>' + ws.map(function (o) { return '<button type="button" class="opt" data-ok="' + (o.n === t.n || gl.indexOf(o.n) >= 0) + '">' + esc(o.w) + '</button>'; }).join('');
      });
      h += '</div>';
      if (!verbOnly && S.conj && S.conj.after === c.id && S.conj.opts) h += '<div class="ask"><div class="lab">the connective</div><div class="qq">' + esc(S.conj.q) + '</div>' + S.conj.opts.map(function (o) { return '<button type="button" class="opt" data-ok="' + o[1] + '">' + esc(o[0]) + '</button>'; }).join('') + '</div>';
    });
    return h;
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#vvp .opt'); if (!b) return; b.classList.add(b.getAttribute('data-ok') === 'true' ? 'ok' : 'no'); });

  window.VVParse = { decorate: decorate, open: function (id) { load().then(function () { open(id); }); }, check: check, enabled: on };
  if (on()) load();
})();
