import { Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePreferences } from '../../app/PreferencesProvider'
import {
  isItemId,
  itemIds,
  libraryItems,
  libraryLabels,
  type ItemId,
} from '../../locales/libraryItems'
import { motorTypeMessages } from '../../locales/motorTypeMessages'
import { w22ModelId } from '../../locales/w22Messages'
import { w60ModelId } from '../../locales/w60Messages'
import { LoadedViewer } from './MotorViewer'
import type { LocalModel } from './model'
import './library-browser.css'

const localSelection = ':local-file'
type Selection =
  | typeof w22ModelId
  | typeof w60ModelId
  | typeof localSelection
  | ItemId

const categories = { motors: [w22ModelId, w60ModelId], ...itemIds } as const

async function loadAsset(selection: Exclude<Selection, typeof localSelection>) {
  if (isItemId(selection)) {
    const { educationalItem } = await import('./educational/itemAsset')
    return educationalItem(selection)
  }
  if (selection === w60ModelId) {
    const { educationalW60 } = await import('./educational/w60Asset')
    return educationalW60()
  }
  const { educationalW22 } = await import('./educational/w22Asset')
  return educationalW22()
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

export function CadLibrary({
  motorReferences,
}: {
  motorReferences: ReactNode
}) {
  const { locale, t } = usePreferences()
  const types = motorTypeMessages[locale]
  const library = libraryLabels[locale]
  const [params, setParams] = useSearchParams()
  const [loaded, setLoaded] = useState<{
    id: Selection
    signal: AbortSignal
    value: LocalModel | null
  }>()
  const [asset, setAsset] = useState<LocalModel | null>(null)
  const requested = params.get('item')
  const selection: Selection =
    (requested === localSelection && asset !== null) ||
    requested === w60ModelId ||
    isItemId(requested)
      ? requested
      : w22ModelId
  const category = isItemId(selection)
    ? itemIds.parts.some((id) => id === selection)
      ? 'parts'
      : 'products'
    : 'motors'
  const educational =
    loaded?.id === selection && !loaded.signal.aborted
      ? loaded.value
      : undefined
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const currentRequest = useRef(0)

  function choose(id: Selection) {
    currentRequest.current += 1
    setStatus('idle')
    if (id === selection) return
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (id === w22ModelId) next.delete('item')
        else next.set('item', id)
        return next
      },
      { preventScrollReset: true },
    )
  }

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
      choose(localSelection)
    } catch {
      if (currentRequest.current === request) setStatus('error')
    }
  }

  useEffect(() => {
    currentRequest.current += 1
    setStatus('idle')
    if (selection === localSelection) return
    const controller = new AbortController()
    let release: (() => void) | undefined
    void (async () => {
      try {
        const [{ openEducationalModel, disposeModel }, { entry, url }] =
          await Promise.all([import('./localModel'), loadAsset(selection)])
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
        setLoaded({ id: selection, signal: controller.signal, value: model })
      } catch {
        if (!controller.signal.aborted)
          setLoaded({ id: selection, signal: controller.signal, value: null })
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
        <div className="library-heading">
          <h1 id="cad-heading">{t.cadHomeTitle}</h1>
          <div
            role="group"
            aria-label={library.categories}
            className="library-categories"
          >
            {(['motors', 'parts', 'products'] as const).map((key) => (
              <button
                type="button"
                key={key}
                aria-pressed={category === key}
                onClick={() => {
                  if (category !== key) choose(categories[key][0])
                }}
              >
                {library[key]}
              </button>
            ))}
          </div>
        </div>
        <div className="cad-library-actions">
          <div className="cad-toolbar">
            <label>
              {category === 'motors' ? types.configuration : library.item}
              <select
                aria-label={
                  category === 'motors' ? types.configuration : library.item
                }
                value={selection}
                onChange={(event) => choose(event.target.value as Selection)}
              >
                {category === 'motors' ? (
                  <optgroup label={types.induction}>
                    <option value={w22ModelId}>{types.w22}</option>
                    <option value={w60ModelId}>{types.w60}</option>
                  </optgroup>
                ) : (
                  itemIds[category].map((id) => (
                    <option key={id} value={id}>
                      {libraryItems[locale][id].name}
                    </option>
                  ))
                )}
                {category === 'motors' && asset && (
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
      {(selection === w22ModelId || showLocal) && motorReferences}
    </section>
  )
}
