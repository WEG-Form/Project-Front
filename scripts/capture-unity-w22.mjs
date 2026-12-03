import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const folder = new URL('../../.harness/logs/unity-w22/', import.meta.url)
mkdirSync(folder, { recursive: true })
const path = (file) => fileURLToPath(new URL(file, folder))
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11'],
})
const samples = { chrome: browser.version(), form: [] }
const webPreview = process.argv.includes('--web')
const mobilePreview = process.argv.includes('--mobile')

function installProbe() {
  window.draws = 0
  const renderer = WebGL2RenderingContext.prototype
  for (const method of [
    'drawElements',
    'drawArrays',
    'drawElementsInstanced',
    'drawArraysInstanced',
  ]) {
    const original = renderer[method]
    renderer[method] = function (...args) {
      window.draws++
      return original.apply(this, args)
    }
  }
}

function info(canvas) {
  const gl = canvas.getContext('webgl2')
  const debug = gl?.getExtension('WEBGL_debug_renderer_info')
  return {
    renderer: debug
      ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
      : 'unavailable',
    width: canvas.width,
    height: canvas.height,
    heapMiB: +(performance.memory?.usedJSHeapSize / 2 ** 20).toFixed(1),
  }
}

try {
  for (const revision of webPreview || mobilePreview
    ? []
    : ['baseline', 'studio']) {
    const page = await browser.newPage({
      viewport: { width: 1441, height: 901 },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.addInitScript(installProbe)
    await page.addInitScript(() => {
      localStorage.setItem('form.locale', 'pt-BR')
      localStorage.setItem('form.theme', 'dark')
    })
    await page.goto('http://127.0.0.1:4173/?w22=' + revision)
    await page.locator('[data-model-status="ready"] canvas').waitFor()
    const select = page.getByLabel('Modelo CAD')
    const started = performance.now()
    await select.selectOption('w22-educational')
    const viewer = page.locator('[data-asset-classification="EDUCATIONAL"]')
    const canvas = viewer.locator('[data-model-status="ready"] canvas')
    await canvas.waitFor()
    const readyMs = Math.round(performance.now() - started)
    assert.equal(
      await viewer.getAttribute('data-asset-revision'),
      revision === 'baseline' ? '1' : '2',
    )
    await canvas.screenshot({ path: path(`form-${revision}-isometric.png`) })
    const graphics = await canvas.evaluate(info)
    const view = viewer.getByRole('combobox', { name: 'Vista da câmera' })
    for (const [choice, label] of [
      ['front', 'side'],
      ['side', 'rear'],
      ['top', 'top'],
    ]) {
      await view.selectOption(choice)
      await canvas.screenshot({ path: path(`form-${revision}-${label}.png`) })
    }
    await view.selectOption('side')
    const head = await canvas.boundingBox()
    assert.ok(head)
    await page.mouse.move(
      head.x + head.width * 0.33,
      head.y + head.height * 0.46,
    )
    await page.mouse.down()
    await page.mouse.move(
      head.x + head.width * 0.33 + head.height / 2,
      head.y + head.height * 0.46,
      { steps: 22 },
    )
    await page.mouse.up()
    await canvas.screenshot({ path: path(`form-${revision}-front.png`) })
    await viewer.getByRole('button', { name: 'Restaurar câmera' }).click()
    await viewer.getByRole('button', { name: 'Aproximar câmera' }).click()
    await canvas.screenshot({ path: path(`form-${revision}-detail.png`) })
    await viewer.getByRole('button', { name: 'Restaurar câmera' }).click()
    await viewer
      .getByRole('button', { name: 'Transparente', exact: true })
      .click()
    await canvas.screenshot({ path: path(`form-${revision}-transparent.png`) })
    await viewer.getByRole('button', { name: 'Montado', exact: true }).click()
    await viewer.getByRole('button', { name: 'Explodido', exact: true }).click()
    await canvas.screenshot({ path: path(`form-${revision}-exploded.png`) })
    await viewer.getByRole('button', { name: 'Montado', exact: true }).click()
    const box = await canvas.boundingBox()
    assert.ok(box)
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.45)
    await page.mouse.down()
    await page.evaluate(() => {
      window.draws = 0
    })
    const orbit = performance.now()
    for (let step = 0; step < 90; step++) {
      await page.mouse.move(
        box.x + box.width * (0.5 + 0.09 * Math.sin(step / 18)),
        box.y + box.height * (0.45 + 0.04 * Math.sin(step / 21)),
      )
      await new Promise((resolve) => setTimeout(resolve, 8))
    }
    await page.mouse.up()
    const elapsed = performance.now() - orbit
    const manifest = JSON.parse(
      readFileSync(
        new URL(
          `../src/features/viewer-3d/educational/w22${revision === 'studio' ? '-studio' : ''}.json`,
          import.meta.url,
        ),
      ),
    )
    const draws = await page.evaluate(() => window.draws)
    const frames = draws / (manifest.meshes + 1)
    samples.form.push({
      revision,
      ...graphics,
      readyMs,
      draws,
      expectedDrawsPerFrame: manifest.meshes + 1,
      orbitFramesPerSecond: +((frames * 1000) / elapsed).toFixed(1),
      orbitFrameMs: +(elapsed / frames).toFixed(1),
      bytes: manifest.bytes,
      triangles: manifest.triangles,
      errors,
    })
    assert.deepEqual(errors, [])
    await page.close()
  }

  if (mobilePreview) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    await page.addInitScript(() => {
      localStorage.setItem('form.locale', 'pt-BR')
      localStorage.setItem('form.theme', 'dark')
    })
    await page.goto('http://127.0.0.1:4173/')
    await page.locator('[data-model-status="ready"] canvas').waitFor()
    const started = performance.now()
    await page.getByLabel('Modelo CAD').selectOption('w22-educational')
    const viewer = page.locator('[data-asset-revision="2"]')
    const canvas = viewer.locator('[data-model-status="ready"] canvas')
    await canvas.waitFor()
    const readyMs = Math.round(performance.now() - started)
    await canvas.screenshot({ path: path('form-mobile-mounted.png') })
    await viewer.getByRole('button', { name: 'Explodido', exact: true }).click()
    await canvas.screenshot({ path: path('form-mobile-exploded.png') })
    await viewer.getByRole('button', { name: 'Montado', exact: true }).click()
    await viewer
      .getByRole('button', { name: 'Transparente', exact: true })
      .click()
    await canvas.screenshot({ path: path('form-mobile-transparent.png') })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
    )
    samples.mobile = { ...(await canvas.evaluate(info)), readyMs }
  }

  if (webPreview) {
    const page = await browser.newPage({
      viewport: { width: 1142, height: 990 },
      deviceScaleFactor: 1,
    })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.addInitScript(installProbe)
    await page.addInitScript(() => {
      window.messages = []
      window.addEventListener('form-unity-lab', ({ detail }) =>
        window.messages.push(detail),
      )
    })
    const started = performance.now()
    await page.goto('http://127.0.0.1:4182/lab/')
    await page.getByRole('button', { name: 'Load W22' }).waitFor()
    await page
      .getByRole('button', { name: 'Load W22' })
      .click({ timeout: 120_000 })
    await page.waitForFunction(() =>
      window.messages.some((event) => event.type === 'loaded'),
    )
    const readyMs = Math.round(performance.now() - started)
    const canvas = page.locator('canvas')
    // Player initialization and bridge readiness precede the Unity splash removal.
    await page.waitForTimeout(4200)
    await canvas.screenshot({ path: path('unity-web-isometric.png') })
    const graphics = await canvas.evaluate(info)
    const component = page.getByLabel('Component')
    const selectionStarted = performance.now()
    await component.selectOption('stator')
    await page.waitForFunction(() =>
      window.messages.some(
        (event) => event.type === 'selection' && event.id === 'stator',
      ),
    )
    const selectionMs = Math.round(performance.now() - selectionStarted)
    await page.getByRole('checkbox', { name: 'Isolate', exact: true }).check()
    await page.waitForFunction(() =>
      window.messages.some(
        (event) => event.type === 'isolation' && event.id === 'stator',
      ),
    )
    await page.getByRole('checkbox', { name: 'Isolate', exact: true }).uncheck()
    await page.getByRole('slider', { name: 'Explosion' }).fill('100')
    await page.waitForFunction(() =>
      window.messages.some(
        (event) => event.type === 'explosion' && event.value === 1,
      ),
    )
    await canvas.screenshot({ path: path('unity-web-exploded.png') })
    await page.getByRole('slider', { name: 'Explosion' }).fill('0')
    await page.getByRole('checkbox', { name: 'Transparent housing' }).check()
    await page.waitForFunction(() =>
      window.messages.some(
        (event) => event.type === 'transparency' && event.value === 1,
      ),
    )
    await canvas.screenshot({ path: path('unity-web-transparent.png') })
    await page.getByRole('checkbox', { name: 'Transparent housing' }).uncheck()
    for (const name of ['front', 'rear', 'side', 'detail']) {
      await page.getByLabel('Camera').selectOption(name)
      await page
        .getByRole('status')
        .getByText('camera · ' + name)
        .waitFor()
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      )
      await canvas.screenshot({ path: path(`unity-web-${name}.png`) })
    }
    await page.getByLabel('Theme').selectOption('light')
    await page.waitForFunction(() =>
      window.messages.some(
        (event) => event.type === 'theme' && event.id === 'light',
      ),
    )
    await page.getByLabel('Theme').selectOption('dark')
    await page.getByLabel('Camera').selectOption('isometric')
    await page.getByRole('button', { name: 'Measure orbit' }).click()
    const drawWindow = await page.evaluate(async () => {
      const counts = []
      let last = window.draws
      for (let index = 0; index < 60; index++) {
        await new Promise((resolve) => requestAnimationFrame(resolve))
        const now = window.draws
        if (now > last) counts.push(now - last)
        last = now
      }
      return counts.sort((a, b) => a - b)
    })
    await page.waitForFunction(
      () => window.messages.some((event) => event.id === 'frame-ms-p95'),
      { timeout: 60_000 },
    )
    await component.evaluate((select) => {
      select.add(new Option('Unexpected part', 'unknown'))
    })
    await component.selectOption('unknown')
    await page.waitForFunction(() =>
      window.messages.some(
        (event) =>
          event.type === 'error' && event.message === 'Unknown component',
      ),
    )
    const events = await page.evaluate(() => window.messages)
    const failures = events.filter((event) => event.type === 'error')
    assert.deepEqual(
      failures.map((event) => event.message),
      ['Unknown component'],
    )
    assert.deepEqual(errors, [])
    samples.unityWeb = {
      ...graphics,
      readyMs,
      selectionMs,
      drawsPerActiveBrowserFrame: drawWindow[Math.floor(drawWindow.length / 2)],
      events,
    }
  }
} finally {
  await browser.close()
}

writeFileSync(
  path(
    webPreview
      ? 'unity-web-metrics.json'
      : mobilePreview
        ? 'mobile-metrics.json'
        : 'three-metrics.json',
  ),
  JSON.stringify(samples, null, 2) + '\n',
)
