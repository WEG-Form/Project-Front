import type { CadEntry, CadEngineering } from './model'

const maximumComponents = 2_048
export const maximumGlbBytes = 32 * 1024 * 1024
export const maximumAccessorElements = 5_000_000
export const maximumTriangles = 2_000_000
const sha256 = /^[a-f0-9]{64}$/
const identifier = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/

function requireValue(condition: unknown, field: string): asserts condition {
  if (!condition) throw new Error(`Invalid CAD manifest: ${field}`)
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function boundedText(value: unknown, empty = false): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 256 &&
    (empty || Boolean(value.trim())) &&
    Array.from(value).every((character) => {
      const code = character.charCodeAt(0)
      return code >= 32 && code !== 127
    })
  )
}

function matches(value: unknown, pattern: RegExp): value is string {
  return typeof value === 'string' && pattern.test(value)
}

function numberIn(value: unknown, min: number, max: number): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  )
}

function tuple(
  value: unknown,
  length: number,
  min: number,
  max: number,
): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === length &&
    value.every((item: unknown) => numberIn(item, min, max))
  )
}

function dimensions(value: unknown) {
  return tuple(value, 3, 0, 1_000_000) && value.some((item) => item > 0)
}

function httpsUrl(value: unknown) {
  if (typeof value !== 'string' || value.length > 2048) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}

function validateEngineering(value: unknown, hash: string) {
  requireValue(record(value), 'engineering metadata')
  requireValue(
    value.assetRevision === hash && matches(value.assemblyRevision, identifier),
    'engineering revision',
  )
  requireValue(
    value.coordinateSystem === 'RH_Y_UP' && value.scaleToMeters === 1,
    'coordinate system and units',
  )
  const { accuracy, validationStatus, access, configuration, groups } = value
  requireValue(
    (accuracy === 'synthetic' &&
      validationStatus === 'ILLUSTRATIVE' &&
      access === 'test-only' &&
      configuration === undefined) ||
      (accuracy === 'engineering-reviewed' &&
        validationStatus === 'VERIFIED' &&
        ['local-evaluation', 'restricted'].includes(String(access)) &&
        configuration !== undefined) ||
      (accuracy === 'external-reference' &&
        validationStatus === 'PENDING_REVIEW' &&
        ['local-evaluation', 'restricted'].includes(String(access))),
    'engineering access and validation',
  )
  if (configuration !== undefined) {
    requireValue(
      record(configuration) &&
        matches(configuration.code, identifier) &&
        matches(configuration.revision, identifier),
      'configuration revision',
    )
  }
  const parents = new Map<string, string | undefined>()
  if (groups !== undefined) {
    requireValue(
      Array.isArray(groups) && groups.length <= maximumComponents,
      'assembly groups',
    )
    for (const group of groups) {
      requireValue(
        record(group) &&
          matches(group.id, identifier) &&
          boundedText(group.name) &&
          (group.parentId === undefined || matches(group.parentId, identifier)),
        'assembly group',
      )
      requireValue(!parents.has(group.id), 'duplicate assembly group')
      parents.set(group.id, group.parentId)
    }
    for (const [id, parentId] of parents) {
      const visited = new Set([id])
      let parent = parentId
      while (parent !== undefined) {
        requireValue(
          parents.has(parent) && !visited.has(parent),
          'assembly group hierarchy',
        )
        visited.add(parent)
        parent = parents.get(parent)
      }
    }
  }
  return parents
}

function validateTransform(value: unknown) {
  requireValue(
    record(value) &&
      tuple(value.position, 3, -1000, 1000) &&
      tuple(value.quaternion, 4, -1, 1) &&
      Math.abs(Math.hypot(...value.quaternion) - 1) < 1e-4 &&
      tuple(value.scale, 3, -1000, 1000) &&
      value.scale.every((item) => item !== 0),
    'original transform',
  )
}

export function validateCadEntry(value: unknown): CadEntry {
  requireValue(
    record(value) &&
      matches(value.id, identifier) &&
      boundedText(value.name) &&
      boundedText(value.family) &&
      boundedText(value.mounting, true),
    'model identity',
  )
  requireValue(matches(value.glbSha256, sha256), 'GLB revision hash')
  requireValue(
    dimensions(value.dimensionsMm) &&
      numberIn(value.bytes, 20, maximumGlbBytes) &&
      Number.isSafeInteger(value.bytes) &&
      numberIn(value.triangles, 1, maximumTriangles) &&
      Number.isSafeInteger(value.triangles),
    'size and geometry',
  )
  const { source, conversion, engineering, components } = value
  requireValue(
    record(source) &&
      httpsUrl(source.catalogUrl) &&
      httpsUrl(source.downloadUrl) &&
      matches(source.stepFile, /^[\w.-]{1,200}\.st(?:e)?p$/i) &&
      matches(source.stepSha256, sha256) &&
      matches(source.archiveSha256, sha256) &&
      typeof source.archiveRetrievedAt === 'string' &&
      /^\d{4}-\d{2}-\d{2}(?:T[\d:.+-]+Z?)?$/.test(source.archiveRetrievedAt) &&
      Number.isFinite(Date.parse(source.archiveRetrievedAt)) &&
      source.useStatus === 'internal-evaluation',
    'STEP provenance',
  )
  requireValue(
    record(conversion) &&
      conversion.unit === 'meter' &&
      numberIn(conversion.linearDeflectionMm, Number.EPSILON, 1000) &&
      numberIn(conversion.maxScaleErrorMm, 0, conversion.linearDeflectionMm),
    'conversion and units',
  )
  const groups =
    engineering === undefined
      ? new Map()
      : validateEngineering(engineering, value.glbSha256)
  const metadata = engineering as CadEngineering | undefined
  const mappedAssembly =
    metadata?.accuracy === 'synthetic' ||
    metadata?.accuracy === 'engineering-reviewed'
  requireValue(
    Array.isArray(components) &&
      components.length > 0 &&
      components.length <= maximumComponents &&
      typeof value.canExplode === 'boolean',
    'components',
  )
  const identifiers = new Set<string>()
  const paths = new Set<string>()
  const instances = new Set<string>()
  let hasSpread = false
  for (const component of components) {
    requireValue(
      record(component) &&
        matches(component.id, identifier) &&
        boundedText(component.name) &&
        typeof component.sourcePath === 'string' &&
        component.sourcePath.length <= 256 &&
        /^(?:\d+(?:\.\d+)*)?$/.test(component.sourcePath) &&
        dimensions(component.dimensionsMm) &&
        tuple(component.spread, 3, -1000, 1000),
      'component',
    )
    requireValue(
      !identifiers.has(component.id) && !paths.has(component.sourcePath),
      'duplicate component or source path',
    )
    identifiers.add(component.id)
    paths.add(component.sourcePath)
    if (component.groupId !== undefined)
      requireValue(groups.has(component.groupId), 'component group')
    if (component.instanceId !== undefined || mappedAssembly) {
      requireValue(
        matches(component.instanceId, identifier) &&
          !instances.has(component.instanceId),
        'assembly instance',
      )
      instances.add(component.instanceId)
    }
    if (component.originalTransform !== undefined || mappedAssembly)
      validateTransform(component.originalTransform)
    hasSpread ||= component.spread.some((offset) => offset !== 0)
    requireValue(
      Array.isArray(component.technical) && component.technical.length <= 64,
      'technical facts',
    )
    const keys = new Set<string>()
    for (const fact of component.technical) {
      requireValue(
        record(fact) &&
          matches(fact.key, identifier) &&
          !keys.has(fact.key) &&
          boundedText(fact.value) &&
          httpsUrl(fact.sourceUrl),
        'technical fact',
      )
      keys.add(fact.key)
    }
  }
  requireValue(
    !value.canExplode || (components.length > 1 && hasSpread),
    'authored exploded view',
  )
  return value as CadEntry
}

export function parseCadIndex(value: unknown): {
  version: 1
  models: CadEntry[]
} {
  requireValue(
    record(value) &&
      value.version === 1 &&
      Array.isArray(value.models) &&
      value.models.length <= maximumComponents,
    'catalog index',
  )
  const models = value.models.map(validateCadEntry)
  requireValue(
    new Set(models.map(({ id }) => id)).size === models.length,
    'duplicate model ID',
  )
  return { version: 1, models }
}
