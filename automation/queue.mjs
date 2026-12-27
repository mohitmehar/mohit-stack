#!/usr/bin/env node
// The scheduler and the gates for the automated layer. Plain code, no model call.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const LABELS = { ready: 'mstack:ready', running: 'mstack:running', decision: 'mstack:needs-decision', done: 'mstack:done' };
const TRUSTED = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);
/** Paths an automated branch may never change: its own exam, rules and pipeline. */
const PROTECTED = [/^\.github\//, /^\.mstack\/config\.json$/, /^automation\//, /^CODEOWNERS$/];

const names = (issue) => (issue.labels ?? []).map((label) => (typeof label === 'string' ? label : label.name));

/** Which issue to start next, or why none. One job at a time, oldest first, under a daily cap. */
export function pickJob(issues, { runsToday, cap }) {
  const open = issues.filter((issue) => !issue.pull_request);
  if (open.some((issue) => names(issue).includes(LABELS.running))) return { issue: null, why: 'a job is already running' };
  if (runsToday >= cap) return { issue: null, why: `the daily cap of ${cap} jobs is reached` };
  const ready = open
    .filter((issue) => names(issue).includes(LABELS.ready) && !names(issue).includes(LABELS.decision))
    // Anyone can open an issue on a public repo. Only the owner's own issues are work.
    .filter((issue) => TRUSTED.has(issue.author_association))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  return ready.length ? { issue: ready[0], why: 'oldest ready issue' } : { issue: null, why: 'nothing is ready' };
}

/** Files an automated branch changed that it must not. */
export function protectedChanges(files) {
  return files.filter((file) => PROTECTED.some((pattern) => pattern.test(file)));
}

/** An irreversible job never merges without the person. */
export function needsPerson(labels) {
  return !labels.includes('risk:reversible');
}

function gh(args) {
  return execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
}

function schedule() {
  const repo = process.env.GITHUB_REPOSITORY;
  const cap = Number(process.env.MSTACK_DAILY_JOBS || 3);
  const today = new Date().toISOString().slice(0, 10);
  const issues = JSON.parse(gh(['api', `repos/${repo}/issues?state=open&per_page=100`]));
  const runs = JSON.parse(gh(['api', `repos/${repo}/actions/workflows/mstack-worker.yml/runs?created=>=${today}&per_page=100`]));
  const { issue, why } = pickJob(issues, { runsToday: runs.total_count, cap });
  if (!issue) return console.log(`Nothing started: ${why}.`);
  gh(['api', '-X', 'POST', `repos/${repo}/issues/${issue.number}/labels`, '-f', `labels[]=${LABELS.running}`]);
  gh(['api', '-X', 'DELETE', `repos/${repo}/issues/${issue.number}/labels/${encodeURIComponent(LABELS.ready)}`]);
  gh(['workflow', 'run', 'mstack-worker.yml', '-f', `issue=${issue.number}`]);
  console.log(`Started issue #${issue.number} (${why}).`);
}

function gate([base]) {
  const files = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const bad = protectedChanges(files);
  if (bad.length === 0) return console.log('Diff guard: no protected file was changed.');
  console.log('Diff guard: an automated branch changed files it must not:');
  for (const file of bad) console.log(`  ${file}`);
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'schedule') schedule();
  else if (command === 'gate') gate(args);
  else {
    console.log('Usage: node queue.mjs schedule | gate <base>');
    process.exitCode = 1;
  }
}
