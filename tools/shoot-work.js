// Regenerates the before-and-after images for the Websites side from the example pages in /work/.
// Run from the repo root:  node tools/shoot-work.js
// Needs Playwright with Chromium (no other packages). Writes WebP and JPG, desktop and phone, to assets/work/:
//   <name>-before / <name>-after             desktop, 1280x800 view at 1.25x = 1600x1000
//   <name>-before-phone / <name>-after-phone phone,   390x760 view at 2x    = 780x1520
// The "before" pages have no phone layout on purpose, so on the phone they show shrunk, as a real old site would.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'assets', 'work');
fs.mkdirSync(out, { recursive: true });

const cases = ['ashcombe', 'kingsmead'];
const views = [
  { suffix: '', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.25, isMobile: false },
  { suffix: '-phone', viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
];

(async () => {
  const browser = await chromium.launch();
  for (const v of views) {
    const ctx = await browser.newContext({ viewport: v.viewport, deviceScaleFactor: v.deviceScaleFactor, isMobile: v.isMobile, hasTouch: !!v.hasTouch });
    const page = await ctx.newPage();
    for (const c of cases) {
      for (const state of ['before', 'after']) {
        const url = 'file://' + path.join(root, 'work', c, state, 'index.html');
        await page.goto(url);
        await page.waitForTimeout(150);
        const png = await page.screenshot({ type: 'png' });
        // Encode WebP and JPG with the browser's own encoder, so nothing else needs installing.
        const w = Math.round(v.viewport.width * v.deviceScaleFactor), h = Math.round(v.viewport.height * v.deviceScaleFactor);
        const enc = await page.evaluate(async ({ b64, w, h }) => {
          const img = new Image();
          img.src = 'data:image/png;base64,' + b64;
          await img.decode();
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h; // every image in a pair comes out exactly the same size
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          return { webp: cv.toDataURL('image/webp', 0.82), jpg: cv.toDataURL('image/jpeg', 0.82) };
        }, { b64: png.toString('base64'), w, h });
        const name = `${c}-${state}${v.suffix}`;
        fs.writeFileSync(path.join(out, name + '.webp'), Buffer.from(enc.webp.split(',')[1], 'base64'));
        fs.writeFileSync(path.join(out, name + '.jpg'), Buffer.from(enc.jpg.split(',')[1], 'base64'));
        console.log('wrote', name);
      }
    }
    await ctx.close();
  }
  await browser.close();
})();
