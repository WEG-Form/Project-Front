import { LoaderCircle, Upload } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePreferences } from '../../app/PreferencesProvider'
import {
  isItemId,
  itemIds,
  libraryItem,
  libraryLabels,
  type ItemId,
} from '../../locales/libraryItems'
import { variantMotorIds } from '../../locales/catalogVariants'
import { motorTypeMessages } from '../../locales/motorTypeMessages'
import { w22ModelId } from '../../locales/w22Messages'
import { w60ModelId } from '../../locales/w60Messages'
import { LoadedViewer } from './MotorViewer'
import { loadLibraryModel } from './libraryModel'
import type { LocalModel } from './model'
import './library-browser.css'

const localSelection = ':local-file'
type Selection =
  | typeof w22ModelId
  | typeof w60ModelId
  | typeof localSelection
  | ItemId

const categories = {
  ...itemIds,
  motors: [w22ModelId, w60ModelId, ...itemIds.motors],
} as const

type ModelSlot = {
  id: Selection
  model: LocalModel
  dispose: () => void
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
  const [visible, setVisible] = useState<ModelSlot>()
  const [candidate, setCandidate] = useState<ModelSlot>()
  const [local, setLocal] = useState<ModelSlot>()
  const [failedSelection, setFailedSelection] = useState<Selection>()
  const [attempt, retry] = useState(0)
  const allocated = useRef(new Set<ModelSlot>())
  const asset = local?.model
  const requested = params.get('item')
  const selection: Selection =
    (requested === localSelection && asset !== null) ||
    requested === w60ModelId ||
    isItemId(requested)
      ? requested
      : w22ModelId
  const category = itemIds.parts.some((id) => id === selection)
    ? 'parts'
    : itemIds.products.some((id) => id === selection)
      ? 'products'
      : 'motors'
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const currentRequest = useRef(0)

  function choose(id: Selection) {
    currentRequest.current += 1
    setStatus('idle')
    if (id === selection) return
    setFailedSelection(undefined)
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (id === w22ModelId) next.delete('item')
        else next.set('item', id)
        next.delete('part')
        return next
      },
      { preventScrollReset: true },
    )
  }

  useEffect(() => {
    const owned = allocated.current
    return () => {
      currentRequest.current += 1
      for (const slot of owned) slot.dispose()
      owned.clear()
    }
  }, [])

  useEffect(() => {
    const owned = allocated.current
    for (const slot of owned) {
      if (slot === visible || slot === candidate || slot === local) continue
      slot.dispose()
      owned.delete(slot)
    }
  }, [visible, candidate, local])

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
      const slot = {
        id: localSelection,
        model: next,
        dispose: () => disposeModel(next.root),
      } as const
      allocated.current.add(slot)
      setLocal(slot)
      choose(localSelection)
    } catch {
      if (currentRequest.current === request) setStatus('error')
    }
  }

  const shown =
    visible?.id === selection &&
    (selection !== localSelection || visible === local)
  const alreadyVisible = useEffectEvent((id: Selection) => visible?.id === id)
  useEffect(() => {
    currentRequest.current += 1
    setStatus('idle')
    setFailedSelection(undefined)
    setCandidate(undefined)
    if (selection === localSelection || alreadyVisible(selection)) return

    const controller = new AbortController()
    loadLibraryModel(selection, controller.signal).then(
      (loaded) => {
        if (controller.signal.aborted) {
          loaded.dispose()
          return
        }
        const slot = { id: selection, ...loaded }
        allocated.current.add(slot)
        setCandidate(slot)
      },
      () => {
        if (!controller.signal.aborted) setFailedSelection(selection)
      },
    )
    return () => controller.abort()
  }, [selection, attempt])

  const failed = failedSelection === selection
  const pending =
    !shown && !failed
      ? selection === localSelection
        ? local
        : candidate?.id === selection
          ? candidate
          : undefined
      : undefined
  const busy = status === 'loading' || (!shown && !failed)
  const displayed = visible?.id ?? selection
  const slots = visible
    ? pending
      ? [visible, pending]
      : [visible]
    : pending
      ? [pending]
      : []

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
                  <>
                    <optgroup label={types.induction}>
                      <option value={w22ModelId}>{types.w22}</option>
                      <option value={w60ModelId}>{types.w60}</option>
                      <option value="w12-w63">
                        {libraryItem(locale, 'w12-w63').name}
                      </option>
                      {variantMotorIds
                        .filter((id) => id !== 'w23-sync-b3')
                        .map((id) => (
                          <option key={id} value={id}>
                            {libraryItem(locale, id).name}
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label={types.synchronous}>
                      <option value="w23-sync-b3">
                        {libraryItem(locale, 'w23-sync-b3').name}
                      </option>
                    </optgroup>
                    <optgroup label={types.singlePhase}>
                      <option value="jet-pump-w56c">
                        {libraryItem(locale, 'jet-pump-w56c').name}
                      </option>
                    </optgroup>
                  </>
                ) : (
                  itemIds[category].map((id) => (
                    <option key={id} value={id}>
                      {libraryItem(locale, id).name}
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
      {status === 'error' && (
        <p className="asset-error" role="alert">
          {t.fileError}
        </p>
      )}
      {failed && (
        <div className="cad-swap-error" role="alert">
          <p>{t.cadAssetError}</p>
          <button
            type="button"
            className="button discovery-outline"
            onClick={() => {
              setFailedSelection(undefined)
              retry((value) => value + 1)
            }}
          >
            {library.retry}
          </button>
        </div>
      )}
      <div
        className="cad-swap"
        data-busy={busy}
        data-retained={Boolean(visible)}
      >
        <div className="cad-swap-content" inert={busy} aria-busy={busy}>
          {slots.map((slot) => (
            <div
              className="cad-swap-pane"
              data-staging={Boolean(visible && slot !== visible)}
              key={slot.model.root.uuid}
            >
              <LoadedViewer
                asset={slot.model}
                initialPart={
                  slot.model.components.find(
                    ({ id }) => id === params.get('part'),
                  )?.id
                }
                frozen={slot === visible && busy}
                onSettled={
                  slot === pending ? () => setVisible(slot) : undefined
                }
              />
            </div>
          ))}
        </div>
        {busy && (
          <div className="cad-swap-progress" role="status">
            <LoaderCircle aria-hidden="true" size={24} />
            <span>{t.loading}</span>
          </div>
        )}
      </div>
      {(displayed === w22ModelId || displayed === localSelection) &&
        motorReferences}
    </section>
  )
}
