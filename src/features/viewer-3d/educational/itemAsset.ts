import type { ItemId } from '../../../locales/libraryItems'
import { educationalEntry } from './w22Asset'

const manifests = import.meta.glob<Parameters<typeof educationalEntry>[0]>(
  './items/*.json',
  { import: 'default' },
)

export async function educationalItem(id: ItemId) {
  const load = manifests[`./items/${id}.json`]
  if (!load) throw new Error('Missing inspection item manifest')
  return {
    entry: educationalEntry(await load()),
    url: new URL(`./items/${id}.glb`, import.meta.url).href,
  }
}
