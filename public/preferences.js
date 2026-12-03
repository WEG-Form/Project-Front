;(() => {
  const root = document.documentElement
  let theme
  let locale
  try {
    theme = localStorage.getItem('form.theme')
    locale = localStorage.getItem('form.locale')
  } catch {
    // Storage can be blocked in restricted browser contexts.
  }
  root.dataset.theme =
    theme === 'light' || theme === 'dark'
      ? theme
      : matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
  root.lang = locale === 'en-US' ? locale : 'pt-BR'
})()
