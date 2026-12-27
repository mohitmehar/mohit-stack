import assert from 'node:assert/strict';
import { test } from 'node:test';
import { needsPerson, pickJob, protectedChanges } from '../automation/queue.mjs';

const issue = (number, labels, extra = {}) => ({
  number, labels: labels.map((name) => ({ name })), author_association: 'OWNER', created_at: `2026-12-${10 + number}T00:00:00Z`, ...extra,
});
const limits = { runsToday: 0, cap: 3 };

test('the oldest ready issue from the owner is picked', () => {
  const picked = pickJob([issue(3, ['mstack:ready']), issue(1, ['mstack:ready']), issue(2, [])], limits);
  assert.equal(picked.issue.number, 1);
});

test('one job at a time', () => {
  const picked = pickJob([issue(1, ['mstack:ready']), issue(2, ['mstack:running'])], limits);
  assert.equal(picked.issue, null);
  assert.match(picked.why, /already running/);
});

test('the daily cap holds', () => {
  assert.match(pickJob([issue(1, ['mstack:ready'])], { runsToday: 3, cap: 3 }).why, /daily cap/);
});

test('issues from strangers, pull requests and parked issues are never work', () => {
  const stranger = issue(1, ['mstack:ready'], { author_association: 'NONE' });
  const pull = issue(2, ['mstack:ready'], { pull_request: {} });
  const parked = issue(3, ['mstack:ready', 'mstack:needs-decision']);
  assert.equal(pickJob([stranger, pull, parked], limits).issue, null);
});

test('an automated branch may not change its own exam, rules or pipeline', () => {
  const files = ['src/app.js', '.github/workflows/mstack-gates.yml', '.mstack/config.json', '.mstack/progress.md', 'automation/queue.mjs', 'docs/plans/a.md'];
  assert.deepEqual(protectedChanges(files), ['.github/workflows/mstack-gates.yml', '.mstack/config.json', 'automation/queue.mjs']);
});

test('only a job marked reversible may go without the person', () => {
  assert.equal(needsPerson(['risk:reversible']), false);
  assert.equal(needsPerson(['risk:irreversible']), true);
  assert.equal(needsPerson([]), true, 'no risk tag is treated as irreversible');
});
