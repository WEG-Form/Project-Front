import { expect, test } from '@playwright/test'

test('loads both educational assets behind same-origin preview authentication', async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    { name: 'preview_test', value: 'present', url: baseURL!, httpOnly: true },
  ])
  await page.route('**/assets/*.glb', async (route) => {
    const cookies = await route.request().headerValue('cookie')
    if (!cookies?.split('; ').includes('preview_test=present'))
      return route.fulfill({ status: 401 })
    await route.continue()
  })
  await page.goto('/')
  for (const id of ['w22-educational', 'w60-wpii-educational']) {
    await page.locator('.cad-library-header select').selectOption(id)
    await expect(
      page.locator(
        `[data-asset-id="${id}"] [data-model-status="ready"] canvas`,
      ),
    ).toBeVisible({ timeout: 25000 })
  }
})

test('opens the W60 by cooling type and uses the shared component groups', async ({
  page,
}) => {
  const downloads: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (path.endsWith('.glb')) downloads.push(path)
  })
  await page.addInitScript(() => localStorage.setItem('form.locale', 'pt-BR'))
  await page.goto('/')
  await expect(page.locator('[data-asset-id="w22-educational"]')).toBeVisible()
  expect(downloads).toEqual([expect.stringMatching(/w22-studio-.*\.glb$/)])

  const configuration = page.getByRole('combobox', {
    name: 'Configuração',
    exact: true,
  })
  await configuration.selectOption({ label: 'IC01 · Aberto WPII · W60' })
  const viewer = page.locator('[data-asset-id="w60-wpii-educational"]')
  await expect(
    viewer.locator('[data-model-status="ready"] canvas'),
  ).toBeVisible({ timeout: 25000 })
  await expect(viewer.getByText('315G/F', { exact: true })).toBeVisible()
  await expect(
    viewer.getByText('IM B3 · Eixo horizontal, fixação pelos pés'),
  ).toBeVisible()
  expect(downloads).toContainEqual(expect.stringMatching(/w60-wpii-.*\.glb$/))

  const parts = viewer.locator('.component-panel')
  await expect(
    parts.getByText('Conjunto eletromagnético', { exact: true }),
  ).toBeVisible()
  await expect(parts.locator('ul button')).toHaveCount(13)
  const slider = viewer.getByRole('slider', { name: 'Nível de explosão' })
  await viewer.getByRole('button', { name: 'Explodido', exact: true }).click()
  await expect(slider).toHaveValue('100')
  await parts
    .getByRole('button', { name: 'Rotor de gaiola', exact: true })
    .click()
  await expect(viewer.getByText(/As barras condutoras/)).toBeVisible()
  await expect(
    viewer.getByRole('link', { name: 'Manual WEG W60 horizontal' }),
  ).toBeVisible()
  await viewer.getByRole('button', { name: 'Montado', exact: true }).click()
  await expect(slider).toHaveValue('0')

  await configuration.selectOption('w22-educational')
  await expect(
    page.locator(
      '[data-asset-id="w22-educational"] [data-model-status="ready"] canvas',
    ),
  ).toBeVisible({ timeout: 25000 })
})
