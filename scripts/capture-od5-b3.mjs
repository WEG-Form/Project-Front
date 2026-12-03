import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const phase = process.argv[2]
assert.ok(
  ['baseline-web', 'pilot-web'].includes(phase),
  'Choose baseline-web or pilot-web',
)
const destination = new URL(
  `../../.harness/logs/asset-production/${phase}/`,
  import.meta.url,
)
const url = 'http://127.0.0.1:4173'
mkdirSync(destination, { recursive: true })
const catalog = await (await fetch(url + '/api/cad')).json()
const entry = catalog.models.find((model) => model.id === 'od5-b3')
const data = Buffer.from(
  await (await fetch(`${url}/api/cad/od5-b3/model.glb`)).arrayBuffer(),
)
assert.equal(data.length, entry.bytes)
const gltf = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)))
const draws = gltf.meshes.flatMap((mesh) =>
  mesh.primitives.map((p) => gltf.accessors[p.indices].count),
)
const largestDraw = Math.max(...draws)
assert.equal(draws.filter((count) => count === largestDraw).length, 1)

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const results = {
  browser: browser.version(),
  hash: entry.glbSha256,
  bytes: entry.bytes,
  triangles: entry.triangles,
  profiles: [],
}
try {
  for (const [width, height, dpr, theme] of [
    [1440, 900, 1, 'light'],
    [1440, 900, 1, 'dark'],
    [390, 844, 2, 'light'],
    [390, 844, 2, 'dark'],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: dpr,
      hasTouch: width < 500,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await page.addInitScript(
      ({ theme, largestDraw }) => {
        localStorage.setItem('form.locale', 'pt-BR')
        localStorage.setItem('form.theme', theme)
        window.assetDrawCount = 0
        const draw = WebGL2RenderingContext.prototype.drawElements
        WebGL2RenderingContext.prototype.drawElements = function (
          mode,
          count,
          ...args
        ) {
          if (count === largestDraw) window.assetDrawCount++
          return draw.call(this, mode, count, ...args)
        }
      },
      { theme, largestDraw },
    )
    const capture = (name) =>
      fileURLToPath(new URL(`${width}-${theme}-${name}.png`, destination))
    const started = performance.now()
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    const canvas = page.locator(
      '.viewer-stage[data-model-status="ready"] canvas',
    )
    try {
      await canvas.waitFor({ timeout: 35_000 })
    } catch (error) {
      await page.screenshot({ path: capture('failure') })
      const stage = await page.locator('.viewer-stage').allTextContents()
      throw new Error(
        `Viewer did not reach ready: ${stage.join(' ')} ${errors.join(' ')}`,
        { cause: error },
      )
    }
    const readyMs = Math.round(performance.now() - started)
    await canvas.screenshot({ path: capture('isometric') })
    if (width === 1440) {
      await page.getByRole('button', { name: 'Aproximar câmera' }).click()
      await canvas.screenshot({ path: capture('drive-and-box') })
      const view = page.getByRole('combobox', { name: 'Vista da câmera' })
      await view.selectOption('front')
      await page.getByRole('button', { name: 'Aproximar câmera' }).click()
      await canvas.screenshot({ path: capture('housing') })
      await page.getByRole('button', { name: 'Restaurar câmera' }).click()
    }
    const box = await canvas.boundingBox()
    assert.ok(box)
    await page.mouse.move(box.x + box.width * 0.48, box.y + box.height * 0.43)
    await page.mouse.down()
    await page.evaluate(() => {
      window.assetDrawCount = 0
    })
    const orbitStart = performance.now()
    for (let step = 1; step <= 28; step++) {
      await page.mouse.move(
        box.x + box.width * (0.48 + 0.11 * Math.sin(step / 9)),
        box.y + box.height * (0.43 + 0.07 * Math.sin(step / 7)),
      )
      await new Promise((resolve) => setTimeout(resolve, 16))
    }
    await page.mouse.up()
    const seconds = (performance.now() - orbitStart) / 1000
    const resources = await canvas.evaluate((node) => ({
      drawCount: window.assetDrawCount,
      pixelRatio: node.width / node.clientWidth,
      heapMiB: performance.memory?.usedJSHeapSize / 2 ** 20,
    }))
    assert.ok(resources.drawCount > 0)
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    )
    assert.deepEqual(errors, [])
    results.profiles.push({
      width,
      height,
      theme,
      readyMs,
      orbitDrawsPerSecond: +(resources.drawCount / seconds).toFixed(1),
      pixelRatio: +resources.pixelRatio.toFixed(2),
      heapMiB: +resources.heapMiB.toFixed(1),
    })
    await page.close()
  }
} finally {
  await browser.close()
}
writeFileSync(
  new URL('results.json', destination),
  JSON.stringify(results, null, 2) + '\n',
)
