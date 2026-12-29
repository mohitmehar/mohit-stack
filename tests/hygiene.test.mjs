// Shift-left guard: fails the test run if a credential-shaped string is committed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const RULES = [
  [/AKIA[0-9A-Z]{16}/, 'AWS access key'],
  [/gh[pousr]_[A-Za-z0-9]{36,}/, 'GitHub token'],
  [/sk-ant-[A-Za-z0-9_-]{20,}/, 'Anthropic API key'],
  [/xox[baprs]-[A-Za-z0-9-]{20,}/, 'Slack token'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
];

test('no credential-shaped strings in tracked files', () => {
  const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n')
    .filter((f) => f && !/\.(png|jpg|jpeg|gif|mp4|ico|woff2?)$/.test(f) && !f.startsWith('tests/'));   // test fixtures hold fake keys on purpose
  const hits = [];
  for (const f of files) {
    let text;
    try { text = readFileSync(f, 'utf8'); } catch { continue; }
    for (const [re, name] of RULES) if (re.test(text)) hits.push(`${f}: ${name}`);
  }
  assert.deepEqual(hits, [], 'remove these before committing:\n' + hits.join('\n'));
});
