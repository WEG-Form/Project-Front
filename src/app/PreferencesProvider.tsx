import { createContext, useContext, useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { messages } from '../locales/messages'
import {
  readLocale,
  readTheme,
  resolveTheme,
  storePreference,
  systemThemeQuery,
} from './preferences'
import type { Locale, ThemePreference } from './preferences'

function usePreferenceState() {
  const [theme, setTheme] = useState(readTheme)
  const [locale, setLocale] = useState(readLocale)
  const [systemDark, setSystemDark] = useState(
    () => matchMedia(systemThemeQuery).matches,
  )
  const resolvedTheme = resolveTheme(theme, systemDark)

  useLayoutEffect(() => {
    const query = matchMedia(systemThemeQuery)
    const update = () => setSystemDark(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
    document.documentElement.lang = locale
  }, [resolvedTheme, locale])

  return {
    theme,
    resolvedTheme,
    locale,
    t: messages[locale],
    changeTheme(value: ThemePreference) {
      setTheme(value)
      storePreference('form.theme', value)
    },
    changeLocale(value: Locale) {
      setLocale(value)
      storePreference('form.locale', value)
    },
  }
}

const PreferencesContext = createContext<ReturnType<
  typeof usePreferenceState
> | null>(null)

export function PreferencesProvider({ children }: { children: ReactNode }) {
  return (
    <PreferencesContext.Provider value={usePreferenceState()}>
      {children}
    </PreferencesContext.Provider>
  )
}

export function usePreferences() {
  const preferences = useContext(PreferencesContext)
  if (!preferences) throw new Error('PreferencesProvider is required')
  return preferences
}
