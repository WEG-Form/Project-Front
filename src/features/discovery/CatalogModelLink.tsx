import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Box, ChevronDown } from 'lucide-react'
import { usePreferences } from '../../app/PreferencesProvider'
import { libraryLabels } from '../../locales/libraryItems'
import { LoadedViewer } from '../viewer-3d/MotorViewer'
import { loadLibraryModel } from '../viewer-3d/libraryModel'
import type { LocalModel } from '../viewer-3d/model'
import { catalogModel, type CatalogModel } from './catalogModel'

export function CatalogModelLink({ code }: { code: string }) {
  const { locale } = usePreferences()
  const model = catalogModel(code)
  if (!model) return null
  const params = new URLSearchParams({ item: model.item })
  if (model.part) params.set('part', model.part)
  return (
    <Link className="discovery-link" to={'/?' + params + '#cad-library'}>
      {libraryLabels[locale].openModel}
    </Link>
  )
}

function EmbeddedModel({ item, part }: CatalogModel) {
  const { t, locale } = usePreferences()
  const [model, setModel] = useState<LocalModel | null>()
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    let dispose: (() => void) | undefined
    loadLibraryModel(item, controller.signal).then(
      (asset) => {
        if (controller.signal.aborted) {
          asset.dispose()
          return
        }
        dispose = asset.dispose
        setModel(asset.model)
      },
      () => {
        if (!controller.signal.aborted) setModel(null)
      },
    )
    return () => {
      controller.abort()
      dispose?.()
    }
  }, [item, attempt])
  if (model === null)
    return (
      <div className="cad-swap-error" role="alert">
        <p>{t.cadAssetError}</p>
        <button
          className="button discovery-outline"
          type="button"
          onClick={() => {
            setModel(undefined)
            retry((value) => value + 1)
          }}
        >
          {libraryLabels[locale].retry}
        </button>
      </div>
    )
  return model ? (
    <LoadedViewer asset={model} initialPart={part} />
  ) : (
    <p className="discovery-state" role="status">
      {t.loading}
    </p>
  )
}

export function CatalogModelPreview({ code }: { code: string }) {
  const { locale } = usePreferences()
  const text = libraryLabels[locale]
  const model = catalogModel(code)
  const [open, setOpen] = useState(false)
  if (!model) return null
  return (
    <section className="discovery-section catalog-model-preview">
      <h2>{text.visualInspection}</h2>
      <p className="discovery-meta">
        {model.familyStudy ? text.familyStudy : text.educationalStudy}
      </p>
      <div className="catalog-model-actions">
        <button
          className="button discovery-outline"
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Box aria-hidden="true" size={16} />
          {open ? text.hidePreview : text.showPreview}
          <ChevronDown aria-hidden="true" size={16} />
        </button>
        <CatalogModelLink code={code} />
        <a className="discovery-link" href={model.source}>
          {text.visualSource}
        </a>
      </div>
      {open && (
        <EmbeddedModel key={model.item + (model.part ?? '')} {...model} />
      )}
    </section>
  )
}
