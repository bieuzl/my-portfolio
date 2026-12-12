import { expect, test } from '@playwright/test'
import { assertMonochrome, showSection } from './browser'

for (const width of [320, 390, 768, 1440]) {
  test(`renderiza o horizonte monocromático e as ações de contato em ${width}px`, async ({ page, context }, info) => {
    await page.setViewportSize({ width, height: width <= 390 ? 740 : 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const errors: string[] = []
    const textures = new Map<string, number>()
    page.on('console', (message) => {
      if (message.type() === 'error') {
        errors.push(`${message.location().url} ${message.text()}`)
      }
    })
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('requestfailed', (request) => errors.push(request.url()))
    page.on('response', (response) => {
      const url = new URL(response.url())
      if (response.status() >= 400) errors.push(response.url())
      if (url.pathname.includes('/textures/earth/')) textures.set(url.pathname, response.status())
    })

    await page.goto('./#contact')
    const contact = page.locator('#contact')
    const canvas = contact.locator('canvas')
    await expect(canvas).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    expect(textures.size).toBe(5)
    expect([...textures.values()]).toEqual(Array(5).fill(200))
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)

    const socials = contact.locator('.studio-socials')
    const email = socials.getByRole('button', { name: 'Gabrielcastro.dev01@gmail.com' })
    await expect(email).toBeInViewport()
    for (const name of ['WhatsApp', 'LinkedIn', 'GitHub']) {
      await expect(socials.getByRole('link', { name })).toBeInViewport()
    }
    const credit = contact.locator('.studio-footer-credit')
    await expect(credit).toBeInViewport()
    await expect(credit).toContainText('Gabriel de França Castro')
    await expect(credit).toContainText('São Paulo')
    const globeBounds = (await canvas.boundingBox())!
    const actionsBounds = (await socials.boundingBox())!
    expect(globeBounds.x).toBe(0)
    expect(globeBounds.width).toBe(width)
    expect(globeBounds.y).toBeGreaterThanOrEqual(actionsBounds.y + actionsBounds.height)

    // A composited screenshot reads WebGL's displayed frame even after its draw buffer is cleared.
    const globe = await canvas.screenshot()
    await assertMonochrome(page, globe)
    const horizon = await page.evaluate(async (url) => {
      const image = new Image()
      image.src = url
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const context = canvas.getContext('2d')!
      context.drawImage(image, 0, 0)
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
      const sample = (x: number) => {
        for (let y = 0; y < canvas.height * 0.85; y++) {
          if (data[(y * canvas.width + x) * 4] > 34) return y
        }
        return -1
      }
      return [sample(0), sample(Math.floor(canvas.width / 2)), sample(canvas.width - 1)]
    }, 'data:image/png;base64,' + globe.toString('base64'))
    const [left, apex, right] = horizon
    expect(apex).toBeGreaterThanOrEqual(0)
    expect(left).toBeGreaterThan(apex + 10)
    expect(right).toBeGreaterThan(apex + 10)

    const screenshot = await contact.screenshot({ path: info.outputPath(`contact-${width}.png`) })
    await info.attach(`contact-${width}`, { body: screenshot, contentType: 'image/png' })
    await email.click()
    await expect(socials.getByRole('button', { name: 'E-mail copiado' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Gabrielcastro.dev01@gmail.com')
    for (const [name, url] of [
      ['WhatsApp', 'https://wa.me/5511962074457'],
      ['LinkedIn', 'https://www.linkedin.com/in/bieuzl'],
      ['GitHub', 'https://github.com/bieuzl'],
    ]) {
      await context.route(url, (route) => route.fulfill({ body: name }))
      const [popup] = await Promise.all([
        page.waitForEvent('popup'),
        socials.getByRole('link', { name }).click(),
      ])
      await expect(popup.locator('body')).toHaveText(name)
      expect(popup.url()).toBe(url)
      await popup.close()
    }
    expect(errors).toEqual([])
  })
}

test('carrega o globo só no contato e pausa o WebGL fora da viewport ou com movimento reduzido', async ({ page }) => {
  const globeRequests: string[] = []
  page.on('request', (request) => {
    if (/\/(?:textures\/earth\/|[^/]*three[^/]*\.js)/.test(new URL(request.url()).pathname)) {
      globeRequests.push(request.url())
    }
  })
  await page.addInitScript(() => {
    const draw = WebGL2RenderingContext.prototype.drawElements
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      if (this.canvas instanceof HTMLCanvasElement && this.canvas.parentElement?.matches('.contact-globe')) {
        const canvas = this.canvas
        canvas.dataset.draws = String(Number(canvas.dataset.draws ?? 0) + 1)
      }
      draw.apply(this, args)
    }
  })

  await page.goto('./')
  await expect(page.locator('.portfolio')).toHaveAttribute('data-journal-phase', 'hero')
  await showSection(page, '#doors')
  await expect(page.locator('.contact-globe canvas')).toHaveCount(0)
  expect(globeRequests).toEqual([])

  await showSection(page, '#contact')
  const canvas = page.locator('.contact-globe canvas')
  const draws = async () => Number(await canvas.getAttribute('data-draws'))
  await expect.poll(draws).toBeGreaterThan(3)
  await showSection(page, '#doors')
  await expect(canvas).not.toBeInViewport()
  // Let the intersection notification and any pending frame settle.
  const stableAfterPaint = async () => {
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    const before = await draws()
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    return (await draws()) - before
  }
  await expect.poll(stableAfterPaint).toBe(0)

  await showSection(page, '#contact')
  const paused = await draws()
  await expect.poll(draws).toBeGreaterThan(paused)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(stableAfterPaint).toBe(0)
})
