import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { format } from 'prettier'
import { generateMotor } from './industrial-modeling/export.mjs'
import { w22Definition } from './industrial-modeling/w22.definition.mjs'

const studio = process.argv.includes('--studio')
const { glb, manifest } = await generateMotor(
  w22Definition(studio ? 'studio' : 'baseline'),
)
const out = new URL('../src/features/viewer-3d/educational/', import.meta.url)
const save = (name, value) => {
  const path = new URL(name, out)
  if (process.argv.includes('--check'))
    assert.deepEqual(readFileSync(path), Buffer.from(value), name)
  else writeFileSync(path, value)
}
mkdirSync(out, { recursive: true })
const file = studio ? 'w22-studio' : 'w22'
save(file + '.glb', glb)
save(file + '.json', await format(JSON.stringify(manifest), { parser: 'json' }))
console.log(
  `W22: ${manifest.components.length} components, ${manifest.meshes} draws, ${manifest.triangles} triangles, ${glb.length} bytes.`,
)
