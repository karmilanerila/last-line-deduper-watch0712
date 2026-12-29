[![make.fun · u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/karmilanerila/last-line-deduper-watch0712/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/karmilanerila/last-line-deduper-watch0712/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

# Last-Line Deduper — fastest Node 22

Entry for the make.fun bounty "Last-Line Deduper" (paid 1, final 30 Dec 2026).

Keeps each distinct line of the input at its last occurrence, in order of
last occurrences, byte-exact. One backward pass over the raw bytes with
in-place compaction: 1-2 byte lines use a direct bitmap, lines up to 6
content bytes are packed exactly into one number key, longer lines use a
sampled-word hash confirmed by full byte compare. No second output pass.

Run: `node main.ts` — reads the single file in `/input`, writes
`/output/<id>.out`. Node.js built-ins only.

## Algorithm notes (watch0807 iteration)

Benchmarked 29 Dec 2026 against the kit practice file (4,104,137 bytes,
739,500 lines): this exact-key backward deduper (bitmap for lines up to
2 bytes, packed Float64 keys for short lines, in-place compaction) beat
two fresh variants tried the same morning — a backward `lastIndexOf`
scan with FNV hash verification for long lines, and a forward
`indexOf` scan with run-copy compaction — in cold-run wall time
(median ~286 ms vs ~352-377 ms under shared-CPU contention, all
byte-exact on kit examples and 65/65 differential fuzz cases).
The incumbent scored entry sits at 420,000 (rank ~456 of 1,319 scored,
paid places = 1, Top 1 = 14,800), so this candidate is submitted as the
strongest verified version; paid-place probability remains low.
