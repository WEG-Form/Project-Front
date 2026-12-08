import { Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { usePreferences } from '../../app/PreferencesProvider'
import { w22Messages, w22ModelId } from '../../locales/w22Messages'
import { LoadedViewer } from './MotorViewer'
import type { LocalModel } from './model'

const localSelection = ':local-file'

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

export function CadLibrary() {
  const { locale, t } = usePreferences()
  const title = w22Messages[locale].title
  const [selection, setSelection] = useState(w22ModelId)
  const [w22, setW22] = useState<LocalModel>()
  const [failed, setFailed] = useState(false)
  const [asset, setAsset] = useState<LocalModel | null>(null)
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
      setStatus('idle')
    } catch {
      if (currentRequest.current === request) setStatus('error')
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    let release: (() => void) | undefined
    void (async () => {
      try {
        const [{ openEducationalModel, disposeModel }, { educationalW22 }] =
          await Promise.all([
            import('./localModel'),
            import('./educational/w22Asset'),
          ])
        const { entry, url } = educationalW22()
        const response = await fetch(url, {
          credentials: 'omit',
          redirect: 'error',
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(20000),
          ]),
        })
        const model = await openEducationalModel(
          await readBounded(response, entry.bytes),
          entry,
        )
        if (controller.signal.aborted) {
          disposeModel(model.root)
          return
        }
        release = () => disposeModel(model.root)
        setW22(model)
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    })()
    return () => {
      controller.abort()
      release?.()
    }
  }, [])

  const showLocal = selection === localSelection && asset !== null
  const model = showLocal ? asset : w22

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
          {asset ? (
            <div className="cad-toolbar">
              <label>
                {t.cadSelectModel}
                <select
                  value={selection}
                  onChange={(event) => {
                    setSelection(event.target.value)
                    if (status === 'error') setStatus('idle')
                  }}
                >
                  <option value={w22ModelId}>{title}</option>
                  <option value={localSelection}>{asset.fileName}</option>
                </select>
              </label>
            </div>
          ) : (
            <span className="cad-current-model">{title}</span>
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
      {!showLocal && failed && (
        <p className="asset-error" role="alert">
          {t.cadAssetError}
        </p>
      )}
      {!showLocal && !failed && !w22 && <p role="status">{t.loading}</p>}
      {model && <LoadedViewer key={model.root.uuid} asset={model} />}
    </section>
  )
}
