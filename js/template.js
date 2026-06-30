/* template.js — printable template generation + uploaded-sheet slicing.
 * Template and slicer share the exact same grid geometry so a scanned sheet
 * maps cell-for-cell back onto the right characters.
 */
(function () {
  const HF = (window.HF = window.HF || {});
  const L = HF.LAYOUT;

  const HEADER = 70;     // px reserved at top of each page-canvas for title
  const LABEL = 26;      // px label strip at top of each cell

  function gridGeometry(list) {
    const cols = L.COLS;
    const rows = Math.ceil(list.length / cols);
    const cw = L.CELL, ch = L.CELL + LABEL;
    const width = cols * cw + 2;
    const height = HEADER + rows * ch + 2;
    return { cols, rows, cw, ch, width, height };
  }

  function drawGuides(ctx, x, y, cw) {
    const top = y + LABEL;
    const h = L.CELL;
    const lines = [
      ['ascent', L.ascentR, '#eef'],
      ['cap', L.capR, '#cfe3ff'],
      ['x', L.xR, '#e6f0ff'],
      ['base', L.baseR, '#9bc0ff'],
      ['desc', L.descR, '#eef'],
    ];
    for (const [, r, color] of lines) {
      const ly = top + r * h;
      ctx.strokeStyle = color;
      ctx.lineWidth = r === L.baseR ? 1.4 : 0.8;
      ctx.beginPath(); ctx.moveTo(x + 4, ly); ctx.lineTo(x + cw - 4, ly); ctx.stroke();
    }
  }

  function makeTemplateCanvas(list, title) {
    const g = gridGeometry(list);
    const c = document.createElement('canvas');
    c.width = g.width; c.height = g.height;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = '#111';
    ctx.font = '600 28px system-ui, sans-serif';
    ctx.fillText(title || 'HandFont template — write one character per box', 12, 44);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = '#666';
    ctx.fillText('Sit letters on the bold baseline. Print, write with a dark pen, scan/photo flat, upload.', 12, 62);

    list.forEach((def, i) => {
      const col = i % g.cols, row = Math.floor(i / g.cols);
      const x = col * g.cw, y = HEADER + row * g.ch;
      // cell border
      ctx.strokeStyle = '#dcdce5'; ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, g.cw, g.ch);
      // label strip
      ctx.fillStyle = '#f4f4f8'; ctx.fillRect(x + 1, y + 1, g.cw - 1, LABEL - 1);
      ctx.fillStyle = '#333'; ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(def.label, x + 8, y + 18);
      // unicode hint
      ctx.fillStyle = '#aaa'; ctx.font = '11px ui-monospace, monospace';
      const hex = 'U+' + def.cp.toString(16).toUpperCase().padStart(4, '0');
      ctx.fillText(hex, x + g.cw - 56, y + 18);
      drawGuides(ctx, x, y, g.cw);
    });
    return { canvas: c, geom: g };
  }

  function downloadTemplate(list, title, filename) {
    const { canvas } = makeTemplateCanvas(list, title);
    canvas.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename || 'handfont-template.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  }

  /* slice an uploaded sheet image back into per-cell ImageData.
   * Assumes the uploaded image has the same proportional layout as the template
   * (whole sheet, reasonably flat). Returns Map<cp, ImageData>.
   */
  function sliceSheet(imageEl, list) {
    const g = gridGeometry(list);
    // draw uploaded image scaled to the template's pixel size
    const c = document.createElement('canvas');
    c.width = g.width; c.height = g.height;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(imageEl, 0, 0, g.width, g.height);

    const out = new Map();
    list.forEach((def, i) => {
      if (def.kind === 'space') return;
      const col = i % g.cols, row = Math.floor(i / g.cols);
      const x = col * g.cw, y = HEADER + row * g.ch + LABEL;
      // shrink a few px to avoid grabbing cell borders / label strip
      const m = 6;
      const data = ctx.getImageData(x + m, y + 2, g.cw - m * 2, L.CELL - 4);
      out.set(def.cp, data);
    });
    return out;
  }

  HF.makeTemplateCanvas = makeTemplateCanvas;
  HF.downloadTemplate = downloadTemplate;
  HF.sliceSheet = sliceSheet;
  HF.gridGeometry = gridGeometry;
})();
