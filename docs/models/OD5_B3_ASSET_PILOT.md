# OD5 B3 photorealistic asset pilot

Work on this pilot stopped when the scope changed to the educational procedural W22. The local official library was restored. The generated candidate and preparation evidence remain local, with the visual approval gate open.

## Read-only diagnosis

The 2026-12-03 inspection opened the original `OD5_B3.stp` in FreeCAD 1.1.4 and compared it with the current Chrome render from FORM. The CAD kernel reports one valid solid, 461 faces, 1,289 distinct edges, 156 planar surfaces, 117 cylinders, 105 cones, 62 tori and 21 B-spline surfaces. The exact axis-aligned envelope rounds to 187 × 111.25 × 150 mm. Audit data and captures are kept in `.harness/logs/asset-production/`.

| Origin         | Finding                                                                                                                                                                                                                                                                                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A · Source CAD | Shaft and keyway, curved caps, cooling ribs, mounting holes and terminal enclosure are present. The STEP has a single authored solid. The rear cap and the lid lack the small fasteners, separable seams and manufacturer plate visible on the reference photograph. The drive-end plate differs from the photographed configuration. Internal parts lack separate authored geometry. |
| B · Conversion | All 461 source faces are represented, with finite near-unit vertex normals and consistent winding in the current 45,948-triangle GLB. The viewer receives one neutral material and no face groups, UVs, color attributes or texture maps. The mesh approximates B-rep curves at the documented tolerance. The faceting around small curves is visible in close-up.                    |
| C · Materials  | Runtime coordinate masks broadly approximate finish boundaries. Manufactured surfaces need different roughness, different highlight response and fine-scale relief. Official source material and paint codes are unavailable, so the artistic treatment is illustrative.                                                                                                              |
| D · Rendering  | FORM approximates studio reflection and contact shadow in real time. Cycles provides a physically based lighting reference with true contact and indirect lighting. The geometry visible in both remains bounded by the same source.                                                                                                                                                  |

The official photograph is an OD 634 within the OD family, with a different flange and enclosure detail. The exact STEP listing is WEG O.5 / OD5 B3. The photo informs paint and lighting only, with no geometry copied across models. [WEG family photograph](https://www.weg-antriebe.de/tl_files/weg/web/programm/motoren/drehstrommotor_od634.jpg) · [Exact CAD listing](https://www.weg-antriebe.de/id-3d-models/motor_typ/O.5.html)

### Tessellation trade-off

OpenCascade 0.0.23 produced all candidates. The independent FreeCAD measurement used 461 midpoint-to-CAD-surface distances per variant, one triangle centroid sampled per face. This is a sampled comparison, with no formal whole-surface deviation bound implied. The original GLB's samples were decoded directly from the deployed binary.

| Variant   | Linear mm / angular rad | Triangles | p95 distance in mm | Largest sampled distance in mm | Cross magnitude below 10⁻⁶ mm² |
| --------- | ----------------------: | --------: | -----------------: | -----------------------------: | -----------------------------: |
| Current   |             0.06 / 0.18 |    45,948 |            0.00818 |                        0.02647 |                              0 |
| Medium    |             0.04 / 0.14 |    68,546 |            0.00672 |                        0.02104 |                              0 |
| Fine      |            0.025 / 0.11 |    99,238 |            0.00336 |                        0.01205 |                              1 |
| Very fine |             0.01 / 0.07 |   222,226 |            0.00213 |                        0.00528 |                             70 |

Medium is the pilot input. It retains the source face boundaries, reduces the largest sampled distance by about 20% and stays below 70,000 triangles. More tessellation can refine curves but cannot recover the missing construction detail.

## Asset preparation and local integration

Portable FreeCAD 1.1.4 and Blender 4.5.17 LTS were obtained from their official releases and verified by SHA-256 before local execution. Blender Python and CPU Cycles ran in background mode. OpenCascade is the existing pinned `occt-import-js` dependency. The installation had no standalone `gltfpack` or `gltf-transform` executable. The Blender glTF exporter shares indices and packs linear roughness and occlusion into the same PNG. The existing viewer validation and loopback-only catalog controls apply to the pilot. [FreeCAD release](https://github.com/FreeCAD/FreeCAD/releases/tag/1.1.4) · [Blender release files](https://download.blender.org/release/Blender4.5/)

The artist script assigns four Principled BSDF materials by whole source face spans. Mesh geometry and winding remain source-derived. The material regions are satin blue paint, machined shaft, machined front face and matte terminal enclosure. They are display regions within one assembly, with no compositional statement about the enclosure. The UV atlas carries baked tangent-space normals, roughness and ambient occlusion. Base color and metallic are material factors, with no baked lighting or displacement. Cycles lights, floor and camera appear in the `.blend` studio only. The interactive GLB contains the original assembly hierarchy and one selectable body.

The versioned `od5-b3-visual-v1.glb` is served through a read-only pilot catalog directory selected by a generated local Compose overlay. The default catalog, all original ZIPs, STEPs and GLBs, and the other three model records remain byte-identical. The staging verifier compares every oriented export triangle to the source tessellation at 0.001 mm position precision. The resulting 68,546 triangles and 49,734 exported vertices preserve the original metre axes and millimetre envelope. The largest deviation from the independent FreeCAD axis extrema is 0.0000224 mm. The model remains `cad-0-0` at `0.0` and retains assembly selection only. No case opening, explosion, sectioning or manufacturing measurement capability is enabled.

The final GLB is 4,465,844 bytes. Its normal PNG uses 750,953 bytes and the shared AO/roughness PNG uses 910,646 bytes. Both are 1,024 × 1,024 and share a UV atlas. The standalone normal trials at 1K, 2K and 4K use 750,953, 2,760,169 and 10,040,627 bytes respectively. Two decoded RGBA8 1K images occupy about 8 MiB at their base levels, or about 10.7 MiB with complete mip chains. Actual GPU allocation was outside the software browser measurements.

### Reproduce the pilot

Use Node 24, the installed frontend dependencies, local Chrome, the verified portable tools and the existing local library. Run from the repository root with `$freecad` and `$blender` set to their full executable paths. FreeCAD writes the source images and the exact geometry report. Blender writes six reference views, the scene, the bake trials and the exporter intermediate. The stage command includes only the OD5 B3 candidate in the overlay and verifies all four library files before writing it.

```powershell
node Project-Front/scripts/audit-od5-b3.mjs
$env:FORM_ASSET_WORKSPACE = (Get-Location).Path
$config = Join-Path $env:FORM_ASSET_WORKSPACE '.harness/logs/asset-production/freecad-user.cfg'
$macro = Join-Path $env:FORM_ASSET_WORKSPACE 'scripts/audit-od5-b3.FCMacro'
Start-Process -FilePath $freecad -ArgumentList @('-u', ('"' + $config + '"'), ('"' + $macro + '"')) -WindowStyle Hidden -Wait
& $blender -b -noaudio --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/produce-od5-b3.py -- --compare-resolutions
& $blender -b -noaudio --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/produce-od5-b3.py -- --evaluate-resolution
node Project-Front/scripts/stage-od5-b3.mjs
docker compose up -d --build --wait
node Project-Front/scripts/capture-od5-b3.mjs baseline-web
docker compose -f docker-compose.yml -f .harness/logs/asset-production/compose.pilot.yml up -d --no-deps --force-recreate --wait backend
node Project-Front/scripts/capture-od5-b3.mjs pilot-web
```

Restore the default library with `docker compose up -d --no-deps --force-recreate --wait backend`. The original files remain the canonical source. The candidate and review artifacts stay under `.harness/logs/asset-production/` for internal visual evaluation. Corporate distribution remains blocked by the existing MySQL image findings.
