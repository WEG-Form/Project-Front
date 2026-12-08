import { expect, test } from '@playwright/test'

test('opens and operates the educational W22 independently of the official CAD catalog', async ({
  page,
  request,
}) => {
  test.skip(process.env.FORM_E2E_CAD !== '1', 'Uses the local CAD catalog')
  const catalog = await (await request.get('/api/cad')).json()
  expect(catalog.models.map(({ id }: { id: string }) => id)).toEqual([
    'od5-b3',
    'od5-b14-ft65',
    'ep02-kk-b3',
    'odg5-fb30',
  ])
  await page.addInitScript(() => {
    localStorage.setItem('form.locale', 'pt-BR')
    localStorage.setItem('form.theme', 'dark')
  })
  await page.goto('/')
  const selector = page.getByLabel('Modelo CAD')
  await selector.selectOption('w22-educational')
  const viewer = page.locator('[data-asset-classification="EDUCATIONAL"]')
  await expect(viewer).toHaveAttribute('data-asset-revision', '2')
  await expect(
    viewer.locator('[data-model-status="ready"] canvas'),
  ).toBeVisible({ timeout: 15_000 })
  await expect(
    viewer.getByText('Modelo educativo com proporções ilustrativas.', {
      exact: false,
    }),
  ).toHaveCount(0)
  await expect(viewer.locator('.component-panel ul button')).toHaveCount(12)

  const mode = viewer.getByRole('button', { name: 'Transparente', exact: true })
  await mode.click()
  await expect(mode).toHaveAttribute('aria-pressed', 'true')
  await expect(
    viewer.getByRole('button', { name: 'Carcaça Transparente' }),
  ).toBeVisible()

  const slider = viewer.getByRole('slider', { name: 'Nível de explosão' })
  await slider.fill('58')
  await expect(slider).toHaveValue('58')
  await viewer.getByRole('button', { name: 'Explodido', exact: true }).click()
  await expect(slider).toHaveValue('100')
  await viewer
    .getByRole('button', { name: 'Estator bobinado', exact: true })
    .click()
  await expect(
    viewer.getByRole('link', { name: 'Conceito no catálogo' }),
  ).toHaveAttribute('href', '/parts/w22-wound-stator')
  await expect(viewer.getByText('Envelope do CAD')).toHaveCount(0)
  await viewer.getByRole('button', { name: 'Isolar peça', exact: true }).click()
  await expect(
    viewer.getByRole('button', { name: 'Sair do isolamento' }),
  ).toBeVisible()
  await viewer.getByRole('button', { name: 'Montado', exact: true }).click()
  await expect(slider).toHaveValue('0')
  await expect(mode).toHaveAttribute('aria-pressed', 'false')
  await selector.selectOption('od5-b3')
  await expect(viewer).toHaveCount(0)
  await expect(page.locator('[data-model-status="ready"] canvas')).toBeVisible({
    timeout: 15_000,
  })
})

test('loads the preserved W22 baseline by explicit revision query', async ({
  page,
}) => {
  test.skip(process.env.FORM_E2E_CAD !== '1', 'Uses the local CAD catalog')
  await page.addInitScript(() => localStorage.setItem('form.locale', 'pt-BR'))
  await page.goto('/?w22=baseline')
  await page.getByLabel('Modelo CAD').selectOption('w22-educational')
  const viewer = page.locator('[data-asset-classification="EDUCATIONAL"]')
  await expect(viewer).toHaveAttribute('data-asset-revision', '1')
  await expect(
    viewer.locator('[data-model-status="ready"] canvas'),
  ).toBeVisible({ timeout: 15_000 })
})
