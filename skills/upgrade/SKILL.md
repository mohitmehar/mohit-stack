---
name: upgrade
description: Update MStack to the newest version, but only after the new version passes its own tests on this machine. Run by the person.
disable-model-invocation: true
---
# Upgrade: only after the tests pass

A safety tool that updates itself blindly is a risk. Test the new version first, then switch.

1. Get the new version into a scratch folder and run its tests:
   ```bash
   rm -rf /tmp/mstack-next && git clone --depth 1 https://github.com/mohitmehar/mohit-stack /tmp/mstack-next
   cd /tmp/mstack-next && npm test
   ```
2. If any test fails, stop. Keep the current version and tell the person which test failed.
3. Show the person what changed: the new version number in `.claude-plugin/plugin.json` and the entries in `CHANGELOG.md` since the installed version. Point out any change to the guard or the limits.
4. Only when the tests pass and the person agrees:
   ```bash
   claude plugin update mohit-stack@mohit-stack
   ```
5. Tell the person to start a new session, since a running session keeps the old version.

Never upgrade in the middle of a build, and never in an automated run.
