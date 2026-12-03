# Access control matrix

| Operation                                                                                | Local anonymous client  | Configured catalog administrator        |
| ---------------------------------------------------------------------------------------- | ----------------------- | --------------------------------------- |
| Read health and existing local pilot CAD files                                           | Allowed                 | Allowed                                 |
| Read versioned catalog and public-source references                                      | Allowed                 | Allowed                                 |
| Read restricted source/document metadata or serve restricted files                       | Denied                  | Denied                                  |
| Submit a configuration characteristic draft                                              | Requires authentication | Allowed with `CATALOG_ADMIN`; JSON only |
| Read administrative drafts, publish claims, edit roles or delete records through the API | Denied                  | Denied                                  |

Compose binds the service ports to loopback. Public catalog refers to the local API audience. It includes the four local-evaluation model metadata records, with no additional asset download endpoint. The existing pilot continues to serve its four installed assets locally.

Basic authentication is scoped to administration, stateless and disabled as an account until a local BCrypt hash is configured. The backend validates authorization, routes and content type. CORS is not enabled for the write. Each accepted draft creates its evidence and audit event in the same transaction. Corporate identity, TLS, asset authorization and any shared deployment are separate pending decisions.
