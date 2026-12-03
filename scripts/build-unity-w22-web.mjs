import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const base = new URL(
  '../../.harness/logs/unity-w22/unity-web/',
  import.meta.url,
)
const files = readdirSync(new URL('Build/', base))
const pathFor = (suffix) => {
  const name = files.find((file) => file.endsWith(suffix))
  if (!name) throw new Error(`Missing Unity build file ${suffix}`)
  return '../Build/' + name
}
await build({
  configFile: false,
  root: fileURLToPath(new URL('../../Unity-Lab/web/', import.meta.url)),
  base: './',
  resolve: {
    alias: {
      react: fileURLToPath(new URL('../node_modules/react', import.meta.url)),
      'react-dom': fileURLToPath(
        new URL('../node_modules/react-dom', import.meta.url),
      ),
    },
  },
  define: {
    __UNITY_LAB_BUILD__: JSON.stringify({
      loader: pathFor('.loader.js'),
      dataUrl: pathFor('.data'),
      frameworkUrl: pathFor('.framework.js'),
      codeUrl: pathFor('.wasm'),
      productName: 'FORM W22 Unity Lab',
      companyName: 'FORM',
      productVersion: '1',
    }),
  },
  build: { outDir: fileURLToPath(new URL('lab/', base)), emptyOutDir: false },
})
