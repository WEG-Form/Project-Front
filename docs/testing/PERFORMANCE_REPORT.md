# Performance report

Measured on 2026-11-30 on Windows with Chrome 158.0.8127.37 and the local Nginx Compose frontend over loopback. Each size used three fresh browser contexts, reduced motion, and no network or CPU throttling. Software WebGL used SwiftShader for the GLB fixture.

| Viewport   | Overview LCP range | Overview CLS | Test GLB ready after file selection |
| ---------- | ------------------ | ------------ | ----------------------------------- |
| 1440 × 900 | 192–208 ms         | 0.00461      | 910–937 ms                          |
| 390 × 844  | 164–180 ms         | 0.00157      | 871–909 ms                          |

The overview loaded zero CAD JavaScript chunks. The test file is a neutral 3,852-byte GLB. The lazy viewer scene bundle is about 542 kB minified and 146 kB gzip. Vite reports a bundle-size warning. The real WEG asset has yet to be measured.

INP, field percentiles, Lighthouse, throttled networks and physical mobile GPUs remain pending.

## Module 04

Measured on 2026-12-02 with headless Chrome 158.0.8127.37 on Windows, SwiftShader and the production Compose stack over loopback. There was no network or CPU throttling. Each row covers one fresh browser page in each theme. The initial measurement starts at navigation and ends when the viewer reports ready. Subsequent measurements run from model selection to ready in the same browser page. These are local samples, without a physical mobile GPU or field percentiles.

| Viewport   | Initial OD5 B3, ms | Later selections, ms | Draw calls at rest |
| ---------- | -----------------: | -------------------: | -----------------: |
| 1440 × 900 |          969–2,860 |              314–437 |                  0 |
| 768 × 1024 |        2,745–2,890 |              269–316 |                  0 |
| 390 × 844  |        2,765–2,780 |              247–287 |                  0 |

Chrome reported zero WebGL draw calls in each of six 750 ms settled idle samples. The mobile profile used DPR 2 with the renderer capped at 1.75. The four binary assets range from 192,628 to 1,431,744 bytes. The lazy scene bundle is about 549 kB minified and 149 kB gzip. Vite retains a bundle-size warning. [Exact pilot file sizes](../models/WEG_CAD_INTEGRATION.md#conversion-and-verification)

The 22,508-byte synthetic fixture was exercised through same-origin response interception. In a separate Vite development run with concurrent local builds, observed navigation-to-ready ranged from 8.17 to 15.74 s. These measurements include dev startup and contention. Hosted network latency, browser heap and physical mobile performance remain unmeasured. Raw data and captures are under the ignored `.harness/logs/` tree.

## Module 05

Windows host with an Intel Core i5-14500, 20 logical processors and 15.7 GiB memory. Chrome reported version 158.0.8127.37. The candidate ran through loopback Compose against the seeded data. The runs are local samples. Field traffic and physical mobile GPUs were outside this review.

### Conventional pages

| Route and Lighthouse 13.6.0 profile                   | Performance | Accessibility |      LCP |    CLS |  TBT |
| ----------------------------------------------------- | ----------: | ------------: | -------: | -----: | ---: |
| Product catalog, desktop provided throttling settings |         100 |           100 |   189 ms | 0.0072 | 0 ms |
| Parts list, mobile simulated                          |          98 |           100 | 2,417 ms | 0.0450 | 0 ms |

Both single-run samples met the documented LCP and CLS targets. Field INP requires representative real interactions and remains unmeasured. The full application entry script is approximately 362 kB minified and 111 kB gzip. The on-demand model loader and scene are approximately 430 kB and 549 kB minified. Vite retains the warning for the scene chunk. The release adds long-lived caching for hashed bundles and HTML revalidation. CAD remains non-cacheable. [Lighthouse CLI](https://github.com/GoogleChrome/lighthouse/blob/main/readme.md)

### Catalog workload

Eight concurrent clients, eighty measured requests per route after four warm-up requests, including HTTP body receipt. This is an Nginx-to-MySQL seeded-data sample. One separate container snapshot reported about 318 MiB Spring, 536 MiB MySQL and 5 MiB Nginx. The datasource pool serves the small local workload. No pool tuning or topology change was introduced.

| Route                            |  Median |     p95 |
| -------------------------------- | ------: | ------: |
| Known code search                | 25.3 ms | 30.4 ms |
| Exact configuration and revision | 14.2 ms | 27.3 ms |
| First page of W22 components     | 11.9 ms | 19.1 ms |
| Two-component comparison         | 14.6 ms | 36.5 ms |

### CAD workload

Ready time is navigation-to-ready for the first model and selection-to-ready for subsequent models. The absolute times vary under software rendering. One 800 ms sample during scripted orbit produced 12 and 14 animation callbacks per second at desktop and narrow widths. That is browser scheduling cadence, with SwiftShader and no physical device GPU. Chromium reported coarse JS heap readings of 12.7 and 19.1 MiB. GPU memory and long-duration resource churn were unmeasured. The forced `WEBGL_lose_context` test returned to the accessible component list in both profiles.

| GLB          |     Bytes | Desktop 1440 × 900 | Narrow 390 × 844, DPR 2 |
| ------------ | --------: | -----------------: | ----------------------: |
| OD5 B3       | 1,077,316 |           2,673 ms |                2,915 ms |
| OD5 B14 FT65 | 1,431,744 |             477 ms |                  264 ms |
| EP02 KK B3   |   192,628 |           2,563 ms |                2,288 ms |
| ODG5 FB30    | 1,279,184 |           2,157 ms |                1,982 ms |

The profile scripts, Lighthouse JSON and raw measurements are stored in the ignored evidence directory, `.harness/logs/`.

The exact configuration EXPLAIN used the unique configuration code and configuration/revision keys with constant lookups. A representative contains query scanned the 14 seeded component names. Retest that plan at representative scale before changing indexes. MySQL reported 151 maximum connections, and the default Spring pool was retained.

## Immersive viewer refinement

The before/after interaction samples use Chrome 158.0.8127.37 with SwiftShader on the same Windows host and loopback Compose stack. The OD5 B3 measurement starts at navigation. The later times start at CAD selection. Browser callbacks are sampled during an 800 ms scripted orbit. Heap is Chromium's coarse JavaScript reading. GPU memory, physical mobile devices and field interaction latency were outside this sample.

| Viewport                | First CAD before → after |    Other CADs before → after | Orbit callbacks/s |         JS heap |
| ----------------------- | -----------------------: | ---------------------------: | ----------------: | --------------: |
| 1440 × 900, DPR 1       |           1,864 → 928 ms | 1,710–2,037 → 1,492–1,840 ms |            7 → 12 | 12.8 → 19.2 MiB |
| 390 × 844, device DPR 2 |           1,013 → 965 ms | 1,597–1,881 → 1,498–1,702 ms |           12 → 10 | 18.9 → 14.1 MiB |

The assembly viewer has a larger render area. Rendering remains on demand and the DPR cap is now 1.5. An analytical shadow uses a single inexpensive draw without post-processing. Both interaction runs recovered to the textual component list after forced WebGL context loss. Browser regression also checked camera commands, panel interaction, model switching and theme changes without recreating the active canvas. The mixed software-rendering measurements and single sample per viewport limit generalization. [Updated screen specifications](../design/SCREEN_SPECIFICATIONS.md#immersive-cad-workspace-after-module-05)

## Industrial rendering refinement

Measured on 2026-12-03 in Chrome 158.0.8127.89 with SwiftShader, using the loopback production frontend. The paired desktop captures and timing of the orbit use the original framing through the fit command. An additional capture set shows the closer desktop default. Each range spans one dark and one light run. OD5 B3 ready time starts at navigation. The other measured times start at model selection. Cadence counts actual indexed model draws during a scripted 28-step orbit, with one model draw per rendered frame for these assets. Heap is the browser's coarse JS reading, which excludes GPU memory.

| Model        | Profile           | Ready before → after | Orbit draws/s before → after | JS heap MiB before → after |
| ------------ | ----------------- | -------------------: | ---------------------------: | -------------------------: |
| OD5 B3       | Desktop           | 908–923 → 915–974 ms |            6.8–7.1 → 5.9–6.0 |      15.3–16.5 → 14.8–17.2 |
| OD5 B14 FT65 | Desktop           | 580–609 → 610–668 ms |            6.2–6.3 → 5.4–5.5 |      18.8–20.6 → 22.2–24.2 |
| EP02 KK B3   | Desktop           | 532–537 → 514–651 ms |        17.9–18.1 → 15.7–24.0 |      17.6–19.2 → 16.1–17.9 |
| ODG5 FB30    | Desktop           | 387–390 → 234–347 ms |            7.9–8.1 → 6.8–8.6 |      17.6–19.0 → 11.8–20.1 |
| OD5 B3       | Mobile simulation | 940–956 → 943–958 ms |            7.5–7.6 → 7.0–8.2 |      16.5–16.8 → 14.3–14.6 |
| OD5 B14 FT65 | Mobile simulation | 433–477 → 363–389 ms |            6.7–6.8 → 6.6–7.3 |           20.8–20.9 → 21.0 |
| EP02 KK B3   | Mobile simulation | 500–539 → 393–466 ms |        21.6–22.3 → 23.5–23.6 |           17.8–17.9 → 20.9 |
| ODG5 FB30    | Mobile simulation | 316–338 → 262–321 ms |                7.4 → 7.2–7.4 |      15.7–15.8 → 14.5–14.6 |

Desktop was 1440 × 900 at DPR 1, with Balanced after the change. Orbit cadence fell in both OD5 samples, and the EP02 and ODG5 results varied by theme. On mobile at 390 × 844, Performance lowered effective DPR from 1.5 to 1.2. Observed cadence differed by at most 0.7 draws/s for OD5 and ODG5 and increased by 1.3–1.9 draws/s for EP02. The prior visual review reported 965 ms to ready and 14.1 MiB for its first mobile CAD. The new first mobile samples were 943–958 ms and 14.3–14.6 MiB. The prior review measured animation callbacks and used different starting conditions for subsequent selections. Direct cadence and subsequent-load comparisons use the paired baseline in this section. Hardware-accelerated GPU cadence, GPU memory and sustained device performance remain unmeasured.

The four geometry assets still total 3,980,872 bytes and 169,668 triangles. The lazy scene bundle is 553.78 kB minified and 150.76 kB gzip. Vite retains its chunk-size warning. The review captured 28 matched pairs, including 12 pairs of detailed views, plus eight images of the final desktop default framing. There were zero page or console errors and no document overflow. Captures, metrics and the local comparison are in `.harness/logs/industrial-render/`. [Exact asset sizes and reference photos](../models/WEG_CAD_INTEGRATION.md#conversion-and-verification)

## W22 component inspection

Measured on 2026-12-03 using Chrome 158.0.8127.89, ANGLE Direct3D11 and the NVIDIA T400 4 GB. The loopback production frontend loads the same W22 v2 GLB in each run. The baseline canvas measured 829 × 628 and the inspection canvas 820 × 628 at DPR 1. Each value comes from a short scripted orbit. The script counts animation intervals with WebGL draws and the draws submitted in each measured interval.

| W22 mode                   | Observed renders/s before → after | Draws per render before → after |
| -------------------------- | --------------------------------: | ------------------------------: |
| Assembled, no selection    |                       29.9 → 29.2 |                         37 → 37 |
| Assembled, stator selected |                       26.6 → 29.9 |                         38 → 37 |

The inspection uses the existing draws and an 8-bit stencil buffer. The selected part writes one bit during its regular draw and the transparent components preserve those pixels. Material copies are local to the viewer and the scene renders on demand while the fade runs. The GLB remains 2,646,760 bytes and 63,872 triangles. The short sample and slightly different canvas widths limit performance conclusions. Physical mobile performance, GPU memory and sustained throughput were outside this measurement.

Matched browser captures compare 10%, 15% and 25% context opacity around the same stator. At 10%, the housing and mounting feet are harder to place. At 25%, the fins and guards compete with the stator. The default of 15% keeps both the selected stator and the assembly position readable. The separate manual housing mode restores its 32% opacity when the selection clears.

Local evidence is in `.harness/logs/inspection/`. The gallery includes ten interaction captures and three opacity comparisons. [Inspection workflow and technical data](../design/SCREEN_SPECIFICATIONS.md#w22-component-inspection)
