# Deployment

The Compose configuration is the isolated development stack. It publishes web and API ports on loopback, leaves MySQL unbound on the host, and enables local access explicitly. The web and API images run as non-root. Compose uses read-only root filesystems, bounded temporary mounts and drops Linux capabilities for those two services. MySQL initializes through its upstream entrypoint and retains its private volume.

| Environment            | Supported configuration                                                                                                                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Development            | Repository Compose file, local generated credentials, loopback bindings and optional approved CAD mount.                                                                      |
| Testing                | Disposable schemas and containers, test-only synthetic GLB and a test environment without corporate credentials.                                                              |
| Staging and production | Independent approved deployment configuration. Bare frontend image and Spring configuration deny application reads until suitable ingress and identity controls are provided. |

Never reuse the development Compose access configuration for shared ingress. Confirm authorized TLS termination, identity, account roles, private database access, secret management, retention, backups, monitoring and incident ownership. No remote rollout or automated production deployment is defined in the repository. [Internal readiness](../deployment/INTERNAL_READINESS.md)

Local runtime Dockerfiles retain upstream image digests and pin the current corrected Alpine package versions. Keep these packages available through an authorized package mirror when defining a controlled build environment. Rebuild and re-scan after version changes. Shared deployment still requires resolution of the MySQL runtime findings and a separate approval. [Release gate](../deployment/INTERNAL_READINESS.md)
