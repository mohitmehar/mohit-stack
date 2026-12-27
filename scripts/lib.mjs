import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve, sep } from 'node:path';

export const HOME_DIR = '.mohit-stack';

export function stateRoot() {
  return process.env.MOHIT_STACK_HOME || join(homedir(), HOME_DIR);
}

/** Resolve symlinks, also for a path whose last parts do not exist yet. */
export function realPath(path) {
  let head = resolve(path);
  const tail = [];
  while (!existsSync(head) && dirname(head) !== head) {
    tail.unshift(basename(head));
    head = dirname(head);
  }
  return join(existsSync(head) ? realpathSync(head) : head, ...tail);
}

export function isInside(path, dir) {
  return path === dir || path.startsWith(dir.endsWith(sep) ? dir : dir + sep);
}

/** The top folder of the git repo that holds `cwd`, or `cwd` itself. */
export function projectRoot(cwd) {
  try {
    const top = execFileSync('git', ['rev-parse', '--show-toplevel'], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return realPath(top.trim());
  } catch {
    return realPath(cwd);
  }
}

/** Per-project state lives outside the repo, so the builder does not trip over it. */
export function projectDir(root) {
  const id = createHash('sha256').update(root).digest('hex').slice(0, 12);
  return join(stateRoot(), `${basename(root)}-${id}`);
}

export function checksDir(root) {
  return join(projectDir(root), 'checks');
}

export function readState(root) {
  const file = join(projectDir(root), 'state.json');
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
}

export function writeState(root, state) {
  const dir = projectDir(root);
  mkdirSync(dir, { recursive: true });
  const temp = join(dir, `state.${process.pid}.tmp`);
  writeFileSync(temp, `${JSON.stringify(state, null, 2)}\n`);
  renameSync(temp, join(dir, 'state.json'));
}

/** Why work must stop, or null while it is within its limits. */
export function limitReached(state, now = Date.now()) {
  const { limits } = state;
  if (!limits) return null;
  const minutes = (now - limits.startedAt) / 60_000;
  if (minutes >= limits.minutes) return `the time limit of ${limits.minutes} minutes is used up`;
  // The first failed check is not a repair. Every failure after it is.
  const failedRepairs = Math.max(0, (state.failures ?? 0) - 1);
  if (failedRepairs >= limits.repairs) return `${failedRepairs} repairs in a row have failed`;
  return null;
}
