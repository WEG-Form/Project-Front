# Final validation report

The baseline was taken from the Module 04 Compose stack before access and visual changes. The same stack, digest-pinned image versions and seeded catalog were used for the follow-up. Local CAD assets remain confined to an ignored read-only mount.

| Area                            | Reproducible command or evidence                                                                                                                   |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend                        | `npm ci`, `npm run format:check`, `npm run lint`, `npm run model:check`, `npm test`, `npm run build` from `Project-Front/`.                        |
| Backend, migrations and restore | `docker compose up --build --wait` and `node scripts/mysql-recovery-check.mjs --integration`.                                                      |
| Compose HTTP                    | `node scripts/smoke.mjs`, `node scripts/security-smoke.mjs`, `node scripts/cad-smoke.mjs` and `node scripts/engineering-smoke.mjs`.                |
| Browser                         | `npm run test:e2e` from `Project-Front/` with `FORM_E2E_URL` set to the Compose web address and `FORM_E2E_CAD=1` for the authorized local library. |
| Security and supply chain       | Local Gitleaks, npm audit, exact-image Trivy, CycloneDX inventories and the CI severity logic.                                                     |
| Documentation                   | Parse generated OpenAPI and workflow YAML and verify local Markdown paths and anchors.                                                             |

The browser scenarios reflect searching by a known code or alias, looking up an exact motor configuration, and identifying a part from function or location. The audited views include both themes and both languages at desktop, tablet and mobile widths. The fallback screen was included. A synthetic fixture verifies operations that require authored component geometry.

Automated browser checks use WCAG 2.2 AA as a reference. Results are limited to the covered inputs and views. Corporate users, physical mobile devices, a screen-reader session and hosted CI remain separate validation activities. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Test strategy](TEST_STRATEGY.md) · [Readiness](../deployment/INTERNAL_READINESS.md)

## Outcome on 2026-12-02

- Vitest 12 passed. Formatter, ESLint, deterministic fixture generation, TypeScript and production build passed.
- Eleven JUnit cases passed, including six engineering scenarios on the restored MySQL schema. An initially empty database applied V1–V3, preserved reference rows during the V4 upgrade and restored the complete normalized logical snapshot into another empty MySQL instance. The 58,399-byte seeded snapshot matched the source SHA-256. The drill took about 46 s, including about 19 s for isolated database startup, restore and post-restore validation.
- Thirty Chrome Playwright cases passed, including the real catalog, all four official CADs and synthetic assembly interaction. The final visual pass captured 144 screenshots across 12 view types and 12 viewport/theme/language profiles, and ran 24 Axe scans. It recorded no automated accessibility findings, viewport overflow, API failures or uncaught page errors. The baseline identified the accessible-name mismatch across 12 desktop views.
- Foundation, access-control and CAD smoke checks passed, along with 12 engineering HTTP scenarios. The closed frontend image returned HTTP 403 on a network-isolated container test. WebGL context-loss fallback passed at desktop and narrow widths.
- Remote CI, physical mobile testing, screen-reader acceptance and use with WEG personnel remain pending. Current runtime findings block circulation even though the functional local checks passed. [Security findings](../security/SECURITY_TEST_REPORT.md)

The post-patch Compose and HTTP checks passed with BusyBox and OpenSSL fixes applied. All 30 browser cases passed again. The restored schema again passed all 11 JUnit checks. The second recovery run took about 52 s including about 22 s for isolated restore startup and validation. Browser visuals and performance profiles were recorded before the runtime-package-only patch. The final Docker image scan confirms zero high or critical findings in both application containers. The MySQL findings keep the circulation gate closed.
