import { Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { usePreferences } from '../../app/PreferencesProvider'
import { motorTypeMessages } from '../../locales/motorTypeMessages'
import { w22ModelId } from '../../locales/w22Messages'
import { w60ModelId } from '../../locales/w60Messages'
import { LoadedViewer } from './MotorViewer'
import type { LocalModel } from './model'

const localSelection = ':local-file'
type Selection = typeof w22ModelId | typeof w60ModelId | typeof localSelection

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
  const types = motorTypeMessages[locale]
  const [selection, setSelection] = useState<Selection>(w22ModelId)
  const [educational, setEducational] = useState<LocalModel | null>()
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
      setEducational(undefined)
      setSelection(localSelection)
      setStatus('idle')
    } catch {
      if (currentRequest.current === request) setStatus('error')
    }
  }

  useEffect(() => {
    if (selection === localSelection) return
    const controller = new AbortController()
    let release: (() => void) | undefined
    void (async () => {
      try {
        const [{ openEducationalModel, disposeModel }, { entry, url }] =
          await Promise.all([
            import('./localModel'),
            selection === w60ModelId
              ? import('./educational/w60Asset').then(({ educationalW60 }) =>
                  educationalW60(),
                )
              : import('./educational/w22Asset').then(({ educationalW22 }) =>
                  educationalW22(),
                ),
          ])
        const response = await fetch(url, {
          credentials: 'same-origin',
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
        setEducational(model)
      } catch {
        if (!controller.signal.aborted) setEducational(null)
      }
    })()
    return () => {
      controller.abort()
      release?.()
    }
  }, [selection])

  const showLocal = selection === localSelection && asset !== null
  const model = showLocal ? asset : educational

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
          <div className="cad-toolbar">
            <label>
              {types.configuration}
              <select
                aria-label={types.configuration}
                value={selection}
                onChange={(event) => {
                  currentRequest.current += 1
                  setEducational(undefined)
                  setSelection(event.target.value as Selection)
                  setStatus('idle')
                }}
              >
                <optgroup label={types.induction}>
                  <option value={w22ModelId}>{types.w22}</option>
                  <option value={w60ModelId}>{types.w60}</option>
                </optgroup>
                {asset && (
                  <option value={localSelection}>{asset.fileName}</option>
                )}
              </select>
            </label>
          </div>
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
      {!showLocal && educational === null && (
        <p className="asset-error" role="alert">
          {t.cadAssetError}
        </p>
      )}
      {!showLocal && educational === undefined && (
        <p role="status">{t.loading}</p>
      )}
      {model && <LoadedViewer key={model.root.uuid} asset={model} />}
    </section>
  )
}
