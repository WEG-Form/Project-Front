# Module 05 report

**Candidate** — `v0.9.0-rc.1`
**Review date** — 2026-12-02
**Scope** — Local technology and preparation for eventual controlled evaluation.

## Executive summary

FORM consolidates the bilingual catalog, search by code and label, guided identification, comparison, glossary, source and revision display, and four single-body pilot CADs. The hierarchical test fixture verifies 3D component interaction in isolation. The exact W22 assembly remains dependent on authorized engineering data.

The review added explicit local access mode, deny-by-default standalone runtimes, stronger catalog publication filters and pinned BusyBox and OpenSSL fixes. It also verified migrations and isolated recovery and added a blocking runtime severity criterion to CI. High and critical image findings remain a release gate. [Internal readiness and approval register](../deployment/INTERNAL_READINESS.md)

## Findings and changes

| Area                  | Observation and action                                                                                                                                                                                                                                                                                            |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Access                | Anonymous catalog reads previously depended on loopback ingress alone. Standalone Spring and Nginx now reject application traffic by default. Local Compose explicitly opts in.                                                                                                                                   |
| Pending information   | Pending administrative draft claims were already private. Some other pending technical rows could appear through exact lookup, search or linked resources. Catalog queries now exclude those rows and pending compatibility assertions. Explicitly public source metadata remains visible with its review status. |
| Administrative writes | The claim DTO accepts only declared fields. Unknown JSON fields return a controlled error. The approved-role fixture verifies allowed local write, rollback, source scope and auditing. There is no approval route.                                                                                               |
| Runtime               | The application containers use read-only roots, bounded writable temporary storage, non-root users and dropped capabilities. Ingress binds to loopback. Logs record request path, status, bytes and timing without query strings or credentials.                                                                  |
| Visual review         | The header brand is now announced from the visible label and logo alternative text. Accessibility scans identified a shared name mismatch before the fix. The two themes, both languages and the existing WEG visual identity were retained.                                                                      |
| Performance           | Hashed frontend assets can be re-used for a year. The HTML entry is revalidated, and CAD stays private and non-cacheable. The viewer retains on-demand frames and disposal.                                                                                                                                       |
| Database              | Flyway migrations remain intact. A reproducible recovery drill checks existing-reference IDs, schema version, selected row counts, evidence, an audit marker and normalized schema/data digest.                                                                                                                   |
| CI/CD                 | The local equivalent checks cover strict dependencies, Java and browser quality, migration/restore, access and runtime inventory. The workflow retains reports and enforces high/critical severity. Hosted execution requires an approved repository.                                                             |

[Security evidence](../security/SECURITY_TEST_REPORT.md) · [Final validation](../testing/FINAL_VALIDATION_REPORT.md) · [Measured performance](../testing/PERFORMANCE_REPORT.md#module-05)

## Architecture assessment

The frontend keeps catalog rules in its API and feature modules and render state in the viewer. Geometry loading and scene rendering stay lazy. The backend uses request DTOs, named query parameters, validated filter/sort allowlists, row projections and bounded result sets. Claim creation persists evidence, draft and audit in one transaction. The current catalog comparison has at most three requested entries and bounded reads per entry. Under data growth, measure the leading-wildcard search and offset pagination against representative volume before adding indexes or infrastructure. Original CAD and document objects remain out of the runtime database and follow separate permissions and backups.

## Assessment boundary

The four local CADs retain assembly-level selection and original bytes. Test assets exercise hierarchy, progressive explosion, isolation and transparency. Cuts and geometric measurements remain disabled. The visual and usability review is heuristic and scenario-based. Synthetic viewport and automation evidence is distinct from physical-device, field-performance and assistive-technology evaluation.

The candidate identifier tracks this local assessment bundle alongside the existing package versions. It is not a hosted tag or a corporate approval. The local-only release controls, operational backup steps and external decisions are described in the project documents. [Execution commands](../../README.md) · [Backup and recovery](../operations/BACKUP_AND_RECOVERY.md) · [Source provenance](../database/DATA_SOURCES.md)

## Candidate evidence

The locally prepared source archive includes the documentation, pinned build descriptions, test fixtures, inventory and security reports, and a manifest of per-file SHA-256 digests. The archive is stored under the ignored root `.harness/release/` and is scoped to local assessment. Licensed motor assets, logs, working database files and environment credentials are excluded.
