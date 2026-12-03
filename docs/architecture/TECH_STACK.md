# Technology stack

| Layer        | Module 01                                                                                         | Later adoption                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| UI           | React, strict TypeScript, Vite, Tailwind CSS, React Router and Lucide                             | TanStack Query for server state, React Hook Form and Zod for validated forms, Motion for coordinated UI transitions |
| 3D           | Three.js and GLTFLoader, React Three Fiber, Drei and a reproducible test fixture                  | Authorized manufacturer CAD conversion, reviewed mesh mapping and compression where measured                        |
| API          | Java 21, Spring Boot 4.2, Web MVC, Security, Actuator, JPA, Hibernate, Flyway and Bean Validation | OpenAPI integration and business DTOs in Module 02                                                                  |
| Database     | MySQL 8.4, utf8mb4 and versioned SQL                                                              | Indexed catalog, assemblies and verification                                                                        |
| Verification | JUnit, Spring MVC test, Vitest, Testing Library, Playwright, axe and Compose                      | Testcontainers and expanded security and accessibility coverage as workflows land                                   |

Exact npm versions are locked in `Project-Front/package-lock.json`. Maven resolution follows the Spring Boot parent BOM. See the Dockerfiles and Compose for image references.

Implementation follows the upstream documentation for [Vite](https://vite.dev/config/server-options), [Tailwind](https://tailwindcss.com/docs/installation/using-vite), [React Three Fiber](https://r3f.docs.pmnd.rs/api/events), [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html), [Spring Boot 4.2](https://docs.spring.io/spring-boot/system-requirements.html), and [Docker Compose](https://docs.docker.com/compose/how-tos/startup-order/).
