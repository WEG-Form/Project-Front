import { w22ModelId } from '../../locales/w22Messages'
import { w60ModelId } from '../../locales/w60Messages'

async function readBounded(response: Response, limit: number) {
  if (!response.ok || !response.body)
    throw new Error('CAD resource unavailable')
  const reader = response.body.getReader()
  const bytes = new Uint8Array(limit)
  let used = 0
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done)
        return used === limit ? bytes.buffer : bytes.buffer.slice(0, used)
      if (chunk.value.byteLength > limit - used)
        throw new Error('CAD response exceeds limit')
      bytes.set(chunk.value, used)
      used += chunk.value.byteLength
    }
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}

async function sourceFor(id: string) {
  if (id === w22ModelId)
    return (await import('./educational/w22Asset')).educationalW22()
  if (id === w60ModelId)
    return (await import('./educational/w60Asset')).educationalW60()
  return (await import('./educational/itemAsset')).educationalItem(id)
}

export async function loadLibraryModel(id: string, signal: AbortSignal) {
  const [{ openEducationalModel, disposeModel }, { entry, url }] =
    await Promise.all([import('./localModel'), sourceFor(id)])
  const response = await fetch(url, {
    credentials: 'same-origin',
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
  })
  const model = await openEducationalModel(
    await readBounded(response, entry.bytes),
    entry,
  )
  if (signal.aborted) {
    disposeModel(model.root)
    signal.throwIfAborted()
  }
  return { model, dispose: () => disposeModel(model.root) }
}
