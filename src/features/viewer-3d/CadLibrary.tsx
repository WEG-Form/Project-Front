import { Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { viewerMessages } from '../../locales/viewerMessages'
import { w22Messages, w22ModelId } from '../../locales/w22Messages'
import { parseCadIndex } from './manifest'
import { usePreferences } from '../../app/PreferencesProvider'
import { motorFamilyReferences } from '../../app/references'
import { LoadedViewer } from './MotorViewer'
import type { CadEntry, LocalModel } from './model'

const localSelection = ':local-file'

const endpoint = '/api/cad'

type CatalogState = { models: CadEntry[] } | 'loading' | 'error'

async function request(path: string, signal: AbortSignal) {
  return fetch(path, {
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
  })
}

async function readBounded(response: Response, limit: number) {
  if (!response.ok || !response.body)
    throw new Error('CAD resource unavailable')
  const reader = response.body.getReader()
  const bytes = new Uint8Array(limit)
  let used = 0
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done)
        return used === limit ? bytes.buffer : bytes.buffer.slice(0, used)
      if (chunk.value.byteLength > limit - used)
        throw new Error('CAD response exceeds limit')
      bytes.set(chunk.value, used)
      used += chunk.value.byteLength
    }
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}

function CatalogSelection({ entry }: { entry: CadEntry | typeof w22ModelId }) {
  const { locale, t } = usePreferences()
  const labels = viewerMessages[locale]
  const cad = typeof entry === 'string' ? undefined : entry
  const [asset, setAsset] = useState<LocalModel | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let activeModel: LocalModel | undefined
    let dispose: ((model: LocalModel['root']) => void) | undefined
    void (async () => {
      try {
        const { openCatalogModel, openEducationalModel, disposeModel } =
          await import('./localModel')
        dispose = disposeModel
        let model: LocalModel
        if (typeof entry === 'string') {
          const { educationalW22 } = await import('./educational/w22Asset')
          const { entry: w22Entry, url } = educationalW22(
            new URLSearchParams(window.location.search).get('w22') ===
              'baseline',
          )
          const response = await request(url, controller.signal)
          model = await openEducationalModel(
            await readBounded(response, w22Entry.bytes),
            w22Entry,
          )
        } else {
          const response = await request(
            endpoint + '/' + encodeURIComponent(entry.id) + '/model.glb',
            controller.signal,
          )
          model = await openCatalogModel(
            await readBounded(response, entry.bytes),
            entry,
          )
        }
        if (controller.signal.aborted) {
          disposeModel(model.root)
          return
        }
        activeModel = model
        setAsset(model)
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    })()
    return () => {
      controller.abort()
      if (activeModel) dispose?.(activeModel.root)
    }
  }, [entry])

  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const appearanceReference = cad && motorFamilyReferences[cad.family]
  const size = cad?.dimensionsMm
    .map((value) => number.format(value))
    .join(' × ')
  const provenance =
    cad && cad.engineering?.accuracy !== 'synthetic' ? (
      <details className="cad-provenance">
        <summary>{t.cadDetails}</summary>
        <p>
          {t.cadLibraryIntro} {t.cadFinish}
        </p>
        <dl>
          {appearanceReference && (
            <div>
              <dt>{t.cadAppearanceReference}</dt>
              <dd>
                <a href={appearanceReference}>{t.cadFamilyPhotos}</a>
              </dd>
            </div>
          )}
          <div>
            <dt>{t.cadModelType}</dt>
            <dd>{cad.family}</dd>
          </div>
          {cad.mounting && (
            <div>
              <dt>{t.mounting}</dt>
              <dd>{cad.mounting}</dd>
            </div>
          )}
          <div>
            <dt>{labels.envelope}</dt>
            <dd>{size} mm</dd>
          </div>
          <div>
            <dt>{t.cadSource}</dt>
            <dd>
              <a href={cad.source.catalogUrl}>{cad.name}</a>
            </dd>
          </div>
          <div>
            <dt>{t.cadSourceFile}</dt>
            <dd>
              <a href={cad.source.downloadUrl}>{cad.source.stepFile}</a>
            </dd>
          </div>
          <div>
            <dt>{t.cadRetrievedAt}</dt>
            <dd>
              {new Intl.DateTimeFormat(locale, {
                dateStyle: 'medium',
                timeZone: 'America/Sao_Paulo',
              }).format(new Date(cad.source.archiveRetrievedAt))}
            </dd>
          </div>
          <div>
            <dt>STEP SHA-256</dt>
            <dd>
              <code>{cad.source.stepSha256}</code>
            </dd>
          </div>
          <div>
            <dt>GLB SHA-256</dt>
            <dd>
              <code>{cad.glbSha256}</code>
            </dd>
          </div>
        </dl>
      </details>
    ) : undefined
  return (
    <>
      {failed && (
        <p className="asset-error" role="alert">
          {t.cadAssetError} <Link to="/catalog">{labels.catalog}</Link>
        </p>
      )}
      {!failed && !asset && <p role="status">{t.loading}</p>}
      {asset ? (
        <LoadedViewer asset={asset} provenance={provenance} />
      ) : (
        provenance
      )}
    </>
  )
}

export function CadLibrary() {
  const { locale, t } = usePreferences()
  const [catalog, setCatalog] = useState<CatalogState>('loading')
  const [selection, setSelection] = useState<string>()
  const [asset, setAsset] = useState<LocalModel | null>(null)
  const [revision, setRevision] = useState(0)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const currentRequest = useRef(0)

  useEffect(
    () => () => {
      currentRequest.current += 1
    },
    [],
  )

  useEffect(
    () => () => {
      if (asset)
        void import('./localModel').then(({ disposeModel }) =>
          disposeModel(asset.root),
        )
    },
    [asset],
  )

  async function open(file: File) {
    const request = ++currentRequest.current
    setStatus('loading')
    try {
      const { openLocalModel, disposeModel } = await import('./localModel')
      const next = await openLocalModel(file)
      if (currentRequest.current !== request) {
        disposeModel(next.root)
        return
      }
      setAsset(next)
      setSelection(localSelection)
      setRevision(request)
      setStatus('idle')
    } catch {
      if (currentRequest.current === request) setStatus('error')
    }
  }

  const models = typeof catalog === 'object' ? catalog.models : undefined
  const entry = models?.find(({ id }) => id === selection) ?? models?.[0]
  const showLocal = selection === localSelection && asset !== null
  const selected = selection === w22ModelId ? w22ModelId : entry

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const response = await request(endpoint, controller.signal)
        if (!response.ok) throw new Error('CAD catalog unavailable')
        const bytes = await readBounded(response, 1024 * 1024)
        const { models } = parseCadIndex(
          JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)),
        )
        const visible = models.filter(
          (model) => model.engineering?.access !== 'restricted',
        )
        if (visible.length === 0) throw new Error('CAD catalog is empty')
        if (!controller.signal.aborted) setCatalog({ models: visible })
      } catch {
        if (!controller.signal.aborted) setCatalog('error')
      }
    })()
    return () => controller.abort()
  }, [])

  return (
    <section
      id="cad-library"
      className="cad-library"
      aria-labelledby="cad-heading"
      tabIndex={-1}
    >
      <header className="cad-library-header">
        <h1 id="cad-heading">{t.cadHomeTitle}</h1>
        <div className="cad-library-actions">
          {models && (
            <div className="cad-toolbar">
              <label>
                {t.cadSelectModel}
                <select
                  value={
                    showLocal
                      ? localSelection
                      : typeof selected === 'string'
                        ? selected
                        : selected?.id
                  }
                  onChange={(event) => {
                    setSelection(event.target.value)
                    if (status === 'error') setStatus('idle')
                  }}
                >
                  {models.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                  <option value={w22ModelId}>
                    {w22Messages[locale].title}
                  </option>
                  {asset && (
                    <option value={localSelection}>{asset.fileName}</option>
                  )}
                </select>
              </label>
            </div>
          )}
          <label className="file-control button cad-import">
            <Upload size={17} aria-hidden="true" />
            {t.chooseFile}
            <input
              type="file"
              accept=".glb,model/gltf-binary"
              aria-label={t.chooseFile}
              aria-describedby="asset-help"
              disabled={status === 'loading'}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0]
                event.currentTarget.value = ''
                if (file) void open(file)
              }}
            />
          </label>
          <span className="sr-only" id="asset-help">
            {t.assetHelp}
          </span>
        </div>
      </header>
      {status === 'loading' && <p role="status">{t.loading}</p>}
      {status === 'error' && (
        <p className="asset-error" role="alert">
          {t.fileError}
        </p>
      )}
      {showLocal && <LoadedViewer asset={asset} key={`local-${revision}`} />}
      {!showLocal && catalog === 'loading' && (
        <p role="status">{t.cadLoading}</p>
      )}
      {!showLocal && status !== 'error' && catalog === 'error' && (
        <p role="alert" className="asset-error">
          {t.cadUnavailable}{' '}
          <Link to="/catalog">{viewerMessages[locale].catalog}</Link>
        </p>
      )}
      {!showLocal && selected && (
        <CatalogSelection
          key={typeof selected === 'string' ? selected : selected.id}
          entry={selected}
        />
      )}
    </section>
  )
}
