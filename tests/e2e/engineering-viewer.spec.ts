import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import type { CadEntry } from '../../src/features/viewer-3d/model'
import { engineeringFixtureManifest } from '../fixtures/assembly'

const bytes = readFileSync(resolve('tests/fixtures/engineering-assembly.glb'))
const manifest = engineeringFixtureManifest(bytes)

async function mockAssembly(
  page: Page,
  entry = manifest,
  asset: Buffer | null = bytes,
) {
  await page.route('**/api/cad', (route) =>
    route.fulfill({ json: { version: 1, models: [entry] } }),
  )
  await page.route('**/api/cad/test-engineering/model.glb', (route) =>
    asset
      ? route.fulfill({ body: asset, contentType: 'model/gltf-binary' })
      : route.fulfill({ status: 404 }),
  )
}

test('explores the test-only assembly with independently selectable repeated occurrences', async ({
  page,
}) => {
  const catalogRequests: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (path.startsWith('/api/v1/catalog/')) catalogRequests.push(path)
  })
  await mockAssembly(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const stage = page.locator('.viewer-stage')
  await expect(stage).toHaveAttribute('data-model-status', 'ready', {
    timeout: 25_000,
  })
  await expect(page.getByText('Conjunto sintético de teste')).toBeVisible()
  await expect(
    page.getByText('Internal test group', { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByText('Repeated fasteners', { exact: true }),
  ).toBeVisible()
  const left = page.getByRole('button', {
    name: /^Test fastener left/,
  })
  const right = page.getByRole('button', {
    name: 'Test fastener right',
    exact: true,
  })
  await left.click()
  await expect(stage).toHaveAttribute('data-selected', 'test-fastener-left')
  await page.getByRole('button', { name: 'Isolar peça', exact: true }).click()
  await expect(stage).toHaveAttribute('data-isolated', 'test-fastener-left')
  await page.getByRole('button', { name: 'Sair do isolamento' }).click()
  await expect(stage).toHaveAttribute('data-isolated', '')
  await page.getByRole('button', { name: 'Ocultar peça' }).click()
  await expect(stage).toHaveAttribute('data-hidden', 'test-fastener-left')
  await right.click()
  await expect(stage).toHaveAttribute('data-selected', 'test-fastener-right')
  await expect(right).toHaveAttribute('aria-pressed', 'true')
  await expect(left).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Restaurar peças' }).click()
  await expect(stage).toHaveAttribute('data-hidden', '')

  await page.getByRole('button', { name: 'Test housing', exact: true }).click()
  const transparency = page.getByRole('button', {
    name: 'Alternar transparência',
  })
  await transparency.click()
  await expect(stage).toHaveAttribute('data-transparent', 'test-housing')
  await transparency.click()
  await expect(stage).toHaveAttribute('data-transparent', '')
  expect(catalogRequests).toEqual([])
})

test('keeps camera, selection and progressive explosion through theme changes', async ({
  page,
}) => {
  await mockAssembly(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const stage = page.locator('.viewer-stage')
  await expect(stage).toHaveAttribute('data-model-status', 'ready', {
    timeout: 25_000,
  })
  const canvas = stage.locator('canvas')
  const originalCanvas = await canvas.elementHandle()
  if (!originalCanvas) throw new Error('Canvas unavailable')
  const sceneImage = () =>
    canvas.screenshot({
      animations: 'disabled',
      style:
        '.stage-corner, .viewer-controls, .stage-hint { visibility: hidden !important; }',
    })
  const pan = page.getByRole('button', { name: 'Mover', exact: true })
  await pan.click()
  await expect(pan).toHaveAttribute('aria-pressed', 'true')
  await expect(stage.locator('.viewer-canvas')).toHaveAttribute(
    'data-navigation',
    'pan',
  )
  const orbit = page.getByRole('button', { name: 'Girar', exact: true })
  await orbit.click()
  await expect(orbit).toHaveAttribute('aria-pressed', 'true')
  const presets = page.getByRole('combobox', { name: 'Vista da câmera' })
  const initialView = await sceneImage()
  for (const preset of ['front', 'side', 'top', 'isometric', 'fit']) {
    await expect(presets.locator(`option[value="${preset}"]`)).toHaveCount(1)
  }
  await presets.selectOption('top')
  await expect
    .poll(async () => (await sceneImage()).equals(initialView))
    .toBe(false)
  await page.getByRole('button', { name: 'Test shaft', exact: true }).click()
  const level = page.getByRole('slider', { name: 'Nível de explosão' })
  await level.press('Home')
  const assembledLevel = await level.inputValue()
  await level.press('ArrowRight')
  const partialLevel = await level.inputValue()
  await level.press('End')
  const explodedLevel = await level.inputValue()
  expect(Number(partialLevel)).toBeGreaterThan(Number(assembledLevel))
  expect(Number(partialLevel)).toBeLessThan(Number(explodedLevel))
  await level.press('Home')
  await level.press('ArrowRight')
  const partialPose = await stage.getAttribute('data-explosion')
  expect(Number(partialPose)).toBeGreaterThan(0)
  const partialView = await sceneImage()
  const theme = page.getByRole('combobox', { name: 'Tema' })
  await theme.selectOption('dark')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(stage).toHaveAttribute('data-selected', 'test-shaft')
  await expect(stage).toHaveAttribute('data-explosion', partialPose ?? '')
  expect(await originalCanvas.evaluate((element) => element.isConnected)).toBe(
    true,
  )
  await theme.selectOption('light')
  await expect
    .poll(async () => (await sceneImage()).equals(partialView))
    .toBe(true)
  await page.getByRole('button', { name: 'Montado', exact: true }).click()
  await expect(stage).toHaveAttribute('data-explosion', '0')
})

test('rejects mismatched manifest revisions before requesting geometry', async ({
  page,
}) => {
  const invalid = structuredClone(manifest)
  if (!invalid.engineering)
    throw new Error('Expected fixture engineering metadata')
  invalid.engineering.assetRevision = '0'.repeat(64)
  let requestedGeometry = false
  page.on('request', (request) => {
    if (request.url().endsWith('/model.glb')) requestedGeometry = true
  })
  await mockAssembly(page, invalid)
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText(
    'A biblioteca CAD está indisponível.',
  )
  await expect(page.locator('.viewer-stage')).toHaveCount(0)
  expect(requestedGeometry).toBe(false)
})

for (const viewport of [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  test(`supports the assembly workflow on ${viewport.name} in both themes`, async ({
    page,
  }, testInfo) => {
    const { name, ...size } = viewport
    await page.setViewportSize(size)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await mockAssembly(page)
    await page.goto('/')
    const viewer = page.locator('.viewer-engineering')
    await expect(viewer.locator('.viewer-stage')).toHaveAttribute(
      'data-model-status',
      'ready',
      { timeout: 25_000 },
    )
    if (process.env.FORM_E2E_CAPTURE === '1') {
      mkdirSync(testInfo.outputDir, { recursive: true })
      const timing = await page.evaluate(() => ({
        readyObservedMs: Math.round(performance.now()),
        devicePixelRatio: window.devicePixelRatio,
        userAgent: navigator.userAgent,
      }))
      writeFileSync(
        testInfo.outputPath('timing.json'),
        JSON.stringify({
          ...timing,
          viewport: size,
          glbBytes: bytes.length,
          catalogTransport: 'Playwright same-origin response interception',
        }),
      )
    }
    const panel = page.getByRole('button', { name: 'Painel de componentes' })
    await panel.press('Enter')
    await expect(panel).toHaveAttribute('aria-expanded', 'false')
    await expect(viewer.locator('.component-panel')).toBeHidden()
    await panel.press('Enter')
    await expect(panel).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('button', { name: 'Test rotor', exact: true }).click()
    await page.getByRole('button', { name: 'Explodido', exact: true }).click()
    await page
      .getByRole('combobox', { name: 'Vista da câmera' })
      .selectOption('fit')

    for (const theme of ['light', 'dark']) {
      await page.getByRole('combobox', { name: 'Tema' }).selectOption(theme)
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      const width = await page.evaluate(
        () => document.documentElement.scrollWidth,
      )
      expect(width).toBeLessThanOrEqual(viewport.width)
      if (process.env.FORM_E2E_CAPTURE === '1') {
        await viewer.screenshot({
          path: testInfo.outputPath(`assembly-${name}-${theme}.png`),
          animations: 'disabled',
        })
      }
    }
    if (name === 'mobile') {
      const { violations } = await new AxeBuilder({ page })
        .include('.viewer-engineering')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(violations).toEqual([])
    }
    await page.getByRole('combobox', { name: 'Idioma' }).selectOption('en-US')
    await expect(
      page.getByRole('combobox', { name: 'Camera view' }),
    ).toBeVisible()
    await expect(
      page.getByRole('slider', { name: 'Explosion level' }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Isolate part' }),
    ).toBeVisible()
  })
}

for (const failure of ['missing', 'wrong hash'] as const) {
  test(`offers a reference path when catalog geometry is ${failure}`, async ({
    page,
  }) => {
    const invalid = Buffer.from(bytes)
    invalid.writeUInt8(
      invalid.readUInt8(invalid.length - 1) ^ 1,
      invalid.length - 1,
    )
    await mockAssembly(page, manifest, failure === 'missing' ? null : invalid)
    await page.goto('/')
    await expect(page.getByRole('alert')).toContainText(
      'Não foi possível carregar ou verificar essa revisão do modelo.',
    )
    await expect(page.locator('.viewer-stage')).toHaveCount(0)
    await page.getByRole('link', { name: 'Explorador 3D' }).click()
    await expect(
      page.getByRole('link', { name: /Vista explodida da família/ }),
    ).toBeVisible()
  })
}

for (const id of ['od5-b3', 'od5-b14-ft65', 'ep02-kk-b3', 'odg5-fb30']) {
  test('preserves ' + id + ' as a single-body assembly', async ({ page }) => {
    test.skip(
      !process.env.FORM_E2E_URL || process.env.FORM_E2E_CAD !== '1',
      'Requires the local CAD-enabled Compose frontend.',
    )
    const index = page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/api/cad',
    )
    await page.goto('/')
    const response = await index
    expect(response.ok()).toBe(true)
    const { models } = (await response.json()) as { models: CadEntry[] }
    const model = page.getByLabel('Modelo CAD')
    const stage = page.locator('.viewer-stage')
    const entry = models.find((item) => item.id === id)
    expect(entry?.components).toHaveLength(1)
    const component = entry?.components[0]
    if (!component) throw new Error('Assembly component unavailable for ' + id)
    await model.selectOption(id)
    await expect(stage).toHaveAttribute('data-model-status', 'ready', {
      timeout: 25_000,
    })
    await expect(stage.locator('canvas')).toBeVisible()
    const details = page.locator('.cad-provenance')
    await expect(details).toHaveJSProperty('open', false)
    await details.getByText('Detalhes do modelo').click()
    await expect(details.getByText('GLB SHA-256')).toBeVisible()
    await details.getByText('Detalhes do modelo').click()
    await expect(stage).toHaveAttribute('data-selected', '')
    await page
      .getByRole('button', { name: component.name, exact: true })
      .click()
    await expect(stage).toHaveAttribute('data-selected', component.id)
    await expect(
      page.getByText('Registro do modelo · ' + entry?.name, { exact: true }),
    ).toBeVisible()
    for (const name of ['Explodido', 'Isolado', 'Corte', 'Transparente']) {
      const mode = page.getByRole('button', { name, exact: true })
      await expect(mode).toHaveAttribute('aria-disabled', 'true')
      await expect(mode).toHaveAccessibleDescription(
        /componentes separados|geometria seccionável/,
      )
    }
    await expect(
      page.getByRole('slider', { name: 'Nível de explosão' }),
    ).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: 'Isolar peça', exact: true }),
    ).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: 'Alternar transparência' }),
    ).toHaveCount(0)
  })
}
