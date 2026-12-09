import { educationalEntry } from './w22Asset'
import w60 from './w60-wpii.json'

export function educationalW60() {
  return {
    entry: educationalEntry(w60),
    url: new URL('./w60-wpii.glb', import.meta.url).href,
  }
}
