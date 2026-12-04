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


## Checkpoint 08 demographic benchmark

Node 24.22.3 in the Cloud workspace. Two branches from day zero. Supported Arcane starts with player aid; the crisis comparison starts without aid. Population columns count the new Arcane roster on the root timeline. The save includes all realms and both timelines. Timing is one sample per horizon, with cumulative command time and single import and fork measurements. Heap is live JavaScript heap after an explicit collection, not process peak memory.

| Scenario | Seed | Years | Living | Births | Deaths | Generation | Save bytes | Advance ms | Load ms | Fork ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| supported | 1 | 1 | 0 | 0 | 0 | 0 | 65429 | 7 | 36 | 1 |
| supported | 1 | 10 | 8 | 2 | 0 | 1 | 267239 | 40 | 18 | 3 |
| supported | 1 | 50 | 10 | 4 | 0 | 1 | 1091468 | 225 | 62 | 18 |
| supported | 1 | 100 | 8 | 4 | 10 | 1 | 1353407 | 714 | 117 | 17 |
| supported | 1 | 250 | 9 | 12 | 26 | 3 | 1374414 | 1986 | 93 | 38 |
| supported | 1 | 500 | 9 | 25 | 56 | 3 | 1412883 | 4740 | 77 | 17 |
| supported | 1 | 1000 | 10 | 50 | 114 | 8 | 1487677 | 10605 | 128 | 33 |
| supported | 41 | 100 | 8 | 7 | 10 | 1 | 1353560 | 742 | 62 | 28 |
| supported | 41 | 250 | 10 | 11 | 25 | 3 | 1374580 | 2022 | 37 | 16 |
| supported | 41 | 500 | 9 | 24 | 55 | 3 | 1410743 | 3829 | 51 | 18 |
| crisis | 41 | 100 | 0 | 0 | 0 | 0 | 1329687 | 457 | 29 | 15 |


Run `node --expose-gc --experimental-strip-types tools/measure-population.mjs`. At 1,000 years the supported run retained about 30.5 MB of JavaScript heap, with 2,970 root events. The prior 100-year scenario was approximately 465 ms and 1.34 MB, with zero living residents. With demographics enabled, the supported seed-1 scenario reached 714 ms and 1.35 MB at 100 years and kept eight new residents. The crisis route closes and can still become empty. Annual updates touch active residents only; the ancestral archive is retained and referenced by ID. Total archive/import limits and many concurrent branches remain scaling constraints.

## Checkpoint 09 resource workload

Node 24.22.3 in Cloud. Two timelines, seed 1, 24 inventory actions in one branch, followed by advancement to year 100. Each timing is one sample. Compare with the prior supported seed-1 run at 714 ms advancing and 1,353,407 save bytes.

| Scenario | 24 actions ms | Advance ms | Export ms | Load ms | Save bytes | Living Arcane roster |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Supported | 13 | 672 | 111 | 54 | 1,358,573 | 8 |
| Crisis | 9 | 528 | 81 | 34 | 1,334,609 | 0 |

Both runs reached zero timber on the active branch while the root kept twelve lengths. `node --experimental-strip-types tools/measure-resources.mjs` reproduces the workload. Results do not measure a full economy, scheduled crafting queue or multiplayer throughput.

## Checkpoint 10 Vesper resource workload

The same 100-year seed-1 workload with two timelines and 24 inventory actions measured 518 ms of advancement and a 1,358,731-byte save in the supported Arcane case. Eight Arcane residents survived. The crisis case measured 750 ms and 1,334,767 bytes, with no living Arcane residents. These are single samples; no performance trend is inferred.
