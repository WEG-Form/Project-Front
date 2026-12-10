import { usePreferences } from '../../app/PreferencesProvider'
import { Link } from 'react-router-dom'
import { catalogAssets } from '../../locales/catalogLibrary'
import { isVariantId, variantSource } from '../../locales/catalogVariants'
import { inspectionMessages } from '../../locales/inspectionMessages'
import {
  libraryItem,
  libraryLabels,
  itemSources,
  isCatalogAsset,
  type ItemId,
} from '../../locales/libraryItems'

export function ItemInspection({
  itemId,
  partId,
}: {
  itemId: ItemId
  partId: string | null
}) {
  const { locale } = usePreferences()
  const labels = inspectionMessages[locale]
  const item = libraryItem(locale, itemId)
  const part = partId ? item.parts[partId] : undefined
  return (
    <div className="inspection-details">
      <p className="inspection-classification">{labels.educational}</p>
      <dl>
        <div>
          <dt>
            {part
              ? libraryLabels[locale].assembly
              : libraryLabels[locale].identify}
          </dt>
          <dd>{part ? item.name : item.identify}</dd>
        </div>
        {(part || item.description) && (
          <div>
            <dt>{labels.description}</dt>
            <dd>{part?.[1] ?? item.description}</dd>
          </div>
        )}
      </dl>
      <a
        href={
          isCatalogAsset(itemId)
            ? catalogAssets[itemId].source
            : isVariantId(itemId)
              ? variantSource(itemId)
              : itemSources[itemId]
        }
      >
        {item.reference}
      </a>
      {isCatalogAsset(itemId) && (
        <p>
          <Link
            to={catalogAssets[itemId].path + '/' + catalogAssets[itemId].code}
          >
            {libraryLabels[locale].catalogRecord}
          </Link>
        </p>
      )}
    </div>
  )
}
