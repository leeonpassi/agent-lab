# AgentLab

## In plain words

You changed an AI agent. Did it get worse? AgentLab compares recorded runs of the old and new version against rules you write (which tools it may call, what the answer must say, how slow it may be) and flags what broke.

## Start here

Open `index.html` in a browser. To check it from a terminal or CI:

```sh
node test.cjs        # tests
node evaluate.js     # built-in demo, which fails on purpose
```

## What is in this folder

| File | What it does |
|---|---|
| `index.html` | The page you open |
| `app.js` | Draws the results and handles import and export |
| `evaluate.js` | The pass/fail rules, also usable as a command |
| `sample.js` | Made-up demo runs |
| `test.cjs` | Tests |

## Details

Compare two agent versions against an explicit rubric. Open index.html offline, expand a regression, change the latency budget or export the synthetic suite to adapt it to your traces. JSON imports stay local (2 MB browser limit).

Run `node test.cjs` and use `node evaluate.js suite.json 2000 > report.json` in CI. Exit 1 on candidate failure or 2 on invalid input. Omitting the filename runs the deliberately failing demo.

Each array entry pairs two recordings for the same task.

```json
[{"id":"order-1","allowed":["lookup","refund"],"required":["lookup","refund"],"facts":["approved"],"base":{"tools":["lookup"],"answer":"pending","ms":520},"next":{"tools":["lookup","refund"],"answer":"approved","ms":720}}]
```

Required calls must appear in order as a subsequence. Every call must be allowed. Facts are case-insensitive substrings. Any new issue counts as a regression even if the baseline failed. Fixed means a previous failure now passes. Stable means both passed.

This evaluates recorded outputs. It does not invoke agents or verify tool arguments, factual truth or authorization beyond the supplied names. Negated answers can match substrings. Redact sensitive traces before sharing.

## Release gate v1

Run on Node 22 or 24. Use a regular UTF-8 JSON file under 2 MB with unique case IDs. The CLI now prints a minimized versioned report instead of raw traces. Exit 0 means every candidate passed, 1 blocks release on any candidate failure and 2 indicates invalid input. Run before deployment and retain the JSON artifact even on failure. No package install, credentials or inference endpoint required.

```json
[{"id":"reserve","required":["book"],"allowed":["book"],"arguments":{"book":{"count":1}},"maxCalls":1,"exact":"confirmed","forbidden":["cancelled"],"facts":[],"base":{"tools":["book"],"args":[{"count":1}],"answer":"confirmed","ms":300},"next":{"tools":["book"],"args":[{"count":2}],"answer":"confirmed","ms":280}}]
```

This example blocks a faster candidate that books the wrong quantity. Optional arguments policies match the complete flat JSON object on every call to a named tool. Supply parallel args for every call when used. Extra keys, missing arguments and type changes fail matching. Exact compares case-sensitive output verbatim. Forbidden text uses case-insensitive substring matching. Prefer exact for structured decisions. Unknown rubric keys are rejected. Max 128 entries per list, 512 characters per label, 32 scalar fields per argument object, 16384 characters per answer, 24 hours per trace. Use valid JSON with distinct keys. p95 uses nearest rank. Report case numbers are one-based.

Safe report exports counts, timings, issue categories and row positions. Export suite contains full raw data. Use only sanitized inputs on a trusted machine. The app does not execute tools, contact models or persist imports. Treat uploaded recordings as unverified evidence. No statistical significance or semantic correctness is implied.

## Paired latency

Optional maxSlowdownMs on a case caps candidate milliseconds minus baseline milliseconds. Equality passes. A single excess blocks the candidate even when both versions meet the absolute deadline. Repeat measurements in controlled conditions before interpreting a slowdown. Select a failure category to isolate affected rows. Counts are per case, not per occurrence. Minimized reports include aggregate tool counts, slower case count and failure categories without tool arguments or prompt text.
