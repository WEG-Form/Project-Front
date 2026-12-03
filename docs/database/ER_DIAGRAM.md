# Engineering entity relationship diagram

The diagram shows implemented catalog relationships. `technical_claim` chooses exactly one of its three subject relationships.

```mermaid
erDiagram
    PRODUCT_CATEGORY ||--o{ PRODUCT_FAMILY : classifies
    PRODUCT_FAMILY ||--o{ PRODUCT_MODEL : groups
    PRODUCT_FAMILY ||--o{ FRAME_GROUP : defines
    PRODUCT_MODEL ||--o{ CONFIGURATION : offers
    FRAME_GROUP o|--o{ CONFIGURATION : categorizes
    CONFIGURATION ||--o{ CONFIGURATION_REVISION : versions
    COMPONENT_CATEGORY ||--o{ COMPONENT : classifies
    PRODUCT_FAMILY o|--o{ COMPONENT : scopes
    COMPONENT ||--o{ COMPONENT_ALIAS : names
    COMPONENT ||--o{ PART_REVISION : versions
    MATERIAL o|--o{ PART_REVISION : specifies
    CONFIGURATION_REVISION ||--o{ ASSEMBLY : scopes
    ASSEMBLY ||--o{ ASSEMBLY_INSTANCE : contains
    PART_REVISION ||--o{ ASSEMBLY_INSTANCE : instantiates
    ASSEMBLY_REGION o|--o{ ASSEMBLY_INSTANCE : locates
    CONFIGURATION_REVISION ||--o{ COMPATIBILITY : evaluates
    PART_REVISION ||--o{ COMPATIBILITY : concerns
    ATTRIBUTE_DEFINITION ||--o{ ATTRIBUTE_UNIT : permits
    ATTRIBUTE_DEFINITION ||--o{ TECHNICAL_CLAIM : defines
    CONFIGURATION_REVISION o|--o{ TECHNICAL_CLAIM : subject
    COMPONENT o|--o{ TECHNICAL_CLAIM : subject
    PART_REVISION o|--o{ TECHNICAL_CLAIM : subject
    DATA_SOURCE ||--o{ TECHNICAL_DOCUMENT : identifies
    DATA_SOURCE ||--o{ EVIDENCE : originates
    TECHNICAL_DOCUMENT o|--o{ EVIDENCE : locates
    EVIDENCE o|--o{ TECHNICAL_CLAIM : substantiates
    EVIDENCE o|--o{ COMPATIBILITY : substantiates
    EVIDENCE o|--o{ GLOSSARY_TERM : substantiates
    FRAME_GROUP o|--o{ REPRESENTATION_2D : identifies
    CONFIGURATION_REVISION o|--o{ REPRESENTATION_2D : depicts
    REPRESENTATION_2D ||--o{ VISUAL_CALLOUT : labels
    COMPONENT ||--o{ VISUAL_CALLOUT : identifies
    PRODUCT_FAMILY ||--o{ MODEL_3D : classifies
    CONFIGURATION_REVISION o|--o{ MODEL_3D : depicts
    ASSEMBLY_INSTANCE ||--o{ GEOMETRY_MAPPING : resolves
    VISUAL_CALLOUT o|--o{ GEOMETRY_MAPPING : anchors
    MODEL_3D o|--o{ GEOMETRY_MAPPING : locates
```

`validation_state` supplies the shared validation vocabulary. `catalog_audit` records application writes independently of the representation graph. Refer to the [Flyway migrations](../../Project-back/src/main/resources/db/migration) for the full keys and constraints.
