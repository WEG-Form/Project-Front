# Model pipeline

The [industrial modeling library](INDUSTRIAL_MODELING_LIBRARY.md) defines the reusable educational authoring components, material presets, declarative motor input, validation, export and W22 regression gate. It preserves the existing runtime manifest and keeps illustrative geometry outside engineering measurement workflows.

The [WEG CAD integration](WEG_CAD_INTEGRATION.md) documents manufacturer STEP acquisition, mesh conversion, source hashing and scale verification. Model files and archives are generated in the ignored local workspace. The delivered files preserve CAD coordinates in SI metres and retain each source group.

The browser also accepts a self-contained GLB 2.0 selected from the user's device. It opens the file locally. The viewer caps files at 32 MiB and accessors at five million elements. The fixtures under `Project-Front/tests/fixtures` exercise mesh selection, hierarchical occurrences and explosion independently of restricted assets.

The W22 educational model uses an independently authored procedural GLB and manifest. It loads only on user selection, outside the API's official CAD catalog, and product records retain their existing validation scope. [W22 educational pipeline and reference review](W22_EDUCATIONAL_POC.md)

The high-fidelity revision adds detailed source profiles and embedded industrial data maps, with a separate URP validation and Web experiment. The original educational GLB remains available as a baseline. [Unity lab and verified hand-off](W22_UNITY_LAB.md)

## Intake for an authorized W22 assembly

1. Confirm the exact WEG product/assembly and drawing revisions, authorized audience, permitted transformations and storage scope. Record official URL or controlled source reference, document code, file type/schema, SHA-256, units, consultation date and validation status. See the [source register](../database/DATA_SOURCES.md).
2. Inventory all supplied assembly dependencies offline. Inspect occurrences, leaf solids, repeated part instances, transforms, source units and explicit part identifiers. Classify the asset as a separated assembly, a single body, or incomplete. Node, face or material counts alone do not establish separate parts.
3. Convert an approved, supported source offline. Preserve assembled placement, units and source paths; compare the assembled extent and engineering-approved dimensions against the exact outline drawing. Review the 3D geometry and each occurrence mapping before enabling part selection or explosion.
4. Keep a whole-body viewer for single-body CAD. Use the reviewed [visual 2D mapping](../database/PRODUCT_MAPPING.md#temporary-interactive-2d-view) to support component identification. Record export and source changes as new asset revisions and revalidate mappings.

## Assembly manifest and acceptance

The version 1 catalog index supports the original STEP-derived entries and an optional `engineering` block for reviewed assemblies. Publish only approved local-evaluation files from the read-only CAD mount. Keep original files, vendor metadata, controlled evidence and restricted assets outside the public web root and image build context.

| Field                         | Rule                                                                                                                                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `bytes`, `glbSha256`    | Stable model ID, exact binary length and lowercase SHA-256. The loader also checks the expected placed triangle count and occurrence set.                                                                                             |
| `source`, `conversion`        | HTTPS catalog/download URLs, source filenames and hashes, retrieval time, permitted use, metres and conversion extent delta. Retain legal and engineering approval separately.                                                        |
| `engineering`                 | Asset revision equals the GLB hash. Record assembly revision, right-handed Y-up, scale of one metre per unit, accuracy, access scope and validation status. Reviewed assets need an exact configuration code and revision.            |
| `groups`, `components`        | Stable group IDs and parents, unique instance IDs, source hierarchy paths, labels and explicit geometry ownership through GLB node extras `cadComponentId`. Repeated instances may share a mesh while keeping independent nodes.      |
| `originalTransform`, `spread` | Author position, normalized quaternion and non-singular scale in the node parent's coordinate system. Define explosion vectors in the same parent system. The loader resolves the node and checks transform and path against the GLB. |
| `canExplode`                  | An explicit request gated by validated assembly metadata, mapped geometry and authored offsets. A legacy single body exposes only the assembled view. Section and measurement capabilities are disabled.                              |

STEP and STP are filename extensions. First inspect the declared schema and actual assembly occurrence tree, including unresolved references and repeated instances. The pilot AP214 files have one body each. AP242 was unavailable for inspection. Its schema can describe assemblies, yet each export still needs a structure and placement audit. The current Open Cascade converter is verified for the four pilot files. For a new multicomponent export, inspect the converter output occurrence by occurrence before authoring the engineering manifest and approving transforms, vectors and database mappings.

The GLB loader accepts self-contained static triangle geometry within the current resource budget. It rejects external URIs and unsupported compression codecs. Mesh deduplication and tessellation occur during authoring. Retest bounds and occurrence identity before adopting a new codec. [Pilot conversion and tolerances](WEG_CAD_INTEGRATION.md)

Stage acceptance in this order: compare original, converted and controlled dimensions, verify the geometry-to-instance link with the exact revision in the catalog, then execute the viewer tests and obtain engineering sign-off. A sample rendered successfully in a browser is a functional check. Manufacturing dimensions require the controlled source and an approved tolerance. [Module 04 report](../modules/MODULE_04_REPORT.md)
