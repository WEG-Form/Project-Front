import { expect, test } from '@playwright/test'

const cases = [
  ['w12-w63', 'Motores', 'catalog/16771964', 'Estator bobinado', 7],
  ['jet-pump-w56c', 'Motores', 'catalog/14943531', 'Capacitor permanente', 7],
  ['w22-cooling-fan', 'Peças avulsas', 'parts/FAN-E63', 'Ventilador', 1],
  ['w22-fan-cover', 'Peças avulsas', 'parts/FCO-E63', 'Tampa defletora', 1],
  [
    'csw-green-pilot-light',
    'Produtos',
    'catalog/12930830',
    'Bloco de iluminação',
    3,
  ],
  ['csw-no-contact-block', 'Produtos', 'catalog/12891184', 'Atuador verde', 3],
] as const

for (const [id, category, path, part, count] of cases) {
  test('inspects the catalog item ' + id, async ({ page }) => {
    await page.goto('/?item=' + id)
    const viewer = page.locator('[data-asset-id="' + id + '"]')
    await expect(
      viewer.locator('[data-model-status="ready"] canvas'),
    ).toBeVisible({ timeout: 20_000 })
    await expect(
      page
        .getByRole('group', { name: 'Tipo de item' })
        .getByRole('button', { name: category, exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    const panel = viewer.locator('.component-panel')
    await expect(panel.locator('ul button')).toHaveCount(count)
    if (count > 1) {
      await viewer
        .getByRole('button', { name: 'Explodido', exact: true })
        .click()
      await expect(viewer.getByRole('slider')).toHaveValue('100')
    }
    await panel.getByRole('button', { name: part, exact: true }).click()
    const inspection = viewer.locator('.viewer-inspection')
    await expect(
      inspection.getByRole('heading', { name: part, exact: true }),
    ).toBeVisible()
    await expect(inspection.getByRole('link', { name: /WEG/ })).toHaveAttribute(
      'href',
      /^https:\/\/[^/]*weg\.net\//,
    )
    const record = inspection.getByRole('link', {
      name: 'Ver ficha do catálogo',
    })
    await expect(record).toHaveAttribute('href', '/' + path)
    if (process.env.FORM_E2E_URL) {
      await record.click()
      const link = page.getByRole('link', { name: 'Examinar em 3D' })
      await expect(link).toHaveAttribute(
        'href',
        '/?item=' + id + '#cad-library',
      )
      await link.click()
      await expect(
        viewer.locator('[data-model-status="ready"] canvas'),
      ).toBeVisible({ timeout: 25000 })
    }
  })
}
