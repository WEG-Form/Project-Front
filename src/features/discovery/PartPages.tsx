import {
  ArrowRight,
  GitCompareArrows,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { controlMessages } from '../../locales/controlMessages'
import { CatalogModelPreview } from './CatalogModelLink'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { usePreferences } from '../../app/PreferencesProvider'
import { catalogGet, useCatalog, useCatalogQuery } from './api'
import type {
  CatalogRow,
  CompatibilityResult,
  ComponentRow,
  SourceRow,
} from './api'
import { partMessages } from './partMessages'
import {
  CatalogResult,
  ClaimTable,
  DiscoveryPage,
  Evidence,
  Pagination,
  QueryState,
  Validation,
} from './shared'
import './parts.css'

const PAGE_SIZE = 8
const keyPattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/

function usePartText() {
  return partMessages[usePreferences().locale]
}

function selectedOptions(
  options: readonly CatalogRow[] | undefined,
  values: readonly string[],
) {
  return options?.filter((option) => values.includes(option.code)) ?? []
}

function PartRows({
  parts,
  categories,
  why,
}: {
  parts: readonly ComponentRow[]
  categories?: readonly CatalogRow[]
  why?: string
}) {
  const t = usePartText()
  return (
    <ul className="discovery-list">
      {parts.map((part) => (
        <CatalogResult
          key={part.recordId}
          name={part.name}
          to={'/parts/' + encodeURIComponent(part.code)}
          summary={[
            part.kind === 'CONCEPT' ? t.concept : t.identifiedPart,
            categories?.find((item) => item.code === part.category)?.name,
            part.partNumber,
          ]
            .filter(Boolean)
            .join(' · ')}
          note={why}
        />
      ))}
    </ul>
  )
}

function Filter({
  label,
  value,
  options,
  onChange,
  first,
}: {
  label: string
  value: string
  options: readonly { code: string; name: string }[]
  onChange: (value: string) => void
  first: string
}) {
  return (
    <label className="discovery-field">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{first}</option>
        {options.map((option) => (
          <option key={option.code} value={option.code}>
            {option.name}
          </option>
        ))}
      </select>
    </label>
  )
}

export function PartsExplorer() {
  const t = usePartText()
  const controls = controlMessages[usePreferences().locale]
  const [params, setParams] = useSearchParams()
  const term = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const family = params.get('family') ?? ''
  const region = params.get('region') ?? ''
  const characteristic = params.get('characteristic') ?? ''
  const position = Number(params.get('page') ?? 0)
  const page =
    Number.isInteger(position) && position >= 0 && position <= 10000
      ? position
      : 0
  const categories = useCatalog('component-categories', {
    size: 100,
    sort: 'name',
  })
  const regions = useCatalog('regions', { size: 100, sort: 'name' })
  const families = useCatalog(
    'families',
    { size: 100, sort: 'name' },
    Boolean(family),
  )
  const instances = useCatalog('assembly-instances', {
    status: 'VERIFIED',
    size: 100,
  })
  const attributes = useCatalog('characteristics', {
    scope: 'components',
    status: 'VERIFIED',
    size: 100,
  })
  const regionCodes =
    instances.data?.items.flatMap((row) => (row.region ? [row.region] : [])) ??
    []
  const knownRegions = selectedOptions(
    regions.data?.items,
    region ? [...regionCodes, region] : regionCodes,
  )
  const attributeOptions = Array.from(
    new Map(
      attributes.data?.items
        .filter((row) => row.component)
        .map((row) => [row.code, row]),
    ).values(),
  )
  const results = useCatalog('components', {
    q: term,
    category,
    family,
    region,
    characteristic,
    page,
    size: PAGE_SIZE,
    sort: 'name',
  })

  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (key !== 'page') next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  return (
    <DiscoveryPage title={t.explore}>
      <div className="discovery-actions">
        <Link className="button discovery-outline" to="/identify">
          {t.identify} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <section className="part-filter-panel" aria-label={controls.filters}>
        <div className="part-filter-heading">
          <h2>
            <SlidersHorizontal size={18} aria-hidden="true" />
            {controls.filters}
          </h2>
          {(term || category || family || region || characteristic) && (
            <button type="button" onClick={() => setParams({})}>
              {controls.clearFilters}
            </button>
          )}
        </div>
        <form
          className="discovery-filters part-search"
          onSubmit={(event) => {
            event.preventDefault()
            const value = new FormData(event.currentTarget).get('q')
            update('q', typeof value === 'string' ? value.trim() : '')
          }}
          role="search"
          aria-label={t.explore}
        >
          <label className="discovery-field">
            {t.nameOrCode}
            <input
              key={term}
              type="search"
              name="q"
              maxLength={100}
              defaultValue={term}
              placeholder={t.example}
            />
          </label>
          <button
            className="button discovery-outline discovery-control-action"
            type="submit"
          >
            <Search size={17} aria-hidden="true" />
            {t.search}
          </button>
        </form>
        <div className="discovery-filters">
          <QueryState query={categories}>
            <Filter
              label={t.system}
              value={category}
              options={categories.data?.items ?? []}
              first={t.unfiltered}
              onChange={(value) => update('category', value)}
            />
          </QueryState>
          {knownRegions.length > 0 && (
            <Filter
              label={t.region}
              value={region}
              options={knownRegions}
              first={t.unfiltered}
              onChange={(value) => update('region', value)}
            />
          )}
          {attributeOptions.length > 0 && (
            <Filter
              label={t.characteristic}
              value={characteristic}
              options={attributeOptions}
              first={t.unfiltered}
              onChange={(value) => update('characteristic', value)}
            />
          )}
          {family && (
            <QueryState query={families}>
              <Filter
                label={t.family}
                value={family}
                options={selectedOptions(families.data?.items, [family])}
                first={t.unfiltered}
                onChange={(value) => update('family', value)}
              />
            </QueryState>
          )}
        </div>
      </section>
      <QueryState query={results} empty={t.noMatches}>
        {results.data && (
          <>
            <PartRows
              parts={results.data.items}
              categories={categories.data?.items}
            />
            <Pagination
              page={page}
              size={PAGE_SIZE}
              total={results.data.totalElements}
              onPage={(value) => update('page', String(value))}
            />
          </>
        )}
      </QueryState>
    </DiscoveryPage>
  )
}

export function GuidedIdentification() {
  const t = usePartText()
  const [step, setStep] = useState(1)
  const [page, setPage] = useState(0)
  const [system, setSystem] = useState('')
  const [region, setRegion] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const focusedStep = useRef(step)
  const categories = useCatalog('component-categories', {
    size: 100,
    sort: 'name',
  })
  const regions = useCatalog('regions', { size: 100, sort: 'name' }, step >= 2)
  const instances = useCatalog(
    'assembly-instances',
    { status: 'VERIFIED', size: 100 },
    step >= 2,
  )
  const regionCodes =
    instances.data?.items.flatMap((row) => (row.region ? [row.region] : [])) ??
    []
  const knownRegions = selectedOptions(regions.data?.items, regionCodes)
  const results = useCatalog(
    'components',
    {
      category: system,
      region,
      sort: 'name',
      page,
      size: PAGE_SIZE,
    },
    step === 3,
  )
  const reasons = [system && t.systemMatch, region && t.regionMatch]
    .filter(Boolean)
    .join(' · ')

  useEffect(() => {
    if (step !== focusedStep.current) {
      heading.current?.focus()
      focusedStep.current = step
    }
  }, [step])

  return (
    <DiscoveryPage
      title={t.identify}
      description={t.identifyIntro}
      back={{ to: '/parts', label: t.back }}
    >
      {step < 3 ? (
        <section
          className="discovery-section part-guide"
          aria-labelledby="part-guide-step"
        >
          <p className="discovery-meta">
            {t.step} {step} / 2
          </p>
          <h2 id="part-guide-step" ref={heading} tabIndex={-1}>
            {step === 1 ? t.systemQuestion : t.regionQuestion}
          </h2>
          <p className="discovery-meta">
            {step === 1 ? t.systemHelp : t.regionHelp}
          </p>
          {step === 1 ? (
            <QueryState query={categories}>
              <Filter
                label={t.system}
                value={system}
                options={categories.data?.items ?? []}
                first={t.unknown}
                onChange={setSystem}
              />
            </QueryState>
          ) : (
            <>
              {instances.data && (
                <Filter
                  label={t.region}
                  value={region}
                  options={knownRegions}
                  first={t.unknown}
                  onChange={setRegion}
                />
              )}
              <QueryState query={instances} empty={t.regionUnavailable}>
                {null}
              </QueryState>
              <QueryState query={regions}>{null}</QueryState>
              <p className="discovery-meta">{t.otherFeatures}</p>
            </>
          )}
          <div className="discovery-actions">
            {step === 2 && (
              <button
                type="button"
                className="button discovery-outline discovery-control-action"
                onClick={() => setStep(1)}
              >
                {t.previous}
              </button>
            )}
            <button
              type="button"
              className="button discovery-outline discovery-control-action"
              onClick={() => {
                setPage(0)
                setStep(step + 1)
              }}
            >
              {step === 1 ? t.next : t.results}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : (
        <section
          className="discovery-section"
          aria-labelledby="part-guide-matches"
        >
          <h2 id="part-guide-matches" ref={heading} tabIndex={-1}>
            {t.possible}
          </h2>
          <p className="discovery-meta">
            {reasons ? t.candidateLimit : t.broadMatches}
          </p>
          <QueryState query={results} empty={t.noMatches}>
            {results.data && (
              <>
                <PartRows
                  parts={results.data.items}
                  categories={categories.data?.items}
                  why={reasons}
                />
                <Pagination
                  page={page}
                  size={PAGE_SIZE}
                  total={results.data.totalElements}
                  onPage={setPage}
                />
              </>
            )}
          </QueryState>
          <div className="discovery-actions">
            <button
              type="button"
              className="button discovery-outline discovery-control-action"
              onClick={() => setStep(2)}
            >
              {t.previous}
            </button>
            <button
              type="button"
              className="button discovery-outline discovery-control-action"
              onClick={() => {
                setSystem('')
                setRegion('')
                setPage(0)
                setStep(1)
              }}
            >
              {t.reset}
            </button>
          </div>
        </section>
      )}
    </DiscoveryPage>
  )
}

function Compatibility({
  part,
  sources,
  configurations,
  revisions,
}: {
  part: ComponentRow
  sources?: readonly SourceRow[]
  configurations: ReturnType<typeof useCatalog<'configurations'>>
  revisions: ReturnType<typeof useCatalog<'part-revisions'>>
}) {
  const t = usePartText()
  const { locale } = usePreferences()
  const physical = part.kind === 'PART'
  const [params] = useSearchParams()
  const [configurationOverride, setConfigurationKey] = useState<string>()
  const configurationKey =
    configurationOverride ??
    [params.get('configuration'), params.get('revision')].join(':')
  const [partRevision, setPartRevision] = useState('')
  const selectedConfig = configurations.data?.items.find(
    (row) => row.code + ':' + row.revision === configurationKey,
  )
  const ready = selectedConfig && (!physical || partRevision)
  const query = useCatalogQuery<CompatibilityResult>(
    ready
      ? [locale, part.code, configurationKey, partRevision].join('/')
      : null,
    (signal) =>
      catalogGet(
        'compatibility',
        {
          configuration: selectedConfig?.code,
          revision: selectedConfig?.revision,
          component: part.code,
          partRevision: partRevision || undefined,
        },
        signal,
      ),
  )
  const concluded = query.data?.status === 'VERIFIED' && query.data.outcome

  return (
    <section className="discovery-section">
      <h2>{t.compatibility}</h2>
      <p className="discovery-meta">{t.compatibilityHelp}</p>
      <div className="discovery-filters">
        <QueryState query={configurations}>
          <Filter
            label={t.selectConfiguration}
            value={selectedConfig ? configurationKey : ''}
            options={
              configurations.data?.items.map((row) => ({
                code: row.code + ':' + row.revision,
                name: row.name + ' · ' + row.revision,
              })) ?? []
            }
            first={t.select}
            onChange={setConfigurationKey}
          />
        </QueryState>
        {physical && (
          <QueryState query={revisions} empty={t.noRevisions}>
            <Filter
              label={t.selectRevision}
              value={partRevision}
              options={
                revisions.data?.items.map((row) => ({
                  code: row.partRevision,
                  name: row.partRevision,
                })) ?? []
              }
              first={t.select}
              onChange={setPartRevision}
            />
          </QueryState>
        )}
      </div>
      <QueryState query={query}>
        {query.data && (
          <>
            <p className="part-compatibility-result">
              <Validation status={query.data.status} />
              <span>
                {concluded
                  ? query.data.outcome === 'COMPATIBLE'
                    ? t.compatible
                    : t.incompatible
                  : t.compatibilityUnknown}
              </span>
            </p>
            {query.data.assertions.length > 0 && (
              <ul className="discovery-list">
                {query.data.assertions.map((assertion) => (
                  <li className="discovery-row" key={assertion.recordId}>
                    <Evidence entry={assertion} sources={sources} />
                    <Validation status={assertion.validationStatus} />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </QueryState>
    </section>
  )
}

function PartRecord({ part }: { part: ComponentRow }) {
  const t = usePartText()
  const configurations = useCatalog('configurations', { size: 100 })
  const categories = useCatalog('component-categories', { code: part.category })
  const aliases = useCatalog('component-aliases', {
    component: part.code,
    size: 100,
    sort: 'name',
  })
  const claims = useCatalog('characteristics', {
    component: part.code,
    status: 'VERIFIED',
    size: 100,
  })
  const revisions = useCatalog('part-revisions', {
    component: part.code,
    status: 'VERIFIED',
    size: 100,
  })
  const instances = useCatalog('assembly-instances', {
    component: part.code,
    status: 'VERIFIED',
    size: 100,
  })
  const callouts = useCatalog('visual-callouts', {
    component: part.code,
    size: 100,
  })
  const verifiedCallouts =
    callouts.data?.items.filter(
      (item) => item.validationStatus === 'VERIFIED',
    ) ?? []
  const regions = useCatalog('regions', { size: 100 })
  const groups = useCatalog(
    'frame-groups',
    { size: 100 },
    verifiedCallouts.length > 0,
  )
  const sources = useCatalog('sources', { size: 100 })
  const publicSources = sources.data?.items
  const technical =
    claims.data?.items.filter((row) => row.kind === 'TECHNICAL') ?? []
  const dimensions =
    claims.data?.items.filter((row) => row.kind === 'DIMENSIONAL') ?? []

  return (
    <>
      <div className="part-overview">
        <div>
          <p className="part-kind">
            {part.kind === 'CONCEPT' ? t.concept : t.identifiedPart}
          </p>
          {part.description && <p>{part.description}</p>}
          {part.kind === 'CONCEPT' && (
            <p className="discovery-meta">{t.conceptScope}</p>
          )}
        </div>
        <Link
          className="button discovery-outline"
          to={'/compare?components=' + encodeURIComponent(part.code)}
        >
          <GitCompareArrows size={17} aria-hidden="true" />
          {t.compare}
        </Link>
      </div>
      <dl className="part-facts">
        <div>
          <dt>{t.code}</dt>
          <dd>{part.code}</dd>
        </div>
        {categories.data?.items[0] && (
          <div>
            <dt>{t.functionLabel}</dt>
            <dd>{categories.data.items[0].name}</dd>
          </div>
        )}
        {part.family && (
          <div>
            <dt>{t.family}</dt>
            <dd>{part.family.toUpperCase()}</dd>
          </div>
        )}
        {part.partNumber && (
          <div>
            <dt>{t.partNumber}</dt>
            <dd>{part.partNumber}</dd>
          </div>
        )}
        {aliases.data && aliases.data.items.length > 0 && (
          <div>
            <dt>{t.names}</dt>
            <dd>
              <ul className="part-aliases">
                {aliases.data.items.map((alias) => (
                  <li key={alias.recordId} lang={alias.locale}>
                    {alias.name}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        )}
        {(part.source || part.sourceUrl || part.documentCode) && (
          <div>
            <dt>{t.evidence}</dt>
            <dd>
              <Evidence entry={part} sources={publicSources} />
              <Validation status={part.validationStatus} />
            </dd>
          </div>
        )}
      </dl>
      {technical.length > 0 && (
        <section className="discovery-section">
          <h2>{t.technical}</h2>
          <ClaimTable claims={technical} sources={publicSources} />
        </section>
      )}
      {dimensions.length > 0 && (
        <section className="discovery-section">
          <h2>{t.dimensions}</h2>
          <ClaimTable claims={dimensions} sources={publicSources} />
        </section>
      )}
      {Boolean(revisions.data?.items.length) && (
        <section className="discovery-section">
          <h2>{t.revisions}</h2>
          <QueryState query={revisions} empty={t.noRevisions}>
            <ul className="discovery-list">
              {revisions.data?.items.map((row) => (
                <li className="discovery-row" key={row.recordId}>
                  <div>
                    <strong>{row.partRevision}</strong>{' '}
                    {row.material && (
                      <p className="discovery-meta">
                        {t.material + ' · ' + row.material}
                      </p>
                    )}
                    <Evidence entry={row} sources={publicSources} />
                  </div>
                  <Validation status={row.validationStatus} />
                </li>
              ))}
            </ul>
          </QueryState>
        </section>
      )}
      {Boolean(instances.data?.items.length) && (
        <section className="discovery-section">
          <h2>{t.assembly}</h2>
          <QueryState query={instances} empty={t.noAssembly}>
            <ul className="discovery-list">
              {instances.data?.items.map((row) => {
                const configuration = configurations.data?.items.find(
                  (item) =>
                    item.code === row.configuration &&
                    item.revision === row.revision,
                )
                const target = configuration
                  ? '/catalog/' +
                    encodeURIComponent(configuration.product) +
                    '?' +
                    new URLSearchParams({
                      configuration: row.configuration,
                      revision: row.revision,
                    })
                  : null
                return (
                  <li className="discovery-row" key={row.recordId}>
                    <div>
                      {target ? (
                        <Link className="discovery-link" to={target}>
                          {configuration?.name}
                        </Link>
                      ) : (
                        <strong>{row.name}</strong>
                      )}
                      <p className="discovery-meta">
                        {[
                          row.assembly,
                          row.assemblyRevision,
                          regions.data?.items.find(
                            (item) => item.code === row.region,
                          )?.name ?? t.noRegion,
                        ].join(' · ')}
                      </p>
                      <Evidence entry={row} sources={publicSources} />
                    </div>
                    <Validation status={row.validationStatus} />
                  </li>
                )
              })}
            </ul>
          </QueryState>
        </section>
      )}
      {verifiedCallouts.length > 0 && (
        <section className="discovery-section">
          <h2>{t.references}</h2>
          <QueryState query={callouts} empty={t.noReferences}>
            <p className="discovery-meta">{t.referenceScope}</p>
            <ul className="discovery-list">
              {verifiedCallouts.map((row) => (
                <li className="discovery-row" key={row.recordId}>
                  <div>
                    <strong>{row.name}</strong>
                    <p className="discovery-meta">
                      {
                        groups.data?.items.find(
                          (group) => group.code === row.frameGroup,
                        )?.name
                      }
                    </p>
                    <Evidence entry={row} sources={publicSources} />
                  </div>
                  <Validation status={row.validationStatus} />
                </li>
              ))}
            </ul>
          </QueryState>
        </section>
      )}
      {part.kind === 'PART' && Boolean(revisions.data?.items.length) && (
        <Compatibility
          part={part}
          sources={publicSources}
          configurations={configurations}
          revisions={revisions}
        />
      )}
    </>
  )
}

export function PartDetails() {
  const t = usePartText()
  const { code = '' } = useParams()
  const valid = keyPattern.test(code)
  const part = useCatalog('components', { code }, valid)
  const item = part.data?.items[0]

  return (
    <DiscoveryPage
      title={item?.name ?? (part.loading ? t.explore : t.missing)}
      back={{ to: '/parts', label: t.back }}
    >
      {!valid ? (
        <p className="discovery-state">{t.missing}</p>
      ) : (
        <QueryState query={part} empty={t.missing}>
          {item && <PartRecord key={item.code} part={item} />}
          {item && <CatalogModelPreview key={item.code} code={item.code} />}
        </QueryState>
      )}
    </DiscoveryPage>
  )
}
