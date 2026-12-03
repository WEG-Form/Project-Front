import { describe, expect, it } from 'vitest'
import { safeSourceUrl } from '../../src/features/discovery/api'

describe('catalog source links', () => {
  it('opens the cited page of an official PDF', () => {
    expect(safeSourceUrl('https://static.weg.net/motor.pdf', 48)).toBe(
      'https://static.weg.net/motor.pdf#page=48',
    )
    expect(safeSourceUrl('https://www.weg.net/catalog/12218852', 48)).toBe(
      'https://www.weg.net/catalog/12218852',
    )
  })

  it('rejects untrusted URI forms and URLs with embedded credentials', () => {
    for (const url of [
      'javascript:alert(1)',
      'data:text/html,example',
      '/api/v1/admin/characteristics',
      'http://127.0.0.1:18080',
      'https://user:password@example.com',
    ]) {
      expect(safeSourceUrl(url)).toBeUndefined()
    }
  })
})
