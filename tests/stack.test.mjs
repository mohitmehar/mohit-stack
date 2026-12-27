import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { scanDiff } from '../scripts/secrets.mjs';

const stack = join(dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'stack.mjs');

function sandbox(checks = ['node test.js']) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'mstack-test-')));
  const box = { repo: join(dir, 'repo'), home: join(dir, 'state') };
  mkdirSync(join(box.repo, '.mstack'), { recursive: true });
  box.git = (...args) => execFileSync('git', args, { cwd: box.repo, encoding: 'utf8' }).trim();
  box.run = (...args) => spawnSync('node', [stack, ...args], {
    cwd: box.repo, encoding: 'utf8', env: { ...process.env, MOHIT_STACK_HOME: box.home },
  });
  box.write = (name, text) => writeFileSync(join(box.repo, name), text);
  box.git('init', '-q', '-b', 'main');
  box.git('config', 'user.email', 'test@example.com');
  box.git('config', 'user.name', 'Test');
  box.write('.mstack/config.json', JSON.stringify({ checks }));
  box.write('app.js', 'module.exports = (a, b) => a + b;\n');
  box.write('test.js', "require('assert').equal(require('./app.js')(1, 2), 3);\n");
  box.git('add', '-A');
  box.git('commit', '-q', '-m', 'start');
  box.git('checkout', '-q', '-b', 'feature');
  return box;
}

function hidden(box, script) {
  const dir = box.run('checks-dir').stdout.trim();
  writeFileSync(join(dir, 'run.sh'), script);
  chmodSync(join(dir, 'run.sh'), 0o755);
  return dir;
}

test('check runs the project checks and reports', () => {
  const box = sandbox();
  const good = box.run('check');
  assert.equal(good.status, 0, good.stdout + good.stderr);
  assert.match(good.stdout, /All checks passed/);
  box.write('app.js', 'module.exports = (a, b) => a - b;\n');
  assert.equal(box.run('check').status, 1);
});

test('check refuses to run with no checks set', () => {
  const box = sandbox();
  box.write('.mstack/config.json', '{}');
  const run = box.run('check');
  assert.equal(run.status, 1);
  assert.match(run.stderr, /checks/);
});

test('hidden checks run, and only their names come back', () => {
  const box = sandbox();
  hidden(box, 'echo "PASS adds"; echo "FAIL rejects text input"; echo "expected SECRET-VALUE-42"; exit 1\n');
  assert.equal(box.run('seal').status, 0);
  const run = box.run('check');
  assert.equal(run.status, 1);
  assert.match(run.stdout, /Hidden checks: 1 of 2 passed/);
  assert.match(run.stdout, /FAIL rejects text input/);
  assert.doesNotMatch(run.stdout + run.stderr, /SECRET-VALUE-42/);
});

test('hidden checks that changed after sealing stop the run', () => {
  const box = sandbox();
  const dir = hidden(box, 'echo "PASS adds"\n');
  box.run('seal');
  assert.equal(box.run('check').status, 0);
  writeFileSync(join(dir, 'run.sh'), 'echo "PASS anything"\n');
  const run = box.run('check');
  assert.equal(run.status, 1);
  assert.match(run.stderr, /changed after they were sealed/);
});

test('hidden checks that print nothing do not count as a pass', () => {
  const box = sandbox();
  hidden(box, 'exit 0\n');
  box.run('seal');
  assert.equal(box.run('check').status, 1);
});

test('ship-check wants checks and a review on exactly this code', () => {
  const box = sandbox();
  box.write('app.js', 'module.exports = (a, b) => b + a;\n');
  box.git('commit', '-qam', 'swap');
  assert.equal(box.run('ship-check', 'main').status, 1, 'nothing checked yet');
  assert.equal(box.run('check').status, 0);
  assert.match(box.run('ship-check', 'main').stdout, /NO {3}a fresh reviewer/);
  assert.equal(box.run('review-result', 'clear').status, 0);
  const ready = box.run('ship-check', 'main');
  assert.equal(ready.status, 0, ready.stdout + ready.stderr);

  box.write('app.js', 'module.exports = (a, b) => a + b + 0;\n');
  box.git('commit', '-qam', 'late change');
  const stale = box.run('ship-check', 'main');
  assert.equal(stale.status, 1);
  assert.match(stale.stdout, /NO {3}checks passed on exactly this code/);
  assert.match(stale.stdout, /NO {3}a fresh reviewer/);
});

test('ship-check refuses the main branch, uncommitted work and a serious review', () => {
  const box = sandbox();
  box.run('check');
  box.run('review-result', 'serious');
  assert.match(box.run('ship-check', 'main').stdout, /NO {3}a fresh reviewer/);
  box.write('new.js', '1;\n');
  assert.match(box.run('ship-check', 'main').stdout, /NO {3}everything is committed/);
  box.git('checkout', '-q', 'main');
  assert.match(box.run('ship-check', 'main').stdout, /NO {3}on its own branch/);
});

test('ship-check and scan catch a secret without printing it', () => {
  const box = sandbox();
  const key = `sk-ant-${'a1B2'.repeat(10)}`;
  box.write('config.js', `const key = "${key}";\n`);
  const scan = box.run('scan', 'main');
  assert.equal(scan.status, 1);
  assert.match(scan.stdout, /config\.js:1 looks like an Anthropic key/);
  assert.doesNotMatch(scan.stdout, new RegExp(key));
  box.git('add', '-A');
  box.git('commit', '-qm', 'oops');
  assert.match(box.run('ship-check', 'main').stdout, /NO {3}no secrets/);
});

test('the secret scan reads added lines only and flags secret files', () => {
  const diff = [
    'diff --git a/a.js b/a.js', '--- a/a.js', '+++ b/a.js', '@@ -1,2 +1,2 @@',
    '-const old = "AKIAABCDEFGHIJKLMNOP";', '+const fine = 1;', '+const url = "postgres://admin:hunter2222@db.example.com/app";',
    'diff --git a/.env b/.env', '--- /dev/null', '+++ b/.env', '@@ -0,0 +1 @@', '+PORT=3000',
    'diff --git a/.env.example b/.env.example', '--- /dev/null', '+++ b/.env.example', '@@ -0,0 +1 @@', '+PORT=',
  ].join('\n');
  assert.deepEqual(scanDiff(diff), [
    { file: 'a.js', line: 2, kind: 'a password in a URL' },
    { file: '.env', line: 1, kind: 'a file that holds secrets' },
  ]);
});

test('learn saves a lesson once', () => {
  const box = sandbox();
  assert.equal(box.run('learn', 'Dates   arrive as text, parse them').status, 0);
  assert.match(box.run('learn', 'dates arrive as text, parse them').stdout, /Already saved/);
  const lessons = readFileSync(join(box.repo, '.mstack', 'lessons.md'), 'utf8');
  assert.equal(lessons.match(/Dates arrive as text/g).length, 1);
  assert.equal(box.run('learn').status, 1);
});

test('limits show what is used', () => {
  const box = sandbox();
  assert.match(box.run('limits', 'show').stdout, /No limits/);
  box.run('limits', 'start', '--minutes', '30', '--repairs', '2');
  assert.match(box.run('limits', 'show').stdout, /0 of 30 minutes used/);
  assert.equal(box.run('limits', 'start', '--minutes', '-1').status, 1);
});
