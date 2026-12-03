# User flows

```mermaid
flowchart LR
    overview["Overview and pilot CAD"] --> search["Global search"]
    overview --> catalog["Product catalog"]
    catalog --> motor["Exact product configuration"]
    search --> motor
    search --> part["Part details"]
    motor -->|Verified occurrences, when available| part
    motor --> references["Frame group and family references"]
    references --> part
    parts["Parts explorer"] --> part
    parts --> guide["Guided identification"]
    guide --> candidates["Candidates and criteria"]
    candidates --> part
    part --> compare["Compare two or three records"]
    part --> sources["Official source and validation state"]
    compare --> sources
```

Search can lead directly to configuration or part details. Guided identification uses functional classification and confirmed regions when available. Each step accepts an unknown answer. The candidates explain the selected criteria and link to their evidence. Comparison groups equivalent attributes by code and unit. Compatibility requires an exact configuration and part revision.

The Overview still opens the four pilot CAD models. The 3D Explorer supports local GLB and its mesh-list fallback. The W22 reference pages link to official PDFs and list the sourced textual callouts. Individually selecting validated W22 components in 3D requires the authorized separated CAD in Module 04.
