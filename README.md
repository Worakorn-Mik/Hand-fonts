# HandFont — handwriting → real font (Thai + English)

A fully client-side web app that turns your handwriting into an installable **TrueType (.ttf)** font.
Nothing is uploaded to a server — all tracing and font assembly happen in your browser.

## Use it
Open `index.html` (via any static server so the CDN/font URLs load), e.g.:

```
npx -y serve -l 5566 handfont
# then open http://localhost:5566
```

## Three ways to give it your handwriting
1. **Draw** each character in its box with mouse / touch / stylus.
2. **Upload a photo** of a single letter into any box (the ⤴ button on a tile).
3. **Printed sheet** — download the template, write on it, scan/photograph it flat, and upload the
   whole sheet. It's sliced back onto the boxes for review.

Then name your font, click **Build font**, test it in the live preview, and **Download .ttf**.

## How it works
- `trace.js` — Otsu threshold → marching-squares contours → Douglas–Peucker simplify →
  Catmull-Rom → cubic Bézier, mapped into font em units against the baseline guides.
- `fontbuilder.js` — assembles glyphs into an `opentype.js` Font; Thai combining marks become
  zero-width above/below marks.
- `charset.js / template.js / app.js` — character sets, printable template + sheet slicer, and UI.

## On "indistinguishable from real handwriting"
This produces text that genuinely renders in *your* hand. The honest limit: a static font reuses one
identical outline per letter, while real handwriting never repeats a letter exactly — so a careful eye
can still spot the repetition. Closing that gap fully needs multiple alternates per letter plus
contextual/randomized substitution (`calt`/`rand`), which is the natural next enhancement. For the
closest match today: consistent pen, consistent size, every letter on the baseline.

Thai base consonants, vowels and digits work well; exact stacking of every tone mark over every
consonant (full GPOS mark positioning) is not yet perfect.
