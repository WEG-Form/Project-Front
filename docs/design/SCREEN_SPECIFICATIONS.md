# Screen specifications

## Module 01 wireframes

```text
OVERVIEW                         EXPLORER
[FORM | Navigation | Locale/Theme] [FORM | Navigation | Locale/Theme]
[W22 title] [WEG product record]   [W22 / 3D Explorer / official sources]
[Open explorer / scope] [Sources]  [Select an authorized local GLB]
[Upcoming catalog / parts / terms] [Optional 3D canvas] [File mesh list]
```

At <= 800 px the hero and explorer side panel stack in reading order. The header splits into brand/preferences and navigation on narrow screens. The scope page places the title and purpose above planned outcomes and public links.

## Future key screens

| Screen         | Wireframe in reading order                                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Home           | Header → global search and recent queries → category links → featured motor preview → guided identification                  |
| Catalog        | Breadcrumb → filters toolbar → result count and configuration list → pagination. Mobile filters open in a labeled disclosure |
| Product        | Breadcrumb → product/source summary → overview, specifications, components, 3D, documents and related products               |
| Parts explorer | Search → filters and results → result summary and verification → details or compare selection                                |
| Identification | Progress → one characteristic group and a skip action → possible matches with evidence and refinement                        |
| Part details   | Name/aliases → simplified function and region → category-specific attributes → compatibility and sources                     |
| Comparison     | Selection of two or three → attribute rows with differences → compatibility and verification evidence                        |
| Glossary       | Search → bilingual index → definition and relevant navigation                                                                |

## Immersive CAD workspace after Module 05

The PDF supplied for the visual refinement uses a dominant CAD canvas, compact navigation, a component tree on the left, tools on the right and display modes underneath the assembly. The supported implementation follows that arrangement in the local CAD library. The 3D Explorer route links directly to the library and uses the same viewer shell for locally opened GLBs. Its W22 documentation remains available below the file workspace.

The layout bends with the viewport. Desktop and tablet keep the component tree on the left, with independent scrolling for long assemblies or expanded source records. A phone places the collapsible tree and technical details below the canvas so the controls remain reachable without overlapping the product. The tools reserve their own strip. The top bar retains keyboard access to the tree and technical information.

Orbit and pan switch the primary drag gesture. The tool strip includes zoom, fit, presets, full screen and reset. The camera fits the existing mesh bounds and uses the requested assembly pose when framing an exploded view. Opening information or changing the theme preserves the active scene. The mode strip makes gated operations visible and explains unavailable capabilities. Section views remain unavailable with the current data. All four official pilot files expose one real body.

The technical panel uses the existing catalog API and validated CAD index. It keeps source links, hashes, verified catalog evidence and the distinction between CAD extents and engineering measurements. A synthetic assembly tests separately authored parts, isolation and transparency, outside the production library. The W22 12218852 assembly and its controlled engineering validation remain pending. [CAD provenance](../models/WEG_CAD_INTEGRATION.md) · [Internal readiness](../deployment/INTERNAL_READINESS.md)

### Display finish

The viewer keeps the verified CAD bytes and uses their original normals. The display-only finish adjusts blue and graphite paint response, roughness, metalness, reflected studio light and local procedural paint grain. It uses an approximate soft ground shadow with one additional draw and no shadow render target or full-screen ambient-occlusion pass. PBR, tone mapping, antialiasing and a capped render pixel ratio run locally. The family finishes remain visual approximations. [WEG motors](https://www.weg-antriebe.de/motors.html) · [WEG geared motors](https://www.weg-antriebe.de/geared-motors.html) · [WEG permanent magnet motors](https://www.weg-antriebe.de/dc-permanent-magnet-motors.html)

### Implementation references

- `App.tsx` and `CadLibrary.tsx` lay out the workspace and integrate asset provenance.
- `MotorViewer.tsx`, `ViewerControls.tsx`, `viewer-engineering.css` and `viewerMessages.ts` provide the panel, camera tools, mode states and responsive bilingual controls.
- `ViewerCamera.tsx`, `MotorScene.tsx` and `cadFinish.ts` implement adaptive framing, actual pan and orbit gestures, stage rendering and visual finish.
- `engineering-viewer.spec.ts` checks camera modes and the unavailable states of the four official single-body models.

### Before/after verification

The attached PDF served as the target composition. The baseline came from freshly captured screenshots of the running local application. Both sets use the same default camera directions, viewport sizes and model order. Each set contains 30 real browser captures across 1440 × 900, 768 × 1024 and 390 × 844, covering PT-BR, EN-US, light and dark. All four CADs rendered at each profile. The canvas covers 54% of the desktop viewport versus 40% before, 47% versus 33% on tablet, and 51% versus 30% on mobile. Measured values exclude the reserved camera tool strip. The final captures report no horizontal overflow or uncaught page errors.

The camera commands, full screen, pointer pan, technical API and fallback were checked on the running Compose service. The 30-case Chrome regression passed, including keyboard selection, supported test-only modes and automated accessibility. Geometry remains tied to the supplied files. The exploded W22, internal transparency and the section mode indicated in the conceptual reference still require the relevant separately authored and validated geometry. The two critical and 42 high MySQL findings remain on the release gate.

Evidence is local under `.harness/logs/visual-refinement/before/` and `.harness/logs/visual-refinement/verified/`. [Measured interaction and load times](../testing/PERFORMANCE_REPORT.md#immersive-viewer-refinement)

## W22 component inspection

The desktop workspace reserves a right rail for technical inspection. Tablet and phone place the collapsible details below the scene. The left component tree and right inspection panel have independent controls. Selecting a different component switches the record and leaves the section open. The tree, camera tools and view modes remain available in their original roles.

Click or tap the model, or use the component tree, to select a part. The selected component retains its finish and the other components fade to 15% opacity. The 3D scene draws no selection or hover outline. The selected pixels take priority in both depth compositing and pointer picking. The transparent housing allows rays to reach internal parts, with the nearest available component preferred. Use the tree to choose a part with no clickable area from the current view.

Repeat the selection, click an empty region, press Escape or use Clear selection in the viewer toolbar to return to the motor overview. The camera, explosion level, and explicit isolation and transparency states are independent of the selection. Orbit, pan and multi-touch gestures leave the selection active. The fade honors the browser's reduced-motion preference.

The panel reads verified W22 family concepts in both locales from the catalog API. The displayed position describes the educational assembly. The source link shows document identification, revision and page. The linked concept page provides the full available record and a separate link points to the official exploded view. The shaft currently has no verified individual record. The terminal box cover links to the documented terminal box assembly. Material, dimensions, manufacturing process, industrial part numbers and product assignments require confirmed evidence for the exact part. The currently available W22 geometry is educational. The four official CAD downloads retain their single-body scope.

[WebGL measurement and evidence](../testing/PERFORMANCE_REPORT.md#w22-component-inspection)
