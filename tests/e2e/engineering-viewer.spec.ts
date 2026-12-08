import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

for (const viewport of [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  test(`operates the primary W22 viewer on ${viewport.name} in both themes`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const viewer = page.locator('[data-asset-classification="EDUCATIONAL"]')
    const stage = viewer.locator('.viewer-stage')
    await expect(stage).toHaveAttribute('data-model-status', 'ready', {
      timeout: 25_000,
    })
    const canvas = await stage.locator('canvas').elementHandle()
    const panel = page.getByRole('button', { name: 'Painel de componentes' })
    await panel.press('Enter')
    await expect(panel).toHaveAttribute('aria-expanded', 'false')
    await expect(viewer.locator('.component-panel')).toBeHidden()
    await panel.press('Enter')
    await expect(panel).toHaveAttribute('aria-expanded', 'true')
    await viewer.getByRole('button', { name: 'Rotor', exact: true }).click()
    const slider = page.getByRole('slider', { name: 'Nível de explosão' })
    await slider.fill('65')
    await stage
      .getByRole('combobox', { name: 'Vista da câmera' })
      .selectOption('fit')
    for (const theme of ['light', 'dark']) {
      await page.getByRole('combobox', { name: 'Tema' }).selectOption(theme)
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      await expect(stage).toHaveAttribute('data-selected', 'rotor')
      await expect(slider).toHaveValue('65')
      expect(await canvas?.evaluate((node) => node.isConnected)).toBe(true)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(viewport.width)
    }
    if (viewport.name === 'mobile') {
      const { violations } = await new AxeBuilder({ page })
        .include('.viewer-engineering')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(violations).toEqual([])
    }
  })
}

for (const failure of ['missing', 'wrong hash'] as const) {
  test(`offers references and local import when W22 geometry is ${failure}`, async ({
    page,
  }) => {
    await page.route('**/assets/w22-studio-*.glb', async (route) => {
      if (failure === 'missing') return route.fulfill({ status: 404 })
      const response = await route.fetch()
      const buffer = await response.body()
      buffer[buffer.length - 1] = (buffer[buffer.length - 1] ?? 0) ^ 1
      await route.fulfill({ body: buffer, contentType: 'model/gltf-binary' })
    })
    await page.goto('/')
    await expect(page.getByRole('alert')).toContainText(
      'Não foi possível carregar ou verificar essa revisão do modelo.',
    )
    await expect(page.locator('.viewer-stage')).toHaveCount(0)
    await expect(page.getByLabel('Abrir arquivo GLB')).toBeEnabled()
    await page.getByText('Referências do W22', { exact: true }).click()
    await expect(
      page.getByRole('link', { name: /Vista explodida da família/ }),
    ).toBeVisible()
  })
}
