import type { Coordinates, EducationalEntry } from '../model'
import studio from './w22-studio.json'

function coordinates(values: number[]): Coordinates {
  if (values.length !== 3 || !values.every(Number.isFinite))
    throw new Error('Invalid educational model coordinates')
  return [values[0]!, values[1]!, values[2]!]
}

export function educationalEntry(
  source: Omit<typeof studio, 'components'> & {
    components: (Omit<(typeof studio.components)[number], 'concept'> & {
      concept: string | null
    })[]
  },
): EducationalEntry {
  return {
    ...source,
    classification: 'EDUCATIONAL',
    components: source.components.map(({ originalTransform, ...part }) => {
      const { position, quaternion, scale } = originalTransform
      const [x, y, z, w] = quaternion
      if (quaternion.length !== 4 || !quaternion.every(Number.isFinite))
        throw new Error('Invalid educational model rotation')
      return {
        ...part,
        spread: coordinates(part.spread),
        originalTransform: {
          position: coordinates(position),
          scale: coordinates(scale),
          quaternion: [x!, y!, z!, w!],
        },
      }
    }),
  }
}

export function educationalW22() {
  return {
    entry: educationalEntry(studio),
    url: new URL('./w22-studio.glb', import.meta.url).href,
  }
}
