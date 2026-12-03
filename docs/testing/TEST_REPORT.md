# Test report

Verification date is 2026-11-30. The host ran Windows, Docker Desktop, Node.js 24 and Chrome 158. Docker builds used Node.js 24.22.3 and Java 21. Raw output and browser captures are stored under ignored `.harness/logs/`.

| Check                                                                                         | Result                                                                                                                                               |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format:check`, `npm run lint`, `npm run model:check`, `npm test`, `npm run build`    | Passed, including four Vitest cases                                                                                                                  |
| `mvn -B -ntp verify` during backend image build                                               | Two JUnit MVC cases passed                                                                                                                           |
| `docker compose config --quiet`, `docker compose up --build --wait`, `node scripts/smoke.mjs` | Three healthy services and successful smoke check. Production paths excluded test models                                                             |
| Live MySQL and Compose network                                                                | MySQL 8.4.13, successful Flyway V1, empty provenance table and verified private network membership                                                   |
| `npm run test:e2e` against Nginx                                                              | Seven cases passed. Tests cover actual WEG links, startup themes, local GLB mesh click, camera, invalid files, absent WebGL and both themes with axe |
| Responsive review                                                                             | Rendered at 320, 390, 768, 1024 and 1440 px in both themes. No horizontal overflow in ten checks                                                     |
| Supporting contracts                                                                          | Actionlint workflow check, Redocly OpenAPI lint and Postman JSON parse passed                                                                        |

The design skill’s site gate reported 35 open findings for the final application layout. Its checks prescribe full-viewport sections, standalone hero visuals and specific outer alignment rules. The overview uses a compact product specification card while the manufacturer asset is pending. Native preference focus, browser interactions and the ten responsive checks have separate test coverage. See the local `design-gate-weg.log` for the full list.

The exact W22 file, GitHub-hosted CI run, manual screen-reader and cross-browser hardware tests remain pending. See [performance](PERFORMANCE_REPORT.md) and [security](../security/SECURITY_TEST_REPORT.md).

## Official CAD pilot follow-up

The final local stack passed all five Vitest, two JUnit and eight Playwright cases, plus both smoke scripts and OpenAPI lint. The protected browser review loaded and selected every official body at 1440 px in light mode and 390 px in dark mode. The review confirmed an actual orbit gesture and logout disposal. The assembly fixture verifies per-piece offsets, restoration of assembled positions, file integrity, and the browser controls independently of the one-body official sources. The [CAD report](../models/WEG_CAD_INTEGRATION.md) records conversion bounds and file sizes.

## Module 04

The local gate passed formatting, lint, fixture generation, 12 Vitest checks and the production TypeScript and Vite build. MySQL 8.4.13.1 applied V1–V4 on a fresh schema and passed nine JUnit tests. The local Compose smokes verified the four approved assets and 12 engineering HTTP scenarios. Chrome passed 30 Playwright cases, including the four official single-body CADs, synthetic component interaction, accessibility and failure modes. [Module 04 report](../modules/MODULE_04_REPORT.md)
