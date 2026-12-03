# System architecture

The MVP is a modular monolith with a separate static frontend bundle. Browser navigation and manually selected GLB files work independently of the API. The official CAD library uses authenticated same-origin requests through Nginx. A separate offline conversion process maps public source files to the private mounted library. Module 02 adds the wider domain APIs and services.

```mermaid
flowchart LR
    browser["Browser"] -->|Loopback HTTP| web["Nginx and React UI"]
    browser -->|Explicit file selection| asset["Authorized GLB on user device"]
    browser -->|External links| weg["Official WEG sources"]
    web -->|Authenticated CAD proxy| api
    api -->|Read only| catalog["Protected CAD index and GLB files"]
    caller["Local health check"] -->|Loopback HTTP| api["Spring Boot and Security"]
    api -->|JDBC and Flyway| mysql["MySQL 8.4"]
```

Within the backend, controllers will delegate to application services and exchange DTOs. Services enforce domain policy, repositories own persistence, and security authorizes requests before business execution. Keep domain modules in the same process and schema.
