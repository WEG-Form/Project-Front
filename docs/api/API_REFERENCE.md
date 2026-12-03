# API reference

## Foundation and local CAD

| Method and path               | Access   | Response                                                                                   |
| ----------------------------- | -------- | ------------------------------------------------------------------------------------------ |
| `GET /actuator/health`        | Loopback | Aggregate availability. HTTP 200 with `{"status":"UP"}` when healthy                       |
| `GET /api/cad`                | Loopback | Version 1 index with active models, origin, SHA-256, measured bounds and mapped components |
| `GET /api/cad/{id}/model.glb` | Loopback | Converted GLB served with `model/gltf-binary` and `Cache-Control: no-store, private`       |

Compose proxies the CAD endpoints through the same web origin. CAD reads require no credentials in the local stack. An unknown model or missing file yields HTTP 404. The [CAD pipeline](../models/WEG_CAD_INTEGRATION.md) describes preparation and access.

## Engineering catalog v1

The versioned catalog serves metadata and engineering assertions. The foundation CAD endpoints continue to serve the prepared local pilot models. The engineering catalog can describe a product, part or assembly instance with no visual representation. Restricted documents and assets have no download route in this API.

Use `http://127.0.0.1:18080` for the local backend. Successful collection reads return `items`, `page`, `size` and `totalElements`. `page` is zero-based, from 0 to 10000. `size` ranges from 1 to 100 and defaults to 20. `locale` selects `pt-BR` (default) or `en-US`. Lists order by `code` ascending by default and also accept `sort=name` and `direction=asc|desc`. `q` accepts 1–100 characters. `code` performs exact lookup. Repeated parameters and filters unsupported by a resource return HTTP 400. An empty collection or an out-of-range page returns an empty `items` array with pagination metadata.

Each row exposes `code` and `name`. Use the code and relevant scope filters for external lookups. Multiple characteristic claims can share the same code and scope when they represent separate evidence. Dependent fields can be `null` when the source lacks a value.

| Resource under `GET /api/v1/catalog/` | Additional filters                                                                  | Selected response fields                                                                                                                    |
| ------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `product-categories`                  | —                                                                                   | Localized product categories                                                                                                                |
| `families`                            | `category`                                                                          | `category`                                                                                                                                  |
| `products`                            | `family`, `category`                                                                | `family`, `category`                                                                                                                        |
| `configurations`                      | `family`, `product`, `revision`, `status`, `group`                                  | `product`, `family`, `frame`, `mounting`, `frameGroup`, `revision`, `manufacturerRevision`, `validationStatus`                              |
| `components`                          | `family`, `category`, `status`, `region`, `characteristic`                          | `family`, `category`, `kind`, `partNumber`, `validationStatus`, evidence fields                                                             |
| `component-aliases`                   | `component`                                                                         | `component`, `locale`, stored alias as `name`                                                                                               |
| `part-revisions`                      | `component`, `status`                                                               | `component`, `partRevision`, localized verified `material` if public, `validationStatus`, evidence fields                                   |
| `characteristics`                     | `configuration`, `revision`, `component`, `partRevision`, `status`, `kind`, `scope` | `kind`, scope, values, unit, tolerances, `validationStatus`, evidence fields                                                                |
| `regions`                             | —                                                                                   | Assembly locations                                                                                                                          |
| `sources`                             | `status`                                                                            | `documentCode`, `urlDocumentCode`, `revision`, `sourceUrl`, `rightsNote`, `publishedOn`, `consultedOn`, `validationStatus`                  |
| `documents`                           | `family`, `configuration`, `revision`, `status`                                     | `kind`, `source`, `documentCode`, `documentRevision`, `sourceUrl`, `rightsNote`, `consultedOn`, scope and `validationStatus`                |
| `glossary`                            | —                                                                                   | `definition`, `validationStatus`, evidence fields                                                                                           |
| `models-3d`                           | `family`, `configuration`, `revision`, `status`                                     | `family`, `configuration`, `revision`, `format`, `structure`, `accessLevel`, `assetRevision`, `validationStatus`, evidence fields           |
| `frame-groups`                        | `family`                                                                            | `family`, `frameMin`, `frameMax`                                                                                                            |
| `component-categories`                | —                                                                                   | Extensible functional classification                                                                                                        |
| `representations-2d`                  | `group`, `configuration`, `revision`, `status`                                      | `frameGroup`, `configuration`, `revision`, `validationStatus`, evidence fields                                                              |
| `visual-callouts`                     | `group`, `component`, `representation`                                              | `component`, `representation`, `frameGroup`, `sourceLabel`, `validationStatus`, evidence fields from the representation                     |
| `assembly-instances`                  | `configuration`, `revision`, `component`, `region`, `status`                        | `assembly`, `assemblyRevision`, `component`, `partRevision`, `region`, `quantity`, configuration scope, `validationStatus`, evidence fields |
| `geometry-mappings`                   | `configuration`, `revision`, `component`, `status`                                  | `visualCallout`, `representation2d`, `model3d`, `geometryKey`, `assetRevision`, assembly scope, `validationStatus`, evidence fields         |

An HTTP 200 response and an empty result do not establish part fit, absence from a physical motor or applicability across revisions. The W22 frame-group visual index provides family-level concepts. The exact 12218852 assembly and separated geometry remain pending. The current four CAD pilots are separate product families and appear with `LOCAL_EVALUATION` metadata. The models list contains metadata and the foundation CAD routes continue to deliver eligible local models.

Characteristic rows expose flat evidence fields (`source`, `documentCode`, `documentRevision`, `document`, `page`, `locator`, `consultedOn`) along with configuration or component scope. Filter by `kind=DIMENSIONAL` to request dimensions. A row may carry `valueText` or `valueNumber`, the original `unit` and optional tolerances. Pending administrative drafts are withheld from public characteristic reads.

`characteristics?scope=components&status=VERIFIED` limits discovery facets to currently recorded verified component or part-revision characteristics. The `components` filter `characteristic` takes the exact attribute code from one of those records. The `region` filter takes a region code and requires a verified assembly instance with public evidence. Textual visual callouts describe family references and expose no image or geometry. A verified callout verifies the source label, while an assembly association requires separate evidence.

### Search

`GET /api/v1/catalog/search?q=motor%20frame&locale=en-US&type=component` searches product codes, names and component synonyms in Portuguese and English. The result identifies each record as `family`, `product`, `configuration` or `component`. `type` restricts the result to one of those types. The default order ranks exact codes and part numbers first, followed by exact names or synonyms, prefix matches, and broader matches. Broader matches include verified public characteristic names and values, component category names and evidenced assembly regions. Configuration results include the corresponding `product` and `revision`, while component results include `kind` and `partNumber` when known. Explicit `sort=code|name` and `direction=asc|desc` are available.

### Comparison and compatibility

- `GET /api/v1/catalog/comparison?components=w22-housing,w22-rotor` compares two or three distinct catalog component codes. Each item includes its `component` and available `characteristics`. Missing values remain absent and are never interpreted as zero.
- `GET /api/v1/catalog/compatibility?configuration=12218852&revision=catalog-summary&component=w22-housing` evaluates the exact revision. Specify `partRevision` when the physical part revision is known. The response includes `status`, `outcome` and `assertions`. `UNKNOWN` means no applicable confirmed assertion. Conflicting verified outcomes require `PENDING_REVIEW`. `outcome` is only authoritative with `VERIFIED`, and then identifies `COMPATIBLE` or `INCOMPATIBLE`. `catalog-summary` identifies the FORM snapshot. The manufacturer revision is unknown.

### Administrative draft entry

`POST /api/v1/admin/characteristics` accepts one value of the registered attribute's type for an exact configuration revision. `source` must resolve to one technical document for that revision. Supply the source page, a nonblank locator, or both. Use an allowed unit with a numeric value. Numbers support up to 12 integral digits and 8 fractional digits. Dimensions must be positive and may include nonnegative tolerances. The lower tolerance magnitude must be less than the nominal value. The operation records a `PENDING_REVIEW` claim and an audit entry in the same transaction. It returns HTTP 201 with the claim identifier and status.

Use Basic authentication for the local `form-admin` account. The backend enables the account when `FORM_ADMIN_PASSWORD_HASH` contains a BCrypt hash with cost 10–14. Keep credentials outside source control and the local stack on loopback. For the opt-in Postman draft example, use a sensitive local `adminPassword` variable and set `enableDraftWrite=true` only on a disposable database. Shared deployment and the corporate identity provider are pending authorization.

### Errors and validation state

Application validation and lookup failures use `application/problem+json`. Common statuses are 400 for invalid input and 404 for a missing requested identity. The protected write route also reports authentication or authorization failure (401/403) and unsupported content type (415). Callers can use `status`, `title`, `detail` and `instance` when present.

The catalog distinguishes `VERIFIED`, `PENDING_REVIEW`, `UNKNOWN`, `NOT_APPLICABLE`, `ILLUSTRATIVE` and `DEPRECATED`. These states apply to the referenced claim or mapping, within its documented scope. The [data coverage register](../database/DATA_COVERAGE.md) explains evidence and remaining gaps.

See the [OpenAPI document](openapi.yaml), [foundation Postman collection](../../postman/form-foundation.postman_collection.json) and [engineering Postman collection](../../postman/form-engineering.postman_collection.json).

On a running local stack, run `node scripts/engineering-smoke.mjs` for the read-only HTTP checks. Set `FORM_SMOKE_API` to target a different local backend URL. The Postman write example is opt-in and intended for a disposable local database.

## Module 05 publication boundary

The development Compose stack explicitly enables local reads. The unconfigured Spring runtime exposes only aggregate health. Its catalog projections omit pending engineering revisions, components, instances and associations. Pending compatibility assertions are excluded. A conflict between otherwise visible effective assertions still yields a pending outcome with no fit verdict. Source descriptions expressly classified public retain their recorded review status. [Security review](../security/SECURITY_TEST_REPORT.md)
