import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function w22(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('form.locale', 'pt-BR')
    localStorage.setItem('form.theme', 'dark')
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByLabel('Modelo CAD').selectOption('w22-educational')
  const viewer = page.locator('[data-asset-classification="EDUCATIONAL"]')
  const stage = viewer.locator('.viewer-stage')
  const canvas = viewer.locator('[data-model-status="ready"] canvas')
  await expect(canvas).toBeVisible({ timeout: 25_000 })
  return {
    viewer,
    stage,
    canvas,
    tree: viewer.locator('.component-panel'),
    panel: viewer.locator('.viewer-inspection'),
  }
}

async function changedPixelFraction(
  page: Page,
  reference: Buffer,
  current: Buffer,
) {
  return page.evaluate(
    async (captures) => {
      const images = await Promise.all(
        captures.map(async (capture) => {
          const image = new Image()
          image.src = 'data:image/png;base64,' + capture
          await image.decode()
          return image
        }),
      )
      const [before, after] = images
      if (
        !before ||
        !after ||
        before.width !== after.width ||
        before.height !== after.height
      )
        return 1
      const surface = document.createElement('canvas')
      surface.width = before.width
      surface.height = before.height
      const context = surface.getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('Unable to compare canvas captures')
      function pixels(image: HTMLImageElement) {
        context!.drawImage(image, 0, 0)
        return context!.getImageData(0, 0, surface.width, surface.height).data
      }
      const initial = pixels(before)
      const restored = pixels(after)
      let changed = 0
      for (let offset = 0; offset < initial.length; offset += 4) {
        for (let channel = 0; channel < 3; channel++) {
          if (
            Math.abs(initial[offset + channel]! - restored[offset + channel]!) >
            8
          ) {
            changed++
            break
          }
        }
      }
      return changed / (surface.width * surface.height)
    },
    [reference.toString('base64'), current.toString('base64')],
  )
}

test.beforeEach(() => {
  test.skip(
    !process.env.FORM_E2E_URL || process.env.FORM_E2E_CAD !== '1',
    'Requires local Compose with the real catalog API.',
  )
})

test('picks the visible motor and an internal part through the ghosted housing, and clears by repeated and empty clicks', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.addInitScript(() => {
    const renderStats = { lineDraws: 0 }
    Object.defineProperty(window, 'selectionRenderStats', {
      value: renderStats,
    })
    const gl = WebGL2RenderingContext.prototype
    const drawElements = gl.drawElements
    const drawArrays = gl.drawArrays
    gl.drawElements = function (mode, ...args) {
      if (mode >= this.LINES && mode <= this.LINE_STRIP) renderStats.lineDraws++
      return drawElements.call(this, mode, ...args)
    }
    gl.drawArrays = function (mode, ...args) {
      if (mode >= this.LINES && mode <= this.LINE_STRIP) renderStats.lineDraws++
      return drawArrays.call(this, mode, ...args)
    }
  })
  const { stage, canvas, tree, panel, viewer } = await w22(page)
  const box = await canvas.boundingBox()
  if (!box) throw new Error('Canvas unavailable')
  const click = (u: number, v: number) =>
    page.mouse.click(box.x + box.width * u, box.y + box.height * v)
  const housing = tree.getByRole('button', { name: /^Carcaça/ })
  const stator = tree.getByRole('button', {
    name: 'Estator bobinado',
    exact: true,
  })

  // Upper part of the cooling fins in the initial isometric view.
  await click(0.54, 0.47)
  await expect(housing).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.getByRole('heading', { name: 'Carcaça' })).toBeVisible()
  expect(await canvas.boundingBox()).toEqual(box)
  expect(
    await page.evaluate(
      () =>
        (window as Window & { selectionRenderStats?: { lineDraws: number } })
          .selectionRenderStats?.lineDraws,
    ),
  ).toBe(0)
  await click(0.54, 0.47)
  await expect(stage).toHaveAttribute('data-selected', '')

  await viewer
    .getByRole('button', { name: 'Transparente', exact: true })
    .click()
  await click(0.54, 0.47)
  await expect(stator).toHaveAttribute('aria-pressed', 'true')
  await expect(
    panel.getByRole('heading', { name: 'Estator bobinado' }),
  ).toBeVisible()
  await click(0.54, 0.47)
  await expect(stage).toHaveAttribute('data-selected', '')
  await expect(stage).toHaveAttribute('data-transparent', 'housing')
  await stator.click()
  await click(0.035, 0.055)
  await expect(stator).toHaveAttribute('aria-pressed', 'false')
  await expect(
    panel.getByRole('heading', { name: 'Informações do motor' }),
  ).toBeVisible()
})

test('retains camera, explosion and manual modes across tree selections, drag, Escape and clear', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const { viewer, stage, canvas, tree, panel } = await w22(page)
  const rotor = tree.getByRole('button', { name: 'Rotor', exact: true })
  const stator = tree.getByRole('button', {
    name: 'Estator bobinado',
    exact: true,
  })
  await viewer
    .getByRole('button', { name: 'Transparente', exact: true })
    .click()
  await viewer.getByRole('slider', { name: 'Nível de explosão' }).fill('58')
  await viewer
    .getByRole('combobox', { name: 'Vista da câmera' })
    .selectOption('top')
  const sceneImage = () =>
    canvas.screenshot({
      style: '.stage-hint { visibility: hidden !important; }',
    })
  await canvas.evaluate(
    () =>
      new Promise<void>((done) =>
        requestAnimationFrame(() => requestAnimationFrame(() => done())),
      ),
  )
  const previous = await sceneImage()

  await stator.click()
  await expect(
    panel.getByRole('heading', { name: 'Estator bobinado' }),
  ).toBeVisible()
  await rotor.click()
  await expect(stator).toHaveAttribute('aria-pressed', 'false')
  await expect(stage).toHaveAttribute('data-selected', 'rotor')
  await expect(panel.getByRole('heading', { name: 'Rotor' })).toBeVisible()
  await rotor.click()
  await expect(stage).toHaveAttribute('data-selected', '')
  await expect
    .poll(async () => changedPixelFraction(page, previous, await sceneImage()))
    .toBeLessThan(0.003)

  await stator.click()
  await page.keyboard.press('Escape')
  await expect(stage).toHaveAttribute('data-selected', '')
  await rotor.click()
  await viewer.getByRole('button', { name: 'Isolado', exact: true }).click()
  await expect(stage).toHaveAttribute('data-isolated', 'rotor')
  await viewer.getByRole('button', { name: 'Isolado', exact: true }).click()
  await expect(stage).toHaveAttribute('data-selected', 'rotor')
  await expect(stage).toHaveAttribute('data-isolated', '')
  await viewer.getByRole('button', { name: 'Isolado', exact: true }).click()
  const clear = viewer.getByRole('button', { name: 'Limpar seleção' })
  await expect(clear).toBeVisible()
  await clear.click()
  await expect(stage).toHaveAttribute('data-selected', '')
  await expect(stage).toHaveAttribute('data-isolated', 'rotor')
  await viewer.getByRole('button', { name: 'Isolado', exact: true }).click()
  await expect(stage).toHaveAttribute('data-isolated', '')
  await expect(stage).toHaveAttribute('data-explosion', '0.58')
  await expect(stage).toHaveAttribute('data-transparent', 'housing')

  await rotor.click()
  const bounds = await canvas.boundingBox()
  if (!bounds) throw new Error('Canvas unavailable')
  const x = bounds.x + bounds.width * 0.1
  const y = bounds.y + bounds.height * 0.3
  for (const tool of ['Girar', 'Mover']) {
    await viewer.getByRole('button', { name: tool, exact: true }).click()
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 80, y + 20, { steps: 5 })
    await page.mouse.move(x, y, { steps: 5 })
    await page.mouse.up()
    await expect(stage).toHaveAttribute('data-selected', 'rotor')
  }
  await clear.click()
  await expect(stage).toHaveAttribute('data-selected', '')
  await expect(stage).toHaveAttribute('data-explosion', '0.58')
})

test('shows verified family records in both languages and keeps the panel outside the stage on tablet and phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 820, height: 1180 })
  const { viewer, tree, panel, stage } = await w22(page)
  const response = page.waitForResponse((entry) => {
    const url = new URL(entry.url())
    return (
      url.pathname === '/api/v1/catalog/components' &&
      url.searchParams.get('code') === 'w22-wound-stator' &&
      url.searchParams.get('locale') === 'pt-BR'
    )
  })
  await tree
    .getByRole('button', { name: 'Estator bobinado', exact: true })
    .click()
  expect((await response).ok()).toBe(true)
  await expect(panel.getByText('Wound stator', { exact: true })).toBeVisible()
  await expect(
    panel.getByText('Conceito documentado na família W22'),
  ).toBeVisible()
  await expect(
    panel.getByRole('link', { name: 'Conceito no catálogo' }),
  ).toHaveAttribute('href', '/parts/w22-wound-stator')
  await expect(panel.getByText(/50023622.*48/)).toBeVisible()
  await expect(panel.getByText(/12218852|PENDING_REVIEW/)).toHaveCount(0)

  const start = await stage.boundingBox()
  await panel
    .getByRole('button', { name: 'Recolher Inspeção técnica', exact: true })
    .click()
  await expect(
    panel.getByRole('heading', { name: 'Estator bobinado' }),
  ).toBeHidden()
  expect(await stage.boundingBox()).toMatchObject({
    width: start?.width,
    height: start?.height,
  })
  await viewer
    .getByRole('button', { name: 'Informações técnicas', expanded: false })
    .click()
  await expect(
    panel.getByRole('heading', { name: 'Estator bobinado' }),
  ).toBeVisible()

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('combobox', { name: 'Idioma' }).selectOption('en-US')
  await expect(
    panel.getByRole('heading', { name: 'Wound stator' }),
  ).toBeVisible()
  await expect(
    panel.getByText('Estator bobinado', { exact: true }),
  ).toBeVisible()
  await page.getByRole('combobox', { name: 'Theme' }).selectOption('light')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(
    viewer.getByRole('button', { name: 'Clear selection' }),
  ).toBeVisible()
  const stageBounds = await stage.boundingBox()
  const panelBounds = await panel.boundingBox()
  expect(panelBounds!.y).toBeGreaterThanOrEqual(
    stageBounds!.y + stageBounds!.height,
  )
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390)
  await tree.getByRole('button', { name: 'Shaft', exact: true }).click()
  await expect(
    panel.getByText('No verified individual catalog record.'),
  ).toBeVisible()
  await expect(
    panel.getByRole('link', { name: 'Catalog concept' }),
  ).toHaveCount(0)
})

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test('selects with a tap and keeps the selection through touch drag and pinch', async ({
    page,
    context,
  }) => {
    const { canvas, stage } = await w22(page)
    await canvas.scrollIntoViewIfNeeded()
    const bounds = await canvas.boundingBox()
    if (!bounds) throw new Error('Canvas unavailable')
    const x = Math.round(bounds.x + bounds.width * 0.54)
    const y = Math.round(bounds.y + bounds.height * 0.47)
    await page.touchscreen.tap(x, y)
    await expect(stage).toHaveAttribute('data-selected', 'housing')
    const session = await context.newCDPSession(page)
    for (const pinch of [false, true]) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: pinch
          ? [
              { x, y },
              { x: x + 22, y },
            ]
          : [{ x, y }],
      })
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: pinch
          ? [
              { x: x - 25, y },
              { x: x + 55, y },
            ]
          : [{ x: x + 45, y: y + 30 }],
      })
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      })
      await expect(stage).toHaveAttribute('data-selected', 'housing')
    }
    await session.detach()
  })
})
