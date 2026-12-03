# Engineering data validation

| State            | Meaning                                                                                                                        |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `VERIFIED`       | Evidence supports the claim for its stated subject and scope. Configuration seed validation covers the public catalog summary. |
| `PENDING_REVIEW` | Needs review or contains conflicting verified outcomes. Administrator drafts are withheld from the public characteristics API. |
| `UNKNOWN`        | Supporting information is unavailable. An empty matching set cannot grant compatibility.                                       |
| `NOT_APPLICABLE` | Explicitly inapplicable under the stated configuration. The claim carries no value.                                            |
| `ILLUSTRATIVE`   | Visual or example reference with no measurement and fit authority.                                                             |
| `DEPRECATED`     | Historical or superseded record. A deprecated compatibility assertion cannot decide the current outcome.                       |

A published factual claim needs evidence and the exact subject. Preserve origins, published revisions and local revision identifiers separately. Store conflicting source statements independently. The official W22 catalog URL code 50025536 and printed code 50023622 are stored separately.

The database enforces foreign keys, status references, scope checks, one subject per claim, evidence for verified claims and compatibility, numeric units and no values for unknown/inapplicable claims. The draft write additionally validates the attribute type, document applicability, decimal precision, positive dimensions and tolerance range. Use original units and retain qualifiers. The API does not perform implicit unit conversion.

A generic label, option or frame-group callout supports discovery. A manufacturer part number, installed quantity, material, exact outline or fit claim requires evidence at the appropriate revision. Selection of individually authored W22 parts in real CAD and validation of the 2D-to-3D correspondence remain Module 04 dependencies.
