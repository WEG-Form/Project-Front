import { Link } from 'react-router-dom'
import { usePreferences } from '../../app/PreferencesProvider'
import { inspectionMessages } from '../../locales/inspectionMessages'
import { viewerMessages } from '../../locales/viewerMessages'
import { catalogGet, useCatalog, useCatalogQuery } from '../discovery/api'
import type {
  CompatibilityResult,
  EvidenceRow,
  CatalogRow,
} from '../discovery/api'
import { ClaimTable, Evidence } from '../discovery/shared'
import type { CadComponent, CadEntry } from './model'

type Mapping = CatalogRow &
  EvidenceRow & {
    model3d: string | null
    geometryKey: string | null
    assetRevision: string | null
    configuration: string
    revision: string
    assemblyRevision: string
  }

export function resolveVerifiedMapping<T extends Mapping>(
  cad: CadEntry,
  component: CadComponent | undefined,
  rows: readonly T[],
) {
  const engineering = cad.engineering
  const configuration = engineering?.configuration
  if (
    !configuration ||
    engineering.accuracy !== 'engineering-reviewed' ||
    engineering.validationStatus !== 'VERIFIED' ||
    engineering.assetRevision !== cad.glbSha256 ||
    !component?.instanceId
  )
    return
  const matches = rows.filter(
    (row) =>
      row.validationStatus === 'VERIFIED' &&
      row.code === component.instanceId &&
      row.model3d === cad.id &&
      row.assetRevision === engineering.assetRevision &&
      row.geometryKey === component.id &&
      row.configuration === configuration.code &&
      row.revision === configuration.revision &&
      row.assemblyRevision === engineering.assemblyRevision,
  )
  return matches.length === 1 ? matches[0] : undefined
}

export function ViewerCatalogPanel({
  cad,
  component,
}: {
  cad: CadEntry
  component?: CadComponent
}) {
  const { locale, t } = usePreferences()
  const labels = viewerMessages[locale]
  const inspection = inspectionMessages[locale]
  const engineering = cad.engineering
  const synthetic = engineering?.accuracy === 'synthetic'
  const config = engineering?.configuration
  const canMap = Boolean(
    !synthetic &&
    config &&
    component?.instanceId &&
    engineering?.accuracy === 'engineering-reviewed' &&
    engineering.validationStatus === 'VERIFIED',
  )
  const scope = {
    configuration: config?.code,
    revision: config?.revision,
    status: 'VERIFIED',
  }
  const model = useCatalog(
    'models-3d',
    { code: cad.id },
    !synthetic,
  ).data?.items.find((row) => row.code === cad.id)
  const verifiedModel =
    model?.structure === 'ASSEMBLY' &&
    model.validationStatus === 'VERIFIED' &&
    model.assetRevision === cad.glbSha256 &&
    model.configuration === config?.code &&
    model.revision === config?.revision
  const mappingQuery = useCatalog(
    'geometry-mappings',
    { ...scope, code: component?.instanceId, size: 100 },
    canMap && verifiedModel,
  )
  const mapping =
    mappingQuery.data &&
    mappingQuery.data.totalElements === mappingQuery.data.items.length
      ? resolveVerifiedMapping(cad, component, mappingQuery.data.items)
      : undefined
  const instance = useCatalog(
    'assembly-instances',
    { ...scope, code: mapping?.code },
    Boolean(mapping),
  ).data?.items.find(
    (row) =>
      row.code === mapping?.code &&
      row.assembly === mapping.assembly &&
      row.configuration === config?.code &&
      row.revision === config?.revision &&
      row.assemblyRevision === mapping.assemblyRevision &&
      row.component === mapping.component &&
      row.validationStatus === 'VERIFIED',
  )
  const part = useCatalog(
    'components',
    { code: instance?.component, status: 'VERIFIED' },
    Boolean(instance),
  ).data?.items.find(
    (row) =>
      row.code === instance?.component &&
      row.kind === 'PART' &&
      row.validationStatus === 'VERIFIED',
  )
  const alternateLocale = locale === 'pt-BR' ? 'en-US' : 'pt-BR'
  const alternateName = useCatalog(
    'components',
    { code: part?.code, status: 'VERIFIED', locale: alternateLocale },
    Boolean(part),
  ).data?.items.find(
    (row) =>
      row.code === part?.code &&
      row.kind === 'PART' &&
      row.validationStatus === 'VERIFIED',
  )?.name
  const category = useCatalog(
    'component-categories',
    { code: part?.category },
    Boolean(part),
  ).data?.items.find((row) => row.code === part?.category)
  const revision = useCatalog(
    'part-revisions',
    {
      code: instance?.partRevision,
      component: instance?.component,
      status: 'VERIFIED',
    },
    Boolean(instance && part),
  ).data?.items.find(
    (row) =>
      row.partRevision === instance?.partRevision &&
      row.component === part?.code &&
      row.validationStatus === 'VERIFIED',
  )
  const configuration = useCatalog(
    'configurations',
    { code: config?.code, revision: config?.revision, status: 'VERIFIED' },
    Boolean(instance && revision),
  ).data?.items.find(
    (row) =>
      row.code === config?.code &&
      row.revision === config?.revision &&
      row.validationStatus === 'VERIFIED',
  )
  const region = useCatalog(
    'regions',
    { code: instance?.region ?? undefined },
    Boolean(revision && instance?.region),
  ).data?.items.find((row) => row.code === instance?.region)
  const claims =
    useCatalog(
      'characteristics',
      {
        status: 'VERIFIED',
        component: part?.code,
        partRevision: revision?.partRevision,
        size: 100,
      },
      Boolean(revision),
    ).data?.items.filter(
      (row) =>
        row.component === part?.code &&
        row.partRevision === revision?.partRevision &&
        row.validationStatus === 'VERIFIED',
    ) ?? []
  const compatibilityScope = {
    configuration: config?.code,
    revision: config?.revision,
    component: instance?.component,
    partRevision: revision?.partRevision,
  }
  const compatibility = useCatalogQuery<CompatibilityResult>(
    revision && configuration && part
      ? JSON.stringify([config, part.code, revision.partRevision])
      : null,
    (signal) => catalogGet('compatibility', compatibilityScope, signal),
  ).data

  if (synthetic) return null
  return (
    <div className="cad-component-help">
      {model && (
        <p>
          {labels.modelRecord} · {model.name}
        </p>
      )}
      <Link
        to={
          configuration
            ? '/catalog/' +
              encodeURIComponent(configuration.product) +
              '?' +
              new URLSearchParams({
                configuration: configuration.code,
                revision: configuration.revision,
              })
            : '/catalog' +
              (model ? '?family=' + encodeURIComponent(model.family) : '')
        }
      >
        {labels.catalog}
      </Link>
      {canMap && !(instance && part && revision && configuration) && (
        <p role="status">
          {mappingQuery.loading ? t.loading : labels.unsupported}
        </p>
      )}
      {mapping && instance && part && revision && configuration && (
        <>
          <h4>{labels.exact}</h4>
          <dl>
            <div>
              <dt>{inspection.name}</dt>
              <dd>{part.name}</dd>
            </div>
            {alternateName && (
              <div>
                <dt>{inspection.alternate}</dt>
                <dd lang={alternateLocale}>{alternateName}</dd>
              </div>
            )}
            {part.partNumber && (
              <div>
                <dt>{inspection.partNumber}</dt>
                <dd>{part.partNumber}</dd>
              </div>
            )}
            <div>
              <dt>{inspection.revision}</dt>
              <dd>{revision.partRevision}</dd>
            </div>
            {revision.material && (
              <div>
                <dt>{labels.material}</dt>
                <dd>{revision.material}</dd>
              </div>
            )}
            {region && (
              <div>
                <dt>{labels.region}</dt>
                <dd>{region.name}</dd>
              </div>
            )}
            <div>
              <dt>{labels.compatibility}</dt>
              <dd>
                {compatibility?.status === 'VERIFIED'
                  ? compatibility.outcome === 'COMPATIBLE'
                    ? labels.compatible
                    : compatibility.outcome === 'INCOMPATIBLE'
                      ? labels.incompatible
                      : labels.unknown
                  : labels.unknown}
              </dd>
            </div>
          </dl>
          {category && (
            <p>
              {labels.category} · {category.name}
            </p>
          )}
          <Link to={'/parts/' + encodeURIComponent(part.code)}>
            {labels.partDetails}
          </Link>
          <Evidence entry={mapping} />
          <Evidence entry={revision} />
          {compatibility?.assertions.map((assertion) => (
            <Evidence key={assertion.recordId} entry={assertion} />
          ))}
          <ClaimTable claims={claims} />
        </>
      )}
    </div>
  )
}
