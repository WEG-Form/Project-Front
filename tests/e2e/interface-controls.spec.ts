import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  test.skip(process.env.FORM_E2E_CAD !== '1', 'Uses the local catalog')
  await page.addInitScript(() => {
    localStorage.setItem('form.locale', 'pt-BR')
    localStorage.setItem('form.theme', 'dark')
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

test('keeps the navigation and page gutters fixed across routes', async ({
  page,
}) => {
  for (const width of [1440, 820, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    let expected: { x: number; width: number } | undefined
    let expectedNav: { x: number; y: number; width: number } | undefined
    for (const route of [
      '/',
      '/catalog',
      '/explorer',
      '/parts',
      '/search',
      '/compare',
      '/scope',
    ]) {
      if (route === '/catalog') {
        await page.locator('.main-nav a[href="/catalog"]').click()
        await expect(page).toHaveURL(/\/catalog$/)
      } else {
        await page.goto(route)
      }
      await page.evaluate(() => document.fonts.ready)
      const bounds = await page.locator('main > .wrap').boundingBox()
      const nav = await page.locator('.main-nav').boundingBox()
      if (!bounds || !nav)
        throw new Error('Missing page container or navigation')
      expected ??= bounds
      expectedNav ??= nav
      expect(Math.abs(bounds.x - expected.x)).toBeLessThan(1)
      expect(Math.abs(bounds.width - expected.width)).toBeLessThan(1)
      expect(Math.abs(nav.x - expectedNav.x)).toBeLessThan(1)
      expect(Math.abs(nav.y - expectedNav.y)).toBeLessThan(1)
      expect(Math.abs(nav.width - expectedNav.width)).toBeLessThan(1)
      await expect(page.locator('.catalog-access-trigger')).toHaveCount(0)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width)
    }
  }
})

test('opens styled selectors, marks the selected option and contains preference icons', async ({
  page,
}) => {
  await page.goto('/compare')
  expect(
    await page.evaluate(() => CSS.supports('appearance', 'base-select')),
  ).toBe(true)
  for (const preference of await page.locator('.preference').all()) {
    const select = await preference.locator('select').boundingBox()
    const icon = await preference.locator('svg').boundingBox()
    if (!select || !icon) throw new Error('Missing preference control')
    expect(icon.x).toBeGreaterThan(select.x)
    expect(icon.x + icon.width).toBeLessThan(select.x + select.width)
    expect(
      Math.abs(icon.y + icon.height / 2 - (select.y + select.height / 2)),
    ).toBeLessThan(1)
  }
  const language = page.getByRole('combobox', { name: 'Idioma' })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await language.click()
  await expect
    .poll(() => language.evaluate((select) => select.matches(':open')))
    .toBe(true)
  expect(
    await language.evaluate((select) =>
      parseFloat(getComputedStyle(select, '::picker(select)').borderRadius),
    ),
  ).toBeGreaterThanOrEqual(12)
  expect(
    await language.evaluate((select) =>
      parseFloat(
        getComputedStyle(select, '::picker(select)').transitionDuration,
      ),
    ),
  ).toBeGreaterThan(0)
  await page.getByRole('option', { name: 'EN-US', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await page.getByRole('combobox', { name: 'Language' }).click()
  await page.getByRole('option', { name: 'PT-BR', exact: true }).click()
  const choice = page.getByRole('combobox', {
    name: 'Componente 1',
    exact: true,
  })
  expect(
    await choice.evaluate((select) =>
      parseFloat(getComputedStyle(select).paddingRight),
    ),
  ).toBeGreaterThanOrEqual(14)
  await choice.selectOption('w22-housing')
  await expect(choice).toHaveValue('w22-housing')
  await choice.click()
  const checked = choice.locator('option:checked')
  expect(
    await checked.evaluate((option) => getComputedStyle(option).fontWeight),
  ).toBe('650')
  await page.keyboard.press('Escape')
})

test('fits the component tree and opens separate inspection panels in fullscreen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const viewer = page.locator('[data-asset-classification="EDUCATIONAL"]')
  const stage = viewer.locator('.viewer-stage')
  await expect(stage).toHaveAttribute('data-model-status', 'ready', {
    timeout: 25_000,
  })
  const canvas = await stage.locator('canvas').elementHandle()
  const left = viewer.locator('.component-panel'),
    right = viewer.locator('.viewer-inspection')
  const leftWidth = (await left.boundingBox())!.width,
    rightWidth = (await right.boundingBox())!.width
  await expect(left.getByRole('button', { name: /Ampliar/ })).toHaveCount(0)
  await expect(left.locator('ul button svg')).toHaveCount(0)
  expect(
    await left.evaluate((panel) => panel.scrollWidth - panel.clientWidth),
  ).toBe(0)
  const workbench = (await viewer.boundingBox())!
  for (const sidebar of [left, right]) {
    const box = (await sidebar.boundingBox())!
    expect(
      Math.abs(workbench.y + workbench.height - (box.y + box.height) - 1),
    ).toBeLessThan(1)
  }
  await viewer
    .getByRole('button', { name: 'Ampliar Inspeção técnica', exact: true })
    .click()
  expect((await right.boundingBox())!.width).toBeGreaterThan(rightWidth)
  const resize = viewer.getByRole('separator', {
    name: 'Redimensionar Componentes do CAD',
  })
  await resize.focus()
  await resize.press('ArrowRight')
  await expect(resize).toHaveAttribute('aria-valuenow', '248')
  expect((await left.boundingBox())!.width).toBeGreaterThan(leftWidth)
  const grip = (await resize.boundingBox())!
  await page.mouse.move(grip.x + 2, grip.y + grip.height / 2)
  await page.mouse.down()
  await page.mouse.move(grip.x + 34, grip.y + grip.height / 2, { steps: 4 })
  await page.mouse.up()
  expect(Number(await resize.getAttribute('aria-valuenow'))).toBeGreaterThan(
    248,
  )
  await stage.getByRole('button', { name: 'Tela cheia', exact: true }).click()
  await expect
    .poll(() =>
      page.evaluate(() =>
        document.fullscreenElement?.classList.contains('viewer-stage'),
      ),
    )
    .toBe(true)
  await expect(stage).toHaveAttribute('data-fullscreen', 'true')
  expect(
    await page.evaluate(
      () => document.fullscreenElement?.querySelectorAll('aside').length,
    ),
  ).toBe(0)
  expect((await stage.boundingBox())!.width).toBe(
    await page.evaluate(() => innerWidth),
  )
  expect((await stage.boundingBox())!.height).toBe(
    await page.evaluate(() => innerHeight),
  )
  const canvasBox = (await stage.locator('canvas').boundingBox())!
  await page.mouse.click(
    canvasBox.x + canvasBox.width * 0.54,
    canvasBox.y + canvasBox.height * 0.47,
  )
  const wipe = stage.locator('.fullscreen-inspection')
  await expect(wipe.getByRole('heading', { name: 'Carcaça' })).toBeVisible()
  await expect(wipe.getByText('Descrição e função')).toBeVisible()
  await stage.getByRole('button', { name: 'Motor', exact: true }).click()
  await expect(
    wipe.getByRole('heading', { name: 'Informações do motor' }),
  ).toBeVisible()
  await expect(
    wipe.getByRole('link', { name: /Vista explodida oficial/ }),
  ).toBeVisible()
  await expect(wipe.getByRole('heading', { name: 'Carcaça' })).toHaveCount(0)
  await stage.getByRole('button', { name: 'Peça', exact: true }).click()
  await expect(wipe.getByRole('heading', { name: 'Carcaça' })).toBeVisible()
  await wipe.getByRole('button', { name: 'Fechar informações' }).click()
  await expect(wipe).toBeHidden()
  await expect(
    stage.getByRole('button', { name: 'Peça', exact: true }),
  ).toBeFocused()
  await stage.getByRole('slider', { name: 'Nível de explosão' }).fill('58')
  await stage
    .getByRole('button', { name: 'Sair da tela cheia', exact: true })
    .click()
  await expect(stage).toHaveAttribute('data-fullscreen', 'false')
  await expect(stage).toHaveAttribute('data-selected', 'housing')
  await expect(stage).toHaveAttribute('data-explosion', '0.58')
  expect(await canvas?.evaluate((element) => element.isConnected)).toBe(true)
  await expect(
    page.getByText('Modelo educativo com proporções ilustrativas.', {
      exact: false,
    }),
  ).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Corte', exact: true }),
  ).toHaveCount(0)
})

test('filters documented differences and removes comparison choices individually', async ({
  page,
}) => {
  await page.goto('/compare?components=w22-housing,w22-rotor')
  await expect(page.getByRole('table')).toBeVisible()
  await page
    .getByRole('button', { name: 'Apenas diferenças', exact: true })
    .click()
  await expect(
    page.getByRole('button', { name: 'Apenas diferenças', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  for (const row of await page.locator('tr[data-difference]').all())
    await expect(row).toHaveAttribute('data-difference', 'true')
  await page
    .getByRole('button', { name: 'Todas as características', exact: true })
    .click()
  await page
    .getByRole('button', { name: 'Remover componente 2', exact: true })
    .click()
  await expect(page).toHaveURL(/components=w22-housing$/)
  await expect(
    page.getByText('Selecione ao menos dois componentes distintos.', {
      exact: false,
    }),
  ).toHaveCount(1)
})
