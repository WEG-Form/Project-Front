# Module 03 delivery report

Product Experience & Parts Discovery runs against the local Spring REST API and MySQL. The discovery routes use the existing WEG identity, typography, theme tokens and locale preferences.

## Routes and workflows

| Route                       | Workflow                                                                                                                                                                                |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/search`                   | Global search by code, name, bilingual alias and supported characteristics. The keyboard-accessible autocomplete debounces input and cancels obsolete requests.                         |
| `/catalog`                  | Category, family and configuration filters sourced from the API, plus sorting and pagination.                                                                                           |
| `/catalog/:code`            | Exact configuration and revision, verified claims and sources, confirmed instances where available, and separate family references.                                                     |
| `/parts` and `/parts/:code` | Component exploration and details, including aliases, validation, documented regions and revisions, contextual compatibility, and official figure links.                                |
| `/identify`                 | Progressive identification by functional system and verified region when supported. Each step accepts an unknown answer. Matches show the criteria applied.                             |
| `/compare`                  | Comparison of two or three entries by equivalent characteristic and unit, with source and validation status. Exact compatibility is evaluated separately against the selected revision. |
| `/glossary`                 | API-backed localized terms. Expand contextual definitions in place on applicable detail pages.                                                                                          |

## Implementation

The discovery client disables persistent response caching and cancels requests on query changes. The reusable UI handles loading, empty and error responses and offers retry. Search results, product filters and comparison selections use shareable URLs. HTTPS source links lead to official documents, and PDF links can open the cited page.

The backend adds public product-category, alias, part-revision and textual callout reads. Search also ranks matches from verified public characteristics and documented classifications. A region filter requires a verified assembly occurrence. No schema migration was needed. Private drafts and restricted sources and their dependent callouts stay outside public discovery. See the [API contract](../api/API_REFERENCE.md).

The main changes are in `Project-Front/src/features/discovery`, `Project-Front/src/locales`, the route shell, `Project-back/src/main/java/app/form/catalog`, `scripts/engineering-smoke.mjs`, and the [discovery browser tests](../../Project-Front/tests/e2e/discovery.spec.ts).

## Local validation

The final browser and application checks were completed on 2026-12-02.

| Check                           | Result                                                                                                                                                                                                                                                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build and frontend checks       | Formatting, lint, TypeScript, model fixture check and production build passed. Seven Vitest tests passed.                                                                                                                                                                                                  |
| API and persistence             | Twelve live engineering HTTP scenarios and both existing smoke scripts passed. Five isolated MySQL tests passed, including restricted data and draft exclusion from search. OpenAPI validated with the two existing warnings.                                                                              |
| Browser flows                   | Eighteen Playwright tests passed against Compose. Ten cover discovery and eight cover foundational behavior.                                                                                                                                                                                               |
| Visual and accessibility review | Forty real Chrome captures cover eight routes in five profiles at 1440, 768 and 390 px, with both languages and themes. The browser reported no document-level horizontal overflow or runtime errors. Sixteen automated Axe scans across the new routes reported no violations for the selected WCAG tags. |
| Existing CAD                    | The four original model hashes passed; Chrome rendered all four in desktop light and mobile dark profiles.                                                                                                                                                                                                 |

The first review found a Portuguese navigation overflow at narrow widths and inconsistent focus styling in the guide. The final header uses a compact, labeled navigation row at narrow widths. Discovery content shares the shell's edges, and the guide preserves its focus outline. Local evidence is under `.harness/logs/module03-visual/`, including `results.json`, `mobile-pt-dark-catalog.png`, `tablet-pt-light-product.png` and `desktop-pt-light-search.png`.

The additional catalog checks at 320 and 1024 px also had no document overflow. The frontend design checker retained 12 findings for full-screen landing sections, decorative visuals, root/container conventions and footer layout. The implementation uses the existing application shell and compact technical forms requested for FORM. The full diagnostic is in ignored `.harness/logs/module03-design-final.log`.

## Evidence boundaries

- The W22 12218852 summary supplies configuration facts. Frame-group PDF callouts explain family concepts; confirmed instance lists are independent. Official figures are linked as PDFs pending authorization to reuse them.
- Shape, holes, threads, shaft proximity and exact dimensions are unavailable for guided identification in the current dataset. Region and compatibility responses remain unknown where the evidence is missing. The glossary currently contains balancing and mounting arrangement. A catalog component name can be searchable even when it has no glossary definition.
- The exact W22 drawing, bill of materials, manufacturer revision and authorized separate-body CAD are pending. Module 04 owns validation of real component selection and 2D-to-3D correspondence. Corporate deployment, identity and TLS approval, and GitHub-hosted CI remain pending.
