# Module 02 delivery report

Engineering Data & Backend was implemented and verified locally on 2026-12-01. The Spring modular monolith and existing MySQL/Compose topology host the versioned engineering catalog. User-facing catalog screens belong to Module 03.

## Implemented

- Flyway V2 adds the revisioned engineering domain, validation states, provenance, access levels, optional representations and audit storage. V3 loads official starting data, including W22 product 12218852 and 13 verified summary assertions, three frame groups, eight component categories, 14 visual concepts, 10 bilingual aliases, 38 page-specific callouts, glossary terms and metadata for the four Drive Solutions models.
- The product revision key `catalog-summary` identifies FORM's public-summary snapshot. The WEG manufacturer revision remains unknown. The seed records printed W22 catalog code 50023622 and URL code 50025536 in separate fields.
- The versioned REST API supports explicit projections, bounded pagination, filters, sorting, ranked bilingual search, technical and dimensional claims, comparison, revision-specific compatibility and assembly/visual metadata. It treats a missing assertion as unknown. It reports conflicts rather than selecting a convenient verified outcome.
- An optional local BCrypt-backed administrator can submit a configuration-claim draft. The server checks type, dimensional units and tolerances, the exact documented configuration and the source locator. Claim, evidence and audit are one JPA transaction. Drafts stay outside public characteristic reads. Restricted documents, model metadata and dependent evidence are filtered according to the access rules.
- The existing local CAD routes, home viewer, localization, controls and themes were included in regression checks. Nginx and Vite route the engineering API through the same local origin.

## Verification

| Gate              | Local result                                                                                                                                                                                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Flyway and MySQL  | V1–V3 applied to an empty MySQL 8.4.13.1 schema. The existing local stack also started healthy after the upgrade.                                                                                                                  |
| Backend           | Two foundation MVC tests and all five opt-in MySQL integration tests passed. The MySQL suite covers foreign keys, status and units, restricted data, administrator authorization, transactional audit and compatibility conflicts. |
| HTTP              | Ten engineering smoke cases, the foundation/CAD smoke checks and 23 default Postman requests passed; the Postman draft write is opt-in and was covered by isolated integration tests.                                              |
| Frontend          | Format, lint, model fixture and production build checks, five Vitest cases and eight Playwright cases passed. Chrome rendered all four pilot assets at 1440 px light and 390 px dark.                                              |
| API specification | Redocly accepted OpenAPI 3.1 with the two pre-existing warnings for the license field and health-operation 4xx documentation.                                                                                                      |
| CI                | The engineering smoke is wired into the Compose gate. GitHub-hosted CI has not run in this work.                                                                                                                                   |

Reproduce the isolated test suite using the [test strategy](../testing/TEST_STRATEGY.md). The previous test evidence is preserved.

## Limits and pending work

- Obtain the exact W22 datasheet, manufacturer revision, controlled drawing, BOM, itemized part revisions and documented compatibility before publishing exact physical attributes. The choice of family reference and frame group does not establish installed parts. The initial database contains no unverified quantities, material codes, compatibility outcomes or exact dimensions.
- Confirm authorization to reuse WEG figures or CAD. Manufacturer files and controlled documents remain outside the repository. The present Drive Solutions models are separate pilot families for local evaluation.
- Validate authored W22 part selection and 2D-to-3D mapping in Module 04 with an authorized separate-component assembly. Align the geometry with an exact drawing before engineering measurement.
- Shared deployment, corporate identity, TLS and centralized audit require approval. The local account creates drafts only. A publication and review workflow is future work.

[Database model](../database/DATABASE_MODEL.md) · [Source register](../database/DATA_SOURCES.md) · [API reference](../api/API_REFERENCE.md) · [Access controls](../security/ACCESS_CONTROL_MATRIX.md)
