'use strict';
/*
 * reading-nav.js — THE ONE shared cascading verse-navigator for the whole app.
 * ============================================================================
 * A single source of truth (LEVELS + cascade logic + rendering) used by BOTH:
 *   1. the static svādhyāya reading pages (मनन bhāṣya + पदार्थ mūla) — via nav.js's buildNav,
 *      which now emits a container + calls ReadingNav.mount(...) at runtime; and
 *   2. the in-app "read-a-verse" picker (app.js renderReadingPicker).
 * Fix the chapter/verse scheme HERE and it percolates to every page — no per-surface drift/creep.
 *
 * UMD: works as a browser global (window.ReadingNav) AND a Node require() (nav.js / build tooling).
 *
 * API
 *   ReadingNav.LEVELS                       // { slug: [level-label, ...] }  (per-text native divisions)
 *   ReadingNav.levelsFor(slug, refs)        // -> [labels]; falls back by ref-depth for an unlisted text
 *   ReadingNav.comps(ref, nlev)             // -> ref split into nlev comps (extra trailing comps folded into last)
 *   ReadingNav.optionsFor(refs, nlev, L, prefix)  // -> distinct options at level L under `prefix`
 *   ReadingNav.STYLE                        // the navbar <style> text (injected once per page)
 *   ReadingNav.mount(container, opts)       // render cascading <select>s + wire cascade & selection
 *
 * mount(container, {
 *   slug,                 // text slug (LEVELS key)
 *   refs,                 // ORDERED array of every ref in the text, e.g. ["1.1.1","1.1.2", ...]
 *   curRef,               // optional: pre-select this ref
 *   mode,                 // 'jump' (reading pages) | 'callback' (picker)
 *   pageByRef, curFile,   // 'jump' mode only: {ref:file} + this page's file → same-page scroll or cross-page #v-<ref>
 *   onSelect,             // called with (ref) whenever the selection changes (both modes)
 * })  ->  { getRef(), setRef(ref), refresh() }
 */
(function (root, factory) {
  const mod = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = mod;   // Node (nav.js, tooling)
  if (typeof window !== 'undefined') window.ReadingNav = mod;                   // browser global
})(this, function () {

  // Level labels per text — MUST span the full ref depth (uniform depth per text). Single source; keep this
  // the only copy. (Was duplicated in nav.js; nav.js now imports it from here.)
  const LEVELS = {
    Gita: ['अध्याय', 'श्लोक'], Isha: ['अध्याय', 'मन्त्र'], Kena: ['खण्ड', 'मन्त्र'], Kena_pada: ['खण्ड', 'मन्त्र'], Kena_vakya: ['खण्ड', 'मन्त्र'],
    Kathaka: ['अध्याय', 'वल्ली', 'मन्त्र'], Prashna: ['प्रश्न', 'मन्त्र'], Mundaka: ['मुण्डक', 'खण्ड', 'मन्त्र'],
    Mandukya: ['प्रकरण', 'मन्त्र'], Aitareya: ['अध्याय', 'खण्ड', 'मन्त्र'], Chandogya: ['अध्याय', 'खण्ड', 'मन्त्र'],
    Kaivalya: ['अध्याय', 'मन्त्र'],   // refs 1.N like Isha (the print has no division)
    Mahanarayana: ['अनुवाक', 'मन्त्र'],   // refs anuvāka.block (ĀSS 36 Drāviḍa 64 anuvākas; blocks numbered by us)
    Taitiriya: ['वल्ली', 'अनुवाक', 'मन्त्र'], Brha: ['अध्याय', 'ब्राह्मण', 'मन्त्र'], BS: ['अध्याय', 'पाद', 'सूत्र'],
    VC: ['श्लोक'], PD: ['अध्याय', 'श्लोक'], AB: ['श्लोक'], UPS: ['श्लोक'], SAD: ['श्लोक'], Vicharasagara: ['तरङ्ग', 'आवर्त'],
    ABD: ['अध्याय', 'श्लोक'],   // Advaita Bodha Dīpikā (English): chapter · printed verse number (the Introductory's 1–6 run on into ch. I)
  };
  const FALLBACK = ['भाग', 'उप', 'क्रम', 'मन्त्र'];

  // TEXT NAMES — THE ONE table of what each text is called in the sticky locator (full name on wide screens, a standard scholarly
  // abbreviation on phones ≤640px) and in the in-text search's result refs («क.उ. १।२।९», vv-insearch.js). Keyed by the LEVELS key
  // (the slug the page mounts with); `out` = the reading-view file slug (reading-<out>[-N].html) so a consumer that only knows the
  // file can look it up too (nameFor accepts either). A text not listed shows NO label — never a guessed one. A new text = one line.
  // (Swamiji 2026-12-06 batch: "use standard conventions".)
  const TEXT_NAMES = {
    Isha: { out: 'isha', full: 'ईशावास्योपनिषत्', abbr: 'ई.उ.' },
    Kena: { out: 'kena', full: 'केनोपनिषत्', abbr: 'के.उ.' },
    Kathaka: { out: 'kathaka', full: 'कठोपनिषत्', abbr: 'क.उ.' },
    Prashna: { out: 'prashna', full: 'प्रश्नोपनिषत्', abbr: 'प्र.उ.' },
    Mundaka: { out: 'mundaka', full: 'मुण्डकोपनिषत्', abbr: 'मु.उ.' },
    Mandukya: { out: 'mandukya', full: 'माण्डूक्योपनिषत्', abbr: 'मा.उ.' },
    Taitiriya: { out: 'taitiriya', full: 'तैत्तिरीयोपनिषत्', abbr: 'तै.उ.' },
    Aitareya: { out: 'aitareya', full: 'ऐतरेयोपनिषत्', abbr: 'ऐ.उ.' },
    Chandogya: { out: 'chandogya', full: 'छान्दोग्योपनिषत्', abbr: 'छा.उ.' },
    Brha: { out: 'brha', full: 'बृहदारण्यकोपनिषत्', abbr: 'बृ.उ.' },
    Shveta: { out: 'shveta', full: 'श्वेताश्वतरोपनिषत्', abbr: 'श्वे.उ.' },
    Kaivalya: { out: 'kaivalya', full: 'कैवल्योपनिषत्', abbr: 'कै.उ.' },
    Mahanarayana: { out: 'mahanarayana', full: 'महानारायणोपनिषत्', abbr: 'म.ना.उ.' },
    Gita: { out: 'gita', full: 'भगवद्गीता', abbr: 'गी.' },
    BS: { out: 'bs', full: 'ब्रह्मसूत्राणि', abbr: 'ब्र.सू.' },
    VC: { out: 'vc', full: 'विवेकचूडामणिः', abbr: 'वि.चू.' },
    PD: { out: 'pd', full: 'पञ्चदशी', abbr: 'पं.' },
    AB: { out: 'ab', full: 'आत्मबोधः', abbr: 'आ.बो.' },
    UPS: { out: 'ups', full: 'उपदेशसारः', abbr: 'उ.सा.' },
    SAD: { out: 'sad', full: 'सद्दर्शनम्', abbr: 'स.द.' },
    SVS: { out: 'svs', full: 'सर्ववेदान्तसिद्धान्तसारसङ्ग्रहः', abbr: 'स.वे.सि.सा.सं.' },
    DDV: { out: 'ddv', full: 'दृग्दृश्यविवेकः', abbr: 'दृ.दृ.वि.' },
    RG: { out: 'rg', full: 'श्रीरमणगीता', abbr: 'र.गी.' },
    AM: { out: 'am', full: 'अद्वैतमकरन्दः', abbr: 'अ.म.' },
    RH: { out: 'rh', full: 'श्रीरमणहृदयम्', abbr: 'र.हृ.' },
    AP: { out: 'ap', full: 'अरुणाचलपञ्चरत्नम्', abbr: 'अ.प.' },
    HM: { out: 'hm', full: 'हस्तामलकीयम्', abbr: 'हस्ता.' },
    RPV: { out: 'rpv', full: 'श्रीरमणपरविद्योपनिषत्', abbr: 'र.प.उ.' },
    DKO: { out: 'dko', full: 'देवीकालोत्तरम्', abbr: 'दे.का.' },
    ASK: { out: 'ask', full: 'आत्मसाक्षात्कारप्रकरणम्', abbr: 'आ.सा.प्र.' },
    ABD: { out: 'abd', full: 'अद्वैतबोधदीपिका', abbr: 'अ.बो.दी.' },
    Vicharasagara: { out: 'vicharasagara', full: 'विचारसागरः', abbr: 'वि.सा.' },
    PrapanchaMithyatva: { out: 'prapancha-mithyatva', full: 'ब्रह्मसूत्रे प्रपञ्चमिथ्यात्वम्', abbr: 'प्र.मि.' },   // monograph (no locator)
    VRK: { out: 'vrk-gita-upanishads', full: 'गीता उपनिषदश्च', abbr: 'गी.उ.' },                                      // monograph (no locator)
    RMD: { out: 'ramodanta', full: 'श्रीरामोदन्तम्', abbr: 'रामो.' },                                                 // sister site
  };
  const BY_OUT = {}; for (const k in TEXT_NAMES) BY_OUT[TEXT_NAMES[k].out] = TEXT_NAMES[k];
  Object.keys(LEVELS).forEach(function (k) { if (/_/.test(k) && TEXT_NAMES[k.split('_')[0]]) TEXT_NAMES[k] = TEXT_NAMES[k.split('_')[0]]; });   // Kena_pada / Kena_vakya
  function nameFor(key) { return (key != null && (TEXT_NAMES[key] || BY_OUT[key])) || null; }
  // the locator label (and the name-only label of a page without a locator): full name, abbreviation on phones (LABEL_CSS)
  function labelHtml(key) {
    const n = nameFor(key); if (!n) return '';
    return '<span class="rn-text" data-abbr="' + esc(n.abbr) + '" title="' + esc(n.full) + '"><span class="rn-tf">' + esc(n.full) + '</span><span class="rn-ta">' + esc(n.abbr) + '</span></span>';
  }
  // a verse ref in Devanāgarī digits with daṇḍa separators («1.2.9» → «१।२।९»; «3.15 · kārikā» → «३।१५ · kārikā»)
  function devRef(ref) {
    return String(ref).replace(/\d+(?:\.\d+)*/, function (m) { return m.replace(/\d/g, function (d) { return '०१२३४५६७८९'[d]; }).replace(/\./g, '।'); });
  }
  const LABEL_CSS = '.rn-text{font-family:"Noto Serif Devanagari",serif;font-weight:700;font-size:15px;color:var(--moola,var(--ink,#111));white-space:nowrap;align-self:center;margin-right:4px}'
    + '.rn-text .rn-ta{display:none}@media (max-width:640px){.rn-text .rn-tf{display:none}.rn-text .rn-ta{display:inline}}';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function levelsFor(slug, refs) {
    let lv = LEVELS[slug];
    if (!lv) { const depth = Math.max(1, ...(refs || []).map(r => String(r).split('.').length)); lv = FALLBACK.slice(Math.max(0, FALLBACK.length - depth)); }
    return lv;
  }

  // Split a ref into exactly nlev components; a ref DEEPER than nlev folds its extra trailing comps into the
  // last level (e.g. brihad "3.9.28.1" under a 3-level scheme → ["3","9","28.1"]). Mirrors nav.js's old comps().
  function comps(ref, nlev) {
    let p = String(ref).split('.');
    if (p.length > nlev) p = p.slice(0, nlev - 1).concat(p.slice(nlev - 1).join('.'));
    return p;
  }

  // Distinct options at level L, given the chosen values for levels 0..L-1 (`prefix`), in first-seen order.
  function optionsFor(refs, nlev, level, prefix) {
    const out = [], seen = {};
    for (const r of refs) {
      const p = comps(r, nlev);
      if (p.length <= level) continue;
      let ok = true;
      for (let i = 0; i < level; i++) if (p[i] !== prefix[i]) { ok = false; break; }
      if (ok && !seen[p[level]]) { seen[p[level]] = 1; out.push(p[level]); }
    }
    return out;
  }

  // Inner styling, keyed on the `.reading-nav` CLASS that mount() adds to its container — so it applies in
  // BOTH surfaces regardless of the container's id (reading pages ALSO get the sticky card bar via nav.js's
  // own #reading-nav rule; the picker gets just this inner row).
  const STYLE = `
.reading-nav{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:flex-end}
.reading-nav .navlvl{display:flex;flex-direction:column;gap:2px;font-size:11px;color:var(--muted,#667)}
.reading-nav select{font:inherit;font-size:14px;color:var(--ink,#111);background:var(--bg,#fff);border:1px solid var(--line,#ccc);border-radius:8px;padding:5px 9px;min-width:64px}
.v{scroll-margin-top:78px}
@keyframes navflash{0%{background:rgba(120,120,180,.28)}100%{background:transparent}}
.v.navhit{animation:navflash 1.6s ease-out}
${LABEL_CSS}`;

  // Render cascading <select>s into `container` and wire them. Returns a small controller.
  function mount(container, opts) {
    opts = opts || {};
    const refs = (opts.refs || []).filter(r => r != null).map(String);
    const slug = opts.slug;
    const levels = levelsFor(slug, refs);
    const nlev = levels.length;
    // the text's name left of the first select (reading pages only — the in-app picker sits under its own text heading)
    const label = opts.mode === 'jump' && opts.textLabel !== false ? labelHtml(slug) : '';
    // WRONG-PAGE ANCHOR (2026-12-06, Kaṭha/Muṇḍaka page merge): arriving with #v-<ref> for a verse that lives on ANOTHER page of this
    // text (an old link to reading-kathaka-2.html#v-1.2.5 from when page 2 was vallī 1.2) → forward there, keeping ?query and #hash.
    if (opts.mode === 'jump' && opts.pageByRef && opts.curFile != null && typeof location !== 'undefined' && typeof document !== 'undefined') {
      let h0 = (location.hash || '').replace(/^#v-/, ''); try { h0 = decodeURIComponent(h0); } catch (e) {}
      const f0 = h0 && /^#v-/.test(location.hash) ? opts.pageByRef[h0] : null;
      if (f0 && f0 !== opts.curFile && !document.getElementById('v-' + h0) && !document.getElementById('vb-' + h0)) { location.replace(f0 + location.search + location.hash); return { getRef: () => h0, setRef: () => {}, setRefs: () => {}, refresh: () => {} }; }
    }
    if (refs.length < 2 && opts.mode !== 'callback') { container.innerHTML = label; if (label) container.classList.add('reading-nav'); return { getRef: () => refs[0] || null, setRef: () => {}, setRefs: () => {}, refresh: () => {} }; }

    container.classList.add('reading-nav');   // so ReadingNav.STYLE applies regardless of the container's id
    container.innerHTML = label + levels.map((lb, i) => `<label class="navlvl"><span>${esc(lb)}</span><select data-lvl="${i}"></select></label>`).join('');
    const sels = [].slice.call(container.querySelectorAll('select'));

    function chosen(uptoLevel) { const a = []; for (let i = 0; i <= uptoLevel; i++) a.push(sels[i].value); return a; }
    function fill(sel, options, val) { sel.innerHTML = options.map(o => `<option${o === val ? ' selected' : ''}>${esc(o)}</option>`).join(''); }
    // (Re)build levels from `from` downward, each defaulting to its first valid option under the ones above.
    function rebuild(from) { for (let L = from; L < sels.length; L++) { const o = optionsFor(refs, nlev, L, chosen(L - 1)); fill(sels[L], o, o[0]); } }
    function currentRef() { return sels.map(s => s.value).join('.'); }
    function setRef(ref) {
      const p = comps(ref, nlev);
      rebuild(0);
      for (let L = 0; L < sels.length && L < p.length; L++) { const o = optionsFor(refs, nlev, L, p.slice(0, L)); fill(sels[L], o, p[L]); }
    }
    // Swap the ref list in place (same level structure) and repopulate the selects — used by VC's भाष्यम् toggle,
    // where the picker options differ per mode (मूलम् integers ↔ edition units incl .5). Keeps the current
    // selection if it survives the swap, else the caller's `keep`, else the first ref.
    function setRefs(newRefs, keep) {
      const nr = (newRefs || []).filter(r => r != null).map(String);
      if (nr.length < 1) return;
      const prev = currentRef();
      refs.length = 0; Array.prototype.push.apply(refs, nr);   // mutate in place so the scrollspy closure sees it
      setRef(nr.indexOf(prev) >= 0 ? prev : (keep != null && nr.indexOf(String(keep)) >= 0 ? String(keep) : nr[0]));
    }

    let spyUntil = 0, held = false;   // held: a search landing pinned the picker to its verse until the reader scrolls   // scrollspy suppression window: quiet the spy while a programmatic jump smooth-scrolls
    // Pick the VISIBLE anchor for a ref. VC's ardha-region swap renders each affected verse under BOTH a spine
    // `v-<ref>` (.ardha-int) and an edition-unit `vb-<ref>` (.ardha-half), and hides one via display:none per
    // mode (मूलम् hides .ardha-half; भाष्यम् hides .ardha-int). Targeting the always-`v-` anchor scrolled to the
    // hidden copy in भाष्यम् mode (picker "did nothing", gloss looked empty). display:none ⇒ offsetParent null.
    function anchorFor(ref) {
      const spine = document.getElementById('v-' + ref), unit = document.getElementById('vb-' + ref);
      if (spine && spine.offsetParent !== null) return spine;
      if (unit && unit.offsetParent !== null) return unit;
      return spine || unit;   // neither visible (or non-VC text: no vb-) → the spine anchor / null
    }
    function jump(ref) {
      if (opts.mode !== 'jump') return;
      const file = opts.pageByRef ? opts.pageByRef[ref] : null;
      if (file == null) return;
      if (opts.curFile != null && file === opts.curFile) {
        spyUntil = (typeof Date !== 'undefined' ? Date.now() : 0) + 700;   // don't flicker the picker through intermediate verses
        const el = anchorFor(ref);
        if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.classList.remove('navhit'); void el.offsetWidth; el.classList.add('navhit'); }
      } else location.href = file + '#v-' + ref;
    }
    function onChange() { const ref = currentRef(); if (typeof opts.onSelect === 'function') opts.onSelect(ref); jump(ref); }
    sels.forEach((s, L) => s.addEventListener('change', function () { rebuild(L + 1); onChange(); }));

    // initial selection: explicit curRef → #v-<ref> hash → (jump mode) first ref ON THIS PAGE → first ref
    // overall. The "first on this page" step matters for split texts (chandogya/brihad/gita spread across
    // files): landing on page N with no hash must show page N's first verse, not the global first (nav.js parity).
    let init = opts.curRef, fromHash = false;
    if (!init && typeof location !== 'undefined') { const h = (location.hash || '').replace(/^#v-/, ''); if (h && refs.indexOf(h) >= 0) { init = h; fromHash = true; } }
    if (!init && opts.mode === 'jump' && opts.pageByRef && opts.curFile != null) init = refs.find(r => opts.pageByRef[r] === opts.curFile) || null;
    setRef(init || refs[0]);
    // arriving via #v-<ref>: mirror nav.js's flash cue on the target verse.
    if (fromHash && opts.mode === 'jump' && typeof document !== 'undefined') { const el = anchorFor(init); if (el) el.classList.add('navhit'); }

    // scrollspy (jump mode only): keep the picker in sync with the verse at the top of the viewport as the
    // reader scrolls. setRef only repaints the selects (no jump / no onSelect), so there is NO scroll↔jump
    // feedback loop. The read-a-verse picker (mode 'callback') is untouched.
    if (opts.mode === 'jump' && typeof document !== 'undefined' && typeof addEventListener !== 'undefined') {
      // the "you are here" line = bottom of the nearest sticky/fixed ancestor of the nav (else top of viewport)
      const stickyBottom = function () {
        let e = container, best = 0;
        while (e && e !== document.body && e.nodeType === 1) {
          const cs = getComputedStyle(e);
          if (cs.position === 'sticky' || cs.position === 'fixed') { const b = e.getBoundingClientRect().bottom; if (b > best) best = b; }
          e = e.parentElement;
        }
        return best;
      };
      // the in-text search panel (#vvs, vv-insearch.js) sits sticky under the bar: what is behind it is not being read — the line
      // is its bottom while it is open (BG 4.34 landing showed «33» from the tail of 4.33 behind the panel, Harsha 2026-12-13)
      const panelBottom = function () { const p = document.getElementById('vvs'); if (!p || getComputedStyle(p).display === 'none') return 0; const r = p.getBoundingClientRect(); return r.top < innerHeight ? r.bottom : 0; };
      const spy = function () {
        if (Date.now() < spyUntil || held) return;
        const y = Math.max(stickyBottom(), panelBottom()) + 8; let pick = null;
        for (let i = 0; i < refs.length; i++) {
          const el = anchorFor(refs[i]);
          if (!el) continue;                                   // ref not on THIS page (split texts) → skip
          if (el.getBoundingClientRect().top <= y) pick = refs[i];
          else if (pick !== null) break;                       // first on-page verse below the line → done (verses are in order)
        }
        if (pick && pick !== currentRef()) setRef(pick);
      };
      let ticking = false;
      addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; spy(); }); } }, { passive: true });
      // the reader's own scrolling ends a hold (a landing's smooth scroll fires scroll events but none of these)
      const release = function () { held = false; };
      ['wheel', 'touchstart', 'mousedown'].forEach(function (ev) { addEventListener(ev, release, { passive: true, capture: true }); });
      addEventListener('keydown', function (e) { if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key) && !/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) release(); }, { capture: true });
    }
    // a search landing (vv-landing.js) knows the verse it landed in: show it, and keep it until the reader scrolls — the landing
    // puts the hit mid-screen, so the verse at the top line is often the previous one (2026-12-13)
    function hold(ref) { ref = String(ref || ''); if (refs.indexOf(ref) < 0) return false; setRef(ref); held = true; return true; }

    return { getRef: currentRef, setRef, setRefs, hold, refresh: () => setRef(currentRef()) };
  }

  return { LEVELS, FALLBACK, TEXT_NAMES, nameFor, labelHtml, devRef, LABEL_CSS, levelsFor, comps, optionsFor, esc, STYLE, mount };
});
