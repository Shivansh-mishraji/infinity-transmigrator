# Performance report

The clock dispatches at 30-day and 365-day boundaries, rather than scanning each elapsed day. Browser writes and forks still copy whole state. Frame-time, memory, save latency and large-population throughput have yet to be benchmarked.

## Checkpoint 07 generational scenario

Node 24.22.3, one seeded Arcane settlement helped before forking, two timelines, seven realm instances per timeline. One sample at each horizon. Wall time measures simulation only. Heap is a post-GC delta that includes the portable save string and is sensitive to runtime warm-up.

| Years | Simulation ms | Retained heap delta bytes | Save bytes | Events | Living residents |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 2.81 | 1,607,488 | 64,785 | 124 | 28 |
| 10 | 12.19 | 874,376 | 260,327 | 886 | 30 |
| 50 | 147.67 | 3,545,112 | 1,082,927 | 4,304 | 30 |
| 100 | 465.20 | 2,977,848 | 1,335,321 | 5,359 | 0 |

Reproduce with `node --expose-gc --experimental-strip-types tools/measure-generations.mjs`. Storage remains bounded by a 5 MiB import limit and by the current finite cast in this scenario. The engine retains the full causal ledger and caps recent personal memories. Century-scale population continuity and historical compaction across larger branch counts remain open.
