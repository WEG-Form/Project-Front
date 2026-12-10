import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { usePreferences } from '../../app/PreferencesProvider'
import { discoveryMessages } from '../../locales/discoveryMessages'
import { safeSourceUrl, useCatalog } from './api'
import type { CatalogQuery, ClaimRow, EvidenceRow, SourceRow } from './api'

export function useDiscoveryText() {
  return discoveryMessages[usePreferences().locale]
}

export function CatalogResult({
  to,
  name,
  summary,
  note,
}: {
  to: string
  name: string
  summary: string
  note?: string
}) {
  return (
    <li className="discovery-row">
      <Link to={to} className="discovery-result-link">
        <span className="search-result-summary">
          <strong>{name}</strong>
          <span className="discovery-meta">{summary}</span>
          {note && <span className="discovery-meta">{note}</span>}
        </span>
        <ArrowRight size={18} aria-hidden="true" />
      </Link>
    </li>
  )
}

export function DiscoveryPage({
  title,
  description,
  children,
  back,
}: {
  title: string
  description?: string
  children: ReactNode
  back?: { to: string; label: string }
}) {
  const t = useDiscoveryText()
  const titleId = useId()
  const links = [
    ['/catalog', t.products],
    ['/parts', t.parts],
    ['/identify', t.identify],
    ['/compare', t.compare],
    ['/glossary', t.glossary],
  ] as const
  return (
    <section className="wrap discovery-page" aria-labelledby={titleId}>
      <nav className="discovery-subnav" aria-label={t.menu}>
        {links.map(([to, label]) => (
          <NavLink key={to} to={to}>
            {label}
          </NavLink>
        ))}
      </nav>
      <div data-enter>
        <header className="page-heading discovery-heading">
          {back && (
            <Link className="discovery-back discovery-link" to={back.to}>
              <ArrowLeft size={16} aria-hidden="true" /> {back.label}
            </Link>
          )}
          <h1 id={titleId}>{title}</h1>
          {description && <p>{description}</p>}
        </header>
        {children}
      </div>
    </section>
  )
}

export function QueryState<T>({
  query,
  empty,
  children,
}: {
  query: CatalogQuery<T>
  empty?: string
  children: ReactNode
}) {
  const t = useDiscoveryText()
  if (query.loading)
    return (
      <p className="discovery-state" role="status">
        {t.loading}
      </p>
    )
  if (query.error)
    return (
      <div className="discovery-state discovery-error">
        <p role="alert">{t.failed}</p>
        <button
          className="button discovery-outline"
          type="button"
          onClick={query.retry}
        >
          {t.retry}
        </button>
      </div>
    )
  if (
    query.data &&
    typeof query.data === 'object' &&
    'items' in query.data &&
    Array.isArray(query.data.items) &&
    query.data.items.length === 0
  ) {
    return (
      <p role="status" className="discovery-state">
        {empty ?? t.empty}
      </p>
    )
  }
  return query.data ? children : null
}

export function Pagination({
  page,
  size,
  total,
  onPage,
}: {
  page: number
  size: number
  total: number
  onPage: (page: number) => void
}) {
  const t = useDiscoveryText()
  const pages = Math.ceil(total / size)
  if (pages <= 1) return null
  return (
    <nav className="discovery-pagination" aria-label={t.pagination}>
      <button
        className="button discovery-outline"
        type="button"
        disabled={page <= 0}
        onClick={() => onPage(page - 1)}
      >
        {t.previous}
      </button>
      <span role="status">
        {t.page} {page + 1} {t.of} {pages}
      </span>
      <button
        className="button discovery-outline"
        type="button"
        disabled={page + 1 >= pages}
        onClick={() => onPage(page + 1)}
      >
        {t.next}
      </button>
    </nav>
  )
}

export function Validation({ status }: { status?: string | null }) {
  const t = useDiscoveryText()
  const label =
    status && Object.hasOwn(t.statuses, status)
      ? t.statuses[status as keyof typeof t.statuses]
      : t.statuses.UNKNOWN
  return (
    <span
      className="discovery-validation"
      data-validation={status ?? 'UNKNOWN'}
    >
      {label}
    </span>
  )
}

export function Evidence({
  entry,
  sources,
}: {
  entry: EvidenceRow
  sources?: readonly SourceRow[]
}) {
  const t = useDiscoveryText()
  const source = sources?.find((row) => row.code === entry.source)
  const href = safeSourceUrl(entry.sourceUrl ?? source?.sourceUrl, entry.page)
  const label =
    entry.documentCode ?? source?.documentCode ?? entry.source ?? entry.document
  const revision = entry.documentRevision ?? source?.revision
  const metadata = [
    label,
    revision && t.revision + ' ' + revision,
    entry.page && t.pageLabel + ' ' + entry.page,
    entry.locator,
  ]
    .filter(Boolean)
    .join(' · ')
  if (!href && !metadata)
    return <span className="discovery-meta">{t.noEvidence}</span>
  return (
    <span className="discovery-evidence">
      {href ? (
        <a
          className="discovery-link"
          href={href}
          target="_blank"
          rel="noreferrer"
        >
          {source?.name ?? t.source}
          <ArrowUpRight size={13} aria-hidden="true" />
        </a>
      ) : null}
      {metadata && <span className="discovery-meta">{metadata}</span>}
    </span>
  )
}

export function ClaimValue({ claim }: { claim: ClaimRow }) {
  const { locale } = usePreferences()
  const t = useDiscoveryText()
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 8 })
  if (claim.valueNumber == null) {
    const value = claim.valueText
    const translation =
      value && t.catalogValues[claim.code as keyof typeof t.catalogValues]
    return (
      <>
        {(translation && Object.hasOwn(translation, value)
          ? (translation as Record<string, string>)[value]
          : value) ?? t.none}
      </>
    )
  }
  const value = number.format(claim.valueNumber)
  const tolerance = [
    claim.toleranceMinus != null && '−' + number.format(claim.toleranceMinus),
    claim.tolerancePlus != null && '+' + number.format(claim.tolerancePlus),
  ]
    .filter(Boolean)
    .join(' / ')
  return (
    <>
      {[
        value,
        tolerance && '(' + tolerance + ')',
        claim.unit === 'count' ? '' : claim.unit,
      ]
        .filter(Boolean)
        .join(' ')}
    </>
  )
}

export function InlineGlossary({
  code,
  label,
}: {
  code: string
  label: string
}) {
  const [open, setOpen] = useState(false)
  const t = useDiscoveryText()
  const query = useCatalog('glossary', { code }, open)
  return (
    <details
      className="discovery-term"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>{label}</summary>
      <QueryState query={query} empty={t.noTerm}>
        <p>{query.data?.items[0]?.definition}</p>
      </QueryState>
    </details>
  )
}

export function ClaimTable({
  claims,
  sources,
  showRowEvidence = true,
}: {
  claims: readonly ClaimRow[]
  sources?: readonly SourceRow[]
  showRowEvidence?: boolean
}) {
  const t = useDiscoveryText()
  if (claims.length === 0) return <p className="discovery-meta">{t.noClaims}</p>
  return (
    <div
      className="discovery-table-wrap"
      role="region"
      aria-label={t.characteristic}
      tabIndex={0}
    >
      <table className="discovery-table">
        <thead>
          <tr>
            <th scope="col">{t.characteristic}</th>
            <th scope="col">{t.value}</th>
            <th scope="col">{t.validation}</th>
            {showRowEvidence && <th scope="col">{t.source}</th>}
          </tr>
        </thead>
        <tbody>
          {claims.map((claim) => (
            <tr key={claim.recordId}>
              <th scope="row">
                {claim.code === 'mounting' ? (
                  <InlineGlossary
                    code="mounting-arrangement"
                    label={claim.name}
                  />
                ) : (
                  claim.name
                )}
              </th>
              <td>
                <ClaimValue claim={claim} />
              </td>
              <td>
                <Validation status={claim.validationStatus} />
              </td>
              {showRowEvidence && (
                <td>
                  <Evidence entry={claim} sources={sources} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
