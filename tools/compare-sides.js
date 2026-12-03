// Before and after, AI side versus Websites side, for any change to how the site looks.
// Usage, from the repo root:
//   node tools/compare-sides.js <before>  [out-folder]
//   <before> is any git commit, branch or tag (e.g. main, HEAD~1). "After" is the working folder as it is now.
// Writes compare-desktop.png and compare-phone.png: a grid with Before and After as rows, AI and Websites as columns.
// Needs Playwright with Chromium only. Nothing is committed; the "before" copy is a temporary git worktree.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path'), fs = require('fs'), os = require('os');

const root = path.resolve(__dirname, '..');
const before = process.argv[2];
if (!before) { console.error('Usage: node tools/compare-sides.js <before-commit> [out-folder]'); process.exit(1); }
const out = path.resolve(process.argv[3] || path.join(os.tmpdir(), 'mpai-compare'));
fs.mkdirSync(out, { recursive: true });
const wt = fs.mkdtempSync(path.join(os.tmpdir(), 'mpai-before-'));
execFileSync('git', ['-C', root, 'worktree', 'add', '--detach', wt, before], { stdio: 'ignore' });

const views = {
  desktop: { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

(async () => {
  const br = await chromium.launch();
  try {
    for (const [name, opts] of Object.entries(views)) {
      const ctx = await br.newContext(opts); const p = await ctx.newPage(); const shots = {};
      for (const [state, dir] of [['before', wt], ['after', root]]) for (const side of ['ai', 'websites']) {
        // Since 03/12/26 the Websites side is its own page; older copies still have it on Home at #websites
        const web = path.join(dir, 'websites', 'index.html');
        await p.goto(side === 'websites' && fs.existsSync(web) ? 'file://' + web : 'file://' + path.join(dir, 'index.html') + '#' + side);
        await p.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager'));
        await p.waitForTimeout(1200);
        const f = path.join(out, `${name}-${state}-${side}.png`);
        await p.screenshot({ path: f }); shots[`${state}-${side}`] = f;
      }
      await ctx.close();
      // Lay the four shots out in a grid and photograph that
      const w = opts.viewport.width, cell = name === 'desktop' ? 640 : 300;
      const img = k => `<img src="file://${shots[k]}" style="width:${cell}px;display:block;border:1px solid #C9D1DA">`;
      const html = `<body style="margin:0;padding:24px;background:#E9EDF1;font:600 18px system-ui;color:#0F1B2D">
        <table style="border-spacing:16px 10px"><tr><td></td><td>AI side</td><td>Websites side</td></tr>
        <tr><td style="writing-mode:vertical-rl;transform:rotate(180deg)">Before (${before})</td><td>${img('before-ai')}</td><td>${img('before-websites')}</td></tr>
        <tr><td style="writing-mode:vertical-rl;transform:rotate(180deg)">After</td><td>${img('after-ai')}</td><td>${img('after-websites')}</td></tr></table></body>`;
      const hp = path.join(out, `grid-${name}.html`); fs.writeFileSync(hp, html);
      const g = await br.newPage({ deviceScaleFactor: 2 }); await g.goto('file://' + hp); await g.waitForTimeout(300);
      await g.screenshot({ path: path.join(out, `compare-${name}.png`), fullPage: true }); await g.close();
      console.log('wrote', path.join(out, `compare-${name}.png`), w ? '' : '');
    }
  } finally {
    await br.close();
    execFileSync('git', ['-C', root, 'worktree', 'remove', '--force', wt], { stdio: 'ignore' });
  }
})();
