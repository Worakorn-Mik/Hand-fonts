/* i18n.js — UI language strings (English / Thai) */
(function () {
  const HF = (window.HF = window.HF || {});

  const DICT = {
    en: {
      tagline: 'turn your handwriting into a real font',
      intro: 'Click a letter and draw it. Add 2–3 versions of each letter so your font looks hand-written — not printed. Then build, watch it come alive in the preview, and download your <b>.ttf</b>.',
      charsetLabel: 'Characters',
      'cs.both': 'Thai + English', 'cs.english': 'English', 'cs.thai': 'Thai',
      'tab.draw': 'Draw letters', 'tab.sheet': 'Printed sheet',
      gridHint: 'Tip: the more samples per letter, the more natural the result.',
      count: '{n} of {m} letters done',
      'build.name': 'Font name',
      'build.build': 'Build font',
      'build.download': 'Download .ttf',
      'status.start': 'Draw at least one letter, then build your font.',
      'status.tracing': 'Tracing your handwriting…',
      'status.done': 'Built {n} glyphs. Type in the preview below and press Shuffle.',
      'status.fail': 'Build failed: {m}',
      'status.nofont': 'opentype.js could not load (needs internet). Building is unavailable.',
      'status.sheet': 'Imported {n} letters from your sheet — review them, then build.',
      'sheet.intro': 'Prefer pen and paper? Print a template, fill it in, and upload it.',
      'sheet.1': 'Download the template and print it.',
      'sheet.2': 'Write one character per box with a dark pen, on the baseline.',
      'sheet.3': 'Scan or photograph it flat and straight, then upload.',
      'sheet.tpl': 'Download template',
      'sheet.upload': 'Upload filled sheet',
      'sheet.note': 'Imported letters appear under “Draw letters” for review.',
      'editor.title': 'Editing',
      'editor.pen': 'Pen', 'editor.eraser': 'Eraser',
      'editor.add': '+ Add another sample',
      'editor.upload': 'Upload photo', 'editor.clear': 'Clear', 'editor.delete': 'Delete',
      'editor.sample': 'Sample {n}',
      'editor.prev': '‹ Previous', 'editor.next': 'Next ›', 'editor.done': 'Done',
      'editor.hint': 'Draw the character sitting on the blue baseline.',
      'preview.title': 'Live preview',
      'preview.sub': 'it varies as you type — like a real hand',
      'preview.variation': 'Variation',
      'preview.line': 'Line spacing',
      'preview.shuffle': '⤮ Shuffle',
      'preview.sample': 'The quick brown fox jumps over the lazy dog.\nสวัสดีครับ ทดสอบฟอนต์ลายมือ ๑๒๓๔๕\nType anything here…',
      'notes.title': 'How real does it look?',
      'notes.1': '<b>This makes a real, installable font</b> from your own strokes — text genuinely renders in your hand.',
      'notes.2': '<b>Multiple samples per letter</b> are saved as alternates; the preview randomly picks among them and jitters size, spacing and line height, so repeated letters never look identical.',
      'notes.3': '<b>Note:</b> in apps like Word the .ttf uses your main sample per letter (the extra samples live at Private-Use codepoints for advanced use). The living, never-repeating look is fully shown in the preview here.',
      'foot': 'Runs entirely in your browser — nothing is uploaded. · opentype.js',
    },
    th: {
      tagline: 'เปลี่ยนลายมือของคุณให้เป็นฟอนต์จริง',
      intro: 'คลิกตัวอักษรแล้วเขียนลงไป เพิ่มแต่ละตัว 2–3 แบบเพื่อให้ฟอนต์ดูเหมือนลายมือจริง ไม่ใช่ตัวพิมพ์ จากนั้นสร้างฟอนต์ ดูตัวอย่างสด แล้วดาวน์โหลดไฟล์ <b>.ttf</b>',
      charsetLabel: 'ชุดตัวอักษร',
      'cs.both': 'ไทย + อังกฤษ', 'cs.english': 'อังกฤษ', 'cs.thai': 'ไทย',
      'tab.draw': 'เขียนตัวอักษร', 'tab.sheet': 'พิมพ์กระดาษ',
      gridHint: 'เคล็ดลับ: ยิ่งเขียนหลายแบบต่อหนึ่งตัว ผลลัพธ์ยิ่งเป็นธรรมชาติ',
      count: 'เขียนแล้ว {n} จาก {m} ตัว',
      'build.name': 'ชื่อฟอนต์',
      'build.build': 'สร้างฟอนต์',
      'build.download': 'ดาวน์โหลด .ttf',
      'status.start': 'เขียนอย่างน้อยหนึ่งตัว แล้วกดสร้างฟอนต์',
      'status.tracing': 'กำลังแปลงลายมือ…',
      'status.done': 'สร้าง {n} ตัวอักษรแล้ว ลองพิมพ์ในตัวอย่างด้านล่าง แล้วกดสุ่ม',
      'status.fail': 'สร้างไม่สำเร็จ: {m}',
      'status.nofont': 'โหลด opentype.js ไม่ได้ (ต้องใช้อินเทอร์เน็ต) จึงสร้างฟอนต์ไม่ได้',
      'status.sheet': 'นำเข้า {n} ตัวจากกระดาษแล้ว — ตรวจสอบแล้วกดสร้าง',
      'sheet.intro': 'ชอบเขียนบนกระดาษ? พิมพ์แบบฟอร์ม เขียน แล้วอัปโหลด',
      'sheet.1': 'ดาวน์โหลดแบบฟอร์มแล้วพิมพ์ออกมา',
      'sheet.2': 'เขียนหนึ่งตัวต่อหนึ่งช่องด้วยปากกาเข้ม วางบนเส้นบรรทัด',
      'sheet.3': 'สแกนหรือถ่ายรูปให้ตรงและแบน แล้วอัปโหลด',
      'sheet.tpl': 'ดาวน์โหลดแบบฟอร์ม',
      'sheet.upload': 'อัปโหลดกระดาษที่เขียนแล้ว',
      'sheet.note': 'ตัวที่นำเข้าจะแสดงในแท็บ “เขียนตัวอักษร” เพื่อตรวจสอบ',
      'editor.title': 'กำลังแก้ไข',
      'editor.pen': 'ปากกา', 'editor.eraser': 'ยางลบ',
      'editor.add': '+ เพิ่มอีกแบบ',
      'editor.upload': 'อัปโหลดรูป', 'editor.clear': 'ล้าง', 'editor.delete': 'ลบ',
      'editor.sample': 'แบบที่ {n}',
      'editor.prev': '‹ ก่อนหน้า', 'editor.next': 'ถัดไป ›', 'editor.done': 'เสร็จสิ้น',
      'editor.hint': 'เขียนตัวอักษรให้วางอยู่บนเส้นบรรทัดสีฟ้า',
      'preview.title': 'ตัวอย่างสด',
      'preview.sub': 'เปลี่ยนไปเรื่อยขณะพิมพ์ — เหมือนลายมือจริง',
      'preview.variation': 'ความแปรผัน',
      'preview.line': 'ระยะบรรทัด',
      'preview.shuffle': '⤮ สุ่มใหม่',
      'preview.sample': 'ลายมือของฉันกลายเป็นฟอนต์\nThe quick brown fox 1234\nพิมพ์อะไรก็ได้ตรงนี้…',
      'notes.title': 'ดูเหมือนจริงแค่ไหน?',
      'notes.1': '<b>นี่คือฟอนต์จริงที่ติดตั้งได้</b> สร้างจากเส้นลายมือของคุณเอง ข้อความจึงแสดงเป็นลายมือคุณจริง ๆ',
      'notes.2': '<b>หลายแบบต่อหนึ่งตัว</b> ถูกเก็บเป็นตัวสำรอง ตัวอย่างจะสุ่มเลือกและปรับขนาด ระยะ และบรรทัด ทำให้ตัวซ้ำไม่เหมือนกันเป๊ะ',
      'notes.3': '<b>หมายเหตุ:</b> ในโปรแกรมเช่น Word ไฟล์ .ttf จะใช้แบบหลักของแต่ละตัว (แบบเสริมเก็บไว้ที่รหัส Private-Use) ส่วนลายมือที่ไม่ซ้ำกันแสดงเต็มที่ในตัวอย่างนี้',
      'foot': 'ทำงานในเบราว์เซอร์ทั้งหมด — ไม่มีการอัปโหลดข้อมูล · opentype.js',
    },
  };

  const GROUPS = {
    th: {
      'Latin uppercase': 'อังกฤษ ตัวพิมพ์ใหญ่',
      'Latin lowercase': 'อังกฤษ ตัวพิมพ์เล็ก',
      'Digits': 'ตัวเลข',
      'Punctuation': 'เครื่องหมายวรรคตอน',
      'Thai consonants': 'พยัญชนะไทย',
      'Thai vowels': 'สระไทย',
      'Thai tone marks': 'วรรณยุกต์',
      'Thai digits': 'เลขไทย',
    },
  };
  function tGroup(name) {
    const lang = (HF.state && HF.state.lang) || 'en';
    return (GROUPS[lang] && GROUPS[lang][name]) || name;
  }

  function t(key, params) {
    const lang = (HF.state && HF.state.lang) || 'en';
    let s = (DICT[lang] && DICT[lang][key]) != null ? DICT[lang][key] : (DICT.en[key] || key);
    if (params) for (const k in params) s = s.replace('{' + k + '}', params[k]);
    return s;
  }

  function applyI18n(root) {
    root = root || document;
    root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
    root.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    root.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.getAttribute('data-i18n-ph')); });
  }

  HF.t = t;
  HF.tGroup = tGroup;
  HF.applyI18n = applyI18n;
})();
