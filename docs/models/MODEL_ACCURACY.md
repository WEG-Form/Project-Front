# Model accuracy

The STEP-derived files preserve the source assembly, positions and dimensions in metres. Curved CAD surfaces are tessellated to 0.06 mm linear deflection. Independently import the STEP in millimetres and compare its extents to those of the GLB. The [CAD integration report](WEG_CAD_INTEGRATION.md) records measurements and the differences observed for the four pilot models.

The viewer uses a presentation transform and exposes labeled CAD bounds. Its exploded mode moves only the displayed CAD parts and restores the assembled transforms. W22 product code 12218852 remains a separate public reference without matching 3D geometry in this catalog. The family diagram remains a reference for its documented family.

The 2026-12-03 audit measured a maximum vertex-normal length error of approximately 4.95 × 10⁻⁸. In OD5 B14 FT65 and ODG5 FB30, respectively 28 and 56 triangles had a negative dot product between their geometric winding and their mean stored normal, and 8 and 16 more had cross-product magnitudes below 10⁻¹² m². Both counts were zero in OD5 B3 and EP02 KK B3. The existing tessellation and geometry hashes were retained. Surface microrelief perturbs shading normals per fragment while retaining the authored vertex positions and normals.

The finish changes appearance only. Selection still resolves to the one authored assembly body in each file. Fasteners, plates, engraving and internal detail absent from the source require an authorized higher-detail asset, verified against the exact configuration. Engineering sign-off remains required for paint, materials, part identification and industrial use. [Source structure and finish references](WEG_CAD_INTEGRATION.md#industrial-display-finish)
