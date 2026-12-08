import {
  ArrowUpRight,
  BookOpen,
  ClipboardList,
  Globe2,
  Layers3,
  Monitor,
  Moon,
  Search,
  Sun,
} from 'lucide-react'
import {
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { usePreferences } from './PreferencesProvider'
import { locales, themes } from './preferences'
import {
  explodedView,
  w22Catalog,
  wegCadLibrary,
  wegProduct,
} from './references'
import { PageScrollbar } from './PageScrollbar'
import { CatalogAccess } from '../features/discovery/CatalogAccess'
import {
  catalogAuthorization,
  hostedCatalog,
  staticViewer,
  subscribeCatalogSession,
} from '../features/discovery/catalogSession'
import { catalogAccessMessages } from '../locales/catalogAccessMessages'
import { CadLibrary } from '../features/viewer-3d/CadLibrary'
import {
  ProductCatalog,
  ProductDetails,
} from '../features/discovery/ProductPages'
import {
  GuidedIdentification,
  PartDetails,
  PartsExplorer,
} from '../features/discovery/PartPages'
import {
  ComparisonPage,
  GlossaryPage,
} from '../features/discovery/ReferencePages'
import { SearchPage } from '../features/discovery/SearchPage'
import { discoveryMessages } from '../locales/discoveryMessages'
import '../features/discovery/discovery.css'

function PreferenceSelect<Value extends string>({
  label,
  value,
  items,
  onChange,
  icon,
}: {
  label: string
  value: Value
  items: ReadonlyArray<{ value: Value; label: string }>
  onChange: (value: Value) => void
  icon: ReactNode
}) {
  return (
    <label className="preference">
      {icon}
      <select
        aria-label={label}
        value={value}
        onChange={(event) => {
          const item = items.find(
            ({ value }) => value === event.currentTarget.value,
          )
          if (item) onChange(item.value)
        }}
      >
        {items.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function Header({ showCatalogAccess }: { showCatalogAccess: boolean }) {
  const { t, locale, theme, changeLocale, changeTheme } = usePreferences()
  const discovery = discoveryMessages[locale]
  const ThemeIcon = { system: Monitor, light: Sun, dark: Moon }[theme]

  return (
    <header className="app-header">
      <div className="wrap header-inner">
        <Link to="/" className="brand">
          {!hostedCatalog && !staticViewer && (
            <img
              className="weg-logo"
              src="/weg.png"
              alt="WEG"
              width={122}
              height={85}
            />
          )}
          <span className="wordmark">Form</span>{' '}
          <span className="brand-label">{t.brand}</span>
        </Link>
        {!staticViewer && (
          <nav className="main-nav" aria-label={t.brand}>
            <NavLink to="/" end>
              {t.home}
            </NavLink>
            <NavLink to="/catalog">{discovery.catalog}</NavLink>
            <NavLink to="/scope" aria-label={t.scope}>
              <span className="primary-nav-full">{t.scope}</span>
              <span className="primary-nav-short">{discovery.scopeShort}</span>
            </NavLink>
            <NavLink
              className="global-search-link"
              to="/search"
              aria-label={discovery.search}
              title={discovery.search}
            >
              <Search size={19} aria-hidden="true" />
            </NavLink>
          </nav>
        )}
        <div className="preferences">
          {showCatalogAccess && <CatalogAccess />}
          <PreferenceSelect
            label={t.language}
            value={locale}
            onChange={changeLocale}
            icon={<Globe2 size={17} aria-hidden="true" />}
            items={locales.map((value) => ({
              value,
              label: value === 'pt-BR' ? 'PT-BR' : 'EN-US',
            }))}
          />
          <PreferenceSelect
            label={t.theme}
            value={theme}
            onChange={changeTheme}
            icon={<ThemeIcon size={17} aria-hidden="true" />}
            items={themes.map((value) => ({ value, label: t[value] }))}
          />
        </div>
      </div>
    </header>
  )
}

function ProductReference() {
  const { t } = usePreferences()
  const specifications = [
    [t.power, wegProduct.power],
    [t.frame, wegProduct.frame],
    [t.poles, wegProduct.poles],
    [t.mounting, wegProduct.mounting],
  ]
  return (
    <section className="reference-card" aria-label={t.referenceProduct}>
      <div className="reference-card-content">
        <p className="eyebrow">
          <span className="eyebrow-rule" />
          {t.referenceProduct}
        </p>
        <h2>{wegProduct.name}</h2>
        <p className="product-code">
          {t.productCode} {wegProduct.code}
        </p>
        <dl className="product-specifications">
          {specifications.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <ul className="reference-list product-source-links">
        {[
          [t.supplierCatalog, wegProduct.url],
          [t.modelSource, explodedView],
          [t.cadLibrary, wegCadLibrary],
        ].map(([label, href]) => (
          <li key={href}>
            <a href={href}>
              {label}
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Home() {
  const { t } = usePreferences()
  return (
    <div className="wrap home-page cad-workspace" data-enter>
      <CadLibrary />
      <details className="workspace-references" id="motor-references">
        <summary>{t.motorReferences}</summary>
        <ProductReference />
      </details>
    </div>
  )
}

function ScopeItems() {
  const { t } = usePreferences()
  const items = [
    { title: t.catalog, body: t.catalogBody, Icon: Layers3 },
    { title: t.parts, body: t.partsBody, Icon: ClipboardList },
    { title: t.references, body: t.referencesBody, Icon: BookOpen },
  ]
  return (
    <ul className="scope-items">
      {items.map(({ title, body, Icon }) => (
        <li key={title}>
          <Icon className="scope-icon" size={22} aria-hidden="true" />
          <div>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Scope() {
  const { t } = usePreferences()
  return (
    <div className="wrap inner-page">
      <header className="page-heading">
        <div className="eyebrow">
          <span className="eyebrow-rule" />
          {t.foundation}
        </div>
        <h1>{t.scopeTitle}</h1>
        <p>{t.scopeIntro}</p>
      </header>
      <section className="page-section">
        <h2>{t.nextTitle}</h2>
        <ScopeItems />
      </section>
      <section className="page-section">
        <h2>{t.publicData}</h2>
        <ul className="reference-list">
          <li>
            <a href={w22Catalog}>
              {t.officialCatalog}
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </li>
          <li>
            <a href={explodedView}>
              {t.modelSource}
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </li>
        </ul>
      </section>
    </div>
  )
}

function ExplorerRedirect() {
  const { search, hash } = useLocation()
  return <Navigate replace to={{ pathname: '/', search, hash }} />
}

export function App() {
  const { t, locale } = usePreferences()
  const { pathname } = useLocation()
  const authorization = useSyncExternalStore(
    subscribeCatalogSession,
    catalogAuthorization,
  )
  const catalogLocked =
    hostedCatalog &&
    !authorization &&
    /^\/(catalog|parts|search|identify|compare|glossary)(\/|$)/.test(pathname)
  const previousPath = useRef(pathname)
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    main.current?.focus()
  }, [pathname])

  return (
    <div className="app" data-workspace={pathname === '/'}>
      <a className="skip-link" href="#main">
        {t.skip}
      </a>
      <Header
        showCatalogAccess={hostedCatalog && !catalogLocked && !staticViewer}
      />
      <main id="main" tabIndex={-1} ref={main}>
        {staticViewer ? (
          <Home />
        ) : catalogLocked ? (
          <section className="wrap inner-page">
            <h1>{catalogAccessMessages[locale].heading}</h1>
            <p>{catalogAccessMessages[locale].locked}</p>
            <CatalogAccess labeled />
          </section>
        ) : (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/explorer" element={<ExplorerRedirect />} />
            <Route path="/scope" element={<Scope />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/catalog" element={<ProductCatalog />} />
            <Route path="/catalog/:code" element={<ProductDetails />} />
            <Route path="/parts" element={<PartsExplorer />} />
            <Route path="/parts/:code" element={<PartDetails />} />
            <Route path="/identify" element={<GuidedIdentification />} />
            <Route path="/compare" element={<ComparisonPage />} />
            <Route path="/glossary" element={<GlossaryPage />} />
            <Route
              path="*"
              element={
                <div className="wrap inner-page">
                  <h1>{t.notFound}</h1>
                  <Link to="/">{t.back}</Link>
                </div>
              }
            />
          </Routes>
        )}
      </main>
      <footer className="app-footer">
        <div className="wrap footer-inner">
          <span className="footer-brand">FORM</span>
          <span>{t.projectFoot}</span>
        </div>
      </footer>
      <PageScrollbar />
    </div>
  )
}
