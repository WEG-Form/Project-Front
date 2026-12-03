import { createHash } from 'node:crypto'
import type { CadEntry } from '../../src/features/viewer-3d/model'

export const fixtureSourceUrl = 'https://example.test/assembly-fixture'

type Component = CadEntry['components'][number]

function component(
  id: string,
  name: string,
  sourcePath: string,
  groupId: string,
  dimensionsMm: Component['dimensionsMm'],
  position: [number, number, number],
  spread: Component['spread'],
): Component {
  return {
    id,
    instanceId: id,
    groupId,
    name,
    sourcePath,
    dimensionsMm,
    originalTransform: { position, quaternion: [0, 0, 0, 1], scale: [1, 1, 1] },
    spread,
    technical: [],
  }
}

export function fixtureManifest(bytes: Uint8Array): CadEntry {
  const glbSha256 = createHash('sha256').update(bytes).digest('hex')
  return {
    id: 'test-assembly',
    name: 'Assembly fixture',
    family: 'Test',
    mounting: '',
    dimensionsMm: [2900, 1250, 1200],
    triangles: 24,
    bytes: bytes.length,
    glbSha256,
    source: {
      catalogUrl: fixtureSourceUrl,
      downloadUrl: fixtureSourceUrl,
      stepFile: 'fixture.stp',
      stepSha256: createHash('sha256')
        .update('synthetic STEP placeholder')
        .digest('hex'),
      archiveSha256: createHash('sha256')
        .update('synthetic archive placeholder')
        .digest('hex'),
      archiveRetrievedAt: '2026-11-30T12:00:00Z',
      useStatus: 'internal-evaluation',
    },
    conversion: { unit: 'meter', linearDeflectionMm: 0.06, maxScaleErrorMm: 0 },
    engineering: {
      assetRevision: glbSha256,
      assemblyRevision: 'test-assembly-r1',
      coordinateSystem: 'RH_Y_UP',
      scaleToMeters: 1,
      accuracy: 'synthetic',
      validationStatus: 'ILLUSTRATIVE',
      access: 'test-only',
      groups: [{ id: 'test-root', name: 'Test assembly' }],
    },
    canExplode: true,
    components: [
      {
        ...component(
          'test-a',
          'Fixture_A',
          '0',
          'test-root',
          [1600, 1250, 1200],
          [0, 0, 0],
          [0.65, 0, 0],
        ),
        technical: [
          {
            key: 'mounting',
            value: 'Fixture mounting',
            sourceUrl: fixtureSourceUrl,
          },
        ],
      },
      component(
        'test-b',
        'Fixture_B',
        '1',
        'test-root',
        [900, 650, 800],
        [-1.65, 0.05, 0],
        [-0.65, 0, 0],
      ),
    ],
  }
}

export function engineeringFixtureManifest(bytes: Uint8Array): CadEntry {
  const base = fixtureManifest(bytes)
  return {
    ...base,
    id: 'test-engineering',
    name: 'Hierarchical assembly fixture',
    dimensionsMm: [2120, 1250, 1200],
    triangles: 348,
    engineering: {
      assetRevision: base.glbSha256,
      assemblyRevision: 'test-engineering-r1',
      coordinateSystem: 'RH_Y_UP',
      scaleToMeters: 1,
      accuracy: 'synthetic',
      validationStatus: 'ILLUSTRATIVE',
      access: 'test-only',
      groups: [
        { id: 'test-root', name: 'Test assembly' },
        {
          id: 'test-internal',
          parentId: 'test-root',
          name: 'Internal test group',
        },
        {
          id: 'test-fasteners',
          parentId: 'test-root',
          name: 'Repeated fasteners',
        },
      ],
    },
    components: [
      component(
        'test-housing',
        'Test housing',
        '0.0',
        'test-root',
        [1600, 1250, 1200],
        [0, 0, 0],
        [0, 0, 0],
      ),
      component(
        'test-rotor',
        'Test rotor',
        '0.1.0',
        'test-internal',
        [920, 620, 620],
        [0, 0, 0],
        [1.15, 0, 0],
      ),
      component(
        'test-shaft',
        'Test shaft',
        '0.1.1',
        'test-internal',
        [1900, 220, 220],
        [0.25, 0, 0],
        [2.25, 0, 0],
      ),
      component(
        'test-fastener-left',
        'Test fastener left',
        '0.2.0',
        'test-fasteners',
        [180, 180, 180],
        [0, 0.4, -0.46],
        [0.55, 0.45, -0.55],
      ),
      {
        ...component(
          'test-fastener-right',
          'Test fastener right',
          '0.2.1',
          'test-fasteners',
          [216, 180, 180],
          [0, -0.4, 0.46],
          [0.55, -0.45, 0.55],
        ),
        originalTransform: {
          position: [0, -0.4, 0.46],
          quaternion: [Math.sin(Math.PI / 12), 0, 0, Math.cos(Math.PI / 12)],
          scale: [1.2, 1, 1],
        },
      },
    ],
  }
}
