import { resolve } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

async function modelBounds(page: Page, canvas: Locator) {
  const screenshot = await canvas.screenshot({
    style:
      '.stage-corner, .viewer-controls, .stage-hint { visibility: hidden !important; }',
  })
  return page.evaluate(async (png) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + png
    await image.decode()
    const surface = document.createElement('canvas')
    surface.width = image.width
    surface.height = image.height
    const context = surface.getContext('2d')
    if (!context) throw new Error('Unable to inspect model pixels')
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    let left = image.width
    let right = 0
    let top = image.height
    let bottom = 0
    // Sample the central fixture without including the smaller shaft-side mesh.
    for (let y = 0; y < image.height; y++) {
      for (let x = Math.floor(image.width * 0.42); x < image.width; x++) {
        const offset = (y * image.width + x) * 4
        const red = data[offset] ?? 0
        const green = data[offset + 1] ?? 0
        const blue = data[offset + 2] ?? 0
        if (blue - red < 50 || blue - green < 20) continue
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
    }
    return {
      left,
      right,
      top,
      bottom,
      width: right - left,
      height: bottom - top,
    }
  }, screenshot.toString('base64'))
}

const exampleGlb = resolve('tests/fixtures/selection.glb')

test('switches between the W22 and an imported GLB in the same overview viewer', async ({
  page,
}) => {
  await page.goto('/')
  const stage = page.locator('.viewer-stage')
  await expect(stage).toHaveAttribute('data-model-status', 'ready', {
    timeout: 25_000,
  })
  await page.getByLabel('Abrir arquivo GLB').setInputFiles(exampleGlb)
  await expect(page.getByRole('button', { name: 'Fixture_A' })).toBeVisible({
    timeout: 25000,
  })
  const selector = page.getByRole('combobox', { name: 'Configuração' })
  for (const name of [
    /IC411.*W22/,
    /IC01.*W60/,
    /W12.*W63/,
    /Jet Pump.*W56C/,
    'selection.glb',
  ]) {
    await expect(selector.getByRole('option', { name })).toHaveCount(1)
  }
  await selector.selectOption('w22-educational')
  await expect(
    page.locator(
      '[data-asset-id="w22-educational"] [data-model-status="ready"]',
    ),
  ).toBeVisible({ timeout: 25000 })
  await expect(stage).toHaveCount(1)
  await selector.selectOption(':local-file')
  await expect(page.getByRole('button', { name: 'Fixture_A' })).toBeVisible({
    timeout: 25000,
  })
  await expect(stage).toHaveCount(1)
})

test('preferences apply at startup and persist without waiting for React', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('form.theme'))
      localStorage.setItem('form.theme', 'dark')
  })
  await page.route('**/assets/index-*.js', (route) => route.abort())
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await page.unrouteAll()
  await page.reload()
  await page.getByRole('combobox', { name: 'Idioma' }).selectOption('en-US')
  await page.getByRole('combobox', { name: 'Theme' }).selectOption('system')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('combobox', { name: 'Theme' }).selectOption('dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('shows the WEG logo and favicon and keeps W22 references and GLB import on the overview', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.route('**/api/cad', (route) => route.fulfill({ status: 404 }))
  await page.goto('/')
  await expect(
    page.getByRole('link', { name: 'WEG Form Explorador de peças' }),
  ).toBeVisible()
  await expect(page.locator('.brand img')).toHaveJSProperty('complete', true)
  expect(
    await page
      .locator('.brand img')
      .evaluate((image: HTMLImageElement) => image.naturalWidth),
  ).toBeGreaterThan(0)
  await expect(page.locator('.brand img')).toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)',
  )
  const favicon = await page
    .locator('link[rel="icon"]')
    .evaluate((link: HTMLLinkElement) => link.href)
  const iconResponse = await page.request.get(favicon)
  expect(iconResponse.ok()).toBe(true)
  expect(iconResponse.headers()['content-type']).toContain('image/png')
  await expect(
    page.getByRole('heading', { name: 'Biblioteca 3D' }),
  ).toBeVisible()
  await expect(page.getByText('Código do produto 12218852')).toBeHidden()
  await expect(page.getByText('Próximas funcionalidades')).toHaveCount(0)
  await expect(
    page.locator('[data-asset-classification="EDUCATIONAL"]'),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Explorador 3D' })).toHaveCount(0)
  await expect(page.getByLabel('Abrir arquivo GLB')).toBeEnabled()
  await page.getByText('Referências do W22', { exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'WEG W22 IR3 Premium' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Ficha oficial do motor' }),
  ).toHaveAttribute('href', /weg\.net\/.*\/12218852$/)
  await expect(
    page.getByRole('link', { name: /Vista explodida da família/ }),
  ).toHaveAttribute('href', /50009253.*\.pdf$/)
})

test('selects actual GLB meshes and preserves camera and selection across themes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/explorer')
  await expect(page).toHaveURL('/')
  await page.getByLabel('Abrir arquivo GLB').setInputFiles(exampleGlb)
  await expect(page.getByRole('button', { name: 'Fixture_A' })).toBeVisible()
  const stage = page.locator('.viewer-stage')
  await expect(stage).toHaveAttribute('data-model-status', 'ready', {
    timeout: 25_000,
  })
  const canvas = stage.locator('canvas')
  await expect(stage).toHaveCount(1)
  await canvas.scrollIntoViewIfNeeded()
  const originalCanvas = await canvas.elementHandle()
  const box = await canvas.boundingBox()
  if (!box || !originalCanvas) throw new Error('Canvas unavailable')
  await page.mouse.click(box.x + box.width * 0.53, box.y + box.height * 0.54)
  await expect(page.getByRole('button', { name: 'Fixture_A' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const zoom = page.getByRole('button', { name: 'Aproximar câmera' })
  const reset = page.getByRole('button', { name: 'Restaurar câmera' })
  await expect
    .poll(async () => (await modelBounds(page, canvas)).width)
    .toBeGreaterThan(0)
  const initial = await modelBounds(page, canvas)
  await zoom.click()
  await expect
    .poll(async () => (await modelBounds(page, canvas)).height)
    .toBeGreaterThan(initial.height + 10)
  const zoomed = await modelBounds(page, canvas)
  await page.getByRole('combobox', { name: 'Tema' }).selectOption('dark')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('button', { name: 'Fixture_A' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(await originalCanvas.evaluate((element) => element.isConnected)).toBe(
    true,
  )
  await page.getByRole('combobox', { name: 'Tema' }).selectOption('light')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect
    .poll(async () => {
      const restored = await modelBounds(page, canvas)
      return Math.abs(restored.height - zoomed.height)
    })
    .toBeLessThanOrEqual(2)
  await reset.click()
  await expect
    .poll(async () => (await modelBounds(page, canvas)).height)
    .toBeLessThan(zoomed.height - 10)
})

test('rejects invalid files and keeps the official 2D reference accessible', async ({
  page,
}) => {
  await page.route('**/api/cad', (route) => route.fulfill({ status: 404 }))
  await page.goto('/')
  await page.getByLabel('Abrir arquivo GLB').setInputFiles(exampleGlb)
  await expect(page.getByRole('button', { name: 'Fixture_A' })).toBeVisible()
  const stage = page.locator('.viewer-stage')
  await expect(stage).toHaveAttribute('data-model-status', 'ready', {
    timeout: 25_000,
  })
  const canvas = await stage.locator('canvas').elementHandle()
  await page.getByLabel('Abrir arquivo GLB').setInputFiles({
    name: 'broken.glb',
    mimeType: 'model/gltf-binary',
    buffer: Buffer.from('invalid'),
  })
  await expect(page.getByRole('alert')).toContainText(
    'O arquivo não pôde ser aberto',
  )
  await expect(stage).toHaveCount(1)
  expect(await canvas?.evaluate((element) => element.isConnected)).toBe(true)
  await page.getByText('Referências do W22', { exact: true }).click()
  await expect(
    page.getByRole('link', { name: /Vista explodida da família/ }),
  ).toBeVisible()
})

test('an unavailable WebGL context still exposes the loaded GLB mesh list', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, type: string, ...options: unknown[]) {
        return type.startsWith('webgl')
          ? null
          : Reflect.apply(getContext, this, [type, ...options])
      },
    })
  })
  await page.goto('/explorer')
  await page.getByLabel('Abrir arquivo GLB').setInputFiles(exampleGlb)
  await expect(page.getByRole('button', { name: 'Fixture_B' })).toBeVisible()
  await expect(page.locator('.viewer-stage')).toHaveAttribute(
    'data-model-status',
    'fallback',
  )
  const part = page.getByRole('button', { name: 'Fixture_B' })
  await part.focus()
  await page.keyboard.press('Enter')
  await expect(part).toHaveAttribute('aria-pressed', 'true')
})
for (const theme of ['light', 'dark'] as const) {
  test(`overview and scope on mobile satisfy automated a11y rules in ${theme}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await page.keyboard.press('Tab')
    await expect(
      page.getByRole('link', { name: 'Ir para o conteúdo' }),
    ).toBeFocused()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('[data-enter]')).toHaveCSS(
      'animation-name',
      'none',
    )
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390)
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()
      ).violations,
    ).toEqual([])
    await page.getByRole('link', { name: 'Escopo do MVP' }).click()
    await expect(
      page.getByRole('heading', { name: 'O que o FORM vai cobrir' }),
    ).toBeVisible()
    await expect(page.getByRole('main')).toBeFocused()
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()
      ).violations,
    ).toEqual([])
  })
}
