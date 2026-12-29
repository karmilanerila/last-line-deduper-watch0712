# Last-Line Deduper — fastest Node 22

Entry for the make.fun bounty "Last-Line Deduper" (paid 1, final 30 Dec 2026).

Keeps each distinct line of the input at its last occurrence, in order of
last occurrences, byte-exact. One backward pass over the raw bytes with
in-place compaction: 1-2 byte lines use a direct bitmap, lines up to 6
content bytes are packed exactly into one number key, longer lines use a
sampled-word hash confirmed by full byte compare. No second output pass.

Run: `node main.ts` — reads the single file in `/input`, writes
`/output/<id>.out`. Node.js built-ins only.
