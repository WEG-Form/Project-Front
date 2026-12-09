import { usePreferences } from '../../app/PreferencesProvider'
import { inspectionMessages } from '../../locales/inspectionMessages'
import { libraryLabels } from '../../locales/libraryItems'
import {
  componentType,
  motorTypeMessages,
} from '../../locales/motorTypeMessages'
import { w60Messages, w60Part, w60Sources } from '../../locales/w60Messages'

export function W60Inspection({ id }: { id?: string }) {
  const { locale, t } = usePreferences()
  const labels = inspectionMessages[locale]
  const types = motorTypeMessages[locale]
  const motor = w60Messages[locale]
  const part = id ? w60Part(locale, id) : undefined
  const category = id ? componentType(id) : undefined
  const facts = part
    ? [
        [libraryLabels[locale].identify, part[2]],
        [labels.category, category && types.groups[category]],
        [labels.description, part[1]],
      ]
    : [
        [labels.family, 'W60'],
        [motor.type, types.induction],
        [motor.frame, '315G/F'],
        [motor.poles, '2'],
        [motor.cooling, motor.coolingValue],
        [t.mounting, motor.mountingValue],
        [motor.terminal, motor.terminalValue],
      ]

  return (
    <div className="inspection-details">
      <p className="inspection-classification">{labels.educational}</p>
      <dl>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p>{part ? labels.missing : motor.provenance}</p>
      <ul>
        <li>
          <a href={w60Sources.assembly}>{motor.assembly}</a>
        </li>
        {(!id || category === 'cooling') && (
          <li>
            <a href={w60Sources.airflow}>{motor.airflow}</a>
          </li>
        )}
        <li>
          <a href={w60Sources.catalog}>{motor.catalog}</a>
        </li>
        <li>
          <a href={w60Sources.manual}>{motor.manual}</a>
        </li>
        {!part && (
          <li>
            <a href={w60Sources.drawings}>{motor.drawings}</a>
          </li>
        )}
      </ul>
    </div>
  )
}
