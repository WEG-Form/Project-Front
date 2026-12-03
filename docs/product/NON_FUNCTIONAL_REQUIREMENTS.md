# Non-functional requirements

- Use WCAG 2.2 AA as a reference. Support keyboard navigation, reduced motion, text alternatives, contrast and readable mobile layouts.
- Target LCP ≤ 2.5 s, CLS ≤ 0.1 and INP ≤ 200 ms under a documented workload. Target Lighthouse Performance above 90 on conventional pages. Measure 3D loading, traffic and runtime separately.
- Bind local development services to loopback, deny access by default and authorize operations server-side. Target the applicable OWASP ASVS 5.0 Level 2 requirements before internal delivery.
- Use versioned migrations, pinned dependencies, reproducible local setup, provenance records and documented backup and recovery.
