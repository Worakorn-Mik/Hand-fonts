/* fontbuilder.js — assemble traced glyphs (with multiple samples per letter)
 * into a downloadable opentype.js Font.
 *
 * Extra samples of a letter become alternate glyphs mapped to Private-Use-Area
 * codepoints (0xE000+). The returned variantMap lets the live preview randomly
 * pick among them so repeated letters never look identical.
 */
(function () {
  const HF = (window.HF = window.HF || {});

  function shiftCenter(path) {
    const bb = path.getBoundingBox();
    const cx = (bb.x1 + bb.x2) / 2;
    const p = new opentype.Path();
    p.commands = path.commands.map(c => {
      const n = Object.assign({}, c);
      ['x', 'x1', 'x2'].forEach(k => { if (n[k] != null) n[k] -= cx; });
      return n;
    });
    return p;
  }

  function makeGlyph(cpNum, traced, def) {
    let path = traced.path;
    let advance = traced.advanceWidth;
    if (def.kind === 'mark-above' || def.kind === 'mark-below') {
      path = shiftCenter(path);
      advance = 0;
    }
    return new opentype.Glyph({
      name: 'uni' + cpNum.toString(16).toUpperCase().padStart(4, '0'),
      unicode: cpNum,
      advanceWidth: Math.max(0, Math.round(advance)),
      path,
    });
  }

  /* glyphsMap: Map<cp, { def, samples: [{ traced }] }>
   * returns { font, variantMap }  where variantMap[char] = [cp, puaCp, ...]
   */
  function buildFont(glyphsMap, meta) {
    const L = HF.LAYOUT;
    const glyphs = [
      new opentype.Glyph({ name: '.notdef', unicode: 0, advanceWidth: 600, path: new opentype.Path() }),
      new opentype.Glyph({ name: 'space', unicode: 0x20, advanceWidth: Math.round(0.32 * L.UPM), path: new opentype.Path() }),
    ];
    const variantMap = { ' ': [0x20] };
    let pua = 0xE000;

    for (const [cpNum, entry] of glyphsMap) {
      if (cpNum === 0x20) continue;
      const inked = entry.samples
        .map(s => s.traced)
        .filter(t => t && t.hasInk && t.path);
      if (!inked.length) continue;

      const codes = [];
      inked.forEach((t, i) => {
        const useCp = i === 0 ? cpNum : pua++;
        glyphs.push(makeGlyph(useCp, t, entry.def));
        codes.push(useCp);
      });
      variantMap[String.fromCodePoint(cpNum)] = codes;
    }

    const font = new opentype.Font({
      familyName: (meta && meta.familyName) || 'MyHandwriting',
      styleName: (meta && meta.styleName) || 'Regular',
      unitsPerEm: L.UPM,
      ascender: L.ASCENDER,
      descender: L.DESCENDER,
      glyphs,
    });
    return { font, variantMap };
  }

  function fontToBlob(font) {
    return new Blob([font.toArrayBuffer()], { type: 'font/ttf' });
  }

  HF.buildFont = buildFont;
  HF.fontToBlob = fontToBlob;
})();
