import { expect, test } from 'vitest'
import { documentedDifference } from '../../src/features/discovery/comparison'
import type { ClaimRow } from '../../src/features/discovery/api'

const claim = (overrides: Partial<ClaimRow> = {}): ClaimRow => ({
  recordId: 1,
  code: 'test-only-value',
  name: 'Test value',
  kind: 'TECHNICAL',
  configuration: null,
  revision: null,
  component: 'test-only',
  partRevision: null,
  valueNumber: 10,
  valueText: null,
  unit: 'mm',
  toleranceMinus: null,
  tolerancePlus: null,
  validationStatus: 'VERIFIED',
  ...overrides,
})

test('compares verified values and tolerances in the same documentary scope', () => {
  expect(documentedDifference([[claim()], [claim({ valueNumber: 12 })]])).toBe(
    true,
  )
  expect(
    documentedDifference([[claim()], [claim({ tolerancePlus: 0.1 })]]),
  ).toBe(true)
  expect(documentedDifference([[claim({ valueNumber: 0 })], [claim()]])).toBe(
    true,
  )
  expect(documentedDifference([[claim()], [claim()]])).toBe(false)
})

test('keeps missing, pending, ambiguous and differently scoped values uncomparable', () => {
  for (const values of [
    [],
    [claim({ validationStatus: 'PENDING_REVIEW' })],
    [claim(), claim({ recordId: 2 })],
    [claim({ configuration: 'other-configuration' })],
    [claim({ revision: 'other-revision' })],
    [claim({ unit: 'inch' })],
  ]) {
    expect(documentedDifference([[claim()], values])).toBe(false)
  }
})
