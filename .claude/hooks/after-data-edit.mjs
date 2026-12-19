// Runs after Claude edits or writes a file (PostToolUse hook, see .claude/settings.json).
// data/offers.json and data/wants.json are the one place prices and wants live. After either
// changes, tools/apply-offers.js copies them into the pages, so a page never shows an old price.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const f = (input.tool_input && input.tool_input.file_path) || '';
const rel = f ? path.relative(root, path.resolve(root, f)).split(path.sep).join('/') : '';
if (rel !== 'data/offers.json' && rel !== 'data/wants.json') process.exit(0);

try {
  JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
} catch (e) {
  console.error(`${rel} is not valid JSON any more (${e.message}). Fix it before going on.`);
  process.exit(2);
}
try {
  const out = execFileSync('node', ['tools/apply-offers.js'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  console.log(`Ran tools/apply-offers.js after ${rel} changed.\n${out}`);
} catch (e) {
  console.error(`tools/apply-offers.js failed after ${rel} changed:\n${e.stderr || e.message}`);
  process.exit(2);
}
