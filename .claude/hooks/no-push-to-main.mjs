// Runs before Claude runs a shell command (PreToolUse hook, see .claude/settings.json).
// mpai.site goes live from main, so changes reach main only by a pull request Matthew merges.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const cmd = (input.tool_input && input.tool_input.command) || '';
if (!/\bgit\b[^;&|]*\bpush\b/.test(cmd)) process.exit(0);

const namesMain = /\bpush\b[^;&|]*(\s|:|\+)(refs\/heads\/)?main\b/.test(cmd);
let onMain = false;
try {
  onMain = execFileSync('git', ['branch', '--show-current'], { cwd: input.cwd || process.cwd(), encoding: 'utf8' }).trim() === 'main';
} catch {}
const bare = /\bpush\b(\s+(-u|--set-upstream|origin))*\s*($|[;&|])/.test(cmd);
if (namesMain || (onMain && bare)) {
  console.error('Blocked: never push straight to main, because main is the live site. ' +
    'Push the working branch and let Matthew merge a pull request.');
  process.exit(2);
}
