#!/usr/bin/env node
// Runs before every tool call. It stops accidents and shortcuts. It reads
// commands as text, so it is not a sandbox and cannot stop a determined attacker.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { HOME_DIR, isInside, limitReached, projectRoot, readState, realPath, stateRoot } from './lib.mjs';

const EDIT_TOOLS = new Set(['Edit', 'Write', 'NotebookEdit']);
const SCRATCH = new Set(['node_modules', 'dist', 'build', 'out', 'coverage', '.next', '.cache', '.turbo', '__pycache__', 'target']);

const ASK_FIRST = [
  [/\bgit\s+reset\b.*--hard/, 'throws away uncommitted work'],
  [/\bgit\s+clean\b.*\s-\w*f/, 'deletes untracked files'],
  [/\bgit\s+(checkout|restore)\s+(--\s+)?\.(\s|$)/, 'throws away uncommitted work'],
  [/\bgit\s+branch\s+.*-D\b/, 'deletes a branch that may not be merged'],
  [/\bgit\s+push\b.*\s(--force|--force-with-lease|-f)\b/, 'rewrites history on the remote'],
  [/\bgit\s+push\b.*[\s:](main|master)\b/, 'pushes straight to the main branch'],
  [/\bfind\b.*\s-delete\b/, 'deletes every file it finds'],
  [/\b(drop\s+(table|database|schema)|truncate\s+table)\b/i, 'deletes data'],
  [/\bdelete\s+from\s+[\w."`]+\s*(;|$)/i, 'deletes every row in a table'],
  [/\b(curl|wget)\b.*\|\s*(sudo\s+)?(ba|z)?sh\b/, 'runs a script straight from the internet'],
  [/\b(npm|pnpm|yarn)\s+publish\b/, 'publishes a package'],
  [/\bvercel\b.*--prod\b|\bfly\s+deploy\b|\bnetlify\s+deploy\b.*--prod\b/, 'puts the app live'],
  [/\bterraform\s+(apply|destroy)\b|\bkubectl\s+delete\b/, 'changes live infrastructure'],
  [/\bgh\s+(repo\s+delete|release\s+create|pr\s+merge)\b/, 'changes the GitHub repository for everyone'],
];

const NEVER = [
  [/\bmkfs(\.\w+)?\s/, 'formats a disk'],
  [/\bdd\b.*\bof=\/dev\/(sd|nvme|disk|hd)/, 'overwrites a disk'],
  [/:\(\)\s*\{\s*:\|:&\s*\};:/, 'is a fork bomb'],
];

/** Drop commit messages, so words inside them are not read as commands. */
function withoutMessages(command) {
  return command.replace(/(\s(?:-m|--message)[\s=]+)("[^"$`]*"|'[^']*')/g, '$1MESSAGE');
}

function checkDelete(words) {
  const at = words.findIndex((word) => word === 'rm' || word.endsWith('/rm'));
  if (at === -1) return null;
  const rest = words.slice(at + 1);
  const flags = rest.filter((word) => word.startsWith('-'));
  if (!flags.some((flag) => flag === '--recursive' || /^-[a-z]*r/i.test(flag))) return null;
  const targets = rest.filter((word) => !word.startsWith('-'));

  for (const target of targets) {
    const path = target.replace(/^(~|\$HOME|\$\{HOME\})(?=\/|$)/, homedir()).replace(/\/\*$/, '/');
    if (/^(\/|\.\.?\/?|\*)$/.test(path) || resolve(path) === homedir() || /^\/[\w.]+\/?$/.test(path)) {
      return { decision: 'deny', reason: `This deletes everything under ${target}.` };
    }
  }
  const isScratch = (target) => {
    if (target.includes('..')) return false;
    return /^\/tmp\/[^/*]+/.test(target) || SCRATCH.has(target.replace(/\/+$/, '').split('/').at(-1));
  };
  if (targets.length > 0 && targets.every(isScratch)) return null;
  return { decision: 'ask', reason: 'This deletes a folder and everything in it.' };
}

export function checkCommand(raw) {
  const command = withoutMessages(raw);
  for (const [pattern, why] of NEVER) {
    if (pattern.test(command)) return { decision: 'deny', reason: `This ${why}.` };
  }
  // Quotes become spaces, so `bash -c "rm -rf x"` is read like `rm -rf x`.
  const plain = command.replace(/["'`]/g, ' ').replace(/\\\n/g, ' ');
  let found = null;
  for (const part of plain.split(/&&|\|\||[;|\n&()]/)) {
    const result = checkDelete(part.trim().split(/\s+/));
    if (result?.decision === 'deny') return result;
    found ??= result;
  }
  if (found) return found;
  for (const line of plain.split(/&&|\|\||[;\n]/)) {
    for (const [pattern, why] of ASK_FIRST) {
      if (pattern.test(line)) return { decision: 'ask', reason: `This ${why}.` };
    }
  }
  return null;
}

const isAgent = (input, name) => input.agent_type === name || input.agent_type === `mohit-stack:${name}`;

/** Commands of our own that loosen a rule, or that only one agent may run. */
function checkStackCommand(command, input) {
  const words = command.match(/stack\.mjs["']?\s+([\w-]+)(?:\s+([\w-]+))?/g) ?? [];
  for (const call of words) {
    const [, verb, next] = call.match(/stack\.mjs["']?\s+([\w-]+)(?:\s+([\w-]+))?/);
    if (verb === 'unfreeze') return { decision: 'ask', reason: 'This lifts the folder limit.' };
    if (verb === 'limits' && next === 'clear') return { decision: 'ask', reason: 'This lifts the time and repair limits.' };
    if (verb === 'review-result' && !isAgent(input, 'fresh-reviewer')) {
      return { decision: 'deny', reason: 'Only the fresh-reviewer agent can record a review result.' };
    }
    if (verb === 'seal' && !isAgent(input, 'exam-writer')) {
      return { decision: 'deny', reason: 'Only the exam-writer agent can seal the hidden checks.' };
    }
  }
  return null;
}

function touchedPath(input) {
  const { file_path: file, notebook_path: notebook, path } = input.tool_input ?? {};
  const target = file ?? notebook ?? path;
  return target ? realPath(resolve(input.cwd, target)) : null;
}

export function decide(input) {
  const root = projectRoot(input.cwd);
  const state = readState(root);
  const command = typeof input.tool_input?.command === 'string' ? input.tool_input.command : '';
  const path = touchedPath(input);
  const editing = EDIT_TOOLS.has(input.tool_name);

  if (command) {
    const own = checkStackCommand(command, input);
    if (own) return own;
  }

  const secret = realPath(stateRoot());
  const reachesIn = (path && isInside(path, secret)) || command.includes(HOME_DIR) || command.includes(secret);
  if (reachesIn && !isAgent(input, 'exam-writer')) {
    return { decision: 'deny', reason: 'The hidden checks and limits are kept there. Build from the plan instead.' };
  }

  const stop = limitReached(state);
  if (stop) {
    const savingProgress = editing && path === join(root, '.mstack', 'progress.md');
    const mayStillRun = savingProgress || ['Read', 'AskUserQuestion'].includes(input.tool_name) || /stack\.mjs["']?\s+limits\s+clear/.test(command);
    if (!mayStillRun) {
      return { decision: 'deny', reason: `Stop here: ${stop}. Save where you are in .mstack/progress.md, then tell the person what is blocking you.` };
    }
  }

  if (editing && state.freeze && path && !isInside(path, state.freeze)) {
    const ownNotes = isInside(path, join(root, '.mstack'));
    if (!ownNotes) return { decision: 'deny', reason: `Edits are limited to ${state.freeze}. The person can lift this with /mohit-stack:unfreeze.` };
  }

  return command ? checkCommand(command) : null;
}

/** With nobody there to answer a question, a question has to become a no. */
export function unattended(input, env = process.env) {
  return Boolean(env.CI || env.MOHIT_STACK_UNATTENDED) || ['bypassPermissions', 'dontAsk', 'auto'].includes(input.permission_mode);
}

function main() {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const result = decide(input);
  if (!result) return;
  let { decision, reason } = result;
  if (decision === 'ask' && unattended(input)) {
    decision = 'deny';
    reason += ' Nobody is here to approve it, so it is blocked. Leave it for the person.';
  }
  console.log(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: decision,
      permissionDecisionReason: `[mohit-stack] ${reason}`,
    },
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(realPath(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    // Exit code 2 blocks the call. A guard that breaks must not wave things through.
    console.error(`[mohit-stack] The safety check failed: ${error.message}`);
    process.exit(2);
  }
}
