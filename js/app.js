/* app.js — UI: per-letter sample editor, sheet import, randomized live preview, TH/EN toggle */
(function () {
  const HF = window.HF;
  const L = HF.LAYOUT;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const state = {
    charsetKey: 'both',
    lang: 'en',
    glyphs: new Map(),     // cp -> { def, samples: [Sample] }   Sample = {canvas,ctx,source}
    pen: 7, erase: false,
    editorCp: null,
    fontUrl: null, variantMap: null, builtName: 'MyHandwriting',
    seed: (Math.random() * 1e9) | 0,
    variation: 0.42, lineVar: 0.45,
  };
  HF.state = state;

  // combining codepoints (for cluster-aware preview so Thai marks stack correctly)
  const COMBINING = new Set();
  HF.CHARSETS.both.forEach(d => { if (d.kind === 'mark-above' || d.kind === 'mark-below') COMBINING.add(d.cp); });

  // ---------- canvas helpers ----------
  function paintBackground(ctx) {
    const S = L.CELL;
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, S, S);
    [[L.ascentR, '#f0f1f8', 1], [L.capR, '#dbe7ff', 1], [L.xR, '#eef3ff', 1],
     [L.baseR, '#b6cdff', 1.7], [L.descR, '#f0f1f8', 1]].forEach(([r, c, w]) => {
      const y = r * S; ctx.strokeStyle = c; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke();
    });
  }
  function newSample() {
    const canvas = document.createElement('canvas');
    canvas.width = L.CELL; canvas.height = L.CELL;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    paintBackground(ctx);
    return { canvas, ctx, source: null };
  }
  function filledCount(entry) { return entry.samples.filter(s => s.source).length; }

  // ---------- grid of letter chips ----------
  function buildGrid() {
    const wrap = $('#grid'); wrap.innerHTML = '';
    state.glyphs.clear();
    const list = HF.CHARSETS[state.charsetKey];
    for (const [groupName, items] of HF.groupOf(list)) {
      const drawable = items.filter(d => d.kind !== 'space');
      if (!drawable.length) continue;
      const h = document.createElement('div'); h.className = 'group-title';
      h.dataset.group = groupName; h.textContent = HF.tGroup(groupName);
      wrap.appendChild(h);
      const row = document.createElement('div'); row.className = 'chip-row'; wrap.appendChild(row);
      for (const def of drawable) {
        state.glyphs.set(def.cp, { def, samples: [newSample()] });
        const chip = document.createElement('button');
        chip.className = 'chip'; chip.dataset.cp = def.cp;
        chip.innerHTML = `<span class="glyphtxt">${escapeHtml(def.label)}</span>
          <img class="thumb" alt=""><span class="badge">0</span>`;
        chip.addEventListener('click', () => openEditor(def.cp));
        row.appendChild(chip);
      }
    }
    updateCount();
  }
  function escapeHtml(s) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  function refreshChip(cp) {
    const chip = $(`.chip[data-cp="${cp}"]`); if (!chip) return;
    const entry = state.glyphs.get(cp);
    const n = filledCount(entry);
    chip.classList.toggle('filled', n > 0);
    $('.badge', chip).textContent = n;
    const first = entry.samples.find(s => s.source);
    const img = $('.thumb', chip);
    if (first) img.src = first.canvas.toDataURL(); else img.removeAttribute('src');
  }

  function updateCount() {
    let done = 0, total = 0;
    for (const [, e] of state.glyphs) { total++; if (filledCount(e)) done++; }
    $('#count').textContent = HF.t('count', { n: done, m: total });
    $('#buildBtn').disabled = done === 0 || typeof opentype === 'undefined';
  }

  // ---------- drawing ----------
  function attachDrawing(sample) {
    if (sample._wired) return; sample._wired = true;
    const { canvas, ctx } = sample;
    let drawing = false, last = null;
    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
    };
    const line = (a, b) => {
      ctx.strokeStyle = state.erase ? '#fff' : '#000';
      ctx.lineWidth = state.erase ? state.pen * 2.4 : state.pen;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    };
    canvas.addEventListener('pointerdown', e => { drawing = true; last = pos(e); line(last, last); canvas.setPointerCapture(e.pointerId); e.preventDefault(); });
    canvas.addEventListener('pointermove', e => { if (!drawing) return; const p = pos(e); line(last, p); last = p; });
    const end = () => { if (!drawing) return; drawing = false; if (!state.erase) sample.source = 'draw'; };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointerleave', end);
  }

  // ---------- editor modal ----------
  function openEditor(cp) {
    state.editorCp = cp;
    const entry = state.glyphs.get(cp);
    $('#editorGlyph').textContent = entry.def.label;
    if (!entry.samples.some(s => !s.source)) entry.samples.push(newSample()); // always a blank to draw on
    renderSamples();
    $('#editor').hidden = false;
  }
  function renderSamples() {
    const entry = state.glyphs.get(state.editorCp);
    const box = $('#samples'); box.innerHTML = '';
    entry.samples.forEach((s, i) => {
      const card = document.createElement('div'); card.className = 'sample';
      const head = document.createElement('div'); head.className = 'sample-head';
      head.innerHTML = `<span>${HF.t('editor.sample', { n: i + 1 })}</span>`;
      card.appendChild(head);
      card.appendChild(s.canvas);
      const acts = document.createElement('div'); acts.className = 'sample-acts';
      acts.innerHTML = `<button class="mini clr">${HF.t('editor.clear')}</button>
        <label class="mini up">${HF.t('editor.upload')}<input type="file" accept="image/*" hidden></label>
        <button class="mini del">${HF.t('editor.delete')}</button>`;
      card.appendChild(acts);
      attachDrawing(s);
      $('.clr', acts).addEventListener('click', () => { paintBackground(s.ctx); s.source = null; });
      $('.del', acts).addEventListener('click', () => {
        const idx = entry.samples.indexOf(s);
        entry.samples.splice(idx, 1);
        if (!entry.samples.length) entry.samples.push(newSample());
        renderSamples();
      });
      $('.up input', acts).addEventListener('change', e => uploadToSample(e, s));
      box.appendChild(card);
    });
    const add = document.createElement('button'); add.className = 'add-sample';
    add.textContent = HF.t('editor.add');
    add.addEventListener('click', () => { entry.samples.push(newSample()); renderSamples(); });
    box.appendChild(add);
  }
  function uploadToSample(e, s) {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      paintBackground(s.ctx);
      const S = L.CELL, targetH = (L.baseR - L.capR) * S * 1.05, sc = targetH / img.height;
      const w = img.width * sc, h = img.height * sc;
      s.ctx.drawImage(img, (S - w) / 2, L.capR * S - (h - targetH) / 2, w, h);
      s.source = 'upload'; renderSamples(); URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f); e.target.value = '';
  }
  function closeEditor() {
    const entry = state.glyphs.get(state.editorCp);
    entry.samples = entry.samples.filter(s => s.source);
    if (!entry.samples.length) entry.samples.push(newSample());
    refreshChip(state.editorCp);
    updateCount();
    $('#editor').hidden = true;
  }
  function navGlyph(dir) {
    const cps = $$('.chip').map(c => +c.dataset.cp);
    const i = cps.indexOf(state.editorCp);
    const entry = state.glyphs.get(state.editorCp);
    entry.samples = entry.samples.filter(s => s.source);
    if (!entry.samples.length) entry.samples.push(newSample());
    refreshChip(state.editorCp); updateCount();
    const next = cps[(i + dir + cps.length) % cps.length];
    openEditor(next);
  }

  // ---------- printed sheet ----------
  function downloadTemplate() {
    HF.downloadTemplate(HF.CHARSETS[state.charsetKey], 'HandFont — ' + state.charsetKey, `handfont-template-${state.charsetKey}.png`);
  }
  function onSheetUpload(e) {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const cells = HF.sliceSheet(img, HF.CHARSETS[state.charsetKey]);
      let n = 0;
      for (const [cp, data] of cells) {
        const entry = state.glyphs.get(cp); if (!entry) continue;
        const s = newSample();
        const tmp = document.createElement('canvas'); tmp.width = data.width; tmp.height = data.height;
        tmp.getContext('2d').putImageData(data, 0, 0);
        s.ctx.drawImage(tmp, 0, 0, L.CELL, L.CELL);
        // only keep if it actually has ink
        const test = HF.traceGlyph(s.ctx.getImageData(0, 0, L.CELL, L.CELL), traceOpts());
        if (test.hasInk) { s.source = 'sheet'; entry.samples = [s, ...entry.samples.filter(x => x.source)]; n++; refreshChip(cp); }
      }
      updateCount();
      setStatus(HF.t('status.sheet', { n }));
      $$('.tab').find(t => t.dataset.panel === 'panel-draw').click();
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f); e.target.value = '';
  }

  // ---------- build ----------
  function traceOpts() { return { cellH: L.CELL, baselinePx: L.baseR * L.CELL, capPx: L.capR * L.CELL }; }
  function build() {
    setStatus(HF.t('status.tracing'));
    requestAnimationFrame(() => {
      try {
        for (const [, e] of state.glyphs)
          for (const s of e.samples)
            s.traced = s.source ? HF.traceGlyph(s.ctx.getImageData(0, 0, L.CELL, L.CELL), traceOpts()) : null;

        const name = ($('#fontName').value || 'MyHandwriting').replace(/[^\w \-]/g, '').trim() || 'MyHandwriting';
        state.builtName = name;
        const { font, variantMap } = HF.buildFont(state.glyphs, { familyName: name, styleName: 'Regular' });
        state.variantMap = variantMap;
        const blob = HF.fontToBlob(font);
        if (state.fontUrl) URL.revokeObjectURL(state.fontUrl);
        state.fontUrl = URL.createObjectURL(blob);
        applyPreviewFont(state.fontUrl);
        const dl = $('#downloadBtn'); dl.href = state.fontUrl;
        dl.download = name.replace(/\s+/g, '') + '.ttf'; dl.classList.remove('disabled');
        const n = font.glyphs.length - 2;
        setStatus(HF.t('status.done', { n }));
        renderPreview();
      } catch (err) { console.error(err); setStatus(HF.t('status.fail', { m: err.message })); }
    });
  }
  function applyPreviewFont(url) {
    let st = $('#hf-font-style'); if (!st) { st = document.createElement('style'); st.id = 'hf-font-style'; document.head.appendChild(st); }
    st.textContent = `@font-face{font-family:'HFPreview';src:url('${url}') format('truetype');}`;
    $('#previewOut').style.fontFamily = `'HFPreview','Noto Sans Thai',system-ui,sans-serif`;
  }

  // ---------- randomized live preview ----------
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function toClusters(line) {
    const res = []; let cur = '';
    for (const ch of line) {
      if (ch === ' ') { if (cur) { res.push(cur); cur = ''; } res.push(' '); continue; }
      if (COMBINING.has(ch.codePointAt(0)) && cur) { cur += ch; continue; }
      if (cur) res.push(cur); cur = ch;
    }
    if (cur) res.push(cur); return res;
  }
  function renderPreview() {
    const out = $('#previewOut'); out.innerHTML = '';
    const text = $('#previewInput').value;
    const vm = state.variantMap, v = state.variation, lv = state.lineVar;
    const rng = mulberry32(state.seed);
    for (const rawLine of text.split('\n')) {
      const lineEl = document.createElement('div'); lineEl.className = 'pv-line';
      lineEl.style.lineHeight = (1.5 * (1 + (rng() - 0.5) * 0.7 * lv)).toFixed(3);
      const clusters = toClusters(rawLine);
      if (!clusters.length) { lineEl.innerHTML = '<br>'; out.appendChild(lineEl); continue; }
      for (const cl of clusters) {
        if (cl === ' ') {
          const sp = document.createElement('span'); sp.className = 'pv-sp';
          sp.style.width = (0.30 * (1 + (rng() - 0.5) * 0.6 * v)).toFixed(3) + 'em';
          sp.innerHTML = '&nbsp;'; lineEl.appendChild(sp); continue;
        }
        let str = '';
        for (const ch of cl) {
          const vs = vm && vm[ch];
          str += vs && vs.length ? String.fromCodePoint(vs[Math.floor(rng() * vs.length)]) : ch;
        }
        const sp = document.createElement('span'); sp.className = 'pv-ch';
        const size = 1 + (rng() - 0.5) * 0.22 * v;
        const ty = (rng() - 0.5) * 0.14 * v, rot = (rng() - 0.5) * 3 * v, ml = (rng() - 0.5) * 0.10 * v;
        sp.style.fontSize = size.toFixed(3) + 'em';
        sp.style.transform = `translateY(${ty.toFixed(3)}em) rotate(${rot.toFixed(2)}deg)`;
        sp.style.marginLeft = ml.toFixed(3) + 'em';
        sp.textContent = str; lineEl.appendChild(sp);
      }
      out.appendChild(lineEl);
    }
  }

  function setStatus(m) { $('#status').textContent = m; }

  // ---------- language ----------
  function setLang(lang) {
    state.lang = lang;
    document.documentElement.lang = lang;
    HF.applyI18n(document);
    $$('.group-title').forEach(h => { if (h.dataset.group) h.textContent = HF.tGroup(h.dataset.group); });
    $('#langLabel').textContent = lang === 'en' ? 'ไทย' : 'EN';
    if (!$('#previewInput').dataset.touched) $('#previewInput').value = HF.t('preview.sample');
    updateCount();
    renderPreview();
  }

  // ---------- init ----------
  function init() {
    setLang('en');
    if (typeof opentype === 'undefined') setStatus(HF.t('status.nofont'));
    buildGrid();
    $('#previewInput').value = HF.t('preview.sample');

    $('#charset').addEventListener('change', e => { state.charsetKey = e.target.value; buildGrid(); });
    $('#langToggle').addEventListener('click', () => setLang(state.lang === 'en' ? 'th' : 'en'));
    $('#pen').addEventListener('input', e => state.pen = +e.target.value);
    $('#erase').addEventListener('change', e => state.erase = e.target.checked);
    $('#editorClose').addEventListener('click', closeEditor);
    $('#editor').addEventListener('click', e => { if (e.target.id === 'editor') closeEditor(); });
    $('#prevGlyph').addEventListener('click', () => navGlyph(-1));
    $('#nextGlyph').addEventListener('click', () => navGlyph(1));
    $('#tplBtn').addEventListener('click', downloadTemplate);
    $('#sheetInput').addEventListener('change', onSheetUpload);
    $('#buildBtn').addEventListener('click', build);

    $('#variation').addEventListener('input', e => { state.variation = +e.target.value / 100; renderPreview(); });
    $('#lineVar').addEventListener('input', e => { state.lineVar = +e.target.value / 100; renderPreview(); });
    $('#shuffleBtn').addEventListener('click', () => { state.seed = (Math.random() * 1e9) | 0; renderPreview(); });
    $('#previewInput').addEventListener('input', e => { e.target.dataset.touched = '1'; renderPreview(); });

    $$('.tab').forEach(t => t.addEventListener('click', () => {
      $$('.tab').forEach(x => x.classList.remove('active'));
      $$('.panel').forEach(x => x.classList.remove('active'));
      t.classList.add('active'); $('#' + t.dataset.panel).classList.add('active');
    }));
    renderPreview();
  }
  document.addEventListener('DOMContentLoaded', init);
})();
