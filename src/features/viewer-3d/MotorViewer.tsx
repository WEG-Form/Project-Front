import { Box, Info, Maximize2, Minimize2, PanelLeft, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { controlMessages } from '../../locales/controlMessages'
import { PanelResizeHandle } from './PanelResizeHandle'
import { usePreferences } from '../../app/PreferencesProvider'
import { inspectionMessages } from '../../locales/inspectionMessages'
import { viewerMessages } from '../../locales/viewerMessages'
import { w22ModelId, w22Part } from '../../locales/w22Messages'
import { w60ModelId, w60Part } from '../../locales/w60Messages'
import {
  componentType,
  motorTypeMessages,
} from '../../locales/motorTypeMessages'
import type {
  CameraAction,
  CameraCommand,
  LocalModel,
  NavigationMode,
} from './model'
import { W22Inspection } from './W22Inspection'
import { W60Inspection } from './W60Inspection'
import { ItemInspection } from './ItemInspection'
import {
  isItemId,
  itemIds,
  libraryItem,
  libraryLabels,
} from '../../locales/libraryItems'
import { ViewerCatalogPanel } from './ViewerCatalogPanel'
import { ViewerModes, ViewerTools } from './ViewerControls'
import type { ViewMode } from './ViewerControls'
import './viewer-engineering.css'

const MotorScene = lazy(() => import('./MotorScene'))

function toggle(current: ReadonlySet<string>, id: string) {
  const next = new Set(current)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

class ViewerBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFailure()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

export function LoadedViewer({
  asset,
  provenance,
  initialPart = null,
  frozen = false,
  onSettled,
}: {
  asset: LocalModel
  provenance?: ReactNode
  initialPart?: string | null
  frozen?: boolean
  onSettled?: () => void
}) {
  const { locale, resolvedTheme, t } = usePreferences()
  const labels = viewerMessages[locale]
  const inspection = inspectionMessages[locale]
  const controls = controlMessages[locale]
  const { capabilities } = asset
  const [selected, setSelected] = useState(initialPart)
  const [explosion, setExplosion] = useState(0)
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set())
  const [transparent, setTransparent] = useState<ReadonlySet<string>>(new Set())
  const [isolated, setIsolated] = useState<string | null>(null)
  const [panelOpen, setPanelOpen] = useState(true)
  const [infoOpen, setInfoOpen] = useState(true)
  const [partsWidth, setPartsWidth] = useState(224)
  const [infoWidth, setInfoWidth] = useState(288)
  const [navigation, setNavigation] = useState<NavigationMode>('orbit')
  const panelId = useId()
  const infoId = useId()
  const [fullscreen, setFullscreen] = useState(false)
  const [drawer, setDrawer] = useState<'part' | 'motor' | null>(null)
  const drawerId = useId()
  const drawerTitleId = useId()
  const motorDetailsButton = useRef<HTMLButtonElement>(null)
  const partDetailsButton = useRef<HTMLButtonElement>(null)
  const fullscreenTrigger = useRef<HTMLElement | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>(
    'loading',
  )
  const [command, setCommand] = useState<CameraCommand | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const onReady = useCallback(() => setStatus('ready'), [])
  const onFailure = useCallback(() => {
    setStatus('fallback')
    setPanelOpen(true)
  }, [])
  const educational = asset.educational
  const w22 = educational?.id === w22ModelId
  const w60 = educational?.id === w60ModelId
  const itemId = isItemId(educational?.id) ? educational.id : undefined
  const isMotor = w22 || w60 || itemIds.motors.some((id) => id === itemId)
  const item = itemId ? libraryItem(locale, itemId) : undefined
  const lesson = (id: string) =>
    w60 ? w60Part(locale, id) : w22 ? w22Part(locale, id) : item?.parts[id]
  const active = status === 'ready'
  useEffect(() => {
    if (status !== 'loading') onSettled?.()
  }, [onSettled, status])
  const typeGroups = motorTypeMessages[locale].groups
  const groups = isMotor
    ? Object.entries(typeGroups)
        .filter(([type]) =>
          asset.components.some(({ id }) => componentType(id) === type),
        )
        .map(([id, name]) => ({ id, name, parentId: undefined }))
    : (asset.cad?.engineering?.groups ?? [])

  useEffect(() => {
    const update = () =>
      setFullscreen(document.fullscreenElement === stage.current)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])

  async function changeFullscreen() {
    if (fullscreen) {
      if (document.fullscreenElement === stage.current)
        await document.exitFullscreen()
      setFullscreen(false)
      return
    }
    fullscreenTrigger.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    setDrawer(selected ? 'part' : null)
    setFullscreen(true)
    try {
      await stage.current?.requestFullscreen?.()
    } catch {
      // Keep the immersive viewport available when browser fullscreen is unavailable.
    }
  }

  useEffect(() => {
    if (!fullscreen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    stage.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.fullscreenElement)
        setFullscreen(false)
      if (event.key !== 'Tab') return
      const items = [
        ...(stage.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), select:not(:disabled), input:not(:disabled), a[href], summary',
        ) ?? []),
      ].filter((item) => item.getClientRects().length > 0)
      const first = items[0],
        last = items.at(-1)
      const focusOnStage =
        document.activeElement === stage.current ||
        !stage.current?.contains(document.activeElement)
      if (
        event.shiftKey &&
        (document.activeElement === first || focusOnStage)
      ) {
        event.preventDefault()
        last?.focus()
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || focusOnStage)
      ) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKey)
      fullscreenTrigger.current?.focus({ preventScroll: true })
    }
  }, [fullscreen])

  function control(action: CameraAction, targetId?: string) {
    setCommand((current) => ({
      action,
      targetId,
      sequence: (current?.sequence ?? 0) + 1,
    }))
  }

  function restore() {
    setHidden(new Set())
    setTransparent(new Set())
    setIsolated(null)
    setExplosion(0)
  }

  const clearSelection = useCallback(() => {
    setSelected(null)
    setDrawer((current) => (current === 'part' ? null : current))
    setInfoOpen(true)
  }, [])

  useEffect(() => {
    if (!selected) return
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented && !fullscreen)
        clearSelection()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [clearSelection, selected, fullscreen])

  function selectPart(id: string | null) {
    if (!id || id === selected) {
      if (selected) clearSelection()
      return
    }
    setSelected(id)
    if (fullscreen) setDrawer('part')
    if (isolated) setIsolated(id)
    setInfoOpen(true)
  }

  function isolate() {
    setIsolated(isolated ? null : selected)
  }

  function setMode(mode: ViewMode) {
    if (mode === 'assembled') restore()
    else if (mode === 'exploded') {
      setIsolated(null)
      setExplosion(1)
    } else if (mode === 'isolated') isolate()
    else {
      const target = isMotor ? 'housing' : selected
      if (target) setTransparent((current) => toggle(current, target))
    }
  }

  function componentList(parent?: string) {
    return (
      <ul>
        {asset.components
          .filter(
            ({ cad, id }) =>
              (isMotor ? componentType(id) : cad?.groupId) === parent,
          )
          .map(({ id, name }) => (
            <li key={id}>
              <button
                type="button"
                aria-pressed={selected === id}
                onClick={() => selectPart(id)}
              >
                <span>{lesson(id)?.[0] || name || t.mesh + ' ' + id}</span>
                {hidden.has(id) && <small>{labels.hidden}</small>}
                {isolated && isolated !== id && !hidden.has(id) && (
                  <small>{labels.isolatedHidden}</small>
                )}
                {transparent.has(id) && <small>{labels.transparent}</small>}
              </button>
            </li>
          ))}
        {groups
          .filter(({ parentId }) => parentId === parent)
          .map(({ id, name }) => (
            <li className="viewer-group" key={id}>
              <span>{name}</span>
              {componentList(id)}
            </li>
          ))}
      </ul>
    )
  }

  const componentName = (id: string | null) => {
    const component = asset.components.find((entry) => entry.id === id)
    return (
      (id && lesson(id)?.[0]) ||
      component?.name ||
      item?.name ||
      inspection.overview
    )
  }

  function inspectionContent(id: string | null, headingInDrawer = false) {
    const part = asset.components.find((entry) => entry.id === id)?.cad
    const educationalPart = educational?.components.find(
      (entry) => entry.id === id,
    )
    const inspectionTitle = componentName(id)
    return (
      <>
        {!headingInDrawer && (
          <h4 className="inspection-title">{inspectionTitle}</h4>
        )}
        {w22 && (
          <W22Inspection
            id={educationalPart?.id}
            concept={educationalPart?.concept}
          />
        )}
        {w60 && <W60Inspection id={educationalPart?.id} />}
        {itemId && <ItemInspection itemId={itemId} partId={id} />}
        {part && (
          <div className="cad-component-help">
            <h4>{t.cadTechnical}</h4>
            <dl>
              <div>
                <dt>{labels.envelope}</dt>
                <dd>
                  {part.dimensionsMm
                    .map((value) =>
                      new Intl.NumberFormat(locale, {
                        maximumFractionDigits: 2,
                      }).format(value),
                    )
                    .join(' × ')}{' '}
                  mm
                </dd>
              </div>
              {part.technical.map((fact) => (
                <div key={fact.key}>
                  <dt>{fact.key === 'mounting' ? t.mounting : fact.key}</dt>
                  <dd>
                    <a href={fact.sourceUrl}>{fact.value}</a>
                  </dd>
                </div>
              ))}
            </dl>
            {!capabilities.verifiedMeasurements && <p>{labels.measurements}</p>}
          </div>
        )}
        {!asset.cad && !educational && (
          <p className="inspection-details">
            {id
              ? inspection.unavailable
              : inspection.file + ' · ' + asset.fileName}
          </p>
        )}
        {asset.cad && <ViewerCatalogPanel cad={asset.cad} component={part} />}
        {!id && provenance}
      </>
    )
  }

  function closeDrawer() {
    const trigger = drawer === 'part' ? partDetailsButton : motorDetailsButton
    setDrawer(null)
    trigger.current?.focus({ preventScroll: true })
  }

  const modeControls = (
    <ViewerModes
      capabilities={capabilities}
      hasSelection={Boolean(selected || isolated)}
      canIsolateSelection={Boolean(
        isolated || (selected && !hidden.has(selected)),
      )}
      status={status}
      assembled={!explosion && !isolated && !transparent.size && !hidden.size}
      explosion={explosion}
      isolated={isolated !== null}
      transparent={transparent.size > 0}
      transparentHousing={isMotor}
      setMode={setMode}
      setExplosion={setExplosion}
    />
  )

  return (
    <section
      className="viewer-layout viewer-engineering"
      style={
        {
          '--parts-size': `${partsWidth}px`,
          '--info-size': `${infoWidth}px`,
        } as CSSProperties
      }
      data-asset-classification={educational?.classification}
      data-asset-id={educational?.id}
      data-asset-revision={educational?.revision}
      data-panel={panelOpen ? 'open' : 'closed'}
      data-info-panel={infoOpen ? 'open' : 'closed'}
      aria-label={t.cadHomeTitle}
    >
      <div className="viewer-topbar">
        <button
          type="button"
          aria-expanded={panelOpen}
          aria-controls={panelId}
          onClick={() => setPanelOpen((current) => !current)}
        >
          <PanelLeft size={17} aria-hidden="true" />
          {labels.panel}
        </button>
        <button
          type="button"
          aria-expanded={infoOpen}
          aria-controls={infoId}
          onClick={() => setInfoOpen((current) => !current)}
        >
          <Info size={17} aria-hidden="true" />
          {labels.modelInfo}
        </button>
        {selected && (
          <button
            className="viewer-clear"
            type="button"
            onClick={clearSelection}
          >
            <X size={17} aria-hidden="true" />
            {inspection.clear}
          </button>
        )}
      </div>
      <div className="viewer-card">
        {!asset.cad && !educational && (
          <header className="viewer-header">
            <div className="viewer-title">
              <span className="viewer-icon">
                <Box size={21} aria-hidden="true" />
              </span>
              <div>
                <h3>{asset.fileName}</h3>
                <p>{t.filePreview}</p>
              </div>
            </div>
          </header>
        )}
        <div
          ref={stage}
          className="viewer-stage"
          tabIndex={-1}
          data-fullscreen={fullscreen}
          data-model-status={status}
          data-selected={selected ?? ''}
          data-explosion={explosion}
          data-hidden={[...hidden].join(' ')}
          data-transparent={[...transparent].join(' ')}
          data-isolated={isolated ?? ''}
        >
          <div className="viewer-grid" aria-hidden="true" />
          {status !== 'fallback' && (
            <div
              className="viewer-canvas"
              data-navigation={navigation}
              aria-hidden="true"
            >
              <ViewerBoundary onFailure={onFailure}>
                <Suspense fallback={null}>
                  <MotorScene
                    frozen={frozen}
                    asset={asset}
                    selected={selected}
                    theme={resolvedTheme}
                    command={command}
                    navigation={navigation}
                    explosion={explosion}
                    hidden={hidden}
                    transparent={transparent}
                    isolated={isolated}
                    onSelect={selectPart}
                    onReady={onReady}
                    onFailure={onFailure}
                  />
                </Suspense>
              </ViewerBoundary>
            </div>
          )}
          {active && (
            <ViewerTools
              capabilities={capabilities}
              navigation={navigation}
              setNavigation={setNavigation}
              control={control}
              fullscreen={fullscreen}
              changeFullscreen={() => void changeFullscreen()}
            />
          )}
          {fullscreen && (
            <>
              <div className="fullscreen-inspection-controls">
                <button
                  type="button"
                  ref={motorDetailsButton}
                  aria-expanded={drawer === 'motor'}
                  aria-controls={drawerId}
                  onClick={() => setDrawer(drawer === 'motor' ? null : 'motor')}
                >
                  <Info size={16} aria-hidden="true" />
                  {item && !isMotor
                    ? libraryLabels[locale].assembly
                    : inspection.motorTab}
                </button>
                {selected && (
                  <button
                    type="button"
                    ref={partDetailsButton}
                    aria-expanded={drawer === 'part'}
                    aria-controls={drawerId}
                    onClick={() => setDrawer(drawer === 'part' ? null : 'part')}
                  >
                    {inspection.partTab}
                  </button>
                )}
              </div>
              <section
                id={drawerId}
                className="fullscreen-inspection"
                aria-labelledby={drawer ? drawerTitleId : undefined}
                hidden={!drawer}
              >
                {drawer && (
                  <div className="fullscreen-inspection-wipe" key={drawer}>
                    <header>
                      <h3 id={drawerTitleId}>
                        {drawer === 'part'
                          ? componentName(selected)
                          : componentName(null)}
                      </h3>
                      <button
                        type="button"
                        aria-label={inspection.closeDetails}
                        onClick={closeDrawer}
                      >
                        <X size={18} aria-hidden="true" />
                      </button>
                    </header>
                    <div className="fullscreen-inspection-body">
                      {inspectionContent(
                        drawer === 'part' ? selected : null,
                        true,
                      )}
                    </div>
                  </div>
                )}
              </section>
              <div className="fullscreen-modes">{modeControls}</div>
            </>
          )}
          <p className="stage-hint" role="status">
            {active ? (
              <>
                <span className="viewer-mouse-hint">
                  {navigation === 'orbit' ? t.hint : labels.panHint}
                </span>
                <span className="viewer-touch-hint">
                  {navigation === 'orbit' ? labels.touchHint : labels.panHint}
                </span>
              </>
            ) : status === 'loading' ? (
              t.loading
            ) : (
              t.fallback
            )}
          </p>
        </div>
        {!fullscreen && modeControls}
        {status === 'fallback' &&
          asset.cad &&
          asset.cad.engineering?.accuracy !== 'synthetic' && (
            <div className="viewer-toolbar">
              <Link to="/catalog">{labels.catalog}</Link>
              <a href={asset.cad.source.catalogUrl}>{t.cadSource}</a>
            </div>
          )}
      </div>
      <aside
        className="component-panel"
        id={panelId}
        hidden={!panelOpen}
        aria-label={asset.cad || educational ? t.cadComponents : t.components}
      >
        <header className="viewer-panel-header">
          <h3>{asset.cad || educational ? t.cadComponents : t.components}</h3>
          <button
            type="button"
            aria-label={`${controls.collapse} ${t.cadComponents}`}
            onClick={() => setPanelOpen(false)}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <PanelResizeHandle
          label={`${controls.resize} ${t.cadComponents}`}
          value={partsWidth}
          onChange={setPartsWidth}
          side="left"
        />
        {asset.cad?.engineering?.accuracy === 'synthetic' && (
          <p className="cad-component-help">{labels.synthetic}</p>
        )}
        {(capabilities.assemblySelection || capabilities.componentSelection) &&
          componentList()}
        {asset.cad && !capabilities.componentSelection && (
          <p className="cad-component-help">
            {asset.components.length === 1 ? t.cadFlatBody : t.cadNoSeparation}
          </p>
        )}
        {active && selected && (
          <div className="viewer-toolbar viewer-part-tools">
            <button
              type="button"
              disabled={
                hidden.has(selected) ||
                Boolean(isolated && isolated !== selected)
              }
              onClick={() => control('fit', selected)}
            >
              {labels.focus}
            </button>
            {capabilities.isolation && (
              <button
                type="button"
                disabled={!isolated && hidden.has(selected)}
                aria-pressed={isolated !== null}
                onClick={isolate}
              >
                {isolated ? labels.unisolate : labels.isolate}
              </button>
            )}
            {capabilities.visibility && (
              <button
                type="button"
                disabled={isolated === selected}
                aria-pressed={hidden.has(selected)}
                onClick={() =>
                  setHidden((current) => toggle(current, selected))
                }
              >
                {hidden.has(selected) ? labels.show : labels.hide}
              </button>
            )}
            {capabilities.transparency && (
              <button
                type="button"
                aria-pressed={transparent.has(selected)}
                onClick={() =>
                  setTransparent((current) => toggle(current, selected))
                }
              >
                {labels.transparency}
              </button>
            )}
          </div>
        )}
        {active &&
          (hidden.size > 0 ||
            isolated ||
            transparent.size > 0 ||
            explosion > 0) && (
            <button className="viewer-restore" type="button" onClick={restore}>
              {labels.restore}
            </button>
          )}
      </aside>
      <aside
        className="viewer-inspection"
        data-expanded={infoWidth > 288}
        hidden={!infoOpen}
        data-open={infoOpen}
        aria-label={inspection.title}
      >
        <PanelResizeHandle
          label={`${controls.resize} ${inspection.title}`}
          value={infoWidth}
          onChange={setInfoWidth}
          side="right"
        />
        <header className="inspection-header viewer-panel-header">
          <h3>{inspection.title}</h3>
          <button
            type="button"
            aria-label={`${infoWidth > 288 ? controls.reduce : controls.expand} ${inspection.title}`}
            title={infoWidth > 288 ? controls.reduce : controls.expand}
            onClick={() => setInfoWidth(infoWidth > 288 ? 288 : 400)}
          >
            {infoWidth > 288 ? (
              <Minimize2 size={16} aria-hidden="true" />
            ) : (
              <Maximize2 size={16} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            aria-label={`${controls.collapse} ${inspection.title}`}
            onClick={() => setInfoOpen(false)}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className="viewer-info" id={infoId} hidden={!infoOpen}>
          {infoOpen && !fullscreen && inspectionContent(selected)}
          {infoOpen && !fullscreen && selected && provenance}
        </div>
      </aside>
    </section>
  )
}
