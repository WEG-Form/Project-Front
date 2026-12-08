import { render, screen } from '@testing-library/react'
import { act } from 'react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import {
  PreferencesProvider,
  usePreferences,
} from '../../src/app/PreferencesProvider'
import {
  readLocale,
  readTheme,
  resolveTheme,
  systemThemeQuery,
} from '../../src/app/preferences'

function PreferencesProbe() {
  const { t, changeTheme, changeLocale } = usePreferences()
  return (
    <>
      <p>{t.motorReferences}</p>
      <button onClick={() => changeTheme('dark')}>Dark</button>
      <button onClick={() => changeTheme('system')}>System</button>
      <button onClick={() => changeLocale('en-US')}>English</button>
    </>
  )
}

test('invalid saved values default to automatic and Portuguese', () => {
  localStorage.setItem('form.theme', 'invalid')
  localStorage.setItem('form.locale', 'invalid')
  expect(readTheme()).toBe('system')
  expect(readLocale()).toBe('pt-BR')
  expect(resolveTheme('dark', false)).toBe('dark')
  expect(resolveTheme('light', true)).toBe('light')
})

test('tracks system changes in automatic mode and retains explicit preferences', async () => {
  const media = Object.assign(new EventTarget(), {
    matches: true,
    media: systemThemeQuery,
  })
  const spy = vi.stubGlobal('matchMedia', () => media)
  try {
    const user = userEvent.setup()
    const root = document.documentElement
    render(
      <PreferencesProvider>
        <PreferencesProbe />
      </PreferencesProvider>,
    )
    expect(root).toHaveAttribute('data-theme', 'dark')
    act(() => {
      media.matches = false
      media.dispatchEvent(new Event('change'))
    })
    expect(root).toHaveAttribute('data-theme', 'light')
    await user.click(screen.getByRole('button', { name: 'Dark' }))
    await user.click(screen.getByRole('button', { name: 'English' }))
    expect(root).toHaveAttribute('data-theme', 'dark')
    expect(root).toHaveAttribute('lang', 'en-US')
    expect(screen.getByText('W22 references')).toBeInTheDocument()
    expect(localStorage.getItem('form.theme')).toBe('dark')
    expect(localStorage.getItem('form.locale')).toBe('en-US')
    await user.click(screen.getByRole('button', { name: 'System' }))
    expect(root).toHaveAttribute('data-theme', 'light')
  } finally {
    spy.unstubAllGlobals()
  }
})
