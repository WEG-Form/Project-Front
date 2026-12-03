# W22 product and representation mapping

Module 02 implements the relationship schema and loads a traceable public W22 starting set. Source and validation IDs are described in [Data sources](DATA_SOURCES.md) and [Data coverage](DATA_COVERAGE.md).

## Product boundary

| Record                  | Evidence and state                                                                                                                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| W22 Brazilian family    | W22-BR is the main catalog entry. W22-CAT describes IR3 and IR4 induction variants. Keep market, efficiency class and supply context explicit.                                                |
| Candidate exact product | W22-12218852 identifies IR3 Premium, L90L, B34D, four poles and 60 Hz. Product summary reviewed; authoritative drawing, exact assembly revision and BOM pending.                              |
| 2D reference            | W22-CAT p. 48 is the candidate view for the L90L frame group. W22-CAT pp. 49–50 are separate reference views. W22-EXP is a general family poster. All exact part associations remain pending. |
| 3D references           | Existing STEP-derived assets belong to O.5, EP02 and O.G5. The W22 CAD file and mapping for 12218852 are unknown.                                                                             |

## Association model

Use existing concepts from the [database model](DATABASE_MODEL.md). Keep the following relationships independent.

1. **Source claim** links an attribute or assertion to document revision and locator, verbatim value where needed, source unit, applicability and status. Preserve competing sources. Record consultation and verification dates, reviewer and rights scope separately.
2. **Visual reference** belongs to a specific document fingerprint, page and figure or inset. A callout has its own stable local ID, original label, localized labels, and a region in normalized page coordinates. A visual region can identify a part concept before any part number is known.
3. **Physical assembly instance** belongs to a product configuration and assembly revision, occupies a slot such as drive end, and references a manufacturer part revision only when evidence supports the association. Keep optionality and quantity scoped to that assembly. A kit and its individual parts require separate records when substantiated.
4. **3D node mapping** connects an assembly instance to the asset revision, original source hierarchy path and GLB node ID(s), with separate evidence and reviewer status. One instance can span several meshes, and one fused mesh can represent a whole assembly. Do not assign fused geometry to multiple individually selectable parts.
5. **2D-to-instance mapping** links callout to one or more instance(s) after review. Synchronize 2D and 3D selection through the verified instance ID. Track unmatched callouts and nodes explicitly. Compatibility is a separate assertion against the exact product/part revisions.

For example, a front-bearing callout from W22-CAT p. 48 may be stored as a visual concept with the original label and frame group. The assembly instance, bearing code, dimensions, 3D node and compatibility stay empty until supported by an exact W22 source. Position and a matching label are insufficient grounds to join records.

## Temporary interactive 2D view

Feasible as a visual identification feature. Start with the 63–132 group and offer p. 49 and p. 50 as independent views once reviewed. If WEG authorizes in-app use, pin the approved figure revision, add a responsive hotspot overlay, and mirror every hotspot in a keyboard-operable text list. Selection should synchronize between the image and list, expose the source page and identify the frame group and any kit inset. Use visible focus and contrast in both themes, zoom for dense detail and targets usable at narrow widths. Show an attributed official PDF link and reviewed text navigation when the image cannot be served. Treat image geometry and offsets as illustrative.

Engineering acceptance should check hotspots against the printed leader lines, distinguish drive and non-drive ends and alternate insets, and confirm exact applicability separately. Subsequent 3D acceptance requires an authorized separate-body CAD, an occurrence-to-instance mapping, and successful round-trip selection. An exploded visualization is a reversible display transformation; the original coordinates stay assembled for technical review.

## Module 02 implementation boundary

The catalog snapshot `catalog-summary` holds the exact public product identity and evidence metadata. Its manufacturer revision is unknown. Visual callouts are source-linked concepts without technical part numbers or calibrated region geometry. The four existing pilot models are cataloged under their own families. The controlled drawing, BOM and physical revision are pending. The W22 selection and correspondence check using independently authored 3D parts belongs to Module 04.

## Module 04 exact 3D association

Flyway V4 adds nullable `model_3d.asset_sha256`. Public catalog reads expose it as `assetRevision` in `models-3d` and `geometry-mappings`. Its value identifies the reviewed GLB bytes. Legacy pilot data retains a null hash binding and resolves at model level only.

The browser requires exactly one verified mapping matching the model ID, GLB hash, configuration and revision, assembly revision, geometry key and manifest occurrence ID. It verifies the returned assembly instance and part revision before showing the part, material, region, official claims and evidence. Instances of one part revision keep separate occurrence IDs. Compatibility uses its own configuration and part-revision query and evidence. Missing or ambiguous mappings stay pending. Restricted assets and their private evidence are excluded from public mapping queries.
