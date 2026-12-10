import { catalogAssets } from '../../locales/catalogLibrary'
import {
  conceptModelIds,
  isVariantId,
  variantSource,
  w22Reference,
} from '../../locales/catalogVariants'
import { w22ModelId } from '../../locales/w22Messages'
import { w60ModelId } from '../../locales/w60Messages'

const productModels: Readonly<Record<string, string>> = {
  '10291694': 'w21xdb-b3',
  '11407136': 'w21xdb-b3',
  '12217866': 'w22-b5',
  '12218852': 'w22-educational',
  '12218853': 'w22-educational',
  '12674982': 'w01-tefc',
  '12808933': 'w01-odp',
  '12981436': 'w50-tefc',
  '13000947': 'w21xdb-b35',
  '13002042': 'w21xdb-b34',
  '13002371': 'w21xdb-b14',
  '13008107': 'w50-tefc',
  '13010364': 'w22-brake-b5',
  '13692380': 'w22-b3',
  '14796992': 'w01-tefc',
  '16166691': 'w60-wpii-educational',
  '16174907': 'w60-ic611',
  '17731915': 'shark-washdown',
  '17732059': 'shark-washdown',
  '18049139': 'w23-sync-b3',
  '18051394': 'w23-sync-b3',
}

const w22Components: Readonly<Record<string, string>> = {
  'w22-housing': 'housing',
  'w22-wound-stator': 'stator',
  'w22-rotor': 'rotor',
  'w22-shaft': 'shaft',
  'w22-front-bearing': 'front-bearing',
  'w22-rear-bearing': 'rear-bearing',
  'w22-front-cover': 'front-cover',
  'w22-rear-cover': 'rear-cover',
  'w22-fan': 'fan',
  'w22-fan-cover': 'fan-cover',
  'w22-terminal-box': 'terminal-box',
  'w22-terminal-box-lid': 'terminal-lid',
}

const w60Reference =
  'https://static.weg.net/medias/downloadcenter/h07/he0/WEG-w60-three-phase-induction-motor-50084225-brochure-english-web.pdf#page=32'
const w22Diagram = w22Reference + '#page=48'
const componentModels = {
  'w21xdb-frame': ['w21xdb-b3', 'housing'],
  'w21xdb-terminal-box': ['w21xdb-b3', 'terminal-box'],
  'w50-finned-frame': ['w50-tefc', 'housing'],
  'w22-brake-disc': ['w22-brake-b5', 'brake'],
  'w22-brake-coil': ['w22-brake-b5', 'brake'],
  'w60-air-heat-exchanger': ['w60-ic611', 'heat-exchanger'],
  'w01-rolled-frame': ['w01-tefc', 'housing'],
  'shark-housing': ['shark-washdown', 'housing'],
  'w23-sync-frame': ['w23-sync-b3', 'housing'],
  'w12-fan': ['w12-w63', 'fan'],
  'w12-fan-cover': ['w12-w63', 'fan-cover'],
  'jet-pump-run-capacitor': ['jet-pump-w56c', 'run-capacitor'],
} as const
export type CatalogModel = {
  item: string
  part?: string
  source: string
  familyStudy: boolean
}

export function catalogModel(code: string): CatalogModel | undefined {
  const direct = Object.entries(catalogAssets).find(
    ([, asset]) => asset.code === code,
  )
  if (direct)
    return { item: direct[0], source: direct[1].source, familyStudy: false }
  if (Object.hasOwn(productModels, code)) {
    const item = productModels[code]!
    return {
      item,
      familyStudy: true,
      source: isVariantId(item)
        ? variantSource(item)
        : item === w60ModelId
          ? w60Reference
          : w22Diagram,
    }
  }
  if (Object.hasOwn(w22Components, code))
    return {
      item: w22ModelId,
      part: w22Components[code],
      source: w22Diagram,
      familyStudy: true,
    }
  if (Object.hasOwn(componentModels, code)) {
    const [item, part] = componentModels[code as keyof typeof componentModels]
    const source = isVariantId(item)
      ? variantSource(item)
      : catalogAssets[item].source
    return { item, part, source, familyStudy: true }
  }
  if (code === 'w22-terminal-board')
    return { item: 'six-terminal-block', source: w22Diagram, familyStudy: true }
  const concept = conceptModelIds.find((id) => id === code)
  if (concept)
    return { item: concept, source: variantSource(concept), familyStudy: true }
}
