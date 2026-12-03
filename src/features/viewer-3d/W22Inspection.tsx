import { Link } from 'react-router-dom'
import { usePreferences } from '../../app/PreferencesProvider'
import { inspectionMessages } from '../../locales/inspectionMessages'
import {
  w22FamilyPoster,
  w22Messages,
  w22Part,
} from '../../locales/w22Messages'
import { useCatalog } from '../discovery/api'
import type { ComponentRow } from '../discovery/api'
import { Evidence } from '../discovery/shared'

const regions: Record<string, string> = {
  housing: 'motor-core',
  stator: 'motor-core',
  rotor: 'motor-core',
  shaft: 'motor-core',
  'front-bearing': 'drive-end',
  'rear-bearing': 'non-drive-end',
  'front-cover': 'drive-end',
  'rear-cover': 'non-drive-end',
  fan: 'non-drive-end',
  'fan-cover': 'non-drive-end',
  'terminal-box': 'terminal-area',
  'terminal-lid': 'terminal-area',
}

export function W22Inspection({
  id,
  concept,
}: {
  id?: string
  concept?: string | null
}) {
  const { locale, t } = usePreferences()
  const labels = inspectionMessages[locale]
  const education = w22Messages[locale]
  const alternateLocale = locale === 'pt-BR' ? 'en-US' : 'pt-BR'
  const lesson = id ? w22Part(locale, id) : undefined
  const alternateLesson = id ? w22Part(alternateLocale, id) : undefined
  const relatedAssembly = id === 'terminal-lid'

  const family = useCatalog(
    'families',
    { code: 'w22', status: 'VERIFIED' },
    !id,
  ).data?.items.find((row) => row.code === 'w22')
  const query = { code: concept ?? undefined, status: 'VERIFIED' }
  const current = useCatalog('components', query, Boolean(concept))
  const alternate = useCatalog(
    'components',
    { ...query, locale: alternateLocale },
    Boolean(concept),
  )
  function verifiedConcept(row: ComponentRow) {
    return (
      row.code === concept &&
      row.kind === 'CONCEPT' &&
      row.family === 'w22' &&
      row.validationStatus === 'VERIFIED'
    )
  }
  const record = current.data?.items.find(verifiedConcept)
  const otherName = alternate.data?.items.find(verifiedConcept)?.name
  const category = useCatalog(
    'component-categories',
    { code: record?.category },
    Boolean(record),
  ).data?.items.find((row) => row.code === record?.category)
  const source = useCatalog(
    'sources',
    { code: record?.source ?? undefined, status: 'VERIFIED' },
    Boolean(record?.source),
  ).data?.items.filter(
    (row) => row.code === record?.source && row.validationStatus === 'VERIFIED',
  )
  const regionCode = id ? regions[id] : undefined
  const region = useCatalog(
    'regions',
    { code: regionCode },
    Boolean(regionCode),
  ).data?.items.find((row) => row.code === regionCode)
  const driveSide =
    regionCode === 'drive-end'
      ? labels.driveEnd
      : regionCode === 'non-drive-end'
        ? labels.nonDriveEnd
        : undefined

  return (
    <div className="inspection-details">
      <p className="inspection-classification">{labels.educational}</p>
      {lesson ? (
        <>
          <dl>
            <div>
              <dt>{labels.name}</dt>
              <dd>{(!relatedAssembly && record?.name) || lesson[0]}</dd>
            </div>
            {alternateLesson && (
              <div>
                <dt>{labels.alternate}</dt>
                <dd lang={alternateLocale}>
                  {(!relatedAssembly && otherName) || alternateLesson[0]}
                </dd>
              </div>
            )}
            {category && !relatedAssembly && (
              <div>
                <dt>{labels.category}</dt>
                <dd>{category.name}</dd>
              </div>
            )}
            {region && (
              <div>
                <dt>{labels.region}</dt>
                <dd>{[region.name, driveSide].filter(Boolean).join(' · ')}</dd>
              </div>
            )}
            <div>
              <dt>{labels.description}</dt>
              <dd>{lesson[1]}</dd>
            </div>
            <div>
              <dt>{labels.validation}</dt>
              <dd>
                {current.loading
                  ? t.loading
                  : record
                    ? relatedAssembly
                      ? labels.related
                      : labels.documented
                    : current.error
                      ? labels.unavailable
                      : labels.noConcept}
              </dd>
            </div>
          </dl>
          <p className="inspection-muted">{labels.missing}</p>
          {record && (
            <div className="inspection-references">
              <h4>{labels.evidence}</h4>
              <Evidence entry={record} sources={source} />
              <Link to={'/parts/' + encodeURIComponent(record.code)}>
                {education.concept}
              </Link>
            </div>
          )}
        </>
      ) : (
        <>
          <p>{education.status}</p>
          {family && (
            <Link to="/catalog?family=w22">
              {labels.family} · {family.name}
            </Link>
          )}
        </>
      )}
      <a href={w22FamilyPoster} target="_blank" rel="noreferrer">
        {education.reference}
      </a>
    </div>
  )
}
