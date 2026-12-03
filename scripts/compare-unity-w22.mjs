import { existsSync, writeFileSync } from 'node:fs'

const evidence = new URL('../../.harness/logs/unity-w22/', import.meta.url)
const has = (name) => existsSync(new URL(name, evidence))
const item = ([file, text]) => {
  if (!has(file)) throw new Error('Missing capture ' + file)
  return `<figure><figcaption>${text}</figcaption><a href="${file}"><img src="${file}" alt="${text}" loading="lazy"></a></figure>`
}
const gallery = (items) =>
  `<div class="grid" style="--columns:${items.length}">${items.map(item).join('')}</div>`
const web = has('unity-web-isometric.png')
const main = [
  ['weg-reference.png', 'Catálogo oficial WEG'],
  ['form-baseline-isometric.png', 'FORM anterior'],
  ['weg-inside.png', 'WEG Inside'],
  ['unity-studio-isometric.png', 'Unity URP · revisão 2'],
  ['form-studio-isometric.png', 'Three.js · revisão 2'],
]
if (web) main.push(['unity-web-isometric.png', 'Unity Web · revisão 2'])
const sections = []
for (const [view, name] of [
  ['front', 'Frontal'],
  ['rear', 'Traseira'],
  ['side', 'Lateral'],
  ['exploded', 'Explodida'],
  ['transparent', 'Carcaça transparente'],
  ['detail', 'Aproximação'],
]) {
  const comparisons = [
    [`unity-studio-${view}.png`, 'Unity URP'],
    [`form-studio-${view}.png`, 'Three.js no FORM'],
  ]
  if (web && has(`unity-web-${view}.png`))
    comparisons.push([`unity-web-${view}.png`, 'Unity Web'])
  sections.push(`<section><h2>${name}</h2>${gallery(comparisons)}</section>`)
}
const details = [
  'stator',
  'rotor',
  'terminal-box',
  'front-bearing',
  'guard',
].map((part, i) => [
  `unity-studio-${part}.png`,
  [
    'Estator',
    'Rotor',
    'Caixa de ligação',
    'Rolamento dianteiro',
    'Proteção ventilada',
  ][i],
])
const mobile = has('form-mobile-mounted.png')
  ? `<section><h2>FORM em tela móvel simulada</h2>${gallery([
      ['form-mobile-mounted.png', 'Montado'],
      ['form-mobile-exploded.png', 'Explodido'],
      ['form-mobile-transparent.png', 'Carcaça transparente'],
    ])}</section>`
  : ''
writeFileSync(
  new URL('comparacao.html', evidence),
  `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>FORM · W22, Unity e Three.js</title><style>
:root{color-scheme:dark light;font-family:system-ui,sans-serif}body{margin:0 auto;max-width:100rem;padding:clamp(1rem,3vw,3rem);background:Canvas;color:CanvasText}
h1{font-size:clamp(2rem,4vw,3.1rem);line-height:1.15}h2{font-size:1.35rem;margin-top:2.2rem}p{max-width:95ch;line-height:1.55}
.grid{display:grid;grid-template-columns:repeat(var(--columns), minmax(0,1fr));gap:.8rem;margin:1rem 0 1.8rem}figure{min-width:0;margin:0}figcaption{padding-bottom:.4rem;font-size:.92rem}img{display:block;width:100%;height:auto;border-radius:.25rem}.opening img{height:clamp(110px,14vw,240px);object-fit:contain;background:#152033}
@media(max-width:900px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>
<h1>W22 educativo · comparação visual</h1>
<p>Capturas reais da revisão 2. A imagem oficial e o WEG Inside correspondem a representações da família W22 e podem diferir em montagem, proporções, iluminação e câmera. Selecione uma imagem para abri-la em tamanho integral.</p>
<section class="opening" aria-label="Comparação principal">${gallery(main)}</section>
<section><h2>Diagnóstico no Unity</h2><p>Os dois GLBs foram abertos com o mesmo cenário, câmera e configuração de renderização.</p>
${gallery([
  ['unity-baseline-isometric.png', 'GLB anterior'],
  ['unity-studio-isometric.png', 'GLB revisão 2'],
])}</section>
${sections.join('')}
<section><h2>Componentes isolados no Unity</h2>${gallery(details.slice(0, 3))}${gallery(details.slice(3))}</section>
${mobile}
</html>`,
)
