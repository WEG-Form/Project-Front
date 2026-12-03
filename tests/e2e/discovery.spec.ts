import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

test.skip(
  !process.env.FORM_E2E_URL,
  'The discovery suite requires the local Compose API.',
)

const productUrl = '/catalog/12218852'

async function search(
  page: Page,
  q: string,
  locale: 'pt-BR' | 'en-US' = 'pt-BR',
) {
  const language = locale === 'pt-BR' ? 'Idioma' : 'Language'
  const label =
    locale === 'pt-BR'
      ? 'Nome, código ou característica'
      : 'Name, code or characteristic'
  await page.goto('/search')
  if (locale === 'en-US')
    await page
      .getByRole('combobox', { name: /Idioma|Language/ })
      .selectOption(locale)
  await expect(
    page.getByRole('combobox', { name: language, exact: true }),
  ).toHaveValue(locale)
  const input = page.getByRole('combobox', { name: label })
  await input.fill(q)
  await input.press('Enter')
  await expect(page).toHaveURL(/\/search\?q=/)
}

test('selects the exact WEG code from keyboard autocomplete', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Pesquisar', exact: true }).click()
  const field = page.getByRole('combobox', {
    name: 'Nome, código ou característica',
  })
  await field.fill('12218852')
  const suggestions = page.getByRole('listbox', {
    name: 'Sugestões de pesquisa',
  })
  await expect(suggestions.getByRole('option').first()).toContainText(
    '12218852',
  )
  await field.press('ArrowDown')
  await expect(suggestions.getByRole('option', { selected: true })).toHaveCount(
    1,
  )
  await field.press('Enter')
  await expect(page).toHaveURL(/\/catalog\/12218852/)
  await expect(
    page.getByRole('heading', { name: /W22 IR3 Premium/, level: 1 }),
  ).toBeVisible()
})

test('searches bilingual aliases and a sourced electrical characteristic', async ({
  page,
}) => {
  await search(page, 'carcaça do motor')
  await expect(
    page.getByRole('link', { name: /Carcaça.*Conceito da família/i }),
  ).toBeVisible()
  await search(page, 'motor frame', 'en-US')
  await expect(
    page.getByRole('link', { name: /Housing.*Family concept/i }),
  ).toBeVisible()
  await search(page, '60 Hz', 'en-US')
  await expect(
    page.getByRole('link', { name: /W22 IR3 Premium.*12218852/i }).first(),
  ).toBeVisible()
})

test('filters the catalog and keeps revision data separate from visual family references', async ({
  page,
}) => {
  await page.goto('/catalog')
  await expect(
    page.getByRole('heading', { name: 'Catálogo de produtos' }),
  ).toBeVisible()
  await page
    .getByRole('combobox', { name: 'Categoria', exact: true })
    .selectOption('electric-motors')
  await page
    .getByRole('combobox', { name: 'Família', exact: true })
    .selectOption('w22')
  await page
    .getByRole('link', { name: /W22 IR3 Premium/ })
    .first()
    .click()
  await expect(page).toHaveURL(/\/catalog\/12218852/)
  await expect(page.getByText('3 cv', { exact: true })).toBeVisible()
  await expect(
    page.getByText('Ainda não há peças confirmadas para esta configuração.'),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Referências da família' }),
  ).toBeVisible()
  await expect(
    page
      .getByRole('link')
      .filter({ hasText: /Fonte|Motor Elétrico Trifásico/i })
      .first(),
  ).toBeVisible()
  await expect(page.locator('iframe, embed, object')).toHaveCount(0)
  await page
    .getByRole('link', { name: 'Explorar componentes da família' })
    .click()
  await expect(page).toHaveURL(/\/parts\?family=w22/)
  await expect(
    page.getByRole('heading', { name: 'Explorar peças' }),
  ).toBeVisible()
})

test('shows contextual terminology and the product source', async ({
  page,
}) => {
  await page.goto(productUrl)
  await expect(page.getByText('3 cv', { exact: true })).toBeVisible()
  await expect(page.locator('a[href$="/12218852"]').first()).toBeVisible()
  const characteristics = page.getByRole('region', { name: 'Característica' })
  await characteristics
    .locator('summary')
    .filter({ hasText: 'Forma construtiva' })
    .click()
  await expect(page.getByText(/Designação da montagem do motor/)).toBeVisible()
  await page
    .getByRole('combobox', { name: 'Idioma', exact: true })
    .selectOption('en-US')
  await expect(
    page.getByRole('heading', { name: 'Technical characteristics' }),
  ).toBeVisible()
  await expect(page.getByText('3 cv', { exact: true })).toBeVisible()
})

test('guided identification accepts uncertainty and explains matches', async ({
  page,
}) => {
  await page.goto('/identify')
  await expect(
    page.getByRole('heading', { name: 'Identificação guiada' }),
  ).toBeVisible()
  await expect(
    page.getByRole('combobox', { name: 'Sistema', exact: true }),
  ).toHaveValue('')
  await expect(
    page.getByRole('option', { name: 'Não sei', exact: true }),
  ).toHaveCount(1)
  await page
    .getByRole('combobox', { name: 'Sistema', exact: true })
    .selectOption('structural-assembly')
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(
    page.getByRole('combobox', { name: 'Região', exact: true }),
  ).toHaveValue('')
  await page.getByRole('button', { name: 'Ver correspondências' }).click()
  await expect(
    page.getByRole('link', { name: /Carcaça/ }).first(),
  ).toBeVisible()
  await expect(page.locator('main')).not.toContainText('%')
})

test('paginates the component list and applies a real category filter', async ({
  page,
}) => {
  await page.goto('/parts')
  const next = page.getByRole('button', { name: 'Próxima', exact: true })
  await expect(next).toBeEnabled()
  await next.click()
  await expect(page).toHaveURL(/page=1/)
  await expect(
    page.getByRole('status').filter({ hasText: /Página 2 de 2/ }),
  ).toBeVisible()
  await page.goto('/parts?category=structural-assembly')
  await expect(
    page.getByRole('link', { name: /Carcaça/ }).first(),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /Rotor/ })).toHaveCount(0)
})

test('shows a family concept without part numbers or confirmed dimensions', async ({
  page,
}) => {
  await page.goto('/parts/w22-housing')
  await expect(
    page.getByRole('heading', { name: /Carcaça/, level: 1 }),
  ).toBeVisible()
  await expect(
    page.getByText('Conceito da família', { exact: true }).first(),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Referências visuais' }),
  ).toBeVisible()
  await expect(page.locator('a[href*="#page=48"]').first()).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Comparar', exact: true }).last(),
  ).toHaveAttribute('href', /components=w22-housing/)
})

test('compares two component concepts and keeps fit unknown', async ({
  page,
}) => {
  await page.goto('/compare?components=w22-housing,w22-rotor')
  const table = page.getByRole('table')
  await expect(
    table.getByRole('columnheader', { name: /Carcaça/ }),
  ).toBeVisible()
  await expect(table.getByRole('columnheader', { name: /Rotor/ })).toBeVisible()
  await page
    .getByRole('combobox', { name: 'Configuração', exact: true })
    .selectOption({ index: 1 })
  await expect(table.getByText('Desconhecido', { exact: true })).toHaveCount(2)
  await expect(table.getByText('Incompatível', { exact: true })).toHaveCount(0)
})

test('recovers from a failed catalog request and shows a real empty search', async ({
  page,
}) => {
  const pattern = '**/api/v1/catalog/search?*'
  await page.route(pattern, (route) =>
    route.fulfill({ status: 503, json: { status: 503 } }),
  )
  await page.goto('/search?q=12218852')
  await expect(page.getByRole('alert')).toHaveText(
    'Não foi possível carregar os dados do catálogo.',
  )
  await page.unroute(pattern)
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(
    page.getByRole('link', { name: /W22 IR3 Premium/ }).first(),
  ).toBeVisible()
  await search(page, 'sem-resultado-form')
  await expect(
    page.getByRole('status').filter({ hasText: /Nenhum registro encontrado/ }),
  ).toBeVisible()
})

test('uses the catalog in dark mode on a narrow screen and passes axe', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/search?q=12218852')
  await page
    .getByRole('combobox', { name: 'Tema', exact: true })
    .selectOption('dark')
  await page
    .getByRole('combobox', { name: 'Idioma', exact: true })
    .selectOption('en-US')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(
    page.getByRole('heading', { name: 'Search the catalog' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: /W22 IR3 Premium/ }).first(),
  ).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  )
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  expect(result.violations).toEqual([])
})
