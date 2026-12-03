export const themes = ['system', 'light', 'dark'] as const
export const locales = ['pt-BR', 'en-US'] as const
export type ThemePreference = (typeof themes)[number]
export type Locale = (typeof locales)[number]
export const systemThemeQuery = '(prefers-color-scheme: dark)'

export function readPreference(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function storePreference(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // The preference remains active for the current session.
  }
}

export function readTheme(): ThemePreference {
  const theme = readPreference('form.theme')
  return theme === 'dark' || theme === 'light' ? theme : 'system'
}

export function readLocale(): Locale {
  return readPreference('form.locale') === 'en-US' ? 'en-US' : 'pt-BR'
}

export function resolveTheme(theme: ThemePreference, systemDark: boolean) {
  return theme === 'system' ? (systemDark ? 'dark' : 'light') : theme
}
