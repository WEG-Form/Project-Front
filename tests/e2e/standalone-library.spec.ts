import { expect, test } from '@playwright/test'

test('opens standalone parts and products and inspects their individual geometry', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('form.locale', 'pt-BR'))
  await page.goto('/')
  const categories = page.getByRole('group', { name: 'Tipo de item' })
  for (const [kind, id, name, target, count] of [
    [
      'Peças avulsas',
      'open-ball-bearing',
      'Rolamento rígido de esferas',
      'Gaiola',
      4,
    ],
    [
      'Peças avulsas',
      'six-terminal-block',
      'Placa de bornes de seis pinos',
      'Pontes de ligação',
      3,
    ],
    [
      'Produtos',
      'mdw-c16-breaker',
      'Minidisjuntor MDW-C16',
      'Alavanca de manobra',
      3,
    ],
    [
      'Produtos',
      'csw-emergency-button',
      'Botão de emergência CSW-BESG-WH',
      'Cabeça tipo cogumelo',
      2,
    ],
  ] as const) {
    await categories.getByRole('button', { name: kind }).click()
    await page
      .getByRole('combobox', { name: 'Item', exact: true })
      .selectOption(id)
    const viewer = page.locator(`[data-asset-id="${id}"]`)
    await expect(
      viewer.locator('[data-model-status="ready"] canvas'),
    ).toBeVisible({ timeout: 15000 })
    await expect(
      viewer
        .locator('.viewer-inspection')
        .getByRole('heading', { name, exact: true }),
    ).toBeVisible()
    const parts = viewer.locator('.component-panel')
    await expect(parts.locator('ul button')).toHaveCount(count)
    await viewer.getByRole('button', { name: 'Explodido', exact: true }).click()
    await parts.getByRole('button', { name: target, exact: true }).click()
    await expect(
      viewer
        .locator('.viewer-inspection')
        .getByRole('heading', { name: target, exact: true }),
    ).toBeVisible()
    await viewer
      .getByRole('button', { name: 'Transparente', exact: true })
      .click()
    await expect(viewer.locator('.viewer-stage')).not.toHaveAttribute(
      'data-transparent',
      '',
    )
    await expect(viewer.locator('.viewer-inspection a')).toHaveAttribute(
      'href',
      /^https:/,
    )
  }
  await page.goBack()
  await expect(
    page.locator(
      '[data-asset-id="mdw-c16-breaker"] [data-model-status="ready"] canvas',
    ),
  ).toBeVisible({ timeout: 25000 })
  await expect(page.locator('.cad-swap-progress')).toHaveCount(0)
})

test('opens a shared item directly in English on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.addInitScript(() => localStorage.setItem('form.locale', 'en-US'))
  const models: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.endsWith('.glb'))
      models.push(request.url())
  })
  await page.goto('/?item=mdw-c16-breaker')
  const viewer = page.locator('[data-asset-id="mdw-c16-breaker"]')
  await expect(
    viewer.locator('[data-model-status="ready"] canvas'),
  ).toBeVisible({ timeout: 15000 })
  await expect(
    page.getByRole('button', { name: 'Products', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(viewer.locator('.viewer-inspection')).toContainText('16 A')
  expect(models).toHaveLength(1)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320)
})
