---
name: digital-twin
description: Test code that calls outside services (payments, email, sign-in, webhooks) against a local stand-in, with no live keys. Use for "digital twin", "test the webhook", "test without a live key".
argument-hint: "[service]"
---
# Digital twin: test outside services without live keys

A twin is a small local server that behaves like the outside service at the edges that matter. Use it for the boundary only. It does not replace unit tests, review, or one thin check against the real sandbox.

## Pick the cheapest twin that works
1. **The vendor's own simulator**, if there is one (for example `stripe-mock`, LocalStack, the Firebase or Supabase emulators).
2. **A stand-in generated from the vendor's API description**, such as Prism or WireMock, with the description file saved under `tests/contracts/<service>/`.
3. **Recorded replies** for read-only calls, with made-up keys and no personal data.
4. **A small local server you write**, only for what the above cannot do: signed webhooks, duplicates, out-of-order events, rate limits.

## Rules for a twin
- The code under test reaches it through a base URL setting. The test fails if that URL is not on this machine (`127.0.0.1` or `localhost`).
- It listens on a free port chosen at start, and prints the URL.
- It rejects requests the real service would reject: wrong signature, missing field, unknown route. A twin that accepts anything proves nothing.
- Test keys only. Refuse any key that looks live.

## What to assert
Outcomes someone outside could see: the customer is charged at most once, no email goes to the wrong person, a replayed webhook changes nothing, a bad signature is refused, a rate limit is retried after the wait. Never assert which private function was called or in what order.

## Finish line
- Each twin test ran and passed, and the twin received at least one request in each. A test that never reached the twin does not count.
- The test command is in `.mstack/config.json` so `/mohit-stack:build-check` runs it.
- Say plainly what the twin does not cover (hosted sign-in pages, real card checks, the vendor changing its API) and that those still need one sandbox run.
