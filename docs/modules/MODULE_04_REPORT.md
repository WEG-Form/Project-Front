# Module 04 report

**Date** — 2026-12-02
**Scope** — Interactive 3D Engineering Explorer. Local delivery only.

## Implementation and evidence

| Capability                                                  | Four official Drive Solutions files                      | Synthetic assembly used in tests                                                                                                            |
| ----------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Orbit, zoom, pan, camera reset, presets and fit             | Whole assembled model                                    | Whole model and selected occurrences                                                                                                        |
| Full screen, collapsible text panel and accessible fallback | Available, with catalog family and source links          | Available, with explicitly marked test geometry and a keyboard-operable component tree                                                      |
| Geometry and selection                                      | One authored solid and one selectable mesh per file      | Five independently selectable occurrences in nested groups. Two fasteners share a geometry definition and have distinct transforms and IDs. |
| Explosion, isolation, hiding and transparency               | Controls are unavailable for the single-solid assemblies | Progressive explosion, isolation with camera restore, reversible visibility and materials, and restoration of assembled transforms verified |
| Catalog                                                     | Real model and family lookup over the catalog API        | Synthetic data is isolated from WEG products and the data store. Mapping acceptance and rejection are tested separately.                    |
| Engineering measurements and sectioning                     | Unavailable                                              | Unavailable                                                                                                                                 |

All four approved pilot file hashes, sizes and conversion reports were checked through the running stack. The official assets retain their visual finishes, SI geometry and provenance. Their envelopes describe the converted CAD. Engineering dimensions require a verified catalog claim, the exact revision and the document locator. AP214 was inspected for these pilots. No authorized W22 AP242 or equivalent multicomponent export was available. [Pilot asset sources and conversion table](../models/WEG_CAD_INTEGRATION.md)

The exact association contract requires a verified occurrence, geometry key, asset SHA-256, assembly revision, configuration revision and part revision. V4 adds the nullable GLB revision hash to the existing catalog. The live database has four pilot model records and no verified individual W22 mappings. Compatibility is an independent query scoped to the selected part and configuration revision. The part detail page carries descriptions, functions, source evidence and controlled claims where available. [Product mapping](../database/PRODUCT_MAPPING.md#module-04-exact-3d-association)

## Security, model quality and fallback

The loopback API serves only approved local-evaluation IDs. Restricted and test-only assets are excluded from the index and file responses. The read-only mount holds the original evaluation output, outside the static frontend. Protected source material still requires approved storage and access decisions. The browser preview accepts self-contained GLB files for local processing. It sends no selected file to the server. [CAD integration and access controls](../models/WEG_CAD_INTEGRATION.md#module-04-delivery-controls)

The loader bounds the manifest to 1 MiB and the GLB to 32 MiB, with a 2 MiB GLB metadata limit, 8,192-entry object-array limit, two million placed triangles, five million accessor elements, 96 MiB of decoded accessor storage and a 16-megapixel texture budget. PNG and JPEG dimensions cap at 4,096 per axis. It validates resource ownership, transforms, hierarchy, supported formats and asset integrity. External URIs, unsupported compression codecs and malformed or over-budget files are rejected. The scene renders on demand, caps render pixel ratio at 1.75 and releases material, geometry and lighting resources. Loading errors or WebGL failure leave catalog links, official document references or the loaded text tree available as applicable. [Manifest and pipeline](../models/MODEL_PIPELINE.md#assembly-manifest-and-acceptance)

Clipping was deferred. A mesh plane can expose open boundaries in tessellated data, and a surface rendered as a cap would need to be established from closed geometry. An engineering cut also requires the exact assembly revision and a validated interpretation. The four single-body assets provide no separately authored interior to inspect. Geometric measurement remains unavailable pending a controlled reference, unit and scale verification and accepted accuracy limits.

## Local verification

Formatting, lint, deterministic fixture generation, TypeScript and the production build passed. Vitest passed 12 cases, including verified API scope in a synthetic contract test and rejection of mismatched identifiers. The fresh MySQL 8.4.13.1 schema applied V1–V4 and passed all nine JUnit cases, including five database integration cases and two CAD serving checks. The frontend, CAD and engineering HTTP smokes passed, including 12 engineering scenarios.

Playwright passed 30 cases, including one per official asset, and automated accessibility in the responsive flows. Browser profiles cover desktop, tablet and mobile viewports, both themes and both supported locales across the regression suite. The 36 Chrome captures are stored under the ignored `.harness/logs/` tree as `module04-home-*`, `module04-cad-*` and `module04-fixture/`. The official captures verify model selection, catalog lookup, panel layout and the original finishes. The test captures show the synthetic explosion and separate fasteners. [Performance measurements and environment](../testing/PERFORMANCE_REPORT.md#module-04)

## Completion and remaining dependencies

- **Level A** — Local infrastructure implemented. The component interactions are verified with synthetic geometry. Approved manufacturer files verify external rendering and whole-assembly lookup.
- **Level B** — Industrial validation pending for W22 product 12218852. Obtain an authorized assembly with separately authored occurrences, the exact controlled drawing and datasheet, the BOM and aligned configuration and assembly revisions. Engineering must approve occurrence-to-part correspondence, explosion vectors, scale, tolerances and permitted usage before publication of any industrial view.
- **Delivery** — Corporate asset authorization, shared identity and TLS, controlled storage, and hosted CI remain open. Physical mobile GPU and corporate network measurements also remain open. Module 05 awaits explicit authorization.

The [W22 source register](../database/DATA_SOURCES.md) lists the available official family references and the outstanding controlled sources.
