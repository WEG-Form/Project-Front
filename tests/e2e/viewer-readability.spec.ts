import { expect, test, type Locator } from '@playwright/test'

async function expectCenteredModes(dock: Locator) {
  const modes = dock.locator('.viewer-modes')
  await expect(modes.getByRole('button')).toHaveCount(4)
  const layout = await modes.evaluate((group) => {
    const edges = group.closest('.viewer-mode-dock')!.getBoundingClientRect()
    const buttons = Array.from(group.querySelectorAll('button'), (button) =>
      button.getBoundingClientRect(),
    )
    return {
      left: Math.min(...buttons.map((rect) => rect.left)) - edges.left,
      right: edges.right - Math.max(...buttons.map((rect) => rect.right)),
      smallestTarget: Math.min(
        ...buttons.map((rect) => Math.min(rect.height, rect.width)),
      ),
      clippedLabels: Array.from(group.querySelectorAll('button span')).filter(
        (label) => label.scrollWidth > label.clientWidth + 1,
      ).length,
    }
  })
  expect(Math.abs(layout.left - layout.right)).toBeLessThan(1)
  expect(layout.smallestTarget).toBeGreaterThanOrEqual(44)
  expect(layout.clippedLabels).toBe(0)
}

test('keeps the four viewer modes centered and part details readable', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('form.locale', 'pt-BR'))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const viewer = page.locator('.viewer-engineering')
  const stage = viewer.locator('.viewer-stage')
  await expect(stage).toHaveAttribute('data-model-status', 'ready', {
    timeout: 25_000,
  })
  const part = viewer.getByRole('button', { name: 'Rotor', exact: true })
  await part.click()
  for (const width of [1440, 440, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await expectCenteredModes(viewer.locator('.viewer-mode-dock'))
    await expect(part).toHaveCSS('font-size', '16px')
    const details = viewer.locator('.viewer-inspection .inspection-details')
    await expect(details.locator('dd').first()).toHaveCSS('font-size', '16px')
    expect(
      await details.evaluate((panel) => panel.scrollWidth - panel.clientWidth),
    ).toBeLessThanOrEqual(1)

    await stage.getByRole('button', { name: 'Tela cheia', exact: true }).click()
    const dock = stage.locator('.fullscreen-modes')
    await expect(dock).toBeVisible()
    await expectCenteredModes(dock)
    expect((await dock.boundingBox())!.width).toBeGreaterThanOrEqual(
      Math.min(432, width - 32),
    )
    await stage.getByRole('button', { name: 'Sair da tela cheia' }).click()
    await expect(dock).toBeHidden()
  }
})
