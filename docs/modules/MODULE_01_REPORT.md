# Module 01 delivery report

The React/Spring/MySQL monorepo runs locally. It includes a Flyway provenance baseline, bilingual navigation, light/dark/system themes, design tokens and wireframes, a CI workflow and the five-module plan. The UI uses real WEG W22 IR3 Premium product code 12218852 and links to its product page, the WEG CAD library and the official family-level exploded view.

The initial drawn motor was removed from production after the source requirement changed. The CAD workbench displays an authorized, self-contained GLB supplied by the user. It supports orbit, zoom, reset, file mesh selection and a readable fallback list. The only generated test file is an abstract fixture outside production. Official CAD is pending because the WEG library access returned HTTP 403 in this environment and project use rights have yet to be confirmed.

The main paths are `Project-Front/src/app/references.ts`, `Project-Front/src/features/viewer-3d/`, `Project-back/pom.xml`, `Project-back/src/main/resources/db/migration/`, `docker-compose.yml` and `.github/workflows/ci.yml`. Technical choices include browser-local file reading, a same-origin preference bootstrap, a dedicated internal database network and pinned image digests. Windows reserved port 8080, so Compose uses 18080 for the API and 4173 for the frontend.

Run and verify the stack using the [README](../../README.md#run-the-local-stack). The [test report](../testing/TEST_REPORT.md) lists commands and observed results. The [security report](../security/SECURITY_TEST_REPORT.md) records findings and mitigation. The actual WEG 3D asset and its product mapping remain open. Module 02 requires explicit approval.
