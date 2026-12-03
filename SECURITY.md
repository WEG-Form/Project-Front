# Security

Report suspected vulnerabilities privately to the repository owner. Include the affected version, observable impact and reproduction context with sensitive values removed. Obtain authorization before testing shared environments.

The evaluation stack is for local development with public reference data and user-selected GLB files. Keep the HTTP endpoints on loopback, exclude environment files and logs from Git and reserve restricted files for a future approved storage path. See the [threat model](docs/security/THREAT_MODEL.md) and [security test report](docs/security/SECURITY_TEST_REPORT.md).

## Access boundaries

The development Compose stack opts into local access and binds ingress to loopback. Standalone images start closed. Shared deployment requires approved identity, TLS and a new access decision. Review the high/critical image findings before candidate circulation. [Internal readiness](docs/deployment/INTERNAL_READINESS.md)
