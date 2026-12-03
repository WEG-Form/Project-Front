# Security test report

Verification date is 2026-11-30. JUnit and Compose confirmed deny-by-default application routes, aggregate-only health, security headers, and the lack of a session cookie on health. MySQL has no host binding. Only the backend and MySQL join the Compose internal data network. The frontend CSP limits scripts to the same origin and allows local blob resources for file textures. The file loader rejects external resources, malformed headers and excessive accessor sizes.

The npm audit returned zero vulnerabilities. Gitleaks reported zero findings in the files eligible for Git. The generated environment and local evidence are excluded. The CI workflow retains CycloneDX npm inventory and image vulnerability reports.

| Runtime image                       | Critical | High | Medium | Disposition                                                                                                                                                                      |
| ----------------------------------- | -------: | ---: | -----: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spring Boot 4.2 and Temurin Java 21 |        0 |    0 |      4 | Spring Boot upgrade removed the previous Java findings. Review remaining Alpine packages before any shared release                                                               |
| Nginx 1.30.8 alpine-slim            |        0 |    0 |      1 | Switching to the slim image removed the previous libxml2 findings                                                                                                                |
| Official MySQL 8.4.13.1 image       |        2 |   33 |     39 | High and critical flags relate to the packaged Python dependencies and the Go runtime in `gosu`. Use a patched trusted image or complete risk disposition before shared delivery |

Counts are Trivy reports, with findings counted per scanned target. The database image also had seven low and one unknown. The database remains loopback-inaccessible and is used for this local foundation. Full Trivy results and commands are retained in ignored `.harness/logs/`. No ASVS certification or shared deployment readiness is claimed.

The CAD smoke check verified anonymous reads through loopback, HTTP 403 for denied routes and methods, HTTP 404 for unlisted IDs and static file requests, no-store responses and SHA-256 integrity for all four models. Catalog assets live in the ignored read-only mount. Shared deployment awaits approved corporate identity and TLS.

## Module 04 CAD intake

The local CAD routes enforce an operator allowlist and accept only evaluation-class entries. They reject unapproved, restricted and synthetic IDs, duplicate or malformed catalogs, absent assets, final symlink files and size mismatches. A read-only trusted directory remains part of the operating model. The browser checks hashes, validates static GLB structure and bounds resource decode before opening it. Local preview files stay on the device. The compatibility endpoint retains its existing separate authorization and evidence rules. Corporate access controls and storage approval remain deployment prerequisites. [Module 04 report](../modules/MODULE_04_REPORT.md)

## Module 05 control review

The review applied selected [OWASP ASVS 5.0.0](https://asvs.owasp.org/), [OWASP Top 10:2025](https://top10.owasp.org/) and [API Security Top 10](https://api-security.owasp.org/) controls. Testing used loopback and disposable local resources. It did not exercise third-party targets or grant shared access.

| Control                          | Evidence                                                                                                                                                                                                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication and authorization | Standalone web returned 403 in a network-isolated runtime. Closed Spring refused known catalog, CAD and administrative routes. Local tests checked anonymous denial, wrong credentials, reader role denial, valid admin draft creation, audit consistency and no session cookie. |
| SQL, filters and object scope    | Named parameters and sort/filter allowlists restrict query inputs. Malformed parameters return a generic problem response. Tests checked exact lookup, private source exclusions, pending rows and revision-specific compatibility.                                              |
| Cross-origin, script and headers | No cross-origin grant for the admin write. The exception for local Basic auth is scoped to its JSON-only POST, without an admin browser form. Nginx enforces same-origin scripts and blocks framing. React displays source strings as text and accepts HTTPS source links.       |
| Input and bulk resource use      | Admin body is capped at 16 KiB through Nginx. Server validation rejects unknown JSON properties and read queries enforce pagination, supported filters and limits. Docker mounts CAD storage read-only.                                                                          |
| Asset isolation                  | CAD smoke verified all four SHA-256 values and denied unlisted, static and synthetic assets. Browser tests rejected invalid GLBs and manifests, preserved the text alternative and exercised forced WebGL context failure.                                                       |
| Observability and secrets        | Health is aggregate-only. Swagger and detailed Actuator routes are denied. The local Nginx access format omits search query values and request headers. No committed Git history or configured remote was present during the check.                                              |
| Recovery                         | The logical backup and restored schema matched and the Spring integration checks passed on the restored data. Corporate recovery objectives, secret rotation and log handling remain operation decisions.                                                                        |

The image scan found BusyBox and OpenSSL fixes in the trusted Alpine repository before the parent image digests were refreshed. The Dockerfiles pin the corrected versions. The database remains the official MySQL 8.4 image on the isolated data network. Its unresolved findings include packaged Python libraries and the Go standard library in `gosu`. The review does not infer safety from package presence or network containment. High and critical findings continue to block circulation. [Readiness register](../deployment/INTERNAL_READINESS.md)

### Runtime scan after application image patching

Trivy 0.71.1 used a vulnerability database refreshed on 2026-12-02. Counts are findings per scanned target and installed package. The scan rechecked all three running image IDs. The npm lockfile audit reported zero findings. CycloneDX inventories cover the npm lockfile and all three images. Gitleaks checked the eligible working-tree files locally with redaction.

| Final image    | Critical | High | Medium | Low | Unknown | Release disposition                                                                                 |
| -------------- | -------: | ---: | -----: | --: | ------: | --------------------------------------------------------------------------------------------------- |
| Spring backend |        0 |    0 |      4 |   0 |       0 | Nine high findings cleared after Alpine fixes. Review remaining medium findings for shared use.     |
| Nginx frontend |        0 |    0 |      1 |   0 |       0 | Seven high findings cleared after Alpine fixes. Review the remaining medium finding for shared use. |
| MySQL          |        2 |   42 |     39 |   7 |       1 | Open. Blocks circulation of the candidate.                                                          |

The two critical findings are GHSA-6q48-6c7w-9gw2 in `certifi` and CVE-2025-68121 in a bundled Go standard library. The high findings also cover `sqlite-libs` and bundled Python packages. The supported 8.4 tag inspected resolved to the existing pinned image digest. The pinned upstream image was retained to preserve its tested initialization and recovery path. An independently approved replacement or documented disposition remains required. No vulnerability suppression or corporate approval was applied. [Supported MySQL images](https://github.com/docker-library/docs/blob/master/mysql/README.md)
