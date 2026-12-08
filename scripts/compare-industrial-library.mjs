import assert from 'node:assert/strict'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const folder = new URL(
  '../../.harness/logs/industrial-library/',
  import.meta.url,
)
const before = JSON.parse(readFileSync(new URL('before/results.json', folder)))
const after = JSON.parse(readFileSync(new URL('after/results.json', folder)))
assert.deepEqual(
  after.assets,
  before.assets,
  'Canonical GLBs and manifests must match',
)
const names = readdirSync(new URL('before/', folder))
  .filter((name) => name.endsWith('.png'))
  .sort()
assert.equal(names.length, 64)
assert.deepEqual(
  names,
  readdirSync(new URL('after/', folder))
    .filter((name) => name.endsWith('.png'))
    .sort(),
)
const browser = await chromium.launch({ channel: 'chrome' })
const differences = []
try {
  const page = await browser.newPage()
  for (const name of names) {
    const images = ['before', 'after'].map((phase) =>
      readFileSync(new URL(`${phase}/${name}`, folder)).toString('base64'),
    )
    const difference = await page.evaluate(async (images) => {
      const decoded = await Promise.all(
        images.map(async (encoded) => {
          const image = new Image()
          image.src = 'data:image/png;base64,' + encoded
          await image.decode()
          return image
        }),
      )
      const [a, b] = decoded
      if (a.width !== b.width || a.height !== b.height)
        return { changedFraction: 1, differentDimensions: true }
      const canvas = document.createElement('canvas')
      canvas.width = a.width
      canvas.height = a.height
      const context = canvas.getContext('2d', { willReadFrequently: true })
      const pixels = (image) => {
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, canvas.width, canvas.height).data
      }
      const initial = pixels(a),
        final = pixels(b)
      let changed = 0,
        absoluteDifference = 0
      for (let offset = 0; offset < initial.length; offset += 4) {
        let significant = false
        for (let channel = 0; channel < 3; channel++) {
          const delta = Math.abs(
            initial[offset + channel] - final[offset + channel],
          )
          significant ||= delta > 8
          absoluteDifference += delta
        }
        if (significant) changed++
      }
      return {
        changedFraction: changed / (initial.length / 4),
        meanChannelDifference: absoluteDifference / (initial.length * 0.75),
      }
    }, images)
    differences.push({ name, ...difference })
  }
} finally {
  await browser.close()
}
const result = {
  assetsIdentical: true,
  profiles: after.samples.length,
  captures: differences.length,
  differences,
  before: before.samples,
  after: after.samples,
}
writeFileSync(
  new URL('comparison.json', folder),
  JSON.stringify(result, null, 2),
)
const rows = names
  .map(
    (name) =>
      `<section><h2>${name}</h2><div><figure><figcaption>Before</figcaption><img src="before/${name}"></figure><figure><figcaption>After</figcaption><img src="after/${name}"></figure></div></section>`,
  )
  .join('')
writeFileSync(
  new URL('comparison.html', folder),
  `<!doctype html><html lang="en"><meta charset="utf-8"><title>W22 industrial library regression</title><style>body{margin:24px;background:#15191f;color:#eee;font:14px system-ui}h1{font-size:24px}h2{font-size:16px}section{margin:30px 0}section>div{display:flex;gap:16px}figure{margin:0;width:50%}img{max-width:100%;height:auto}figcaption{padding:8px 0}</style><h1>W22 before / after — identical canonical assets</h1>${rows}</html>`,
)
const worst = Math.max(...differences.map((item) => item.changedFraction))
console.log(
  `Compared ${differences.length} pairs; maximum changed pixel fraction: ${worst}`,
)
assert.ok(
  worst <= 0.001,
  'Visual regression exceeds 0.1% at an 8/255 channel tolerance; inspect comparison.html',
)
