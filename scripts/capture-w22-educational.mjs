import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const asset = new URL('../src/features/viewer-3d/educational/', import.meta.url)
const manifest = JSON.parse(readFileSync(new URL('w22.json', asset)))
const blob = readFileSync(new URL('w22.glb', asset))
const gltf = JSON.parse(blob.subarray(20, 20 + blob.readUInt32LE(12)))
const primitiveSizes = gltf.meshes.flatMap((mesh) =>
  mesh.primitives.map((p) => gltf.accessors[p.indices].count),
)
const witness = Math.max(...primitiveSizes)
assert.equal(primitiveSizes.filter((count) => count === witness).length, 1)
assert.equal(
  primitiveSizes.reduce((sum, count) => sum + count / 3, 0),
  manifest.triangles,
)
const output = new URL(
  '../../.harness/logs/w22-procedural/browser/',
  import.meta.url,
)
mkdirSync(output, { recursive: true })
const url = 'http://127.0.0.1:4173/'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const report = {
  browser: browser.version(),
  geometry: {
    meshes: manifest.meshes,
    triangles: manifest.triangles,
    bytes: manifest.bytes,
  },
  profiles: [],
}

try {
  for (const [width, height, deviceScaleFactor, theme] of [
    [1440, 900, 1, 'light'],
    [1440, 900, 1, 'dark'],
    [390, 844, 2, 'light'],
    [390, 844, 2, 'dark'],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor,
      hasTouch: width < 500,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await page.addInitScript(
      ({ theme, witness }) => {
        localStorage.setItem('form.locale', 'pt-BR')
        localStorage.setItem('form.theme', theme)
        window.drawProbe = { enabled: false, frames: 0, draws: 0 }
        const draw = WebGL2RenderingContext.prototype.drawElements
        WebGL2RenderingContext.prototype.drawElements = function (
          mode,
          count,
          ...args
        ) {
          if (window.drawProbe.enabled) {
            window.drawProbe.draws++
            if (count === witness) window.drawProbe.frames++
          }
          return draw.call(this, mode, count, ...args)
        }
        const arrays = WebGL2RenderingContext.prototype.drawArrays
        WebGL2RenderingContext.prototype.drawArrays = function (...args) {
          if (window.drawProbe.enabled) window.drawProbe.draws++
          return arrays.apply(this, args)
        }
      },
      { theme, witness },
    )

    const file = (name) =>
      fileURLToPath(new URL(`${width}-${theme}-${name}.png`, output))
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    const baseline = page.locator('[data-model-status="ready"] canvas')
    await baseline.waitFor({ timeout: 25_000 })
    if (width === 1440 && theme === 'light') {
      await baseline.screenshot({ path: file('official-od5') })
    }
    const started = performance.now()
    await page.getByLabel('Modelo CAD').selectOption('w22-educational')
    const viewer = page.locator('[data-asset-classification="EDUCATIONAL"]')
    const canvas = viewer.locator('[data-model-status="ready"] canvas')
    await canvas.waitFor({ timeout: 25_000 })
    const readyMs = Math.round(performance.now() - started)
    await canvas.screenshot({ path: file('mounted') })
    const box = await canvas.boundingBox()
    assert.ok(box)
    await page.mouse.move(box.x + box.width * 0.49, box.y + box.height * 0.49)
    await page.mouse.down()
    await page.evaluate(() => {
      window.drawProbe = { enabled: true, frames: 0, draws: 0 }
    })
    const orbitStarted = performance.now()
    for (let step = 1; step <= 28; step++) {
      await page.mouse.move(
        box.x + box.width * (0.49 + 0.13 * Math.sin(step / 9)),
        box.y + box.height * (0.49 + 0.07 * Math.sin(step / 7)),
      )
      await new Promise((resolve) => setTimeout(resolve, 16))
    }
    await page.mouse.up()
    const seconds = (performance.now() - orbitStarted) / 1000
    const resources = await canvas.evaluate((node) => {
      window.drawProbe.enabled = false
      return {
        ...window.drawProbe,
        dpr: node.width / node.clientWidth,
        heapMiB: performance.memory?.usedJSHeapSize / 2 ** 20,
      }
    })
    assert.ok(resources.frames > 0)
    await viewer.getByRole('button', { name: 'Restaurar câmera' }).click()
    await viewer
      .getByRole('button', { name: 'Transparente', exact: true })
      .click()
    await canvas.screenshot({ path: file('transparent') })
    await viewer.getByRole('button', { name: 'Montado', exact: true }).click()
    await viewer.getByRole('button', { name: 'Explodido', exact: true }).click()
    await canvas.screenshot({ path: file('exploded') })
    if (width === 1440 && theme === 'dark') {
      for (const [name, image] of [
        ['Estator bobinado', 'stator'],
        ['Rotor', 'rotor'],
        ['Rolamento dianteiro', 'bearing'],
        ['Proteção do ventilador', 'guard'],
        ['Caixa de ligação', 'terminals'],
      ]) {
        await viewer.getByRole('button', { name, exact: true }).click()
        await viewer
          .getByRole('button', { name: 'Isolar peça', exact: true })
          .click()
        await viewer
          .getByRole('button', { name: 'Enquadrar seleção', exact: true })
          .click()
        await canvas.screenshot({ path: file(image) })
        await viewer
          .getByRole('button', { name: 'Sair do isolamento', exact: true })
          .click()
      }
      await viewer.getByRole('button', { name: 'Montado', exact: true }).click()
      await viewer.screenshot({ path: file('workspace') })
    }
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    )
    assert.deepEqual(errors, [])
    report.profiles.push({
      width,
      height,
      theme,
      readyMs,
      fps: +(resources.frames / seconds).toFixed(1),
      drawsPerFrame: +(resources.draws / resources.frames).toFixed(1),
      heapMiB: +resources.heapMiB.toFixed(1),
      renderDpr: +resources.dpr.toFixed(2),
    })
    await page.close()
  }
} finally {
  await browser.close()
}
writeFileSync(
  new URL('results.json', output),
  JSON.stringify(report, null, 2) + '\n',
)
