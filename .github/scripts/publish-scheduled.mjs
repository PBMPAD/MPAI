// Publishes Website blog posts held in _scheduled/ once their date has arrived.
// Run by .github/workflows/publish-scheduled.yml. _scheduled/ is not published: GitHub Pages
// (Jekyll) leaves out folders whose names start with an underscore.
//
// For each post in _scheduled/schedule.json whose date is today or earlier (UK time):
//   - if it has "requires", hold it until that page answers 200 on https://mpai.site
//   - fill in the publish date, move it to websites-blog/<slug>/, add its card to the top of the
//     list on blog/index.html (one Blog for both sides since 12/12/26), add it to sitemap.xml,
//     and take it off the schedule.
//
// Never publishes outside MPAI hours: Monday to Friday, 08:30 to 17:30 UK time.
//
// Options (for testing):
//   --dry-run          say what would happen, change nothing
//   --now=ISO          pretend it is this moment, e.g. --now=2026-12-04T09:00:00Z
//   --ignore-hours     skip the hours check (only allowed with --dry-run)
//   --site=URL         where to check "requires" pages (default https://mpai.site)
import fs from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map(a => {
  const [k, ...v] = a.replace(/^--/, '').split('=');
  return [k, v.length ? v.join('=') : true];
}));
const dryRun = !!args['dry-run'];
const site = (args.site || 'https://mpai.site').replace(/\/$/, '');
const root = process.cwd();
const now = args.now ? new Date(args.now) : new Date();

function ukParts(d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23',
  }).formatToParts(d).map(x => [x.type, x.value]));
  return { iso: `${p.year}-${p.month}-${p.day}`, dmy: `${p.day}/${p.month}/${p.year.slice(2)}`, weekday: p.weekday, minutes: +p.hour * 60 + +p.minute, time: `${p.hour}:${p.minute}` };
}

const uk = ukParts(now);
const out = [];
const log = s => { console.log(s); };
const setOutput = (k, v) => { if (process.env.GITHUB_OUTPUT && !dryRun) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`); };

log(`UK time: ${uk.weekday} ${uk.iso} ${uk.time}${dryRun ? ' (dry run)' : ''}`);

const inHours = !['Sat', 'Sun'].includes(uk.weekday) && uk.minutes >= 8 * 60 + 30 && uk.minutes < 17 * 60 + 30;
if (!inHours) {
  if (args['ignore-hours'] && dryRun) log('Outside MPAI hours (Mon-Fri 08:30-17:30 UK), carrying on because this is a dry run.');
  else { log('Outside MPAI hours (Mon-Fri 08:30-17:30 UK). Nothing published.'); setOutput('published', ''); process.exit(0); }
}

const schedFile = path.join(root, '_scheduled', 'schedule.json');
if (!fs.existsSync(schedFile)) { log('No _scheduled/schedule.json. Nothing to do.'); setOutput('published', ''); process.exit(0); }
const schedule = JSON.parse(fs.readFileSync(schedFile, 'utf8')).sort((a, b) => a.date.localeCompare(b.date));

async function isLive(p) {
  try {
    const r = await fetch(site + p, { redirect: 'follow', headers: { 'cache-control': 'no-cache' } });
    return r.status === 200;
  } catch { return false; }
}

const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const write = (f, s) => { if (!dryRun) fs.writeFileSync(path.join(root, f), s); };

const BLOG_INDEX = 'blog/index.html';
let indexHtml = read(BLOG_INDEX);
let sitemap = read('sitemap.xml');
const eol = indexHtml.includes('\r\n') ? '\r\n' : '\n';
const remaining = [];

for (const post of schedule) {
  const { slug, date } = post;
  if (date > uk.iso) { log(`Waiting: ${slug} is due ${date}.`); remaining.push(post); continue; }
  if (fs.existsSync(path.join(root, 'websites-blog', slug, 'index.html'))) {
    log(`Already live: ${slug}. Taking it off the schedule.`); continue;
  }
  if (post.requires && !(await isLive(post.requires))) {
    log(`Holding: ${slug} is due ${date} but ${site}${post.requires} is not live yet.`); remaining.push(post); continue;
  }

  const fill = s => s.replaceAll('{{DATE_DMY}}', uk.dmy).replaceAll('{{DATE_ISO}}', uk.iso);
  const page = fill(fs.readFileSync(path.join(root, '_scheduled', slug, 'index.html'), 'utf8'));
  const card = fill(fs.readFileSync(path.join(root, '_scheduled', slug, 'card.html'), 'utf8')).replace(/\r?\n/g, eol);

  // Newest first: the card goes straight after the opening of the posts list.
  const marker = `<ul class="posts">${eol}`;
  if (!indexHtml.includes(marker)) throw new Error(`${BLOG_INDEX}: <ul class="posts"> not found`);
  indexHtml = indexHtml.replace(marker, marker + card);

  // Sitemap: Websites posts sit together in A-Z order, after the last one already listed;
  // the Blog page is marked as changed today.
  const loc = `https://mpai.site/websites-blog/${slug}/`;
  if (!sitemap.includes(`<loc>${loc}</loc>`)) {
    const lines = sitemap.split(/\r?\n/);
    const entry = `  <url><loc>${loc}</loc><lastmod>${uk.iso}</lastmod></url>`;
    const isPost = l => /<loc>https:\/\/mpai\.site\/websites-blog\/[^<]+\/<\/loc>/.test(l);
    const start = lines.findIndex(isPost);
    if (start === -1) {
      lines.splice(lines.findIndex(l => l.includes('</urlset>')), 0, entry);
    } else {
      let end = start;
      while (end < lines.length && isPost(lines[end])) end++;
      const block = [...lines.slice(start, end), entry].sort();
      lines.splice(start, end - start, ...block);
    }
    sitemap = lines.join(sitemap.includes('\r\n') ? '\r\n' : '\n');
  }
  sitemap = sitemap.replace(/(<loc>https:\/\/mpai\.site\/blog\/<\/loc><lastmod>)[^<]*/, `$1${uk.iso}`);

  if (!dryRun) {
    fs.mkdirSync(path.join(root, 'websites-blog', slug), { recursive: true });
    fs.writeFileSync(path.join(root, 'websites-blog', slug, 'index.html'), page);
    fs.rmSync(path.join(root, '_scheduled', slug), { recursive: true, force: true });
  }
  log(`Published: ${slug} (due ${date}), dated ${uk.dmy}.`);
  out.push(slug);
}

if (out.length) {
  write(BLOG_INDEX, indexHtml);
  write('sitemap.xml', sitemap);
}
if (remaining.length !== schedule.length) write('_scheduled/schedule.json', JSON.stringify(remaining, null, 2) + '\n');
setOutput('published', out.join(' '));
log(out.length ? `${dryRun ? 'Would publish' : 'Published'}: ${out.join(', ')}` : 'Nothing due today.');
