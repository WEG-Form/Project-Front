# W22 high-fidelity production and Unity lab

The target remains one educational W22. The proof of concept uses family references and illustrative dimensions, component counts and clearances. Product configuration 12218852 remains separate. The four manufacturer STEP-derived records remain in the same read-only API catalog. The W22 asset is independently authored. Overview serves the studio revision, and the predecessor remains reproducible through the authoring pipeline. The browser capture instructions below document the original comparison setup.

## References and diagnosis

The Brazilian W22 catalog and its drawings and visual indexes informed the assembly layout, feet, fan-cover profile, upward terminal box and shield locations. The W22 European catalog cover informed the blue painted variants and radial ribs on the drive-end shield. The official exploded poster gives the component order and the scope of apparent features. The supplied earlier visual PDF guided camera stance, neutral background, material separation and contact shadows. [Brazilian catalog](https://static.weg.net/medias/downloadcenter/h89/h3f/WEG-w22-motor-trifasico-50025536-brochure-portuguese-web.pdf) · [European catalog](https://static.weg.net/medias/downloadcenter/h11/hdc/WEG-w22-drehstrommotor-europaischer-markt-50032712-brochure-german-web.pdf) · [Exploded poster 50009253](https://static.weg.net/medias/downloadcenter/he2/hd3/WEG-vista-explodida-do-motor-trifasico-w22-premium-efficiency-ie3-50009253-banner-portuguese-web.pdf)

The same baseline GLB is used for the browser and Unity diagnosis. Its 43,760 triangles are distributed across 32 meshes, with only position and normal attributes and no image maps. The original profile makes the drive shield read as an almost unbroken disc. Six shallow stiffeners, wide-sided fins, a regular hole pattern in the guard and widely spaced edge bands on the stator remain apparent at the same camera angle in either engine. The baseline has hard faces on extrusion bevels and tube sampling of the rotor and stator. The source exporter reports and normalizes short vertex normals generated at some LatheGeometry profile transitions. The lighting can reveal the surfaces but cannot supply the omitted relief or distinguish a uniform material under close inspection.

WEG Inside is a technical reference for component ownership, studio staging and educational interaction. Its code, screenshots and other assets were reviewed under the same constraints as the earlier model. Its public tree at `3338a8eb065e1a23966b3b8b3a7352b75794bde1` declares no license. The new geometry, data, textures and Unity scene are original FORM work. [Architecture and licensing review](W22_EDUCATIONAL_POC.md#weg-inside-review)

## Geometry and material revision

- The hollow housing has narrower tapered cast-fin profiles, deeper visual separation, two fitting bands, a lifting eye, reinforced feet and existing through holes.
- The rebuilt end shields use stepped axial and radial profiles, recessed annuli, radial stiffeners, raised bolt seats and different ring finishes. The guarded rear adds genuine rounded-slot openings.
- The 12 existing component IDs, hierarchy and assembled transforms are preserved. The visually independent stator, rotor, shaft, bearings, shields, fan and terminal cover continue to use the Module 04 controls. The core has finer laminated bands, and the terminal housing retains its cavity and adds isolators and cable-entry collars.
- Four local 128 × 128 data maps carry cast microrelief, circumferential turning marks, paint roughness, and machined roughness/metalness. The GLB uses metallic–roughness PBR with embedded PNG images. Color is a material factor. The maps contain no lighting or dimensional displacement. Artistic finishes and counts are illustrative.

The current glTF preserves a modeled key and stepped shaft silhouette. No authoritative cutout drawing or native assembly was available for a dimensioned keyway or internally verified fit. No genuine manufacturer nameplate or technical labels are fabricated. Photographed variant-specific dimensions, accessory shapes, material grades and tolerances require controlled manufacturer sources.

## Lab and reproduction

The experimental project assets are maintained under `Unity-Lab`. `prepare.ps1` creates a separate ignored Unity project under `.harness/logs/unity-w22/UnityLab`. It uses the installed Unity 6000.6.8f1 URP template, pins URP 17.6.0 and glTFast 6.14.1, and stages the two original FORM GLBs. The Editor was invoked by `-batchmode`, with Direct3D 11 for hardware rendering. The installed Web platform support is used for the browser proof of concept. The T400 4 GB is the active Editor adapter. Unity MCP was not exposed to this session. The lab uses URP throughout. [Unity CLI](https://docs.unity3d.com/6000.0/Documentation/Manual/EditorCommandLineArguments.html) · [glTFast](https://docs.unity3d.com/Packages/com.unity.cloud.gltfast@6.14/manual/index.html)

Run from the repository root with `$unity` set to the installed Editor executable. The studio sets a product camera, linear color, ACES, three studio directions, soft shadows, SSAO, a local procedural reflection cubemap and multisampling settings. It saves the Unity scene, renders the two revisions with shared settings, and writes a standalone glTFast test re-export.

```powershell
npm --prefix frontend run model:generate
$project = & ./Unity-Lab/prepare.ps1 -Unity $unity
$evidence = (Resolve-Path '.harness/logs/unity-w22').Path
Start-Process $unity -ArgumentList @('-batchmode','-projectPath',('"' + $project + '"'),'-force-d3d11','-executeMethod','Form.UnityLab.W22Lab.Run','-logFile',('"' + (Join-Path $evidence 'studio.log') + '"')) -WindowStyle Hidden -Wait
Start-Process $unity -ArgumentList @('-batchmode','-projectPath',('"' + $project + '"'),'-force-d3d11','-executeMethod','Form.UnityLab.W22Lab.Run','-formBaseline','-logFile',('"' + (Join-Path $evidence 'baseline.log') + '"')) -WindowStyle Hidden -Wait
```

The React/Unity bridge is confined to `Unity-Lab/web` and the Unity Web plugin. `W22Bridge.Receive` accepts only the W22 lab commands. State events carry a component identifier, mode value, ready or error. The main FORM frontend loads the same canonical v2 PBR GLB through its existing manifest, bounds, ownership and SHA-256 validation. It keeps the existing interface, technical API, database and security checks.

To build the isolated Web view, invoke the Editor with `-batchmode -projectPath <UnityLab> -buildTarget WebGL -executeMethod Form.UnityLab.W22Lab.BuildWeb`. Run `node Project-Front/scripts/build-unity-w22-web.mjs` to compile the React shell beside the player. Serve only the generated `unity-web` folder on loopback (the evidence harness uses port 4182). Run `node Project-Front/scripts/capture-unity-w22.mjs --web` for the Unity bridge and `node Project-Front/scripts/capture-unity-w22.mjs` for FORM. Run `node Project-Front/scripts/compare-unity-w22.mjs` after the captures. No Unity player, runtime or Unity dependency is bundled into FORM's product frontend. [Unity Web interop](https://docs.unity3d.com/6000.0/Documentation/Manual/webgl-interactingwithbrowserscripting.html)

## Export and architecture decision

The v2 canonical GLB exposes 12 owned nodes, 36 meshes, 63,872 triangles and four embedded textures across 10 materials. It occupies 2,646,760 bytes. The Unity Editor imported both assets, found 36 meshes and all 63,872 triangles, and decoded normal textures on three materials. Its glTFast re-export contained all 63,872 triangles and the four textures in 3,527,204 bytes. The export omitted all 12 `cadComponentId` extras that the existing FORM loader uses to verify ownership. The stage therefore uses the canonical procedural export as the hand-off to both engines. Direct Unity-exported artifacts require explicit metadata preservation and validation before they are eligible for FORM.

Use Unity URP as the production and visual review lab. Keep the canonical GLB and the Three.js viewer in FORM. This path retains the existing camera and accessibility behavior, reuses the catalog contract and transfers only the selected 2.65 MB W22. The standalone Unity Web player is useful to assess rendering and visual tooling, and requires its own compiled runtime, startup and JavaScript interop. The native Editor's studio post-processing and reflection setup remain scene settings, while FORM uses its own shadows, studio reflection environment and exposure. HDRP was available in the installed Editor packages. URP rendered the comparison with the existing Web target and is the chosen pipeline for the prototype.

## Performance and visual review

Chrome 158.0.8127.89 reported `ANGLE (NVIDIA, NVIDIA T400 4GB ... D3D11)` for both assets. Unity Editor independently reported `NVIDIA T400 4GB | Direct3D11`. Render sizes are 1109 × 629 in FORM and 1110 × 630 offscreen in Unity. The earlier software-renderer profiles are excluded from this comparison. The four embedded PNGs total 63,956 bytes. The geometry accounts for most of the increase in transfer size.

| FORM asset        | Ready after selection | Orbit FPS / ms per frame | Draws per frame |  JS heap |
| ----------------- | --------------------: | -----------------------: | --------------: | -------: |
| Original W22      |                270 ms |           30.7 / 32.5 ms |              33 | 18.2 MiB |
| High-fidelity W22 |              1,163 ms |           30.0 / 33.3 ms |              37 | 22.6 MiB |

The browser records actual WebGL draw calls during a scripted pointer orbit. That cadence includes input dispatch and redraw scheduling. The Unity Editor's warmed camera snapshots took about 16–20 ms for the last four v2 views, including synchronous GPU readback but excluding PNG encoding. It is an offline snapshot measure and has no corresponding FPS. The three mobile-size browser captures use a 390 × 844 viewport and the same desktop GPU. UI readiness and heap measurements are local samples. Physical mobile performance and GPU memory remain unmeasured.

The Unity Web player used the same T400 via ANGLE Direct3D 11 at 1110 × 630. It took 3,869 ms from navigation to a working load command, with the Unity splash in the startup path. In one selection sample, React received the stator ID in 14 ms. During the 120-frame built-in orbit Unity reported 17 ms at p50 and p95, or about 59 FPS. Chrome observed a median 96 WebGL draws per active browser frame, 22 MiB JS heap, and Unity reported 41.57 MiB of engine allocation. This orbit uses Unity's animation loop. The Three.js rows use pointer-driven redraw, so the figures describe the measured workflows and do not establish engine throughput rankings. The Unity build report records 72,574,755 bytes. Its uncompressed browser `Build/` objects total 40,048,119 bytes, excluding the small React shell and optional template resources.

The Chromium run verified the local bridge's ready, loading, component selection, isolation, explosion, restoration, transparency, camera, theme and invalid-component error events. A material object created only at runtime initially rendered opaque in the Web build. Saving and referencing the transparent shader variant fixed the actual image, with the stator visible through the housing in both Unity environments. Native capture applies FXAA in addition to the scene's configured multisampling. The current Web player displays Unity's educational license watermark.

## Verification and files

- `Project-Front/scripts/motorGeometry.mjs`, `w22StudioGeometry.mjs`, `industrialTexture.mjs` and `generate-w22-educational.mjs` contain the reproducible asset pipeline. The original revision was checked against its prior SHA-256. Both revisions preserve the same 12 IDs, paths, poses, offsets and educational concept links.
- `Project-Front/src/features/viewer-3d/educational` contains the two GLBs and manifests. The shared loader verifies the selected revision. `Unity-Lab` contains the isolated editor setup, player bridge and React shell.
- `Project-Front/scripts/capture-unity-w22.mjs`, `build-unity-w22-web.mjs` and `compare-unity-w22.mjs` build or correlate local evidence. The equivalent views and measurements are under ignored `.harness/logs/unity-w22/`.
- Formatting, lint, TypeScript, deterministic regeneration, production build, 12 Vitest tests, 32 Chrome Playwright tests and the HTTP foundation, CAD, security and 12 engineering checks passed. The official index, ZIPs, STEPs and GLBs matched the previous audit. The W22 owner approval gate and MySQL distribution block remain open.

## Performance and visual review

Chrome 158.0.8127.89 reported `ANGLE (NVIDIA, NVIDIA T400 4GB ... D3D11)` for both assets. Unity Editor independently reported `NVIDIA T400 4GB | Direct3D11`. Render sizes are PRODUCTION 1109 × 629 in FORM and 1110 × 630 offscreen in Unity. The software-renderer numbers from the previous review are historical and excluded from this comparison.

| FORM asset        | Ready after selection | Orbit FPS / ms per frame | Draws per frame |  JS heap |
| ----------------- | --------------------: | -----------------------: | --------------: | -------: |
| Original W22      |                270 ms |           30.7 / 32.5 ms |              33 | 18.2 MiB |
| High-fidelity W22 |              1,163 ms |           30.0 / 33.3 ms |              37 | 22.6 MiB |

The browser records actual WebGL draw calls during a scripted pointer orbit. That cadence includes input dispatch and redraw scheduling. The Unity Editor's warmed camera snapshots took about 12–16 ms for the last four v2 views, including synchronous GPU readback but excluding PNG encoding. It is an offline snapshot measure and has no corresponding FPS. UI readiness and heap measurements are local samples. Physical mobile performance and GPU memory remain unmeasured.
