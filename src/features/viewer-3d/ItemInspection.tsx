import { usePreferences } from '../../app/PreferencesProvider'
import { inspectionMessages } from '../../locales/inspectionMessages'
import {
  libraryItems,
  libraryLabels,
  itemSources,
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
  const item = libraryItems[locale][itemId]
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
        <div>
          <dt>{labels.description}</dt>
          <dd>{part?.[1] ?? item.description}</dd>
        </div>
      </dl>
      <a href={itemSources[itemId]}>{item.reference}</a>
    </div>
  )
}
