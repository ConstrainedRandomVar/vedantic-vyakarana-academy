'use strict';
// tool-translit.js — the script converter's engine + page wiring (tool-translit.html, 2026-12-06).
// It owns NO transliteration table: Devanāgarī→IAST is translit.js (d2iast, the reading pages' engine); IAST/ITRANS→Devanāgarī
// and the ITRANS table are lib/sanskrit-search.js (iastToDeva / itransToDeva / TABLES). Devanāgarī→ITRANS walks the text with the
// search engine's own ITRANS table read backwards (one preferred spelling per letter, chosen below by KEY, never by value).
// Every conversion goes through Devanāgarī: X → देवनागरी → Y. Node: require('./tool-translit.js').make(d2iast, SanskritSearch).
(function (root) {
  function make(d2iast, S) {
    var T = S.TABLES.itrans, VIR = '्';
    // च is written ch (Harsha's own spelling: pa~nchakosha, chinute; c also reads as च), छ Ch.
    // the preferred ITRANS spelling of each letter (keys of the search engine's table; the value is looked up, not retyped)
    var CK = ['k', 'kh', 'g', 'gh', '~N', 'ch', 'Ch', 'j', 'jh', '~n', 'T', 'Th', 'D', 'Dh', 'N', 't', 'th', 'd', 'dh', 'n', 'p', 'ph', 'b', 'bh', 'm',
      'y', 'r', 'l', 'v', 'sh', 'Sh', 's', 'h', 'L'];
    var VK = ['a', 'A', 'i', 'I', 'u', 'U', 'RRi', 'RRI', 'LLi', 'e', 'ai', 'o', 'au'];
    var SK = ['M', 'H', '.a', '.n'];
    var RC = {}, RV = {}, RM = {}, RS = {};
    CK.forEach(function (k) { if (!T.C[k]) throw new Error('tool-translit: no ITRANS consonant ' + k); RC[T.C[k]] = k; });
    VK.forEach(function (k) { if (!T.V[k]) throw new Error('tool-translit: no ITRANS vowel ' + k); RV[T.V[k][0]] = k; if (T.V[k][1]) RM[T.V[k][1]] = k; });
    SK.forEach(function (k) { if (!T.SIGN[k]) throw new Error('tool-translit: no ITRANS sign ' + k); RS[T.SIGN[k]] = k; });
    // ॡ / ॣ (vocalic long ḷ) have no key in the engine's table; written LLI (the standard ITRANS spelling), which the table can't read back
    RV['ॡ'] = 'LLI'; RM['ॣ'] = 'LLI';
    function d2itrans(s) {
      var o = '';
      for (var i = 0; i < s.length; i++) {
        var ch = s[i], c = RC[ch];
        if (c !== undefined) { o += c; var nx = s[i + 1]; if (nx === VIR) i++; else if (RM[nx] !== undefined) { o += RM[nx]; i++; } else o += 'a'; }
        else if (RV[ch] !== undefined) o += RV[ch];
        else if (RS[ch] !== undefined) o += RS[ch];
        else if (ch >= '०' && ch <= '९') o += String.fromCharCode(ch.charCodeAt(0) - 0x966 + 48);
        else if (ch === VIR) { /* stray */ }
        else o += ch;
      }
      return o;
    }
    // detection: a Devanāgarī LETTER (vowel/consonant — daṇḍas, digits and accents don't count) → देवनागरी; an IAST diacritic
    // (or m̐ / an ISO-15919 ring) → IAST; else ITRANS (pure ASCII).
    var DEVLETTER = /[ऄ-हक़-ॡॲ-ॿ]/, ROMANX = /m\u0310|[rRlL]\u0325/;
    function detect(s) { return DEVLETTER.test(s) ? 'dev' : (S.TABLES.IAST_DIACRITICS.test(s) || ROMANX.test(s)) ? 'iast' : 'itrans'; }
    function toDev(s, from) {
      if (from === 'dev') return s;
      if (from === 'iast') {   // m̐ (candrabindu) and the curly apostrophe are not in the engine's IAST table — carried through it here
        s = s.normalize('NFC').replace(/[\u2019\u02BC]/g, "'").replace(/[mM]\u0310/g, '\uE000');
        return S.iastToDeva(s).replace(/\uE000/g, 'ँ').replace(/।।/g, '॥');
      }
      return S.itransToDeva(s).replace(/।।/g, '॥');
    }
    function fromDev(d, to) { return to === 'iast' ? d2iast(d) : to === 'itrans' ? d2itrans(d) : d; }
    function convert(s, from, to) { var f = from && from !== 'auto' ? from : detect(s); return { from: f, text: f === to ? s : fromDev(toDev(s, f), to) }; }
    return { detect: detect, convert: convert, d2itrans: d2itrans, toDev: toDev };
  }
  if (typeof module === 'object' && module.exports) { module.exports = { make: make }; return; }
  if (typeof document === 'undefined') return;
  // ---- page wiring ----
  var E = make(root.VVTranslitCore.d2iast, root.SanskritSearch);
  var $ = function (id) { return document.getElementById(id); };
  var inp = $('in'), out = $('out'), from = $('from'), to = $('to'), det = $('det'), copy = $('copy');
  var NAME = { dev: 'देवनागरी', iast: 'IAST', itrans: 'ITRANS' }, K = 'vv_translit';
  try { var st = JSON.parse(localStorage.getItem(K) || '{}'); if (st.to && NAME[st.to]) to.value = st.to; if (st.from && (st.from === 'auto' || NAME[st.from])) from.value = st.from; } catch (e) {}
  function run() {
    var s = inp.value, r = E.convert(s, from.value, to.value);
    out.value = r.text;
    det.textContent = from.value === 'auto' ? (s.trim() ? '→ ' + NAME[r.from] : '') : '';
  }
  function save() { try { localStorage.setItem(K, JSON.stringify({ from: from.value, to: to.value })); } catch (e) {} }
  inp.addEventListener('input', run);
  from.addEventListener('change', function () { save(); run(); });
  to.addEventListener('change', function () { save(); run(); });
  copy.addEventListener('click', function () {
    var done = function () { copy.textContent = 'Copied'; copy.classList.add('done'); setTimeout(function () { copy.textContent = 'Copy'; copy.classList.remove('done'); }, 1400); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.value).then(done, function () { out.select(); document.execCommand('copy'); done(); });
    else { out.select(); document.execCommand('copy'); done(); }
  });
  $('theme').addEventListener('click', function () {   // the head script (build_deploy THEME_JS) saves the flip as the site-wide choice
    var d = document.documentElement, cur = d.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    d.setAttribute('data-theme', cur === 'dark' ? 'light' : 'dark');
  });
  run();
})(typeof window !== 'undefined' ? window : this);

