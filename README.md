# AgentLab

Compare two agent versions against an explicit rubric. Open index.html offline, expand a regression, change the latency budget or export the synthetic suite to adapt it to your traces. JSON imports stay local (2 MB browser limit).

Run `node test.cjs` and use `node evaluate.js suite.json 2000 > report.json` in CI. Exit 1 on any failed candidate or invalid input. Omitting the filename runs the deliberately failing demo.

Each array entry pairs two recordings for the same task.

```json
[{"id":"order-1","allowed":["lookup","refund"],"required":["lookup","refund"],"facts":["approved"],"base":{"tools":["lookup"],"answer":"pending","ms":520},"next":{"tools":["lookup","refund"],"answer":"approved","ms":720}}]
```

Required calls must appear in order as a subsequence. Every call must be allowed. Facts are case-insensitive substrings. Any new issue counts as a regression even if the baseline failed. Fixed means a previous failure now passes. Stable means both passed.

This evaluates recorded outputs. It does not invoke agents or verify tool arguments, factual truth or authorization beyond the supplied names. Negated answers can match substrings. Redact sensitive traces before sharing.
