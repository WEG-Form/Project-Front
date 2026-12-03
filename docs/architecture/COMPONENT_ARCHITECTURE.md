# Component architecture

`App` owns routing, shared navigation and focus on route changes. `ProductReference` presents the documented W22 code and sources. `PreferencesProvider` exposes locale and theme. `MotorViewer` manages local file selection and errors. The lazy model loader validates GLB data and builds a mesh index. `MotorScene` handles rendering, camera gestures and selection feedback. The mesh list is accessible outside the WebGL canvas.

`SecurityConfiguration` owns HTTP authorization. Flyway owns schema changes. Domain modules introduced later use packages organized by capability. Keep user and reviewer identifiers separate from public catalog DTOs.

## Interactive viewer

`CadLibrary` requests the index and only the selected model, with length limits, same-origin requests, timeouts and cancellation. `manifest` and `glbValidation` check asset metadata and binary structure before `localModel` indexes occurrences and derives capabilities. `MotorViewer` tracks user selection and view settings. `MotorScene` renders on demand, with bounded pixel ratio and cleanup of geometry, materials and the environment map. `ViewerCamera` handles presets and isolation return. `ViewerCatalogPanel` resolves engineering associations over the versioned API independently of rendering. The text tree, catalog and references remain available through the relevant fallback.
