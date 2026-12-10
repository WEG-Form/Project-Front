import { useState } from 'react'
import { GitCompareArrows, Search, X } from 'lucide-react'
import { controlMessages } from '../../locales/controlMessages'
import { documentedDifference } from './comparison'
import { Link, useSearchParams } from 'react-router-dom'
import { usePreferences } from '../../app/PreferencesProvider'
import { catalogGet, useCatalog, useCatalogQuery } from './api'
import type {
  ClaimRow,
  ComparisonResult,
  CompatibilityResult,
  ComponentRow,
} from './api'
import {
  ClaimValue,
  DiscoveryPage,
  Evidence,
  Pagination,
  QueryState,
  Validation,
  useDiscoveryText,
} from './shared'

function readCodes(value: string | null) {
  return [
    ...new Set(
      (value ?? '')
        .split(',')
        .filter((code) => /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/.test(code)),
    ),
  ].slice(0, 3)
}

function ClaimCell({
  claims,
  sources,
}: {
  claims: ClaimRow[]
  sources: Parameters<typeof Evidence>[0]['sources']
}) {
  const t = useDiscoveryText()
  if (!claims.length) return <span className="discovery-meta">{t.none}</span>
  return (
    <ul className="compare-claims">
      {claims.map((claim) => (
        <li key={claim.recordId}>
          <strong>
            <ClaimValue claim={claim} />
          </strong>
          <Validation status={claim.validationStatus} />
          <Evidence entry={claim} sources={sources} />
        </li>
      ))}
    </ul>
  )
}

function ComparisonContext({
  component,
  target,
}: {
  component: ComponentRow
  target?: { configuration: string; revision: string }
}) {
  const t = useDiscoveryText()
  const { locale } = usePreferences()
  const [partRevision, setPartRevision] = useState('')
  const versions = useCatalog(
    'part-revisions',
    { component: component.code, size: 100 },
    component.kind === 'PART',
  )
  const regions = useCatalog('assembly-instances', {
    component: component.code,
    status: 'VERIFIED',
    size: 100,
  })
  const regionNames = useCatalog(
    'regions',
    { size: 100 },
    Boolean(regions.data?.totalElements),
  )
  const relevant = partRevision || undefined
  const fit = useCatalogQuery<CompatibilityResult>(
    target ? JSON.stringify([target, component.code, relevant, locale]) : null,
    (signal) =>
      catalogGet(
        'compatibility',
        { ...target, component: component.code, partRevision: relevant },
        signal,
      ),
  )
  const materials = [
    ...new Set(
      versions.data?.items
        .filter(
          (entry) =>
            entry.validationStatus === 'VERIFIED' &&
            (!relevant || entry.partRevision === relevant),
        )
        .map((entry) => entry.material)
        .filter(Boolean) ?? [],
    ),
  ]
  const places = [
    ...new Set(
      regions.data?.items
        .filter(
          (entry) =>
            (!target ||
              (entry.configuration === target.configuration &&
                entry.revision === target.revision)) &&
            (!relevant || entry.partRevision === relevant),
        )
        .map((entry) => entry.region)
        .filter(Boolean) ?? [],
    ),
  ]
  return (
    <dl className="compare-context">
      <div>
        <dt>{t.compareMaterial}</dt>
        <dd>
          {versions.loading
            ? t.loading
            : versions.error
              ? t.failed
              : materials.join(', ') || t.none}
        </dd>
      </div>
      <div>
        <dt>{t.compareRegion}</dt>
        <dd>
          {regions.loading || regionNames.loading
            ? t.loading
            : regions.error || regionNames.error
              ? t.failed
              : places
                  .map(
                    (code) =>
                      regionNames.data?.items.find(
                        (entry) => entry.code === code,
                      )?.name ?? code,
                  )
                  .join(', ') || t.none}
        </dd>
      </div>
      {versions.data && versions.data.items.length > 0 && (
        <div>
          <dt>{t.revision}</dt>
          <dd>
            <label className="discovery-field">
              <span className="discovery-meta">
                {t.revision} · {component.name}
              </span>
              <select
                value={partRevision}
                onChange={(event) => setPartRevision(event.target.value)}
              >
                <option value="">{t.unknownRevision}</option>
                {versions.data.items.map((entry) => (
                  <option key={entry.recordId} value={entry.partRevision}>
                    {entry.partRevision}
                  </option>
                ))}
              </select>
            </label>
          </dd>
        </div>
      )}
      <div>
        <dt>{t.compareCompatibility}</dt>
        <dd>
          {!target ? (
            <span className="discovery-meta">{t.compareUnknownFit}</span>
          ) : (
            <QueryState query={fit}>
              <Validation status={fit.data?.status} />
              {fit.data?.status === 'VERIFIED' && fit.data.outcome && (
                <span>
                  {fit.data.outcome === 'COMPATIBLE'
                    ? t.compatible
                    : t.incompatible}
                </span>
              )}
            </QueryState>
          )}
        </dd>
      </div>
    </dl>
  )
}

export function ComparisonPage() {
  const t = useDiscoveryText()
  const { locale } = usePreferences()
  const controls = controlMessages[locale]
  const [onlyDifferences, setOnlyDifferences] = useState(false)
  const [params, setParams] = useSearchParams()
  const codes = readCodes(params.get('components'))
  const componentOptions = useCatalog('components', { sort: 'name', size: 100 })
  const configurationOptions = useCatalog('configurations', { size: 100 })
  const sources = useCatalog('sources', { size: 100 })
  const [selectedConfig, setSelectedConfig] = useState('')
  const config = configurationOptions.data?.items.find(
    (item) => String(item.recordId) === selectedConfig,
  )
  const configuration = config
    ? { configuration: config.code, revision: config.revision }
    : undefined
  const comparison = useCatalogQuery<ComparisonResult>(
    codes.length >= 2 ? [locale, ...codes].join(':') : null,
    (signal) =>
      catalogGet('comparison', { components: codes.join(','), locale }, signal),
  )
  const items = comparison.data?.items ?? []
  const byAttribute = new Map<string, ClaimRow>()
  for (const item of items) {
    for (const claim of item.characteristics) {
      const key = JSON.stringify([claim.code, claim.unit])
      if (!byAttribute.has(key)) byAttribute.set(key, claim)
    }
  }

  const attributes = [...byAttribute].map(([key, attribute]) => {
    const columns = items.map((item) =>
      item.characteristics.filter(
        (claim) =>
          claim.code === attribute.code && claim.unit === attribute.unit,
      ),
    )
    return {
      key,
      attribute,
      columns,
      different: documentedDifference(columns),
    }
  })

  function select(index: number, value: string) {
    const next = Array.from({ length: 3 }, (_, position) =>
      position === index ? value : (codes[position] ?? ''),
    ).filter(Boolean)
    setParams(next.length ? { components: next.join(',') } : {})
  }

  return (
    <DiscoveryPage title={t.compareTitle} description={t.compareHelp}>
      <QueryState query={componentOptions}>
        <fieldset className="discovery-filters compare-selects">
          <legend className="discovery-legend">{t.parts}</legend>
          {[0, 1, 2].map((index) => (
            <div
              className="compare-slot"
              data-filled={Boolean(codes[index])}
              key={index}
            >
              <div className="compare-slot-top">
                <span className="compare-slot-number" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                {codes[index] && (
                  <button
                    type="button"
                    aria-label={`${controls.removePart} ${index + 1}`}
                    title={controls.removePart}
                    onClick={() => select(index, '')}
                  >
                    <X size={17} aria-hidden="true" />
                  </button>
                )}
              </div>
              <label className="discovery-field">
                {t.compareChoice} {index + 1}
                <select
                  value={codes[index] ?? ''}
                  onChange={(event) => select(index, event.target.value)}
                >
                  <option value="">{t.comparePlaceholder}</option>
                  {codes[index] &&
                    !componentOptions.data?.items.some(
                      (entry) => entry.code === codes[index],
                    ) && <option value={codes[index]}>{codes[index]}</option>}
                  {componentOptions.data?.items.map((entry) => (
                    <option
                      key={entry.recordId}
                      value={entry.code}
                      disabled={
                        codes.includes(entry.code) &&
                        codes[index] !== entry.code
                      }
                    >
                      {entry.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ))}
        </fieldset>
      </QueryState>
      {codes.length < 2 && (
        <p className="comparison-empty" role="status">
          <GitCompareArrows size={28} aria-hidden="true" />
          {t.compareEmpty}
        </p>
      )}
      <QueryState query={comparison}>
        <div className="comparison-summary">
          <div>
            <strong>
              {codes.length} {controls.selectedParts}
            </strong>
            <div
              className="comparison-view"
              role="group"
              aria-label={t.characteristic}
            >
              <button
                type="button"
                aria-pressed={!onlyDifferences}
                onClick={() => setOnlyDifferences(false)}
              >
                {controls.allDetails}
              </button>
              <button
                type="button"
                aria-pressed={onlyDifferences}
                onClick={() => setOnlyDifferences(true)}
              >
                {controls.differences}
              </button>
            </div>
          </div>
          <button
            className="comparison-clear"
            type="button"
            onClick={() => {
              setParams({})
              setSelectedConfig('')
              setOnlyDifferences(false)
            }}
          >
            {controls.clearComparison}
          </button>
        </div>
        <section className="discovery-section">
          <div className="discovery-section-heading">
            <h2>{t.characteristic}</h2>
            <QueryState query={configurationOptions}>
              <label className="discovery-field">
                {t.configuration}
                <select
                  value={selectedConfig}
                  onChange={(event) => setSelectedConfig(event.target.value)}
                >
                  <option value="">{t.none}</option>
                  {configurationOptions.data?.items.map((entry) => (
                    <option key={entry.recordId} value={entry.recordId}>
                      {entry.name} · {entry.revision}
                    </option>
                  ))}
                </select>
              </label>
            </QueryState>
          </div>
          <div
            className="discovery-table-wrap"
            role="region"
            aria-label={t.compareTitle}
            tabIndex={0}
          >
            <table className="discovery-table comparison-table">
              <thead>
                <tr>
                  <th scope="col">{t.compareType}</th>
                  {items.map(({ component }) => (
                    <th scope="col" key={component.code}>
                      <Link
                        className="discovery-link"
                        to={'/parts/' + encodeURIComponent(component.code)}
                      >
                        {component.name}
                      </Link>
                      <span className="discovery-meta">
                        {component.kind === 'PART'
                          ? t.identifiedPart
                          : t.concept}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">{t.comparePartNumber}</th>
                  {items.map(({ component }) => (
                    <td key={component.code}>
                      {component.partNumber ?? t.none}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">{t.validation}</th>
                  {items.map(({ component }) => (
                    <td key={component.code}>
                      <Validation status={component.validationStatus} />
                    </td>
                  ))}
                </tr>
                {attributes.map(({ key, attribute, columns, different }) => {
                  if (onlyDifferences && !different) return null
                  return (
                    <tr key={key} data-difference={different || undefined}>
                      <th scope="row">
                        {attribute.name}
                        {attribute.unit && (
                          <span className="discovery-meta">
                            {attribute.unit}
                          </span>
                        )}
                        {different && (
                          <span className="discovery-meta">
                            {t.compareDifference}
                          </span>
                        )}
                      </th>
                      {items.map(({ component }, index) => (
                        <td key={component.code}>
                          <ClaimCell
                            claims={columns[index] ?? []}
                            sources={sources.data?.items}
                          />
                        </td>
                      ))}
                    </tr>
                  )
                })}
                <tr>
                  <th scope="row">{t.source}</th>
                  {items.map(({ component }) => (
                    <td key={component.code}>
                      <Evidence
                        entry={component}
                        sources={sources.data?.items}
                      />
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">{t.compareCompatibility}</th>
                  {items.map(({ component }) => (
                    <td key={component.code}>
                      <ComparisonContext
                        component={component}
                        target={configuration}
                      />
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          {onlyDifferences &&
            attributes.length > 0 &&
            !attributes.some(({ different }) => different) && (
              <p className="discovery-state" role="status">
                {controls.noDifferences}
              </p>
            )}
          {byAttribute.size === 0 && (
            <p className="discovery-meta">{t.noClaims}</p>
          )}
          <p className="discovery-meta">{t.compareNoInterchange}</p>
        </section>
      </QueryState>
    </DiscoveryPage>
  )
}

export function GlossaryPage() {
  const t = useDiscoveryText()
  const [input, setInput] = useState('')
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(0)
  const terms = useCatalog('glossary', {
    q: filter,
    sort: 'name',
    page,
    size: 20,
  })
  const sources = useCatalog('sources', { size: 100 })
  return (
    <DiscoveryPage title={t.glossaryTitle} description={t.glossaryHelp}>
      <form
        className="discovery-actions glossary-search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          setFilter(input.trim())
          setPage(0)
        }}
      >
        <label className="discovery-field">
          {t.glossaryLabel}
          <input
            type="search"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={100}
          />
        </label>
        <button
          className="button discovery-outline discovery-control-action"
          type="submit"
        >
          <Search size={16} aria-hidden="true" />
          {t.search}
        </button>
      </form>
      <QueryState query={terms} empty={t.noTerm}>
        <section
          className="discovery-section glossary-results"
          aria-label={t.glossary}
        >
          <dl className="discovery-list">
            {terms.data?.items.map((entry) => (
              <div
                key={entry.recordId}
                className="discovery-row glossary-entry"
              >
                <dt>
                  {entry.name} <Validation status={entry.validationStatus} />
                </dt>
                <dd>
                  <p>{entry.definition}</p>
                  <Evidence entry={entry} sources={sources.data?.items} />
                </dd>
              </div>
            ))}
          </dl>
          {terms.data && (
            <Pagination
              page={page}
              size={terms.data.size}
              total={terms.data.totalElements}
              onPage={setPage}
            />
          )}
        </section>
      </QueryState>
    </DiscoveryPage>
  )
}
