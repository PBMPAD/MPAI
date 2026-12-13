// Writes the prices in data/offers.json and the wants in data/wants.json into the concept pages,
// so there is one place to change a price or a want.
// Usage, from the repo root:  node tools/apply-offers.js
//
// What it changes, in each page listed in PAGES:
// 1. Any element with data-price="key" gets the price as its text, e.g. <span data-price="coach_intro">£125</span>.
//    Sums work too: data-price="ai_base+ai_job" shows the total.
// 2. <script type="application/json" id="offers-data"> gets a copy of data/offers.json, and id="wants-data" a copy of
//    data/wants.json, for the finder and the results page (nothing is fetched, stored or sent).
// 3. <script type="application/ld+json" id="ld-service"> gets its "offers" rebuilt from offers.json "schema".
// 4. <script type="application/ld+json" id="ld-faq"> is rebuilt word for word from the visible <details class="faq">.
// 5. On the results page, everything between <!-- rows:start --> and <!-- rows:end --> is rewritten with every want
//    and both options, so the page works without JavaScript and Google can read it (the same code as options.js).
// Nothing else on the page is touched. Run it, check the diff, commit. llms.txt is still edited by hand.
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'data/offers.json'), 'utf8'));
const W = JSON.parse(fs.readFileSync(path.join(root, 'data/wants.json'), 'utf8'));
const P = cfg.prices;
const PAGES = ['index.html', 'your-options/index.html', 'contact.html', 'coaching/index.html', 'websites/index.html', 'ai-automations/index.html'];
const { Core, rowsHtml } = require(path.join(root, 'options.js'));
const C = Core(cfg, W);

const money = n => '£' + Math.round(n).toLocaleString('en-GB');
function evalExpr(expr) {
  let total = 0, sign = 1;
  for (const tok of expr.match(/[+-]|[^+-]+/g)) {
    if (tok === '+') sign = 1; else if (tok === '-') sign = -1;
    else {
      const k = tok.trim(), v = /^\d+$/.test(k) ? +k : P[k];
      if (v === undefined) throw new Error('Unknown price key "' + k + '" in data-price="' + expr + '"');
      total += sign * v;
    }
  }
  return total;
}
const strip = s => s.replace(/<[^>]+>/g, ' ').replace(/&pound;/g, '£').replace(/&rsquo;/g, '’').replace(/&lsquo;/g, '‘')
  .replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.;:?!])/g, '$1').trim();
// Copies for the page leave out the notes for Matthew (keys starting "_") and the Google data
const lean = o => JSON.parse(JSON.stringify(o, (k, v) => (k.startsWith('_') || k === 'schema' ? undefined : v)));
const inline = o => JSON.stringify(lean(o)).replace(/</g, '\\u003c');

let changed = 0;
for (const rel of PAGES) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) continue;
  let html = fs.readFileSync(file, 'utf8'); const before = html;

  html = html.replace(/(<(\w+)\b[^>]*\sdata-price="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g,
    (m, open, tag, expr, _old, close) => open + money(evalExpr(expr)) + close);

  html = html.replace(/<script type="application\/json" id="offers-data">[\s\S]*?<\/script>/, () => '<script type="application/json" id="offers-data">' + inline(cfg) + '</script>');
  html = html.replace(/<script type="application\/json" id="wants-data">[\s\S]*?<\/script>/, () => '<script type="application/json" id="wants-data">' + inline(W) + '</script>');
  html = html.replace(/(<!-- rows:start -->)[\s\S]*?(<!-- rows:end -->)/, (m, a, z) => a + rowsHtml(C, C.plan({ all: true, w: [] }), {}) + z);

  const offers = cfg.schema[rel];
  if (offers) html = html.replace(/(<script type="application\/ld\+json" id="ld-service">)([\s\S]*?)(<\/script>)/, (m, a, body, z) => {
    const ld = JSON.parse(body);
    ld.offers = offers.map(o => {
      const out = { '@type': 'Offer', name: o.name, priceCurrency: 'GBP' };
      if (o.description) out.description = o.description;
      if (o.monthly) out.priceSpecification = { '@type': 'UnitPriceSpecification', priceCurrency: 'GBP', unitCode: 'MON', unitText: 'month', [o.from ? 'minPrice' : 'price']: P[o.key], valueAddedTaxIncluded: false };
      else if (o.from) out.priceSpecification = { '@type': 'PriceSpecification', priceCurrency: 'GBP', minPrice: P[o.key], valueAddedTaxIncluded: false };
      else out.price = P[o.key];
      return out;
    });
    return a + '\n' + JSON.stringify(ld) + '\n' + z;
  });

  if (/id="ld-faq"/.test(html)) {
    const qa = [...html.matchAll(/<details class="faq"[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)]
      .map(m => ({ '@type': 'Question', name: strip(m[1]), acceptedAnswer: { '@type': 'Answer', text: strip(m[2]) } }));
    const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa };
    html = html.replace(/(<script type="application\/ld\+json" id="ld-faq">)[\s\S]*?(<\/script>)/, '$1\n' + JSON.stringify(ld) + '\n$2');
  }

  if (html !== before) { fs.writeFileSync(file, html); changed++; console.log('Updated ' + rel); }
}
console.log(changed ? 'Done. Check the pages, then commit.' : 'No changes: every page already matches offers.json.');
