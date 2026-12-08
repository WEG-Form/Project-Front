import type { ClaimRow } from './api'

// A difference needs one verified value per column in the same documented scope.
export function documentedDifference(
  columns: readonly (readonly ClaimRow[])[],
) {
  if (columns.length < 2) return false
  const verified = columns.map((claims) =>
    claims.filter(
      (claim) =>
        claim.validationStatus === 'VERIFIED' &&
        (claim.valueNumber != null || claim.valueText != null),
    ),
  )
  if (!verified.every((claims) => claims.length === 1)) return false
  const scope = new Set(
    verified.map(([claim]) =>
      JSON.stringify([claim?.configuration, claim?.revision, claim?.unit]),
    ),
  )
  if (scope.size !== 1) return false
  return (
    new Set(
      verified.map(([claim]) =>
        JSON.stringify([
          claim?.valueNumber,
          claim?.valueText,
          claim?.toleranceMinus,
          claim?.tolerancePlus,
        ]),
      ),
    ).size > 1
  )
}
