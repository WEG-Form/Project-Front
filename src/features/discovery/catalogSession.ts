export const hostedCatalog = import.meta.env.VITE_FORM_HOSTED_CATALOG === '1'
export const catalogRequiresPassword =
  hostedCatalog && import.meta.env.VITE_FORM_CATALOG_REQUIRE_PASSWORD === '1'
const listeners = new Set<() => void>()
let authorization: string | undefined

export function subscribeCatalogSession(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function catalogAuthorization() {
  return authorization
}

export function setCatalogAuthorization(value?: string) {
  if (authorization === value) return
  authorization = value
  listeners.forEach((listener) => listener())
}
