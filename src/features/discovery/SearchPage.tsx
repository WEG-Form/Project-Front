import { ArrowUpRight, Search } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useCatalog } from './api'
import type { SearchRow } from './api'
import {
  DiscoveryPage,
  Pagination,
  QueryState,
  useDiscoveryText,
} from './shared'

function useDebounce(value: string) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timeout = window.setTimeout(() => setDebounced(value), 250)
    return () => window.clearTimeout(timeout)
  }, [value])
  return debounced
}

function searchTerm(value: string) {
  return value
    .replace(/\p{Cc}/gu, '')
    .trim()
    .slice(0, 100)
}

function resultPath(entry: SearchRow) {
  const code = encodeURIComponent(entry.code)
  if (entry.type === 'component') return '/parts/' + code
  if (entry.type === 'product') return '/catalog/' + code
  if (entry.type === 'family') return '/catalog?family=' + code
  const selection = new URLSearchParams({ configuration: entry.code })
  if (entry.revision) selection.set('revision', entry.revision)
  return entry.product
    ? '/catalog/' + encodeURIComponent(entry.product) + '?' + selection
    : '/catalog?' + selection
}

function ResultSummary({ entry }: { entry: SearchRow }) {
  const t = useDiscoveryText()
  const type =
    entry.type === 'component'
      ? entry.kind === 'PART'
        ? t.identifiedPart
        : entry.kind === 'CONCEPT'
          ? t.concept
          : t.component
      : t[entry.type]
  return (
    <span className="search-result-summary">
      <strong>{entry.name}</strong>
      <span className="discovery-meta">
        {type} · <code>{entry.partNumber ?? entry.code}</code>
      </span>
    </span>
  )
}

function SearchForm({
  initial,
  onSubmit,
}: {
  initial: string
  onSubmit: (query: string) => void
}) {
  const t = useDiscoveryText()
  const navigate = useNavigate()
  const id = useId()
  const [draft, setDraft] = useState(initial)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  useEffect(() => setDraft(initial), [initial])
  const term = searchTerm(draft)
  const debounced = useDebounce(term)
  const suggest = open && term.length >= 2 && term === debounced
  const query = useCatalog('search', { q: debounced, size: 6 }, suggest)
  const options = suggest ? (query.data?.items ?? []) : []
  const expanded = open && term.length >= 2
  const chosen = options[active]

  function choose(entry: SearchRow) {
    setOpen(false)
    navigate(resultPath(entry))
  }

  return (
    <form
      className="discovery-search-form"
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        setOpen(false)
        if (chosen) choose(chosen)
        else onSubmit(term)
      }}
    >
      <div className="search-field">
        <label htmlFor={id}>{t.searchLabel}</label>
        <div className="search-field-input">
          <Search size={20} aria-hidden="true" />
          <input
            id={id}
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={expanded}
            aria-controls={expanded ? id + '-list' : undefined}
            aria-activedescendant={
              expanded && chosen ? id + '-option-' + active : undefined
            }
            autoComplete="off"
            maxLength={100}
            value={draft}
            placeholder={t.searchPlaceholder}
            onFocus={() => setOpen(true)}
            onBlur={() => {
              setOpen(false)
              setActive(-1)
            }}
            onChange={(event) => {
              setDraft(event.target.value)
              setOpen(true)
              setActive(-1)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setOpen(false)
                setActive(-1)
              } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault()
                setOpen(true)
                if (options.length)
                  setActive((index) =>
                    event.key === 'ArrowDown'
                      ? (index + 1) % options.length
                      : index <= 0
                        ? options.length - 1
                        : index - 1,
                  )
              }
            }}
          />
        </div>
        {expanded && (
          <div className="search-suggestions">
            <ul id={id + '-list'} role="listbox" aria-label={t.suggestions}>
              {options.map((entry, index) => (
                <li
                  key={entry.type + '-' + entry.recordId}
                  role="option"
                  id={id + '-option-' + index}
                  aria-selected={index === active}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => choose(entry)}
                >
                  <ResultSummary entry={entry} />
                </li>
              ))}
              {!options.length && (
                <li role="option" aria-disabled="true" aria-selected="false">
                  <span role="status">
                    {!suggest || query.loading
                      ? t.loading
                      : query.error
                        ? t.failed
                        : t.noSuggestions}
                  </span>
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
      <button
        className="button discovery-outline discovery-control-action"
        type="submit"
      >
        {t.search}
      </button>
    </form>
  )
}

const searchTypes = ['family', 'product', 'configuration', 'component'] as const

export function SearchPage() {
  const t = useDiscoveryText()
  const [params, setParams] = useSearchParams()
  const q = searchTerm(params.get('q') ?? '')
  const type = searchTypes.find((value) => value === params.get('type'))
  const parsed = Number(params.get('page') ?? 0)
  const page =
    Number.isInteger(parsed) && parsed >= 0 && parsed <= 10000 ? parsed : 0
  const results = useCatalog('search', { q, type, page, size: 10 }, Boolean(q))
  return (
    <DiscoveryPage title={t.searchTitle} description={t.searchHelp}>
      <SearchForm
        initial={q}
        onSubmit={(value) => setParams(value ? { q: value } : {})}
      />
      {q && (
        <section className="discovery-section search-results">
          <div className="discovery-section-heading">
            <h2>{t.results}</h2>
            <label className="discovery-field">
              {t.resultType}
              <select
                value={type ?? ''}
                onChange={(event) =>
                  setParams(
                    event.target.value
                      ? { q, type: event.target.value }
                      : { q },
                  )
                }
              >
                <option value="">{t.allTypes}</option>
                {searchTypes.map((value) => (
                  <option key={value} value={value}>
                    {t[value]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <QueryState query={results} empty={t.unknownResult}>
            <ul className="discovery-list">
              {results.data?.items.map((entry) => (
                <li
                  className="discovery-row"
                  key={entry.type + '-' + entry.recordId}
                >
                  <Link
                    className="discovery-result-link"
                    to={resultPath(entry)}
                  >
                    <ResultSummary entry={entry} />
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            {results.data && (
              <Pagination
                page={page}
                size={results.data.size}
                total={results.data.totalElements}
                onPage={(value) =>
                  setParams({
                    q,
                    ...(type ? { type } : {}),
                    page: String(value),
                  })
                }
              />
            )}
          </QueryState>
        </section>
      )}
    </DiscoveryPage>
  )
}
