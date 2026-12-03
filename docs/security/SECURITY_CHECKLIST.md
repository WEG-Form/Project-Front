# Security checklist

- Confirm web and API host bindings are loopback and MySQL has no host port mapping.
- Verify only aggregate health is readable. Check deny-by-default, no session cookie and response security headers.
- Verify Git excludes local environment files, logs and build outputs. Audit the dependency lockfile before release.
- For shared environments, verify real identity and authorization, secret storage, TLS, rate limits, audit events, image findings and any external data rights before deployment.
