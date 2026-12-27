#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { checksDir, limitReached, projectRoot, readState, realPath, writeState } from './lib.mjs';
import { scanDiff } from './secrets.mjs';

const root = projectRoot(process.cwd());
const HELP = `Usage: node stack.mjs <command>

  check                      run the project's checks, then the hidden ones
  checks-dir                 print where hidden checks are kept
  seal                       lock the hidden checks (exam-writer only)
  review-result clear|serious   record a review (fresh-reviewer only)
  ship-check [base]          is this branch ready for a pull request?
  scan [base]                look for secrets in the changes
  learn "<lesson>"           save a lesson for the next build
  freeze <folder>            allow edits only inside this folder
  unfreeze                   lift that
  limits start [--minutes N] [--repairs N]
  limits show | clear
  status                     show what is switched on for this project`;

class Problem extends Error {}

function git(args, env = {}) {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ...env },
    maxBuffer: 256 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

/** A fingerprint of the code as it stands, saved or not. Our own notes are left out. */
function codeFingerprint() {
  const dir = mkdtempSync(join(tmpdir(), 'mstack-'));
  try {
    const env = { GIT_INDEX_FILE: join(dir, 'index') };
    git(['add', '-A', '--', '.', ':(exclude).mstack'], env);
    return git(['write-tree'], env);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function hashFolder(dir) {
  const hash = createHash('sha256');
  const files = readdirSync(dir, { recursive: true }).map(String).sort();
  for (const name of files) {
    const file = join(dir, name);
    if (statSync(file).isFile()) hash.update(`${name}\0`).update(readFileSync(file)).update('\0');
  }
  return hash.digest('hex');
}

function projectChecks() {
  const file = join(root, '.mstack', 'config.json');
  if (!existsSync(file)) throw new Problem('No checks are set. Create .mstack/config.json, for example {"checks": ["npm test"]}.');
  const { checks } = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(checks) || checks.length === 0) throw new Problem('.mstack/config.json needs a "checks" list with at least one command.');
  return checks;
}

function runHidden(state) {
  const dir = checksDir(root);
  if (!state.seal) {
    console.log('Hidden checks: none set for this project.');
    return true;
  }
  if (!existsSync(join(dir, 'run.sh')) || hashFolder(dir) !== state.seal) {
    throw new Problem('The hidden checks changed after they were sealed. Ask the person before going on.');
  }
  const run = spawnSync('bash', [join(dir, 'run.sh')], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, REPO: root },
    maxBuffer: 64 * 1024 * 1024,
    timeout: 10 * 60_000,
  });
  // Only names come back. Inputs and expected values stay hidden from the builder.
  const results = (run.stdout ?? '').split('\n').filter((line) => /^(PASS|FAIL) /.test(line));
  const failed = results.filter((line) => line.startsWith('FAIL '));
  console.log(`Hidden checks: ${results.length - failed.length} of ${results.length} passed.`);
  for (const line of failed) console.log(`  ${line}`);
  if (results.length === 0) console.log('  The hidden checks could not run. Does the project start?');
  return run.status === 0 && results.length > 0 && failed.length === 0;
}

function check() {
  const before = readState(root);
  const stop = limitReached(before);
  if (stop) throw new Problem(`Stop here: ${stop}. Tell the person what is blocking you.`);

  let passed = true;
  for (const command of projectChecks()) {
    console.log(`> ${command}`);
    const run = spawnSync(command, { cwd: root, shell: true, stdio: 'inherit' });
    if (run.status !== 0) {
      console.log(`Failed: ${command}`);
      passed = false;
    }
  }
  if (!runHidden(before)) passed = false;

  const state = readState(root);
  state.failures = passed ? 0 : (state.failures ?? 0) + 1;
  state.checked = passed ? codeFingerprint() : null;
  writeState(root, state);
  console.log(passed ? 'All checks passed.' : 'Checks failed.');
  const nowStopped = limitReached(state);
  if (nowStopped) console.log(`Stop here: ${nowStopped}. Tell the person what is blocking you.`);
  return passed ? 0 : 1;
}

function seal() {
  const dir = checksDir(root);
  if (!existsSync(join(dir, 'run.sh'))) throw new Problem(`Write ${join(dir, 'run.sh')} first.`);
  writeState(root, { ...readState(root), seal: hashFolder(dir), checked: null });
  console.log('Hidden checks sealed.');
}

function reviewResult(result) {
  if (!['clear', 'serious'].includes(result)) throw new Problem('Use: review-result clear, or review-result serious.');
  writeState(root, { ...readState(root), reviewed: result === 'clear' ? codeFingerprint() : null });
  console.log(`Review recorded: ${result}.`);
}

function defaultBase() {
  for (const ref of ['origin/HEAD', 'origin/main', 'origin/master', 'main', 'master']) {
    try {
      return git(['rev-parse', '--abbrev-ref', '--verify', ref]);
    } catch {
      // Try the next name.
    }
  }
  throw new Problem('Could not find the main branch. Name it: ship-check <base>.');
}

function scan(base) {
  const from = git(['merge-base', base, 'HEAD']);
  const diff = git(['diff', '--no-color', '--no-ext-diff', '--unified=0', from]);
  const untracked = git(['ls-files', '--others', '--exclude-standard']).split('\n').filter(Boolean);
  const newFiles = untracked.map((name) => {
    const text = readFileSync(join(root, name), 'utf8');
    return `+++ b/${name}\n@@ -0,0 +1 @@\n${text.split('\n').map((line) => `+${line}`).join('\n')}`;
  });
  return scanDiff([diff, ...newFiles].join('\n'));
}

function reportSecrets(found) {
  // Never print the value: this output ends up in logs.
  for (const { file, line, kind } of found) console.log(`  ${file}:${line} looks like ${kind}`);
}

function shipCheck(base = defaultBase()) {
  const state = readState(root);
  const code = codeFingerprint();
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  const secrets = scan(base);
  let merges = true;
  try {
    git(['merge-tree', '--write-tree', 'HEAD', base]);
  } catch (error) {
    if (error.status !== 1) throw error;
    merges = false;
  }
  const results = [
    [branch !== base.replace(/^origin\//, ''), 'on its own branch'],
    [git(['status', '--porcelain']) === '', 'everything is committed'],
    [state.checked === code, 'checks passed on exactly this code'],
    [state.reviewed === code, 'a fresh reviewer cleared exactly this code'],
    [secrets.length === 0, 'no secrets in the changes'],
    [merges, `merges into ${base} without conflicts`],
  ];
  for (const [ok, label] of results) console.log(`${ok ? 'yes' : 'NO '}  ${label}`);
  reportSecrets(secrets);
  return results.every(([ok]) => ok) ? 0 : 1;
}

function learn(lesson) {
  const text = lesson?.replace(/\s+/g, ' ').trim();
  if (!text) throw new Problem('Give the lesson in quotes.');
  const file = join(root, '.mstack', 'lessons.md');
  const current = existsSync(file) ? readFileSync(file, 'utf8') : '# Lessons\n\n';
  if (current.toLowerCase().includes(`: ${text.toLowerCase()}\n`)) {
    console.log('Already saved.');
    return;
  }
  mkdirSync(join(root, '.mstack'), { recursive: true });
  writeFileSync(file, `${current}- ${new Date().toISOString().slice(0, 10)}: ${text}\n`);
  console.log('Lesson saved.');
}

function freeze(folder) {
  if (!folder) throw new Problem('Name the folder.');
  const dir = realPath(resolve(folder));
  if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new Problem(`${folder} is not a folder.`);
  writeState(root, { ...readState(root), freeze: dir });
  console.log(`Edits are now limited to ${dir}.`);
}

function unfreeze() {
  const { freeze: _, ...state } = readState(root);
  writeState(root, state);
  console.log('Edits are allowed everywhere again.');
}

function numberFlag(args, name, fallback) {
  const at = args.indexOf(name);
  if (at === -1) return fallback;
  const value = Number(args[at + 1]);
  if (!Number.isFinite(value) || value <= 0) throw new Problem(`${name} needs a number above 0.`);
  return value;
}

function limits([action, ...args]) {
  const state = readState(root);
  if (action === 'start') {
    if (state.limits) throw new Problem('Limits are already running. The person has to clear them first.');
    const next = { startedAt: Date.now(), minutes: numberFlag(args, '--minutes', 120), repairs: numberFlag(args, '--repairs', 3) };
    writeState(root, { ...state, failures: 0, limits: next });
    console.log(`Limits on: ${next.minutes} minutes, ${next.repairs} repairs in a row.`);
  } else if (action === 'clear') {
    const { limits: _, ...rest } = state;
    writeState(root, { ...rest, failures: 0 });
    console.log('Limits cleared.');
  } else if (action === 'show') {
    if (!state.limits) return console.log('No limits are running.');
    const used = Math.floor((Date.now() - state.limits.startedAt) / 60_000);
    console.log(`${used} of ${state.limits.minutes} minutes used, ${state.failures ?? 0} failed checks in a row.`);
  } else {
    throw new Problem('Use: limits start, limits show or limits clear.');
  }
}

function status() {
  const state = readState(root);
  const code = codeFingerprint();
  console.log('Risky commands: the person is asked first, always on.');
  console.log(`Folder limit: ${state.freeze ?? 'off'}`);
  if (state.limits) limits(['show']);
  else console.log('Time and repair limits: off');
  console.log(`Hidden checks: ${state.seal ? 'sealed' : 'none set'}`);
  console.log(`Checks passed on this code: ${state.checked === code ? 'yes' : 'no'}`);
  console.log(`Fresh review cleared this code: ${state.reviewed === code ? 'yes' : 'no'}`);
}

function main([command, ...args]) {
  switch (command) {
    case 'check': return check();
    case 'checks-dir':
      mkdirSync(checksDir(root), { recursive: true });
      return console.log(checksDir(root));
    case 'seal': return seal();
    case 'review-result': return reviewResult(args[0]);
    case 'ship-check': return shipCheck(args[0]);
    case 'scan': {
      const found = scan(args[0] ?? defaultBase());
      reportSecrets(found);
      console.log(found.length ? `${found.length} possible secrets.` : 'No secrets found.');
      return found.length ? 1 : 0;
    }
    case 'learn': return learn(args.join(' '));
    case 'freeze': return freeze(args[0]);
    case 'unfreeze': return unfreeze();
    case 'limits': return limits(args);
    case 'status': return status();
    default:
      console.log(HELP);
      return command ? 1 : 0;
  }
}

try {
  process.exitCode = main(process.argv.slice(2)) ?? 0;
} catch (error) {
  console.error(error instanceof Problem ? error.message : `Unexpected error: ${error.message}`);
  process.exitCode = 1;
}
