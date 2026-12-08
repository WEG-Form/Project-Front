# Industrial modeling library

The library builds FORM's independently authored educational motors. The source recipes reproduce the committed GLBs and educational manifests byte-for-byte. The viewer uses W22 studio revision 5. The original library validation below used revision 2.

## Architecture

| Layer                | Location                                                                            | Responsibility                                                                                                                                                                                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Validated primitives | `scripts/motorGeometry.mjs`, `scripts/industrial-modeling/validation.mjs`           | Revolved sections, rings, ordered shaft steps, extruded profiles, curved tubes, boxes, radial repetition, ball bearings and surface consolidation. Reject non-finite values, invalid sections, self-intersecting profiles, excessive counts and degenerate paths. |
| Component recipes    | `scripts/industrial-modeling/components.mjs`                                        | Named, original educational builders extracted from the approved motor. Keep distinct shell, winding, rotor, shaft, fan, guard and terminal recipes.                                                                                                              |
| W22 studio profiles  | `scripts/w22StudioGeometry.mjs`                                                     | Build the studio fin banks, nameplate seat, distinct end shields, punched guard, lifting eye and terminal detail. These remain W22-specific.                                                                                                                      |
| Authoring materials  | `scripts/industrial-modeling/materials.mjs`, `scripts/industrialTexture.mjs`        | Named PBR palettes, validated per-definition overrides, procedural grain and machining textures. Preserve default ordering, UVs, texture bytes and factors.                                                                                                       |
| Motor definition     | `scripts/industrial-modeling/w22.definition.mjs`                                    | Declarative build input: identity, family, illustrative construction, revision, references and scope, accuracy boundary, capabilities, limitations and component instances.                                                                                       |
| Assembly             | `scripts/industrial-modeling/assembly.mjs`                                          | Validate definitions, build groups and leaf owners, apply poses/pivots/material mappings, consolidate by finish and derive existing manifest paths and transforms. Release geometries and materials on completion/failure.                                        |
| Export               | `scripts/industrial-modeling/export.mjs`                                            | Deterministic GLB export, industrial maps, budgets, checksum and manifest creation, then validation of ownership, node paths, poses, inventory and material boundaries.                                                                                           |
| CLI and runtime      | Existing `generate-w22-educational.mjs`, `educational/w22Asset.ts`, `localModel.ts` | Preserve generation commands and the existing runtime manifest. No second runtime schema, new API endpoint or generator dependency enters the browser.                                                                                                            |

`industrialMaterials.ts` remains the existing display-finish registry for the exact four manufacturer CAD hashes, with model-space masks and quality profiles. Those revision-specific display masks have a different purpose from the educational authoring palette and are not applied to generated families.

## Component audit

| Requested component    | Reuse available now                                           | Boundary                                                                                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Finned housings        | `finnedHousing`, `castFins`, `revolution`, `foil`             | W22 illustrative shell and fins; alternate housing profile and fin count supported.                                                                                                                               |
| Modular housings       | Validated primitive foundation                                | Deferred: requires a distinct documented sectional construction.                                                                                                                                                  |
| Front/rear end shields | `endShield`, `shield`                                         | Direction is explicit. Approved studio profiles and rib counts differ by side.                                                                                                                                    |
| Flanges                | Annular sections through `ring`; original end-shield rims     | An actual mounting flange and its bolt pattern require a separate controlled profile. No generic end shield is presented as a verified flange.                                                                    |
| Stepped shafts         | `steppedShaft`, `keyedShaft`                                  | Positive radii, strictly ordered axial steps; key recipe retained.                                                                                                                                                |
| Ball bearings          | `bearing`, `ballBearing`                                      | Existing illustrative races, seal and nine balls. The fixed ball/race relief requires a radial section greater than 0.1 authoring units and width at least 0.074. No standard bearing designation or load rating. |
| Roller bearings        | None                                                          | Deferred: ball geometry is not reused as rollers.                                                                                                                                                                 |
| Stator cores           | `woundStator`, `ring`, radial teeth                           | Core and lamination representation retained; independent tooth count.                                                                                                                                             |
| Windings               | `endWindings`, `curvedTube`                                   | Independent repetition of illustrative end turns, not a winding schedule.                                                                                                                                         |
| Rotors                 | `cageRotor`                                                   | Core, end rings and illustrative skewed bars; independent bar count.                                                                                                                                              |
| Fans                   | `radialFan`                                                   | Profiled blades, hub and independent blade count.                                                                                                                                                                 |
| Protective guards      | `fanGuard`, `compactFanCover`                                 | Perforated baseline face and compact studio shroud with a square punched intake.                                                                                                                                  |
| Terminal boxes         | `terminalBox`, `terminalLid`                                  | Cavity, mounting plate, cover and separate gasket surface retained.                                                                                                                                               |
| Terminals / insulators | `terminalDetail`, original brass studs and insulated supports | Existing W22 detail only. No voltage, connection or dielectric specification is inferred.                                                                                                                         |
| Screws / washers       | `fastener`, `ring`                                            | Separate hex-head relief and annular washer geometry. Dimensions remain illustrative.                                                                                                                             |
| Gaskets                | Existing terminal-lid seal and annular seal sections          | Rectangular and annular profiles remain distinct. No sealing rating or material certification.                                                                                                                    |
| Mounting bases         | `mountingBase`                                                | Existing drilled feet and supports; independent axial spacing.                                                                                                                                                    |
| Heat exchangers        | None                                                          | Deferred: enclosure, tubes, ducts and cooling layout require specific evidence and geometry.                                                                                                                      |

## Parameters and provenance

Every component declares `id`, `builder`, `parameters`, `position`, `spread` and a nullable catalog `concept`. Optional `quaternion`, `scale`, `pivot`, `parentId` and `materials` provide independent orientation, proportions/dimensions, pivot, assembly placement and finish mapping. Position and quaternion are local to the parent; `spread` uses the same parent coordinates. Geometry is translated by the negative pivot before the group pose is applied: `position` locates the pivot. Scale must be positive and the quaternion normalized. Groups are unowned hierarchy nodes; only leaf component nodes own meshes. Parent cycles, missing parents and duplicate IDs are rejected. Paths are computed from the actual hierarchy.

| Builder                                  | Additional parameters                                                               |
| ---------------------------------------- | ----------------------------------------------------------------------------------- |
| `finnedHousing`                          | `finCount`, `housingProfile` (`[radius, axial]` pairs), `baseSpacing`               |
| `woundStator`                            | `toothCount`, `turnCount`                                                           |
| `cageRotor`                              | `barCount`                                                                          |
| `keyedShaft`                             | `steps` (`[radius, axial]` pairs)                                                   |
| `ballBearing`                            | Required `inner`, `outer`, `width`                                                  |
| `endShield`                              | `direction`: -1 front, +1 rear                                                      |
| `radialFan`                              | `bladeCount`                                                                        |
| `mountingBase`                           | `spacing`                                                                           |
| `endWindings`                            | `turnCount`                                                                         |
| `fanGuard`, `terminalBox`, `terminalLid` | Approved profile recipe, shared detail level and component pose/material parameters |

Primitive parameters expose section dimensions, bevel, segment counts, polygon profiles, path points and repetition offsets. Definition `detail` selects `baseline` or `studio`; it does not change industrial accuracy. Unknown component parameters fail instead of being silently ignored. Counts are bounded, profiles must have area and no intersecting edges, ring sections must fit their radii and bevels, shaft steps must advance, and generated vertices must be finite. These checks validate geometric construction; they do not establish mechanical clearances, fit, manufacturability or engineering compatibility between independently edited components.

All current authoring coordinates, proportions, component quantities and explosion vectors are **illustrative**. The definition explicitly requires `EDUCATIONAL`, `dimensions: illustrative`, `measurementEligible: false` and `verifiedMeasurements: false`. A public family poster supports arrangement and concept identification only. Its document ID/revision and evidence scope are recorded in `references`; it does not verify any coordinate. Controlled dimensional evidence belongs in the existing engineering manifest and source register workflow, with an exact configuration and revision. This generator cannot promote itself into that workflow by changing an accuracy label.

The ten existing finishes cover painted cast-metal appearance (`paint`, `rim`, with procedural cast grain), machined steel (`steel`, `polished`), lamination core (`core`), copper, aluminum cage, brass, rubber-like seals and polymer/insulation-like terminal details. These are appearance presets, not measured physical properties or certified insulating materials. An exposed cast-iron or separately certified insulation finish needs its own justified appearance variant. Definition `materials` overrides numeric hex color, metalness and roughness per preset; component `materials` maps source finish names to an existing preset. Studio roughness overrides remain effective after texture embedding. No family finish is inferred from a product name.

## Reproducible pipeline

1. Select a supported family definition. Only W22 is registered in this stage.
2. Define its educational parameters, source scope, stable component instance IDs, leaf ownership, hierarchy, local poses, pivots, finishes and explosion vectors. Keep actual part revision/compatibility evidence separate from a family concept link.
3. Call `generateMotor(definition)`: validate, generate surfaces, assign materials, consolidate within each owner and assemble the hierarchy.
4. Export canonical GLB and derive the existing manifest. The export gate verifies checksum/length, triangle/mesh inventory, IDs, paths, poses and material boundaries before the CLI writes files.
5. From `Project-Front`, run `npm run model:generate` and `npm run model:check`. Tests also compare generated GLB buffers and manifest objects with both committed revisions. Current educational budgets are 55,000 / 105,000 triangles and 2 MB / 4 MB for baseline / studio, with at most 45 meshes. These are W22 authoring budgets, not promises for future large motors.
6. Review the canonical GLB in the existing Unity 6000.6.8f1 URP lab. Follow [the Unity workflow](W22_UNITY_LAB.md). A Unity re-export that loses `cadComponentId` is rejected by export acceptance and by the existing FORM loader; it must not replace the canonical GLB.
7. Validate the canonical GLB interactively in FORM with the existing controllers: model/tree selection, unchanged selected materials, no geometry outline, 15% contextual opacity, clear, progressive explosion, restore, isolation and manual transparency. Check the automatic technical panel, real catalog API, both locales and both themes. Future family content requires its own dictionaries and verified concept mappings before registration.
8. Run the complete frontend/security gate and CI before integration. Keep local screenshots and logs in ignored `.harness/logs/industrial-library/`.

For browser regression, first run `node scripts/capture-industrial-library.mjs before` against the current approved local Compose frontend at port 4173. After rebuilding only the frontend, run the same script with `after`, then `node scripts/compare-industrial-library.mjs`. The scripts cover both W22 revisions, desktop/mobile viewports, both locales/themes, assembled, transparent, 58%/100% explosion, selected stator, isolation, restored assembly and the technical panel. Comparison requires identical canonical assets and bounds pixel changes to 0.1% at an 8/255 channel tolerance; inspect the generated comparison visually as well. Mobile viewports use the desktop GPU and do not establish physical device performance.

## Expansion readiness

| Future family candidate                   | Potential reuse after documentary review                                                                                              | Specific work still required                                                                                                                                                                               |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| W50 B3D IC411 (unverified starting label) | Primitives, pose/ownership/manifest/export pipeline, materials mechanism and appropriate shaft, fastener, winding or bearing patterns | Verify exact construction/cooling/mounting codes, frame, dimensional drawing and component evidence. Model its actual housing, shields, cooling and terminal arrangement; do not scale the W22 into a W50. |
| W60 IC611 (unverified starting label)     | Same infrastructure and only individually justified component patterns                                                                | Verify exact cooling arrangement and configuration. New modular housing, heat-exchanger and duct geometry, actual bearings, mounting and terminal layout as documented.                                    |

No W50/W60 motor definition, asset, industrial dimensions or verified compatibility claim is created. Complete W50 modeling waits for owner approval after this library stage.

## Studio revision 5

The educational assembly uses the arrangement in the WEG W22 exploded poster. The photographs below guided the appearance of the individual parts. The shield type, slot and bar counts, winding path and clearances are illustrative choices for this study. Exact build identification would require a serial-specific parts list or inspection of that motor. [WEG W22 exploded assembly](https://static.weg.net/medias/downloadcenter/he2/hd3/WEG-vista-explodida-do-motor-trifasico-w22-premium-efficiency-ie3-50009253-banner-portuguese-web.pdf)

- The rotor has fine transverse laminations, nearly flush skewed aluminium bars and cast end rings with short vanes. The shaft remains separately selectable. [Squirrel cage rotor photograph](https://inspectapedia.com/electric/Squirrel-cage-rotor-Wikipedia.jpg)
- The stator core has slots with insulated mouths. The two sides of each coil pass through the stack and join over both ends. The winding heads show varnished parallel wires and lacing. [Workshop photographs of a three-phase rewind](https://www.metabricoleur.com/t14414-rebobinage-d-un-moteur-triphase)
- Both bearings have distinct inner and outer races and shallow pressed steel shields on both faces, with a rolled outer lip and local staking marks. [Shielded SKF bearing photograph](https://image.makewebcdn.com/makeweb/m_1920x0/Q6eKNeFso/DefaultData/6205ZZ_SKF.jpg?v=202405291424)

The meshes in `scripts/w22InternalGeometry.mjs` and their procedural finish maps are original. The GLB embeds all display textures. The model has 12 selectable components, 36 draws and 91,258 triangles in 3,914,888 bytes.

## Studio revision 4

The exterior follows the pictured B34D arrangement for product 12218852. The annotated features are a side-mounted terminal box, a machined four-hole drive flange, a keyed shaft with a blind centre bore, a raised lifting eye and a pressed fan cowl with a closed centre and a broad square intake. The terminal plugs, lid and gasket move with their component during inspection. The winding bundles and fan backplate are visible in the exploded view. Photographs establish appearance. Dimensions, winding paths, hole spacing and assembly offsets are illustrative. [W22 B34D exterior](https://www.loja.spdrivers.com.br/w22-ir3-premium-3-cv-4p-l90l-3f-220380440-v-60-hz-ic411-tfve-b34d) · [Frame 90 fan cover photographs](https://www.eletrishop.com.br/partes-e-pecas/tampa-defletora-original-weg-para-carcaca-90-motor-eletrico-w21-e-w22)

The GLB embeds original brushed-plate artwork, a periodic cast-grain normal map and separate turning marks for the shaft and flange. FORM and W22 identify the educational model on the plate. The balanced profile adds self-shadowing to the assembled, opaque model. Original geometry and artwork are generated or stored locally. No reference photograph is distributed with the model.

## Studio revision 3

The compact W22 exterior uses a hollow barrel with blended end shoulders, parallel banks of cooling fins and a plate seat on the upper shoulder. The rear cowl extends over the back of the frame and curves into a face with individually punched square apertures. The compact motor in the family photograph guided the fin arrangement and relative proportions. The frame 90 cover photographs guided the intake pattern. All dimensions, pitches and counts are illustrative. [WEG W22 family photograph](https://static.weg.net/medias/downloadcenter/h11/hdc/WEG-w22-drehstrommotor-europaischer-markt-50032712-brochure-german-web.pdf) · [Compact cover photographs](https://www.eletrishop.com.br/partes-e-pecas/tampa-defletora-original-weg-para-carcaca-90-motor-eletrico-w21-e-w22)

The revision 3 export contains 12 components, 36 meshes and 72,460 triangles in 3,136,744 bytes. The preceding library and Unity comparisons below record the revision 2 baseline.

## Verification record

### W22 visual regression

The local comparison contains 64 matched browser capture pairs across eight profiles. Both GLBs and both manifests are byte-identical. Forty-three pairs have exactly identical decoded pixels; 62 have no channel differences exceeding 8/255. The worst changed-pixel fraction is 0.004776%, on the mobile studio transparent view, below the 0.1% acceptance limit. Assembled, selected/exploded and mobile transparent captures were also inspected visually. The four official ZIPs, four STEPs, four GLBs and catalog index retain all 13 original SHA-256 hashes. Evidence: ignored `.harness/logs/industrial-library/comparison.html` and `comparison.json`.

The existing Unity 6000.6.8f1 URP lab re-imported the canonical studio GLB on NVIDIA T400 with Direct3D11 and produced 12 native studio views. All 12 PNGs are byte-identical to the previous native baseline. It retained 36 meshes, 63,872 triangles, ten materials and three decoded normal maps. Warm view capture plus synchronous GPU readback ranged from about 21 to 42 ms after the first frame; this is an offline snapshot measure, not interactive FPS. The new 3,527,208-byte Unity roundtrip still has zero `cadComponentId` owners, against 12 in the canonical asset. It remains in ignored evidence and does not replace the canonical GLB. The preceding Direct3D12 review was retained separately; the accepted comparison uses the baseline's Direct3D11 backend.

### Performance scope

The generator and its validators execute offline. No browser module, scene/controller, geometry buffer, texture payload, model transfer size, component count or material-mesh count changes. The production index retains exactly the same hashed JS/CSS references. There is no added runtime payload from the authoring library.

Chrome 158.0.8127.108 used ANGLE Direct3D11 on the NVIDIA T400, without throttling. These are single local selection-readiness samples, not distributions or throughput benchmarks:

| Revision / viewport / locale / theme | Before, ms | After, ms | Heap before / after, MiB |
| ------------------------------------ | ---------: | --------: | -----------------------: |
| Studio / desktop / PT-BR / dark      |        357 |       367 |              25.6 / 15.0 |
| Studio / desktop / EN-US / light     |        210 |       223 |              22.1 / 20.5 |
| Studio / mobile / PT-BR / light      |        218 |       397 |              26.9 / 27.0 |
| Studio / mobile / EN-US / dark       |        213 |       232 |              29.2 / 29.0 |
| Baseline / desktop / PT-BR / dark    |        421 |       310 |              14.1 / 13.1 |
| Baseline / desktop / EN-US / light   |        171 |       212 |              12.8 / 12.8 |
| Baseline / mobile / PT-BR / light    |        216 |       147 |              21.2 / 21.5 |
| Baseline / mobile / EN-US / dark     |        176 |       149 |              21.1 / 21.5 |

All capture profiles recorded zero page errors. Variability in these isolated timings does not establish an improvement or a sustained regression; JS heap excludes GPU allocation. Physical mobile performance, sustained frame times and field percentiles remain unmeasured. The existing Vite scene-chunk warning remains.

### Checks and local environment

Focused authoring tests cover exact GLB/manifest reproduction, invalid sections/profiles, degenerate paths, invalid hierarchy/transforms/accuracy, independent component variants, pivots/group export, material overrides, metadata loss and resource budgets. `npm test` includes the new Node suite in the existing CI command, alongside 14 Vitest cases. The complete local gate also runs formatting, lint, deterministic models, TypeScript/build, Chrome E2E and the four real-API HTTP smoke scripts.

The first Chrome suite passed 33/36 and exposed an absent local-only logo plus strict theme-pixel and tablet-width failures. The existing `.dockerignore` deliberately excludes the logo. An ignored Compose override now mounts the existing PNG read-only into the local frontend; the image and Git remain free of that asset. All three failing cases passed when repeated serially, without interface or test changes. The original traces and rerun logs are preserved. Full-suite final status is recorded in `PROJECT_STATE.md`.

Gitleaks 8.30.0 found no secrets in the 173 Git-eligible files or existing Git history. Trivy 0.71.1, with the public advisory database refreshed on 2026-12-08, found zero high/critical vulnerabilities in the rebuilt frontend image. `npm audit --audit-level=high` passed with zero high/critical findings and one existing low transitive `minimatch` advisory, GHSA-3924-r96c-gp9w. Dependencies were not changed in this refactor.

Implementation verification and final evidence are recorded in `PROJECT_STATE.md`. Archived revision 2 studio baseline: SHA-256 `a0147bcb1c1427f3071afa4d2be7da0eff38ed1bfb4c9125fe9cdb725e36675f`, 12 components, 36 meshes, 63,872 triangles, 2,646,760 bytes. Original baseline: SHA-256 `028bc97e6c7e90e5947bb2923f9460a62b9ad35c5dfe3470a77a3ed62054a67f`, 32 meshes, 43,760 triangles, 1,095,664 bytes. Byte identity preserves geometry buffers, embedded material/texture data, IDs, order, positions and explosion metadata. The authoring library runs offline; runtime scene and controller code remain unchanged.

Separately, backend PR #4 merged at `839bee624265a7428f418daca7110513c96516b5` and [main CI passed](https://github.com/WEG-Form/Project-back/actions/runs/48042380284), verified through Ana's authenticated CLI on 2026-12-08. Both repositories are private. Neither remote listed tags/releases and the local release folder contained rc.1 only; rc.2 readiness remains unconfirmed. The successful remediation CI does not certify a nonexistent rc.2 archive or authorize distribution/corporate deployment. No backend code or release bundle is changed in this frontend stage.
