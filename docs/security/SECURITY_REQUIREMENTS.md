# Security requirements

Target applicable [OWASP ASVS](https://asvs.owasp.org/) 5.0 Level 2 and use the [OWASP API Security Top 10](https://owasp.org/API-Security/) in design review. For shared environments require authorized identity, TLS, least-privilege database credentials, server-side role and object access, CSRF protection for session requests and restrictive CORS.

Validate parameters and DTOs, query with parameters, deny default access, bound input and uploads, and restrict external fetches and storage paths. Record administrative operations without secrets. Apply dependency and image scanning and review findings before internal release.
