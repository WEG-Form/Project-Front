import { ArrowRight, ArrowUpRight, Search } from 'lucide-react'
import { CatalogModelPreview } from './CatalogModelLink'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { usePreferences } from '../../app/PreferencesProvider'
import { safeSourceUrl, useCatalog } from './api'
import type { CatalogRow, EvidenceRow, SourceRow } from './api'
import { productMessages } from './productMessages'
import {
  CatalogResult,
  ClaimTable,
  DiscoveryPage,
  Evidence,
  InlineGlossary,
  Pagination,
  QueryState,
  Validation,
} from './shared'
import './product.css'

const pageSize = 12
const optionSize = 100
const lookupPattern = /^[a-z0-9][a-z0-9._-]{0,99}$/i

function useProductText() {
  return productMessages[usePreferences().locale]
}

function lookup(value: string | null | undefined) {
  return value && lookupPattern.test(value) ? value : undefined
}

function detailsUrl(
  product: string,
  configuration?: string,
  revision?: string,
) {
  const params = new URLSearchParams()
  if (configuration) params.set('configuration', configuration)
  if (revision) params.set('revision', revision)
  return (
    '/catalog/' +
    encodeURIComponent(product) +
    (params.size ? '?' + params : '')
  )
}

function partsUrl(
  component?: string,
  scope?: { configuration: string; revision: string },
) {
  const path = component ? '/parts/' + encodeURIComponent(component) : '/parts'
  return scope ? path + '?' + new URLSearchParams(scope) : path
}

function uniqueOptions<T extends CatalogRow>(items: readonly T[]) {
  return Array.from(new Map(items.map((item) => [item.code, item])).values())
}

function Filter({
  fullWidth,
  label,
  all,
  value,
  items,
  disabled,
  onChange,
}: {
  fullWidth?: boolean
  label: string
  all: string
  value: string
  items: readonly CatalogRow[]
  disabled?: boolean
  onChange: (value: string) => void
}) {
  return (
    <label
      className={
        fullWidth ? 'discovery-field product-filter-wide' : 'discovery-field'
      }
    >
      {label}
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{all}</option>
        {items.map((item) => (
          <option key={item.code} value={item.code}>
            {item.name}
          </option>
        ))}
      </select>
    </label>
  )
}

export function ProductCatalog() {
  const t = useProductText()
  const [params, setParams] = useSearchParams()
  const term = params.get('q')?.trim().slice(0, 100) ?? ''
  const [searchDraft, setSearchDraft] = useState<{
    original: string
    text: string
  }>()
  const categoryRequest = lookup(params.get('category'))
  const familyRequest = lookup(params.get('family'))
  const configurationRequest = lookup(params.get('configuration'))
  const sort =
    params.get('sort') === 'name' || params.get('sort') === 'name-desc'
      ? params.get('sort')
      : 'code'
  const parsedPage = Number(params.get('page'))
  const page =
    Number.isInteger(parsedPage) && parsedPage > 0 && parsedPage <= 10000
      ? parsedPage
      : 0
  const categories = useCatalog('product-categories', { size: optionSize })
  const category = categories.data?.items.find(
    (item) => item.code === categoryRequest,
  )?.code
  const families = useCatalog('families', { category, size: optionSize })
  const family = families.data?.items.find(
    (item) => item.code === familyRequest,
  )?.code
  const configurations = useCatalog('configurations', {
    family,
    size: optionSize,
  })
  const matchingConfigurations = (configurations.data?.items ?? []).filter(
    (configuration) =>
      !category ||
      families.data?.items.some((item) => item.code === configuration.family),
  )
  const configuration = matchingConfigurations.find(
    (item) => item.code === configurationRequest,
  )
  const exactConfiguration = useCatalog(
    'configurations',
    { code: configurationRequest, family, size: 1 },
    Boolean(
      configurationRequest &&
      !configuration &&
      !configurations.loading &&
      (!category || families.data),
    ),
  )
  const exact = exactConfiguration.data?.items.find(
    (item) =>
      !category ||
      families.data?.items.some((candidate) => candidate.code === item.family),
  )
  const selectedConfiguration = configuration ?? exact
  const resolving = Boolean(
    (categoryRequest && categories.loading) ||
    (familyRequest && families.loading) ||
    (configurationRequest &&
      (configurations.loading || exactConfiguration.loading)),
  )
  const products = useCatalog(
    'products',
    {
      category,
      family,
      q: term || undefined,
      page,
      size: pageSize,
      code: selectedConfiguration?.product,
      sort: sort === 'code' ? 'code' : 'name',
      direction: sort === 'name-desc' ? 'desc' : 'asc',
    },
    !resolving && (!configurationRequest || Boolean(selectedConfiguration)),
  )

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params)
    if (!Object.hasOwn(changes, 'page')) next.delete('page')
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next)
  }

  const rows = products.data?.items ?? []
  const configurationsForFilter = uniqueOptions(
    exact && !configuration
      ? [...matchingConfigurations, exact]
      : matchingConfigurations,
  )
  const selectedName = (
    items: readonly CatalogRow[] | undefined,
    code: string,
  ) => items?.find((item) => item.code === code)?.name ?? code

  return (
    <DiscoveryPage title={t.catalog} description={t.catalogIntro}>
      <form
        className="discovery-actions"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          const text = (
            searchDraft?.original === term ? searchDraft.text : term
          ).trim()
          setSearchDraft(undefined)
          update({ q: text })
        }}
      >
        <label className="discovery-field">
          {t.searchTerm}
          <input
            type="search"
            maxLength={100}
            value={searchDraft?.original === term ? searchDraft.text : term}
            onChange={(event) =>
              setSearchDraft({ original: term, text: event.target.value })
            }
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
      <div className="discovery-section">
        <div className="discovery-filters">
          <Filter
            label={t.category}
            all={t.allCategories}
            items={categories.data?.items ?? []}
            disabled={categories.loading || categories.error}
            value={category ?? ''}
            onChange={(value) =>
              update({ category: value, family: '', configuration: '' })
            }
          />
          <Filter
            label={t.family}
            all={t.allFamilies}
            items={families.data?.items ?? []}
            disabled={families.loading || families.error}
            value={family ?? ''}
            onChange={(value) => update({ family: value, configuration: '' })}
          />
          <Filter
            fullWidth
            label={t.configuration}
            all={t.allConfigurations}
            items={configurationsForFilter}
            disabled={configurations.loading || configurations.error}
            value={selectedConfiguration?.code ?? ''}
            onChange={(value) => update({ configuration: value })}
          />
          <label className="discovery-field">
            {t.sort}
            <select
              value={sort ?? 'code'}
              onChange={(event) => update({ sort: event.target.value })}
            >
              <option value="code">{t.byCode}</option>
              <option value="name">{t.byName}</option>
              <option value="name-desc">{t.byNameDesc}</option>
            </select>
          </label>
          {params.size > 0 && (
            <Link
              className="button discovery-outline"
              to="/catalog"
              onClick={() => setSearchDraft(undefined)}
            >
              {t.clear}
            </Link>
          )}
        </div>
        {[categories, families, configurations, exactConfiguration].map(
          (query, index) =>
            query.error ? (
              <QueryState key={index} query={query}>
                {null}
              </QueryState>
            ) : null,
        )}
        {resolving && (
          <p role="status" className="discovery-state">
            {t.loading}
          </p>
        )}
        {configurationRequest &&
          !selectedConfiguration &&
          !resolving &&
          !exactConfiguration.error && (
            <p role="status" className="discovery-state">
              {t.noConfiguration}
            </p>
          )}
        <QueryState query={products} empty={t.noProducts}>
          <ul className="discovery-list">
            {rows.map((product) => (
              <CatalogResult
                key={product.recordId}
                name={product.name}
                to={detailsUrl(
                  product.code,
                  selectedConfiguration?.code,
                  selectedConfiguration?.revision,
                )}
                summary={[
                  product.code,
                  selectedName(families.data?.items, product.family),
                  selectedConfiguration?.name,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              />
            ))}
          </ul>
        </QueryState>
        {products.data && (
          <Pagination
            page={page}
            size={pageSize}
            total={products.data.totalElements}
            onPage={(value) => update({ page: value ? String(value) : '' })}
          />
        )}
      </div>
    </DiscoveryPage>
  )
}

function DocumentRows({
  items,
  sources,
}: {
  items: readonly (CatalogRow & EvidenceRow)[]
  sources?: readonly SourceRow[]
}) {
  return (
    <ul className="discovery-list">
      {items.map((document) => {
        const href = safeSourceUrl(document.sourceUrl)
        return (
          <li className="discovery-row" key={document.recordId}>
            {href ? (
              <a
                className="discovery-link"
                href={href}
                target="_blank"
                rel="noreferrer"
              >
                {document.name}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            ) : (
              <strong>{document.name}</strong>
            )}
            <div>
              <Validation status={document.validationStatus} />
            </div>
            <Evidence
              entry={{ ...document, sourceUrl: null }}
              sources={href ? undefined : sources}
            />
          </li>
        )
      })}
    </ul>
  )
}

function CalloutList({ representation }: { representation: string }) {
  const t = useProductText()
  const [open, setOpen] = useState(false)
  const callouts = useCatalog(
    'visual-callouts',
    { representation, size: optionSize },
    open,
  )
  return (
    <details
      className="discovery-term product-callouts"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>{t.visualComponents}</summary>
      <QueryState query={callouts} empty={t.noCallouts}>
        <ul className="discovery-list product-callout-list">
          {callouts.data?.items.map((item) => (
            <li className="discovery-row" key={item.recordId}>
              <Link className="discovery-link" to={partsUrl(item.component)}>
                {item.name}
              </Link>
              {item.sourceLabel !== item.name && (
                <p className="discovery-meta" lang="pt-BR">
                  {item.sourceLabel}
                </p>
              )}
              <div>
                <Validation status={item.validationStatus} />
              </div>
            </li>
          ))}
        </ul>
      </QueryState>
    </details>
  )
}

function FamilyReferences({
  family,
  title,
  frameGroup,
  sources,
}: {
  family: string
  title: string
  frameGroup?: string | null
  sources?: readonly SourceRow[]
}) {
  const t = useProductText()
  const [selectedGroup, setSelectedGroup] = useState('')
  const groups = useCatalog('frame-groups', { family, size: optionSize })
  const group =
    groups.data?.items.find((item) => item.code === selectedGroup) ??
    groups.data?.items.find((item) => item.code === frameGroup) ??
    groups.data?.items[0]
  const documents = useCatalog('documents', { family, size: optionSize })
  const components = useCatalog('components', {
    family,
    kind: 'CONCEPT',
    size: optionSize,
    sort: 'name',
  })
  const general =
    documents.data?.items.filter((item) => !item.configuration) ?? []
  const references = useCatalog(
    'representations-2d',
    { group: group?.code, size: optionSize },
    Boolean(group),
  )
  if (!general.length && !components.data?.items.length && !group) return null
  return (
    <section className="discovery-section">
      <div className="discovery-section-heading">
        <div>
          <h2>
            {t.general} · {title}
          </h2>
          <p className="discovery-meta">{t.familyHelp}</p>
        </div>
        <Link
          className="discovery-link"
          to={'/parts?' + new URLSearchParams({ family })}
        >
          {t.exploreParts}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      {general.length > 0 && <DocumentRows items={general} sources={sources} />}
      {Boolean(components.data?.items.length) && (
        <div className="discovery-section">
          <h3>{t.familyComponents}</h3>
          <p className="discovery-meta">{t.familyComponentsScope}</p>
          <ul className="discovery-list product-callout-list">
            {components.data?.items.map((part) => (
              <CatalogResult
                key={part.recordId}
                name={part.name}
                summary={part.description ?? ''}
                to={partsUrl(part.code)}
              />
            ))}
          </ul>
        </div>
      )}
      {group && (
        <div className="discovery-section product-visual">
          <h3>{t.visual}</h3>
          <QueryState query={groups} empty={t.noReferences}>
            <div className="discovery-filters">
              <label className="discovery-field">
                {t.frameGroup}
                <select
                  value={group?.code ?? ''}
                  onChange={(event) => setSelectedGroup(event.target.value)}
                >
                  {groups.data?.items.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <QueryState query={references} empty={t.noReferences}>
              <ul className="discovery-list">
                {references.data?.items.map((item) => (
                  <li className="discovery-row" key={item.recordId}>
                    <strong>{item.name}</strong>
                    <div>
                      <Validation status={item.validationStatus} />
                    </div>
                    <Evidence entry={item} sources={sources} />
                    <CalloutList representation={item.code} />
                  </li>
                ))}
              </ul>
            </QueryState>
          </QueryState>
        </div>
      )}
    </section>
  )
}

function ConfigurationDetails({
  configuration,
  revision,
  sources,
}: {
  configuration: string
  revision: string
  sources?: readonly SourceRow[]
}) {
  const t = useProductText()
  const scope = { configuration, revision }
  const claims = useCatalog('characteristics', {
    ...scope,
    status: 'VERIFIED',
    size: optionSize,
  })
  const assembly = useCatalog('assembly-instances', {
    ...scope,
    status: 'VERIFIED',
    size: optionSize,
  })
  const models = useCatalog('models-3d', { ...scope, size: optionSize })
  const documents = useCatalog('documents', { ...scope, size: optionSize })
  const fields = claims.data?.items ?? []
  const technical = fields.filter((claim) => claim.kind === 'TECHNICAL')
  const dimensions = fields.filter((claim) => claim.kind === 'DIMENSIONAL')
  const first = fields[0]
  const sharedEvidence =
    first?.source &&
    fields.every(
      (claim) =>
        claim.source === first.source &&
        claim.sourceUrl === first.sourceUrl &&
        claim.documentCode === first.documentCode &&
        claim.documentRevision === first.documentRevision &&
        claim.page === first.page &&
        claim.locator === first.locator,
    )
      ? first
      : undefined
  const hasDocumentation =
    technical.length > 0 ||
    dimensions.length > 0 ||
    claims.loading ||
    claims.error
  return (
    <>
      {hasDocumentation && (
        <section
          className="discovery-section configuration-documentation"
          aria-labelledby="configuration-documentation"
        >
          <h2 id="configuration-documentation">{t.documentation}</h2>
          <QueryState query={claims}>
            {technical.length > 0 && (
              <div className="configuration-fields">
                <h3>{t.technical}</h3>
                <ClaimTable
                  claims={technical}
                  sources={sources}
                  showRowEvidence={!sharedEvidence}
                />
              </div>
            )}
            {dimensions.length > 0 && (
              <div className="configuration-fields">
                <h3>{t.documentedDimensions}</h3>
                <ClaimTable
                  claims={dimensions}
                  sources={sources}
                  showRowEvidence={!sharedEvidence}
                />
              </div>
            )}
          </QueryState>
          {sharedEvidence && (
            <p className="configuration-evidence">
              <Evidence entry={sharedEvidence} sources={sources} />
            </p>
          )}
          {Boolean(documents.data?.items.length) && (
            <details className="discovery-term configuration-sources">
              <summary>{t.documentationSources}</summary>
              <DocumentRows
                items={documents.data?.items ?? []}
                sources={sources}
              />
            </details>
          )}
        </section>
      )}
      {Boolean(assembly.data?.items.length) && (
        <section className="discovery-section">
          <h2>{t.assembly}</h2>
          <QueryState query={assembly}>
            <ul className="discovery-list">
              {assembly.data?.items.map((item) => (
                <li className="discovery-row" key={item.recordId}>
                  <Link
                    className="discovery-link"
                    to={partsUrl(item.component, scope)}
                  >
                    {item.name}
                  </Link>
                  <p className="discovery-meta">
                    {item.assembly} · {item.assemblyRevision}
                    {item.quantity != null &&
                      ' · ' + t.quantity + ' ' + item.quantity}
                  </p>
                  <Evidence entry={item} sources={sources} />
                </li>
              ))}
            </ul>
          </QueryState>
        </section>
      )}
      {Boolean(models.data?.items.length) && (
        <section className="discovery-section">
          <h2>{t.models}</h2>
          <QueryState query={models}>
            <ul className="discovery-list">
              {models.data?.items.map((item) => (
                <li className="discovery-row" key={item.recordId}>
                  <strong>{item.name}</strong>
                  <p className="discovery-meta">
                    {item.format} ·{' '}
                    {Object.hasOwn(t.modelStructure, item.structure)
                      ? t.modelStructure[
                          item.structure as keyof typeof t.modelStructure
                        ]
                      : t.modelStructure.UNKNOWN}
                  </p>
                  <Evidence entry={item} sources={sources} />
                </li>
              ))}
            </ul>
          </QueryState>
          {Boolean(models.data?.items.length) && (
            <Link className="discovery-link" to="/#cad-library">
              {t.openCadLibrary}
            </Link>
          )}
        </section>
      )}
    </>
  )
}

export function ProductDetails() {
  const t = useProductText()
  const { code } = useParams()
  const productCode = lookup(code)
  const [params, setParams] = useSearchParams()
  const requestedConfiguration = params.get('configuration')
  const requestedRevision = params.get('revision')
  const products = useCatalog(
    'products',
    { code: productCode, size: 1 },
    Boolean(productCode),
  )
  const product = products.data?.items[0]
  const family = useCatalog(
    'families',
    { code: product?.family, size: 1 },
    Boolean(product),
  )
  const configurations = useCatalog(
    'configurations',
    { product: product?.code, size: optionSize },
    Boolean(product),
  )
  const sources = useCatalog('sources', { size: optionSize }, Boolean(product))
  const available = configurations.data?.items ?? []
  const selected = available.find(
    (item) =>
      (!requestedConfiguration || requestedConfiguration === item.code) &&
      (!requestedRevision || requestedRevision === item.revision),
  )
  const familyTitle = family.data?.items[0]?.name ?? product?.family ?? ''
  const codeTitle = product ? t.code + ' ' + product.code : undefined
  return (
    <DiscoveryPage
      title={product?.name ?? t.productDetails}
      description={codeTitle}
      back={{ to: '/catalog', label: t.catalog }}
    >
      {!productCode && (
        <p role="status" className="discovery-state">
          {t.noProduct}
        </p>
      )}
      <QueryState query={products} empty={t.noProduct}>
        <section className="discovery-section">
          <h2>{t.information}</h2>
          <QueryState query={configurations} empty={t.noConfiguration}>
            <div className="discovery-filters">
              <label className="discovery-field">
                {t.configuration}
                <select
                  value={selected?.recordId ?? ''}
                  onChange={(event) => {
                    const match = available.find(
                      (item) => String(item.recordId) === event.target.value,
                    )
                    if (match)
                      setParams({
                        configuration: match.code,
                        revision: match.revision,
                      })
                  }}
                >
                  {!selected && <option value="">{t.noConfiguration}</option>}
                  {available.map((item) => (
                    <option key={item.recordId} value={item.recordId}>
                      {item.name} · {item.revision}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {selected && (
              <dl className="product-facts">
                <div>
                  <dt>{t.family}</dt>
                  <dd>{familyTitle}</dd>
                </div>
                {selected.frame && (
                  <div>
                    <dt>{t.frame}</dt>
                    <dd>{selected.frame}</dd>
                  </div>
                )}
                {selected.mounting && (
                  <div>
                    <dt>
                      <InlineGlossary
                        code="mounting-arrangement"
                        label={t.mounting}
                      />
                    </dt>
                    <dd>{selected.mounting}</dd>
                  </div>
                )}
                <div>
                  <dt>{t.revision}</dt>
                  <dd>{selected.revision}</dd>
                </div>
                {selected.manufacturerRevision && (
                  <div>
                    <dt>{t.manufacturerRevision}</dt>
                    <dd>{selected.manufacturerRevision}</dd>
                  </div>
                )}
                <div>
                  <dt>{t.status}</dt>
                  <dd>
                    <Validation status={selected.validationStatus} />
                  </dd>
                </div>
              </dl>
            )}
          </QueryState>
        </section>
        {sources.error && <QueryState query={sources}>{null}</QueryState>}
        {selected && (
          <ConfigurationDetails
            configuration={selected.code}
            revision={selected.revision}
            sources={sources.data?.items}
          />
        )}
        {product && (
          <CatalogModelPreview key={product.code} code={product.code} />
        )}
        {product && (
          <FamilyReferences
            key={product.family + ':' + (selected?.frameGroup ?? '')}
            family={product.family}
            title={familyTitle}
            frameGroup={selected?.frameGroup}
            sources={sources.data?.items}
          />
        )}
      </QueryState>
    </DiscoveryPage>
  )
}
