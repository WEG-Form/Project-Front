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
  const viewer = page.locator('[data-asset-classification="EDUCATIONAL"]')
  await expect(viewer).toHaveAttribute('data-asset-revision', '5')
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
  await expect(page.locator('.viewer-stage')).toHaveCount(1)
  await expect(
    page
      .getByRole('combobox', { name: 'Configuração' })
      .locator('option[value=":local-file"]'),
  ).toHaveCount(0)
})

test('always opens the studio W22, including with legacy URLs', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', (request) =>
    requests.push(new URL(request.url()).pathname),
  )
  await page.goto('/explorer?w22=baseline')
  await expect(page).toHaveURL('/?w22=baseline')
  const viewer = page.locator('[data-asset-classification="EDUCATIONAL"]')
  await expect(viewer).toHaveAttribute('data-asset-revision', '5')
  await expect(
    viewer.locator('[data-model-status="ready"] canvas'),
  ).toBeVisible({ timeout: 15_000 })
  expect(requests.filter((path) => path.endsWith('.glb'))).toEqual([
    expect.stringMatching(/w22-studio-.*\.glb$/),
  ])
  expect(requests.some((path) => path.startsWith('/api/cad'))).toBe(false)
})
