import { readFileSync } from 'node:fs'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, test, vi } from 'vitest'
import { PreferencesProvider } from '../../src/app/PreferencesProvider'
import {
  resolveVerifiedMapping,
  ViewerCatalogPanel,
} from '../../src/features/viewer-3d/ViewerCatalogPanel'
import type { CadEntry } from '../../src/features/viewer-3d/model'
import { engineeringFixtureManifest } from '../fixtures/assembly'

function mappingFixture() {
  const synthetic = engineeringFixtureManifest(
    readFileSync('tests/fixtures/engineering-assembly.glb'),
  )
  const first = synthetic.components[0]
  if (!first) throw new Error('Expected a fixture occurrence')
  const component = { ...first, instanceId: 'occurrence-a' }
  const verified: CadEntry = {
    ...synthetic,
    engineering: {
      assetRevision: synthetic.glbSha256,
      assemblyRevision: 'test-assembly-rev',
      coordinateSystem: 'RH_Y_UP',
      scaleToMeters: 1,
      accuracy: 'engineering-reviewed',
      validationStatus: 'VERIFIED',
      access: 'local-evaluation',
      configuration: { code: 'test-config', revision: 'test-config-rev' },
    },
  }
  const row = {
    code: component.instanceId,
    recordId: 1,
    name: 'Test occurrence',
    model3d: verified.id,
    geometryKey: component.id,
    assetRevision: verified.glbSha256,
    configuration: 'test-config',
    revision: 'test-config-rev',
    assemblyRevision: 'test-assembly-rev',
    validationStatus: 'VERIFIED' as const,
  }
  return { synthetic, verified, component, row }
}

afterEach(() => vi.unstubAllGlobals())

test('binds a catalog mapping to an exact asset, assembly, configuration and occurrence', () => {
  const { synthetic, verified, component, row } = mappingFixture()
  expect(resolveVerifiedMapping(verified, component, [row])).toEqual(row)
  expect(resolveVerifiedMapping(synthetic, component, [row])).toBeUndefined()
  expect(
    resolveVerifiedMapping(verified, component, [row, row]),
  ).toBeUndefined()
  for (const drift of [
    { code: 'occurrence-b' },
    { geometryKey: 'different-node' },
    { model3d: 'different-model' },
    { assetRevision: 'b'.repeat(64) },
    { configuration: 'different-config' },
    { revision: 'different-configuration-revision' },
    { assemblyRevision: 'different-assembly-revision' },
  ])
    expect(
      resolveVerifiedMapping(verified, component, [{ ...row, ...drift }]),
    ).toBeUndefined()
  expect(
    resolveVerifiedMapping(verified, component, [
      { ...row, validationStatus: 'ILLUSTRATIVE' },
    ]),
  ).toBeUndefined()
})

test('loads verified instance, part claims and independent compatibility by their API scopes', async () => {
  const { verified, component, row } = mappingFixture()
  const results = {
    'models-3d': {
      ...row,
      code: verified.id,
      family: 'test-family',
      structure: 'ASSEMBLY',
    },
    'geometry-mappings': {
      ...row,
      assembly: 'test-assembly',
      component: 'test-part',
    },
    'assembly-instances': {
      ...row,
      assembly: 'test-assembly',
      component: 'test-part',
      partRevision: 'test-part-rev',
    },
    components: {
      ...row,
      code: 'test-part',
      name: 'Test part',
      kind: 'PART',
      partNumber: 'TEST-PN',
    },
    'part-revisions': {
      ...row,
      code: 'test-part-rev',
      partRevision: 'test-part-rev',
      component: 'test-part',
      material: 'Test material',
    },
    configurations: {
      ...row,
      code: row.configuration,
      product: 'test-product',
    },
    characteristics: {
      ...row,
      code: 'test-dimension',
      name: 'Test dimension',
      configuration: null,
      revision: null,
      component: 'test-part',
      partRevision: 'test-part-rev',
      kind: 'DIMENSIONAL',
      valueNumber: 12,
      unit: 'mm',
    },
  }
  const fetchCatalog = vi.fn(async (url: string) => {
    const resource = url.split('?')[0]?.split('/').at(-1)
    const params = new URL(url, 'https://example.test').searchParams
    if (resource === 'compatibility') {
      expect(Object.fromEntries(params)).toEqual({
        component: 'test-part',
        configuration: row.configuration,
        partRevision: 'test-part-rev',
        revision: row.revision,
      })
      return Response.json({
        status: 'VERIFIED',
        outcome: 'INCOMPATIBLE',
        assertions: [],
      })
    }
    if (resource === 'characteristics') {
      expect(params.get('configuration')).toBeNull()
      expect(params.get('partRevision')).toBe('test-part-rev')
    }
    const item = results[resource as keyof typeof results]
    return Response.json({
      items: item ? [item] : [],
      totalElements: item ? 1 : 0,
      page: 0,
      size: 20,
    })
  })
  vi.stubGlobal('fetch', fetchCatalog)
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  window.localStorage.setItem('form.locale', 'en-US')
  render(
    <MemoryRouter>
      <PreferencesProvider>
        <ViewerCatalogPanel cad={verified} component={component} />
      </PreferencesProvider>
    </MemoryRouter>,
  )
  expect(
    await screen.findByRole('heading', {
      name: 'Verified engineering mapping',
    }),
  ).toBeVisible()
  expect(screen.getByText('Test material')).toBeVisible()
  expect(await screen.findByText('Test dimension')).toBeVisible()
  expect(await screen.findByText('Incompatible')).toBeVisible()
})
