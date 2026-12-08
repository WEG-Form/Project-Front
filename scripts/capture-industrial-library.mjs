import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const phase = process.argv[2]
assert.ok(['before', 'after'].includes(phase), 'Use before or after')
const folder = new URL(
  `../../.harness/logs/industrial-library/${phase}/`,
  import.meta.url,
)
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11'],
})
const samples = []
try {
  for (const revision of ['studio', 'baseline']) {
    for (const [locale, theme, width, height] of [
      ['pt-BR', 'dark', 1440, 900],
      ['en-US', 'light', 1440, 900],
      ['pt-BR', 'light', 390, 844],
      ['en-US', 'dark', 390, 844],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      })
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.addInitScript(
        ({ locale, theme }) => {
          localStorage.setItem('form.locale', locale)
          localStorage.setItem('form.theme', theme)
        },
        { locale, theme },
      )
      await page.goto(`http://127.0.0.1:4173/?w22=${revision}`)
      await page.locator('[data-model-status="ready"] canvas').waitFor()
      const started = performance.now()
      await page
        .locator('.cad-model-select select, select#cad-model')
        .count()
        .then(async (count) => {
          if (count)
            await page
              .locator('.cad-model-select select, select#cad-model')
              .first()
              .selectOption('w22-educational')
          else
            await page
              .getByRole('combobox')
              .filter({ has: page.locator('option[value="w22-educational"]') })
              .selectOption('w22-educational')
        })
      const viewer = page.locator('[data-asset-classification="EDUCATIONAL"]')
      const canvas = viewer.locator('[data-model-status="ready"] canvas')
      await canvas.waitFor()
      const readyMs = Math.round(performance.now() - started)
      assert.equal(
        await viewer.locator('.component-panel ul button').count(),
        12,
      )
      const shot = async (state) => {
        await page.waitForTimeout(650)
        await canvas.screenshot({
          path: fileURLToPath(
            new URL(
              `${revision}-${locale}-${theme}-${width}-${state}.png`,
              folder,
            ),
          ),
        })
      }
      const pt = locale === 'pt-BR'
      const mode = (name) => viewer.getByRole('button', { name, exact: true })
      await shot('assembled')
      await mode(pt ? 'Transparente' : 'Transparent').click()
      await shot('transparent')
      await mode(pt ? 'Montado' : 'Assembled').click()
      const slider = viewer.getByRole('slider')
      await slider.fill('58')
      await shot('partial')
      await mode(pt ? 'Explodido' : 'Exploded').click()
      await shot('exploded')
      await viewer.locator('.component-panel ul button').nth(1).click()
      await shot('selected')
      await viewer.locator('.viewer-inspection').screenshot({
        path: fileURLToPath(
          new URL(`${revision}-${locale}-${theme}-${width}-panel.png`, folder),
        ),
      })
      await mode(pt ? 'Isolar peça' : 'Isolate part').click()
      await shot('isolated')
      await mode(pt ? 'Montado' : 'Assembled').click()
      await mode(pt ? 'Limpar seleção' : 'Clear selection').click()
      await shot('restored')
      const graphics = await canvas.evaluate((element) => {
        const gl = element.getContext('webgl2')
        const debug = gl?.getExtension('WEBGL_debug_renderer_info')
        return {
          renderer: debug
            ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
            : 'unavailable',
          heapMiB: +(performance.memory?.usedJSHeapSize / 2 ** 20).toFixed(1),
          width: element.width,
          height: element.height,
        }
      })
      assert.deepEqual(errors, [])
      samples.push({
        revision,
        locale,
        theme,
        width,
        readyMs,
        ...graphics,
        errors,
      })
      await page.close()
    }
  }
  const assets = [
    'w22.glb',
    'w22.json',
    'w22-studio.glb',
    'w22-studio.json',
  ].map((name) => {
    const data = readFileSync(
      new URL(`../src/features/viewer-3d/educational/${name}`, import.meta.url),
    )
    return {
      name,
      bytes: data.length,
      sha256: createHash('sha256').update(data).digest('hex'),
    }
  })
  writeFileSync(
    new URL('results.json', folder),
    JSON.stringify({ chrome: browser.version(), assets, samples }, null, 2),
  )
  console.log(
    `${phase}: ${samples.length} browser profiles, 64 captures, zero page errors`,
  )
} finally {
  await browser.close()
}
