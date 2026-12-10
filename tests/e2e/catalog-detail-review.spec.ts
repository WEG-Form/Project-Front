import { expect, test } from '@playwright/test'

test('aligns search and guided actions with their associated fields', async ({
  page,
}) => {
  test.skip(!process.env.FORM_E2E_URL, 'Requires the Compose catalog API')
  const dimensions = (element: Element) => {
    const css = getComputedStyle(element)
    return [css.height, css.borderTopLeftRadius, css.backgroundColor]
  }
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 920 })
    for (const path of [
      '/catalog',
      '/parts',
      '/search',
      '/glossary',
      '/identify',
    ]) {
      await page.goto(path)
      const guide = path === '/identify'
      const field = guide
        ? page.getByRole('combobox', { name: 'Sistema', exact: true })
        : page.locator('form input[type="search"]')
      const action = guide
        ? page.getByRole('button', { name: 'Continuar', exact: true })
        : page.locator('form button[type="submit"]')
      await expect(field).toBeVisible()
      expect(await action.evaluate(dimensions)).toEqual(
        await field.evaluate(dimensions),
      )
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width)
    }
  }
})

test('publishes sourced configuration details and hides unsupported sections', async ({
  page,
}) => {
  test.skip(!process.env.FORM_E2E_URL, 'Requires the Compose catalog API')
  await page.route('https://*.weg.net/**', (route) => route.abort())
  await page.goto('/catalog/16771964')
  const docs = page.getByRole('region', {
    name: 'Documentação da configuração',
  })
  for (const expected of [
    /Fixação Com pés/,
    /Flange Sem flange/,
    /Posição da caixa de ligação Superior/,
    /Classe de eficiência IE1/,
  ]) {
    await expect(docs.getByRole('row', { name: expected })).toBeVisible()
  }
  await expect(docs.getByRole('columnheader')).toHaveCount(3)
  await expect(docs.locator('.configuration-evidence a')).toHaveCount(1)
  await expect(docs.getByText('Fontes da ficha técnica')).toBeVisible()
  await page.goto('/catalog/12930830')
  await expect(
    page.getByRole('heading', { name: 'Dimensões documentadas' }),
  ).toBeVisible()
  await expect(page.getByText('22 mm', { exact: true })).toBeVisible()
  await page.goto('/parts/w22-housing')
  await expect(
    page.getByRole('heading', { name: 'Referências visuais', exact: true }),
  ).toBeVisible()
  for (const name of [
    'Características técnicas',
    'Dimensões',
    'Revisões da peça',
    'Compatibilidade',
  ]) {
    await expect(page.getByRole('heading', { name, exact: true })).toHaveCount(
      0,
    )
  }
  await page.goto('/parts/FAN-E63')
  await expect(
    page.getByRole('heading', {
      name: 'Características técnicas',
      exact: true,
    }),
  ).toBeVisible()
  await expect(
    page.getByRole('cell', { name: 'IEC 63', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Dimensões', exact: true }),
  ).toHaveCount(0)
})

test('uses the same catalog row and matched glossary controls', async ({
  page,
}) => {
  test.skip(!process.env.FORM_E2E_URL, 'Requires the Compose catalog API')
  for (const path of ['/catalog', '/parts']) {
    await page.goto(path)
    const link = page
      .locator('li.discovery-row > a.discovery-result-link')
      .first()
    await expect(link).toBeVisible()
    await expect(link).toHaveCSS('padding-inline-start', '16px')
    await expect(link).toHaveCSS('padding-inline-end', '16px')
    await expect(link.locator('..')).toHaveCSS('padding-inline-start', '0px')
    await expect(link.locator('strong')).toBeVisible()
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/glossary')
  const field = page.getByRole('searchbox', { name: 'Filtrar termos' })
  const button = page.getByRole('button', { name: 'Pesquisar', exact: true })
  const styles = (element: Element) => {
    const css = getComputedStyle(element)
    return [css.borderTopLeftRadius, css.height, css.backgroundColor]
  }
  expect(await button.evaluate(styles)).toEqual(await field.evaluate(styles))
})

test('keeps the current viewer mounted and frozen until the next model is ready', async ({
  page,
}) => {
  await page.goto('/')
  const oldViewer = page.locator('[data-asset-id="w22-educational"]')
  const newViewer = page.locator('[data-asset-id="w60-wpii-educational"]')
  await expect(oldViewer.locator('[data-model-status="ready"]')).toBeVisible({
    timeout: 25000,
  })
  await expect(page.locator('.cad-swap-progress')).toHaveCount(0)
  const original = await oldViewer.boundingBox()
  let resolveDownload!: () => void
  const release = new Promise<void>((resolve) => {
    resolveDownload = resolve
  })
  await page.route('**/w60-wpii-*.glb', async (route) => {
    await release
    await route.continue()
  })
  try {
    await page
      .locator('.cad-library-header select')
      .selectOption('w60-wpii-educational')
    await expect(page.locator('.cad-swap-progress')).toBeVisible()
    await expect(page.locator('.cad-swap-content')).toHaveAttribute('inert', '')
    await expect(oldViewer).toBeVisible()
    expect(await oldViewer.boundingBox()).toEqual(original)
    await expect(newViewer).toHaveCount(0)
  } finally {
    resolveDownload()
  }
  await expect(newViewer.locator('[data-model-status="ready"]')).toBeVisible({
    timeout: 25000,
  })
  await expect(page.locator('.cad-swap-progress')).toHaveCount(0)
  await expect(oldViewer).toHaveCount(0)
})

test('renders technical fields, documented components and an inline model in product and part records', async ({
  page,
}) => {
  test.skip(!process.env.FORM_E2E_URL, 'Requires the Compose catalog API')
  await page.goto('/catalog/16174907')
  await expect(
    page.getByRole('row', { name: /^Potência 1\.100 kW/ }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Componentes documentados pela WEG' }),
  ).toBeVisible({ timeout: 25000 })
  await page
    .getByRole('button', { name: 'Abrir visualização nesta página' })
    .click()
  await expect(
    page.locator('[data-asset-id="w60-ic611"] [data-model-status="ready"]'),
  ).toBeVisible()
  await page.getByRole('link', { name: /Trocador ar-ar W60 IC611/ }).click()
  await expect(
    page.getByRole('heading', {
      name: 'Trocador ar-ar W60 IC611',
      exact: true,
    }),
  ).toBeVisible()
  await page
    .getByRole('button', { name: 'Abrir visualização nesta página' })
    .click()
  await expect(
    page.locator('[data-selected="heat-exchanger"][data-model-status="ready"]'),
  ).toBeVisible({ timeout: 25000 })
})
