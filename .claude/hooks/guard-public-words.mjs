// Runs before Claude edits or writes a file (PreToolUse hook, see .claude/settings.json).
// Stops a change that would put Matthew's day job on a page mpai.site publishes.
// Extra words or names can go in .claude/blocked-words.local, one per line. That file is
// not committed (see .gitignore), so a name in it never appears on GitHub.
import fs from 'node:fs';
import path from 'node:path';

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const t = input.tool_input || {};
const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const file = t.file_path ? path.relative(root, path.resolve(root, t.file_path)) : '';
if (!file || file.startsWith('..')) process.exit(0);

// Only files GitHub Pages publishes: not dot or underscore folders, not the _config.yml exclude list.
// _scheduled/ is checked too: its posts go live on their date.
const first = file.split(path.sep)[0];
if (/^[._]/.test(first) && first !== '_scheduled') process.exit(0);
let excluded = [];
try {
  excluded = fs.readFileSync(path.join(root, '_config.yml'), 'utf8')
    .split('\n').map(l => l.match(/^\s*-\s*(.+?)\s*$/)).filter(Boolean).map(m => m[1].replace(/\/$/, ''));
} catch {}
if (excluded.some(e => file === e || file.startsWith(e + '/'))) process.exit(0);

const added = [t.content, t.new_string, ...(t.edits || []).map(e => e.new_string)].filter(Boolean).join('\n');
if (!added) process.exit(0);

const words = ['surveyor', 'surveyors', 'surveying'];
try {
  words.push(...fs.readFileSync(path.join(root, '.claude', 'blocked-words.local'), 'utf8')
    .split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#')));
} catch {}
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hit = words.find(w => new RegExp(`\\b${esc(w)}\\b`, 'i').test(added));
if (hit) {
  console.error(`Blocked: this change would put "${hit}" on ${file}, which mpai.site publishes. ` +
    `The site never mentions Matthew's day job or employer. Reword it, or ask Matthew.`);
  process.exit(2);
}
