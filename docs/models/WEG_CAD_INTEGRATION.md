# WEG Drive Solutions CAD integration

The internal pilot uses four source archives from the [WEG Drive Solutions 3D catalog](https://www.weg-antriebe.de/id-3d-models.html). The catalog lists O.5, O.G5 and EP02 families. No W22 entry appeared in its motor filter. FORM keeps the W22 public reference separate from these files.

## Prepare the local library

With Node 24, Python 3 and Docker Compose available, run from the repository root:

```sh
node scripts/init-local-env.mjs
python scripts/fetch-weg-cad.py
npm --prefix frontend ci
node Project-Front/scripts/convert-weg-cad.mjs
docker compose up --build --wait
node scripts/cad-smoke.mjs
```

Open [the home page](http://127.0.0.1:4173/#cad-library) and choose a CAD model. The W22 references and browser-local GLB viewer are also available in the 3D Explorer.

## Conversion and verification

Open Cascade reads the original STEP B-rep and builds a mesh from each exported CAD body. The converter requests SI metres for glTF and preserves component names, assembly hierarchy, positions and source colors. Linear tessellation deflection is 0.06 mm and angular deflection is 0.18 rad. It groups faces by material and merges coincident vertices within 0.00001 mm while preserving their normals. It independently imports the STEP with millimetre output, reopens the GLB and compares the three axis-aligned extents.

| Model        | STEP             | Bodies | Triangles | GLB bytes | Maximum axis extent difference |
| ------------ | ---------------- | -----: | --------: | --------: | -----------------------------: |
| OD5 B3       | OD5_B3.stp       |      1 |    45,948 | 1,077,316 |                    0.000021 mm |
| OD5 B14 FT65 | OD5_B14_FT65.stp |      1 |    61,936 | 1,431,744 |                    0.000006 mm |
| EP02 KK B3   | EP02_KK_B3.stp   |      1 |     7,190 |   192,628 |                    0.000002 mm |
| ODG5 FB30    | ODG5_FB30.stp    |      1 |    54,594 | 1,279,184 |                    0.000014 mm |

The table measures conversion scale on the selected source files. It is not a dimensional inspection of manufactured equipment. The viewer normalizes its camera display for convenient orbiting. The GLB remains in metres, and its axis measurements are labeled CAD envelope rather than manufacturer tolerances.

## Source structure audit

On 2026-12-01, the four existing local pilot files were inspected read-only. The original downloads date to 2026-11-30, and their listing and archive URLs are in the [source registry](../../cad/sources.json). Each STEP file declares ISO 10303-214 `AUTOMOTIVE_DESIGN_CC2` and millimetres. Each has two `PRODUCT` entities, one `NEXT_ASSEMBLY_USAGE_OCCURRENCE` and one `MANIFOLD_SOLID_BREP`. The single occurrence and hierarchy retain a wrapper around one solid. Each GLB has five nodes, one mesh and one catalog selection ID, with the body at source path `0.0`.

| Official listing                                                     | Exact pilot file and configuration | Independently selectable solids | CAD extent X × Y × Z (mm) |
| -------------------------------------------------------------------- | ---------------------------------- | ------------------------------- | ------------------------- |
| [O.5](https://www.weg-antriebe.de/id-3d-models/motor_typ/O.5.html)   | `OD5_B3.stp` · OD5 B3              | 1                               | 187 × 111.25 × 150        |
| [O.5](https://www.weg-antriebe.de/id-3d-models/motor_typ/O.5.html)   | `OD5_B14_FT65.stp` · OD5 B14 FT65  | 1                               | 187 × 110.5 × 149.25      |
| [EP02](https://www.weg-antriebe.de/id-3d-models/motor_typ/EP02.html) | `EP02_KK_B3.stp` · EP02 KK B3      | 1                               | 148.5 × 122.011 × 99      |
| [O.G5](https://www.weg-antriebe.de/id-3d-models/motor_typ/O.G5.html) | `ODG5_FB30.stp` · ODG5 FB30        | 1                               | 245.5 × 208.25 × 161.5    |

No separate rotor, bearing, cover or other authored part body was found. This audit validates file structure and converted extents, with no manufacturing tolerance, W22 applicability, service part identity or compatibility implied. Supplier revision codes and page numbers are unavailable for these archive files. Use hashes as source identities, and preserve the existing internal-evaluation scope.

The [Brazilian WEG 2D/3D motor library](https://ecatalog.weg.net/drawings_2d_3d/index.asp?empresa=WMO&language=PT) returned HTTP 403. No exact W22 file was obtained. For the W22 drawings, access routes and source revisions, see the [source register](../database/DATA_SOURCES.md).

All four source files export one selectable body. An explodable model needs distinct authored components, verified geometry ownership and meaningful manifest offsets. An exploded view applies reversible offsets to the assembled transforms. A hierarchical synthetic assembly and a smaller regression fixture verify the viewer in tests. Component facts are attached by exact source node name and hierarchy path for the pilot. Unknown properties remain absent.

## Industrial display finish

The read-only audit on 2026-12-03 found one indexed primitive and one neutral material per GLB. Every vertex has a position and an authored normal. The files have zero texture references, UV sets or vertex color sets. Vertex counts are 33,348 for OD5 B3, 44,118 for OD5 B14 FT65, 6,175 for EP02 KK B3, and 39,597 for ODG5 FB30. The embedded material has metalness 0.22 and roughness 0.44. The previous viewer replaced it with a simple grain and two color regions, lit by a room environment with an elliptical shadow.

The 2026-12-03 runtime finish was first compared on OD5 B3, then applied to the three individually reviewed revisions. Two SHA-256 values, for the original STEP and the verified GLB, bind each mask to the corresponding asset. The finish parameters are visual settings. The references show neighboring products in the corresponding families and supply no verified paint code or material specification for the exact four configurations.

| Pilot configurations    | Reference and display interpretation                                                                                                                                                                                                            |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OD5 B3 and OD5 B14 FT65 | Cobalt satin paint, dark terminal enclosure, machined shaft and distinct front faces. The B14 receives its own flange mask. [WEG O.5 family photograph](https://www.weg-antriebe.de/tl_files/weg/web/programm/motoren/drehstrommotor_od634.jpg) |
| EP02 KK B3              | Graphite housing and enclosure, bright machined front face and reflective shaft. [WEG EP family photograph](https://www.weg-antriebe.de/tl_files/weg/web/programm/motoren/permanenterregt_ep133.jpg)                                            |
| ODG5 FB30               | Slightly more matte, cooler blue geared housing, dark enclosure and a machined region around the recessed output. [WEG O.G5 family photograph](https://www.weg-antriebe.de/tl_files/weg/web/programm/getriebemotoren/drehstrommotor_odg534.jpg) |

The supplied visual direction PDF informed the studio composition, with the W22 images used for presentation quality. The ZIPs, STEPs, GLBs and index produced byte-identical SHA-256 audit records before and after this change. CAD units, axis extents, orientation and catalog selection IDs were preserved. The local evidence is stored in `.harness/logs/industrial-render/`. [Model accuracy](MODEL_ACCURACY.md) · [Rendering profiles](MODEL_OPTIMIZATION.md)

## Add a configuration

Add a public WEG catalog row to `cad/sources.json` with a unique ID, exact archive and STEP names and the listing URL. Include only factual attributes from documentation. If a component fact is available, add it under `componentData` using the exact hierarchy path and source name. The converter rejects mismatched names. Retrieve and convert the assets, then verify bounds and the visual model. Archives are reused from the ignored working directory, so review or replace the cached source intentionally when evaluating a new revision.

The catalog index records URL, source archive/STEP and output hashes, retrieval timestamp, conversion settings and component mapping. The backend mounts generated files read-only and checks the requested ID against the active index. The browser verifies the GLB hash before rendering. The STEP archives never enter a public static directory or the Docker build. The home page loads the CAD catalog without credentials. Compose binds published ports to loopback. An unmatched revision keeps its authored surface material. Internal deployment requires WEG approval, an approved identity provider, TLS and controlled storage.

## Module 04 delivery controls

The loopback API filters its CAD index and file routes by an operator-maintained allowlist and access classification. `FORM_CAD_APPROVED_MODELS` defaults to the four current pilot IDs. If a new, authorized local-evaluation asset is ready, supply the full comma-separated allowlist when running the backend. Entries marked restricted or synthetic stay outside the serving set. Keep the mount trusted and read-only. Do not place test assets or controlled drawings there.

The catalog records for the pilot files supply their real model and family records when the assembly is selected. A component-level catalog link requires the reviewed manifest, separately authored parts and an exact hash-based mapping. [Product mapping](../database/PRODUCT_MAPPING.md#module-04-exact-3d-association)
