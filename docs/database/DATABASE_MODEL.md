# Engineering database model

Flyway V1 introduced data sources. V2 adds the engineering catalog and V3 loads the reviewed WEG starting data. The application keeps the existing Spring modular monolith and MySQL. Spring Data JPA persists the configuration claim, evidence and audit rows in one transaction. The read repository uses JPA projections with bound query values and explicit API fields. See [the relationship diagram](ER_DIAGRAM.md) and [dictionary](DATA_DICTIONARY.md).

## Catalog boundaries

- Category → family → product model → configuration → configuration revision. A frame group classifies a configuration for visual reference. A local source snapshot can have a null manufacturer revision.
- A component can be a family **concept** or an individually identified **part**. Only a part can have a physical revision. An assembly is tied to a configuration revision and its instances identify physical part revisions in particular positions. Registration of any of these records is independent of visual assets.
- A technical claim has exactly one target (configuration revision, component concept or part revision), an attribute definition, a scalar or explicit absence, and optional evidence. Definitions distinguish technical and dimensional attributes and constrain allowed numeric units. Keep separate evidence for conflicts.
- Compatibility connects exact configuration and part revisions using its own outcome, validation and evidence. The catalog begins with no exact W22 compatibility assertions. The API can return an unknown outcome, a verified outcome, or pending review when verified evidence conflicts.
- Source access level applies to documents and their derived API evidence. A document has optional family or exact revision applicability. Evidence pins the document/source, page, locator and consultation date.
- A visual callout is scoped to a 2D representation and can reference a concept without a physical mapping. A geometry mapping connects an instance to an optional callout and/or a model and geometry key. Asset access and engineering validation are separate.

## Initial data

V3 records the W22 12218852 public summary, three frame groups, sourced concept names, bilingual aliases, visual references, callouts and glossary terms. The four Drive Solutions models enter as local-evaluation metadata in their own families. Model bytes still use the original read-only CAD library. The seed has no actual W22 part revisions, issued assembly, exact dimensions, geometry mappings or replacement compatibility. See the [official source register](DATA_SOURCES.md).

## Operations

Flyway is the authority for schema and seed changes. The optional local administrator may create a configuration claim draft against an already registered exact document. The transaction adds evidence and an audit record. Drafts stay out of public reads. Publication and review tooling remain separate work.
