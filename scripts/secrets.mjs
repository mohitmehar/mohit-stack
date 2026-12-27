const KINDS = [
  ['an Anthropic key', /\bsk-ant-[\w-]{20,}/],
  ['an OpenAI key', /\bsk-(proj-)?[A-Za-z0-9_-]{32,}/],
  ['a live Stripe key', /\b[sr]k_live_[A-Za-z0-9]{16,}/],
  ['an AWS key', /\b(AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['a GitHub token', /\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_\w{40,})/],
  ['a Slack token', /\bxox[abposr]-[A-Za-z0-9-]{10,}/],
  ['a Google key', /\bAIza[\w-]{35}/],
  ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['a password in a URL', /\b[a-z][a-z+]*:\/\/[^\s:/@]+:[^\s:/@${}<>]{6,}@[^\s/]+/i],
];
const SECRET_FILE = /(^|\/)(\.env(\.(?!example$|sample$|template$)[\w.-]+)?|id_(rsa|ed25519|ecdsa)|[^/]+\.(pem|p12|pfx))$/;

/** Look through the added lines of a unified diff. */
export function scanDiff(diff) {
  const found = [];
  let file = '';
  let line = 0;
  let inHeader = true;
  for (const text of diff.split('\n')) {
    if (text.startsWith('diff --git ')) {
      inHeader = true;
    } else if (text.startsWith('+++ ') && (inHeader || text.startsWith('+++ b/'))) {
      file = text.slice(4).replace(/^"?b\//, '').replace(/"$/, '');
      if (file !== '/dev/null' && SECRET_FILE.test(file)) found.push({ file, line: 1, kind: 'a file that holds secrets' });
    } else if (text.startsWith('@@ ')) {
      line = Number(text.match(/\+(\d+)/)[1]);
      inHeader = false;
    } else if (text.startsWith('+')) {
      const kind = KINDS.find(([, pattern]) => pattern.test(text))?.[0];
      if (kind) found.push({ file, line, kind });
      line += 1;
    }
  }
  return found;
}
