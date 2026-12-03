# Model mapping

The STEP converter creates a CAD body identifier from each source hierarchy path and stores it in both the GLB node and the local catalog index. The browser checks the GLB hash and body IDs against that index and maps rendered primitives to their registered body. A click selects the body and displays exact source labels and attributed technical facts.

The uploaded GLB path lists meshes by name or ordinal. It does not link them to catalogue technical data. Preserve that distinction when adding explicit component mappings. Four downloaded pilot STEP files have one body each, so selectable subdivisions and exploded layouts are unavailable for those assets.

For W22, treat a source hierarchy path as stable within the pinned asset revision. Associate a 2D callout and a 3D node through a reviewed assembly instance. The [product mapping](../database/PRODUCT_MAPPING.md) specifies evidence requirements and visuals for all three frame groups.
