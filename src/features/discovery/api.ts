import {
  useEffect,
  useEffectEvent,
  useState,
  useSyncExternalStore,
} from 'react'
import { usePreferences } from '../../app/PreferencesProvider'
import {
  catalogAuthorization,
  hostedCatalog,
  staticViewer,
  subscribeCatalogSession,
} from './catalogSession'

export type ValidationStatus =
  | 'VERIFIED'
  | 'PENDING_REVIEW'
  | 'UNKNOWN'
  | 'NOT_APPLICABLE'
  | 'ILLUSTRATIVE'
  | 'DEPRECATED'

export type CatalogRow = {
  recordId: number
  code: string
  name: string
}

export type EvidenceRow = {
  source?: string | null
  document?: string | null
  documentCode?: string | null
  documentRevision?: string | null
  sourceUrl?: string | null
  rightsNote?: string | null
  page?: number | null
  locator?: string | null
  consultedOn?: string | null
  validationStatus?: ValidationStatus | null
}

export type SourceRow = CatalogRow &
  EvidenceRow & {
    revision: string | null
    urlDocumentCode: string | null
    publishedOn: string | null
  }

export type ClaimRow = CatalogRow &
  EvidenceRow & {
    kind: 'TECHNICAL' | 'DIMENSIONAL'
    configuration: string | null
    revision: string | null
    component: string | null
    partRevision: string | null
    valueText: string | null
    valueNumber: number | null
    unit: string | null
    toleranceMinus: number | null
    tolerancePlus: number | null
  }

export type ComponentRow = CatalogRow &
  EvidenceRow & {
    family: string | null
    category: string
    kind: 'CONCEPT' | 'PART'
    partNumber: string | null
  }

type Configuration = CatalogRow &
  EvidenceRow & {
    product: string
    family: string
    manufacturerRevision: string | null
    frame: string | null
    frameGroup: string | null
    mounting: string | null
    revision: string
  }

type Instance = CatalogRow &
  EvidenceRow & {
    configuration: string
    revision: string
    assembly: string
    assemblyRevision: string
    component: string
    partRevision: string
    region: string | null
    quantity: number | null
  }

type Visual = CatalogRow &
  EvidenceRow & {
    frameGroup: string | null
    configuration: string | null
    revision: string | null
  }

export type SearchRow = CatalogRow & {
  type: 'family' | 'product' | 'configuration' | 'component'
  relevance: number
  kind?: ComponentRow['kind'] | null
  partNumber?: string | null
  product?: string | null
  revision?: string | null
}

export type ComparisonResult = {
  items: { component: ComponentRow; characteristics: ClaimRow[] }[]
}

export type CompatibilityResult = {
  status: ValidationStatus
  outcome: 'COMPATIBLE' | 'INCOMPATIBLE' | null
  assertions: (EvidenceRow & { outcome: string | null; recordId: number })[]
}

type Resources = {
  'product-categories': CatalogRow
  families: CatalogRow & { category: string }
  products: CatalogRow & { family: string; category: string }
  configurations: Configuration
  components: ComponentRow
  characteristics: ClaimRow
  regions: CatalogRow
  sources: SourceRow
  glossary: CatalogRow & EvidenceRow & { definition: string }
  documents: CatalogRow &
    EvidenceRow & {
      family: string | null
      configuration: string | null
      revision: string | null
      kind: string
    }
  'frame-groups': CatalogRow & {
    family: string
    frameMin: number
    frameMax: number
  }
  'component-categories': CatalogRow
  'models-3d': CatalogRow &
    EvidenceRow & {
      family: string
      configuration: string | null
      revision: string | null
      structure: string
      format: string
      accessLevel: string
      assetRevision: string | null
    }
  'representations-2d': Visual
  'assembly-instances': Instance
  'geometry-mappings': Omit<Instance, 'quantity' | 'partRevision'> & {
    visualCallout: string | null
    model3d: string | null
    geometryKey: string | null
    assetRevision: string | null
  }
  'component-aliases': CatalogRow & { component: string; locale: string }
  'visual-callouts': CatalogRow &
    EvidenceRow & {
      component: string
      representation: string
      frameGroup: string | null
      sourceLabel: string
    }
  'part-revisions': CatalogRow &
    EvidenceRow & {
      component: string
      partRevision: string
      material: string | null
    }
  search: SearchRow
}

export type CatalogParams = Record<string, string | number | undefined>
export type Page<T extends CatalogRow> = {
  items: T[]
  page: number
  size: number
  totalElements: number
}

export type CatalogQuery<T> = {
  data?: T
  loading: boolean
  error: boolean
  retry: () => void
}

function queryString(params: CatalogParams) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  search.sort()
  return search.toString()
}

async function fetchCatalog(
  path: string,
  signal: AbortSignal,
  authorization = catalogAuthorization(),
): Promise<unknown> {
  const headers = new Headers({ Accept: 'application/json' })
  if (authorization) headers.set('Authorization', authorization)
  const response = await fetch('/api/v1/catalog/' + path, {
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    headers,
    signal: AbortSignal.any([
      signal,
      AbortSignal.timeout(hostedCatalog ? 90000 : 15000),
    ]),
  })
  if (response.status === 401) throw new CatalogAccessDenied()
  if (!response.ok) throw new Error('Unable to read catalog')
  return response.json()
}

export class CatalogAccessDenied extends Error {}

export async function verifyCatalogAccess(
  authorization: string,
  signal: AbortSignal,
) {
  const value = await fetchCatalog('components?size=1', signal, authorization)
  if (!pageResponse(value)) throw new Error('Invalid catalog response')
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function catalogRow(value: unknown): value is CatalogRow {
  return (
    record(value) &&
    typeof value.name === 'string' &&
    typeof value.code === 'string' &&
    Number.isSafeInteger(value.recordId)
  )
}

function pageResponse(value: unknown): value is Page<CatalogRow> {
  return (
    record(value) &&
    Array.isArray(value.items) &&
    value.items.every(catalogRow) &&
    Number.isSafeInteger(value.page) &&
    Number.isSafeInteger(value.size) &&
    Number.isSafeInteger(value.totalElements)
  )
}

function assertSpecialResponse(endpoint: string, value: unknown) {
  if (
    endpoint === 'comparison' &&
    (!record(value) ||
      !Array.isArray(value.items) ||
      !value.items.every(
        (item: unknown) =>
          record(item) &&
          catalogRow(item.component) &&
          Array.isArray(item.characteristics) &&
          item.characteristics.every(catalogRow),
      ))
  ) {
    throw new Error('Invalid comparison response')
  }
  if (
    endpoint === 'compatibility' &&
    (!record(value) ||
      typeof value.status !== 'string' ||
      !Array.isArray(value.assertions) ||
      (value.outcome !== null &&
        value.outcome !== 'COMPATIBLE' &&
        value.outcome !== 'INCOMPATIBLE'))
  ) {
    throw new Error('Invalid compatibility response')
  }
}

export async function catalogGet<T>(
  endpoint: 'comparison' | 'compatibility',
  params: CatalogParams,
  signal: AbortSignal,
): Promise<T> {
  const value = await fetchCatalog(endpoint + '?' + queryString(params), signal)
  assertSpecialResponse(endpoint, value)
  return value as T
}

export function useCatalogQuery<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
): CatalogQuery<T> {
  const authorization = useSyncExternalStore(
    subscribeCatalogSession,
    catalogAuthorization,
  )
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<
    | { session?: string; key: string; attempt: number; data: T; failed: false }
    | { session?: string; key: string; attempt: number; failed: true }
  >()
  const run = useEffectEvent(load)
  useEffect(() => {
    if (key === null) return
    const controller = new AbortController()
    void run(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted)
          setResult({
            session: authorization,
            key,
            attempt,
            data,
            failed: false,
          })
      },
      () => {
        if (!controller.signal.aborted)
          setResult({ session: authorization, key, attempt, failed: true })
      },
    )
    return () => controller.abort()
  }, [key, attempt, authorization])

  const current =
    result?.key === key &&
    result.attempt === attempt &&
    result.session === authorization
      ? result
      : undefined
  return {
    data: current && !current.failed ? current.data : undefined,
    loading: key !== null && !current,
    error: current?.failed ?? false,
    retry: () => setAttempt((value) => value + 1),
  }
}

export function useCatalog<Resource extends keyof Resources>(
  resource: Resource,
  params: CatalogParams = {},
  enabled = true,
): CatalogQuery<Page<Resources[Resource]>> {
  const { locale } = usePreferences()
  const path =
    resource + '?' + queryString({ ...params, locale: params.locale ?? locale })
  return useCatalogQuery(
    enabled && !staticViewer ? path : null,
    async (signal) => {
      const value = await fetchCatalog(path, signal)
      if (!pageResponse(value)) throw new Error('Invalid catalog response')
      return value as Page<Resources[Resource]>
    },
  )
}

export function safeSourceUrl(value?: string | null, page?: number | null) {
  if (!value) return undefined
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password)
      return undefined
    if (page && url.pathname.toLowerCase().endsWith('.pdf'))
      url.hash = 'page=' + page
    return url.href
  } catch {
    return undefined
  }
}
