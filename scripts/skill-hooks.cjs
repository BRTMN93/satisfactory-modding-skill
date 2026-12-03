// Claude Code hooks that turn rules of this skill into barriers (references/learning.md, section 6).
//   node skill-hooks.cjs guard  - PreToolUse: a working chat may write only learned/ and local/ in this skill's folder
//   node skill-hooks.cjs stop   - Stop: a chat that started a test run has a watcher sub-agent; a closing chat that wrote to learned/ hands the inbox to folding
// A session whose working folder is this skill (the folding chat) is exempt. Any other folding session creates local/folding.lock first and deletes it at the end; a lock older than 6 h counts as absent.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const norm = p => path.resolve(p).replace(/\\/g, '/').toLowerCase();
const root = path.resolve(__dirname, '..');
const rootN = norm(root) + '/';
const inside = p => p && (norm(p) + '/').startsWith(rootN);
const allowed = p => ['learned/', 'local/'].some(d => (norm(p) + '/').startsWith(rootN + d));

function folding() {
  try { return Date.now() - fs.statSync(path.join(root, 'local', 'folding.lock')).mtimeMs < 6 * 3600e3; }
  catch { return false; }
}

function guard(e) {
  if (folding() || inside(e.cwd)) return; // the folding chat runs in this folder (README.md)
  const i = e.tool_input || {};
  const fp = i.file_path || i.notebook_path;
  if (fp && inside(fp) && !allowed(fp)) {
    deny(`${fp} is in the satisfactory-modding skill. A working chat writes only to learned/ (or local/); folding is a separate step (references/learning.md, sections 1 and 4).`);
  }
  // Bash and PowerShell: block git commands that change the skill's repository, and shell writes into its tracked folders.
  // Heuristic: it reads the command text only, so the skill's folder name or the .claude/skills path must appear in it.
  const cmd = i.command || '';
  // Paths into another named skill (a project's .claude/skills/<name>) are not this skill.
  const own = cmd.replace(/\.claude[\\/]+skills[\\/]+(?!satisfactory-modding)[\w-]+/gi, '');
  if (!/satisfactory-modding|\.claude[\\/]+skills/i.test(own)) return;
  const gitWrite = /\bgit\b[^|;&\n]*\b(commit|reset|checkout|restore|rebase|merge|push|pull|stash|clean|add|rm|mv|tag|switch|apply|am|cherry-pick|revert)\b/.test(cmd);
  if (gitWrite) {
    deny('git commands that change the satisfactory-modding skill repository run only in a folding session (references/learning.md, section 4).');
  }
  const shellCmd = cmd.replace(/\d*>\s*\/dev\/null|\d*>\s*\$null|\d*>&\d/g, ''); // stderr redirects are no writes
  const shellWrite = />|\bsed\s+-[a-z]*i|\btee\b|\bcp\b|\bmv\b|\brm\b|\bperl\s+-[a-z]*i|Set-Content|Add-Content|Out-File|Copy-Item|Move-Item|Remove-Item|New-Item|Rename-Item/.test(shellCmd);
  if (shellWrite) {
    const targets = [...cmd.matchAll(/satisfactory-modding[\\/]+([^\s'"|;&)]*)/gi)].map(m => m[1].replace(/\\/g, '/'));
    if (targets.some(t => t && !/^(learned|local)\//.test(t))) {
      deny('shell writes into the tracked folders of the satisfactory-modding skill run only in a folding session (references/learning.md, section 1).');
    }
  }
}

function deny(msg) {
  process.stderr.write(msg + ' If this is the folding session, create local/folding.lock first.\n');
  process.exit(2);
}

// A test run started without a watcher sub-agent (references/test-automation.md, "Watchers and run length").
// local/test-run-pattern.txt holds a regex of the commands that start a run; without the file this check is off.
const WATCH_MARK = 'Watcher barrier:';
function unwatchedRun(lines) {
  let pattern;
  try { pattern = new RegExp(fs.readFileSync(path.join(root, 'local', 'test-run-pattern.txt'), 'utf8').trim() || '(?!)', 'i'); } catch { return false; }
  let run = -1, prevRun = -1, watch = -1, told = -1, n = 0;
  for (const line of lines) {
    n++;
    if (!line.includes('tool_use')) {
      if (line.includes(WATCH_MARK) && !line.includes('tool_result')) told = n;
      continue;
    }
    let content;
    try { content = JSON.parse(line).message?.content; } catch { continue; }
    if (!Array.isArray(content)) continue;
    for (const c of content) {
      if (c.type !== 'tool_use') continue;
      const inp = c.input || {};
      if (pattern.test(inp.command || '')) { prevRun = run; run = n; }
      if ((c.name === 'Agent' || c.name === 'Task') && /watch/i.test(JSON.stringify(inp))) watch = n;
      if (c.name === 'SendMessage' && /watch/i.test(inp.to || '')) watch = n;
    }
  }
  // a watcher counts when it came after the run before the last one, so it may be started in the same turn just ahead of the run
  return run >= 0 && watch <= prevRun && told <= run;
}

// An inbox entry that waits for folding: a bullet outside "## Rule violations", whose entries stay there (references/learning.md, section 6).
function waiting() {
  const dir = path.join(root, 'learned');
  return fs.readdirSync(dir).filter(f => f.endsWith('.md')).some(f =>
    fs.readFileSync(path.join(dir, f), 'utf8').split(/^## /m).some(s => !s.startsWith('Rule violations') && /^- /m.test(s)));
}

// The chat ran its closing step: a skill or slash command matching local/close-pattern.txt. Without the file the inbox check is off.
function closing(lines) {
  let re;
  try { re = new RegExp(fs.readFileSync(path.join(root, 'local', 'close-pattern.txt'), 'utf8').trim() || '(?!)', 'i'); } catch { return false; }
  return lines.some(line => {
    const typed = line.match(/<command-name>[^a-z]?([a-z0-9_:.-]+)</i);
    if (typed && re.test(typed[1])) return true;
    if (!line.includes('"Skill"')) return false;
    try { return JSON.parse(line).message.content.some(c => c.type === 'tool_use' && c.name === 'Skill' && re.test(c.input.skill || '')); } catch { return false; }
  });
}

function stop(e) {
  if (e.stop_hook_active || !e.transcript_path) return;
  let wrote = false, sent = false, lines;
  try { lines = fs.readFileSync(e.transcript_path, 'utf8').split('\n'); } catch { return; }
  if (unwatchedRun(lines)) {
    process.stdout.write(JSON.stringify({ decision: 'block', reason: WATCH_MARK + ' this chat started a test run and no watcher sub-agent. Start the watchers the run\'s expected length asks for (references/test-automation.md, "Watchers and run length"; prompts in scripts/watcher-prompt.md); a background script is not a watcher. A run under 1 minute or already over needs none: say so and close.' }));
    return;
  }
  if (folding() || inside(e.cwd)) return;
  for (const line of lines) {
    if (!line.includes('tool_use')) continue;
    let content;
    try { content = JSON.parse(line).message?.content; } catch { continue; }
    if (!Array.isArray(content)) continue;
    for (const c of content) {
      if (c.type !== 'tool_use') continue;
      const inp = c.input || {};
      const fp = inp.file_path || '';
      if (/^(Write|Edit|MultiEdit)$/.test(c.name) && fp && inside(fp) &&(norm(fp) + '/').startsWith(rootN + 'learned/')) wrote = true, sent = false;
      const isMsg = /SendMessage|send_message/i.test(c.name);
      const cmdW = /learned[\\/][\w.-]+/.test(inp.command || '') && />|\btee\b|Add-Content|Set-Content|Out-File|\bcp\b|\bmv\b/.test(inp.command || '');
      if (cmdW) { wrote = true; sent = false; }
      // "sent" counts only a message tool call that comes after the last write to the inbox
      if (isMsg && JSON.stringify(inp).includes('fold the findings inbox')) sent = true;
    }
  }
  if (!wrote || sent || !closing(lines)) return;
  let pending = '';
  try { pending = execFileSync('git', ['-C', root, 'status', '--porcelain', '--', 'learned/'], { encoding: 'utf8' }).trim(); }
  catch { return; }
  if (!pending || !waiting()) return;
  let user = '';
  try { user = fs.readFileSync(path.join(root, 'local', 'user.md'), 'utf8'); } catch {}
  const reason = /fold/i.test(user)
    ? 'This chat added entries to the satisfactory-modding inbox (learned/). Send the folding chat named in local/user.md the message "fold the findings inbox" with SendMessage, check it arrived, then close (SKILL.md, the inbox rule).'
    : 'This chat added entries to the satisfactory-modding inbox (learned/). Apply references/learning.md section 3: count the waiting entries and ask the user once if a threshold is met, then close.';
  process.stdout.write(JSON.stringify({ decision: 'block', reason }));
}

let buf = '';
process.stdin.on('data', d => (buf += d));
process.stdin.on('end', () => {
  let e = {};
  try { e = JSON.parse(buf || '{}'); } catch { return; }
  ({ guard, stop })[process.argv[2]]?.(e);
});
