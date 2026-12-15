import { test, expect } from '@playwright/test'
import { assertBlackPixels, assertMonochrome, capture, connectScrollTrigger, installMetrics, jump, measure, phase, projects, roomFor, scrollRoom, showSection, snapshot, triggerRange, validateCopy } from './browser'

const viewports = [[320, 640], [390, 844], [768, 720], [1024, 768], [1440, 900]] as const
const black = 'rgb(0, 0, 0)'

for (const [width, height] of viewports) {
  test(`leitura, quatro salas e interações em ${width}px`, async ({ page, context }, info) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    page.on('response', (response) => {
      if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
    })
    page.on('requestfailed', (request) => errors.push(request.url()))
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.setViewportSize({ width, height })
    await page.goto('./#home')
    await expect(page.locator('.portrait-canvas')).toHaveAttribute('data-particles', /^\d+$/)
    await expect(page.locator('.hero-scroll')).toHaveText('Role para explorar')
    await expect(page.locator('.hero-portfolio')).toHaveCSS('font-family', /Inter Variable/)
    await expect(page.locator('.site-nav-links a')).toHaveText(['Home', 'Projetos', 'Trajetória', 'Sobre', 'Stack', 'Contato'])
    await page.waitForTimeout(2400)
    const portrait = await page.locator('canvas.portrait-canvas').evaluate((node: HTMLCanvasElement) => {
      const readback = document.createElement('canvas')
      readback.width = node.width
      readback.height = node.height
      const context = readback.getContext('2d')!
      context.drawImage(node, 0, 0)
      const data = context.getImageData(0, 0, node.width, node.height).data
      let top = node.height
      let left = node.width
      let right = 0
      let bottom = 0
      let pixels = 0
      for (let y = 0; y < node.height; y++) {
        for (let x = 0; x < node.width; x++) {
          if (data[(y * node.width + x) * 4 + 3] < 35) continue
          top = Math.min(top, y)
          left = Math.min(left, x)
          right = Math.max(right, x)
          bottom = Math.max(bottom, y)
          pixels++
        }
      }
      return { count: Number(node.dataset.particles), top, left, right, bottom, pixels, images: node.parentElement!.querySelectorAll('img').length }
    })
    expect(portrait.images).toBe(0)
    expect(portrait.count).toBeGreaterThan(width < 400 ? 1600 : 4200)
    expect(portrait.top).toBeGreaterThan(width <= 700 ? 69 : 75)
    expect(portrait.left).toBeGreaterThan(3)
    expect(portrait.right).toBeLessThan(width - 4)
    expect(portrait.pixels).toBeGreaterThan(portrait.count * 0.35)
    expect(portrait.pixels / ((portrait.right - portrait.left) * (portrait.bottom - portrait.top))).toBeLessThan(0.7)
    const word = (await page.locator('.hero-portfolio').boundingBox())!
    expect(portrait.bottom).toBeGreaterThan(word.y + word.height * 0.55)
    expect(portrait.bottom - portrait.top).toBeGreaterThan(height * 0.55)
    expect((await page.locator('#doors').boundingBox())!.y).toBeGreaterThanOrEqual(height)
    await expect(page.locator('.portrait-canvas')).toHaveCSS('z-index', '0')
    await expect(page.locator('.hero-type')).toHaveCSS('z-index', '1')
    await assertMonochrome(page, await capture(page, info, `retrato-${width}`))

    for (const selector of ['html', 'body', '#home', '#doors', '#experience', '#about', '#stack', '#contact']) {
      await expect(page.locator(selector)).toHaveCSS('background-color', black)
    }
    await validateCopy(page, '.portfolio')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)

    await connectScrollTrigger(page)
    await showSection(page, '#doors')
    if (width <= 700) await page.getByRole('button', { name: 'Menu', exact: true }).click()
    const projectsLink = page.getByRole('link', { name: 'Projetos', exact: true })
    await expect(projectsLink).toHaveAttribute('aria-current', 'location')
    expect(await projectsLink.evaluate((node) => getComputedStyle(node, '::after').backgroundColor)).toBe('rgb(255, 255, 255)')
    if (width <= 700) await page.keyboard.press('Escape')
    await assertMonochrome(page, await capture(page, info, `portas-${width}`))
    for (const [index, project] of projects.entries()) {
      const room = await roomFor(page, index)
      await expect(room.locator('h1')).toHaveText(project.name)
      await expect(room.locator('.room-count')).toHaveText(`0${index + 1} / 05`)
      await expect(room).toHaveCSS('background-color', black)
      if (project.link) await expect(room.locator('.room-link')).toHaveAttribute('href', project.link)
      else await expect(room.locator('.room-private')).toHaveText('Repositório privado · Demonstração técnica')
      await expect(room.locator('.case-chapters')).toContainText(project.proof)
      const source = 'source' in project ? project.source : undefined
      if (source) {
        await expect(room.locator(`a[href$="/${source}"]`)).toHaveAttribute('href', new RegExp(`^${project.link}/blob/[a-f0-9]{40}/`))
      } else {
        await expect(room.locator('.case-source')).toHaveCount(0)
      }
      await validateCopy(page, '.room[data-room]')
      await expect(room.locator('h1')).toHaveCSS('font-family', /Space Grotesk/)
      await expect(room.locator('.room-count')).toHaveCSS('font-family', /JetBrains Mono/)
      const layout = await room.evaluate((element) => {
        const bar = element.querySelector('.room-bar')!.getBoundingClientRect()
        const headline = element.querySelector('h1')!
        const viewport = element.querySelector<HTMLElement>('.room-viewport')!
        const clip = viewport.getBoundingClientRect()
        const letters = document.createRange()
        letters.selectNodeContents(headline)
        return {
          complete: [...letters.getClientRects()].every((line) =>
            line.top > bar.bottom && line.bottom < clip.bottom &&
            line.left >= clip.left && line.right <= clip.right),
          clear: headline.getBoundingClientRect().top - bar.bottom,
          reserved: clip.top - bar.bottom,
          overflow: viewport.scrollWidth - viewport.clientWidth,
          colors: [...element.querySelectorAll('h1, h2, p, li, a, button, dt, dd, strong, span')].map((node) =>
            getComputedStyle(node).color.match(/\d+/g)?.slice(0, 3).map(Number)),
        }
      })
      expect(layout.complete).toBe(true)
      expect(layout.clear).toBeGreaterThan(48)
      expect(layout.reserved).toBeGreaterThanOrEqual(0)
      expect(layout.overflow).toBeLessThanOrEqual(1)
      expect(layout.colors.every((rgb) => {
        if (!rgb) return false
        const [red, green, blue] = rgb
        return red === green && green === blue
      })).toBe(true)
      if (width === 1440 || width === 320) {
        await page.evaluate(() => document.fonts.ready)
        await assertMonochrome(page, await capture(page, info, `titulo-${project.id}-${width}`))
      }

      const chapters = room.locator('.case-chapter')
      const surfaces = room.locator('.case-surface')
      await expect(chapters).toHaveCount(4)
      await expect(chapters.first()).toHaveCSS('position', 'sticky')
      await expect(surfaces.first()).toHaveCSS('border-radius', width <= 760 ? '20px' : '24px')
      const range = await triggerRange(page, `case-${project.id}-1`)
      expect(range).not.toBeNull()
      await scrollRoom(page, range!.end)
      await expect.poll(() => chapters.first().evaluate((first) => {
        const previous = first.querySelector('.case-surface')!
        const next = first.nextElementSibling!.nextElementSibling!
        const a = previous.getBoundingClientRect()
        const b = next.getBoundingClientRect()
        const transform = new DOMMatrixReadOnly(getComputedStyle(previous).transform)
        return b.top < a.bottom - 10 && b.bottom > a.top && transform.a < 0.94 &&
          Number(getComputedStyle(previous).opacity) < 0.8 && Number(getComputedStyle(next).zIndex) > Number(getComputedStyle(first).zIndex)
      })).toBe(true)
      if (width === 1440 || width === 320) {
        await assertMonochrome(page, await capture(page, info, `empilhamento-${project.id}-${width}`))
      }
      if (project.id === 'financer') {
        const step = room.getByRole('button', { name: /05 PostgreSQL/ })
        await step.evaluate((button) => {
          const viewport = button.closest<HTMLElement>('.room-viewport')!
          const bottom = viewport.getBoundingClientRect().bottom - 44
          viewport.scrollTop += Math.max(0, button.getBoundingClientRect().bottom - bottom)
        })
        await step.click({ timeout: 5000 })
        await expect(room.locator('.case-flow-detail')).toContainText('TransactionRepository')
      }
      if (project.id === 'sabor') {
        await scrollRoom(page, range!.start - 20)
        await expect.poll(() => room.locator('.case-captures img').evaluateAll((images) =>
          images.length === 2 && images.every((img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0))).toBe(true)
      }
      if (index % 2 === 0) await room.locator('.room-bar .room-back').click()
      else await page.keyboard.press('Escape')
      await expect(room).toHaveCount(0)
      await expect(page.locator('[data-door="' + project.id + '"]')).toBeFocused()
    }

    await showSection(page, '#experience')
    await expect(page.locator('.site-header')).toHaveAttribute('data-section', 'experience')
    const experience = page.locator('#experience')
    const entries = experience.locator('.experience-step')
    await expect(experience.getByRole('heading', { name: 'Linha do tempo.' })).toBeVisible()
    await expect(entries.locator('h3')).toHaveText(['Faculdade Impacta', 'Impacta', 'AeC', 'La Pasta Fina', 'Universidade Cruzeiro do Sul'])
    await expect(entries.first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(entries.first()).toHaveCSS('border-top-width', '0px')
    await expect(experience.locator(width < 768 ? '.experience-reading' : '.experience-header')).toHaveCSS('position', 'sticky')
    for (const [index, year] of ['2026', '2026', '2025', '2025', '2024'].entries()) {
      await entries.nth(index).evaluate((node) => window.scrollBy({
        top: node.getBoundingClientRect().top - innerHeight * 0.55 + 16,
        behavior: 'instant',
      }))
      await expect(entries.nth(index)).toHaveAttribute('aria-current', 'step')
      await expect(experience.locator('.experience-year')).toHaveText(year)
      await expect(experience.locator('.experience-count span')).toHaveText(`0${index + 1} / 05`)
      await expect(entries.nth(index)).toHaveCSS('opacity', '1')
      await expect(entries.nth(index === 0 ? 1 : index - 1)).toHaveCSS('opacity', '0.26')
      await expect(experience.locator('.experience-ring-progress')).toHaveAttribute('stroke-dashoffset', String(80 - index * 20))
      if ((width === 320 || width === 1440) && [0, 2, 4].includes(index)) {
        await assertMonochrome(page, await capture(page, info, `trajetoria-${width}-${index + 1}`))
      }
    }
    await showSection(page, '#experience')
    await expect(experience.locator('.experience-count span')).toHaveText('01 / 05')

    if (width <= 700) await page.getByRole('button', { name: 'Menu', exact: true }).click()
    await page.getByRole('link', { name: 'Sobre', exact: true }).click()
    await expect(page.locator('.site-header')).toHaveAttribute('data-section', 'about')
    const manifesto = page.locator('.manifesto-word').last()
    await expect.poll(() => page.locator('#about').evaluate((node) => {
      const offset = parseFloat(getComputedStyle(node).scrollMarginTop)
      return Math.abs(node.getBoundingClientRect().top - offset)
    })).toBeLessThan(2)
    await expect(page.locator('html')).not.toHaveClass(/\blenis-scrolling\b/)
    const reveal = await triggerRange(page, 'about-manifesto')
    expect(reveal).not.toBeNull()
    await jump(page, reveal!.start - 5)
    await expect(manifesto).toHaveCSS('opacity', '0.28')
    await jump(page, reveal!.end + 5)
    await expect(manifesto).toHaveCSS('opacity', '1')
    const portraitImage = page.locator('.about-portrait')
    await portraitImage.scrollIntoViewIfNeeded()
    await expect(portraitImage).toHaveCSS('filter', 'grayscale(1) contrast(1.22)')
    await expect(portraitImage).toHaveCSS('object-fit', 'cover')
    await expect(portraitImage).toHaveCSS('object-position', '50% 0%')
    const imageGeometry = await portraitImage.evaluate((node: HTMLImageElement) => ({
      loaded: node.complete && node.naturalWidth > 0,
      expectedHeight: node.clientWidth * node.naturalHeight / node.naturalWidth,
      renderedHeight: node.clientHeight,
    }))
    expect(imageGeometry.loaded).toBe(true)
    expect(Math.abs(imageGeometry.renderedHeight - imageGeometry.expectedHeight)).toBeLessThan(1)
    if (width === 320 || width === 1440) await assertMonochrome(page, await capture(page, info, `sobre-${width}`))

    await showSection(page, '#stack')
    await expect(page.locator('.site-header')).toHaveAttribute('data-section', 'stack')
    const layers = page.locator('.stack-layer')
    await expect(layers).toHaveCount(5)
    for (const [index, term] of ['Agent Handoff', 'WhatsApp Cloud API', 'Spring Boot', 'Blender (Web 3D)', 'Docker Compose'].entries()) {
      await expect(layers.nth(index)).toContainText(term)
    }
    const connectors = page.locator('.stack-connector')
    await expect(connectors).toHaveCount(4)
    await expect(connectors.first()).toHaveCSS('width', '1px')
    await expect.poll(() => layers.evaluateAll((nodes) => {
      const boxes = nodes.map((node) => node.getBoundingClientRect())
      return boxes.every(({ left, width, top }, index) =>
        left === boxes[0].left && width === boxes[0].width && width <= 720 &&
        (index === 0 || top > boxes[index - 1].bottom))
    })).toBe(true)
    await connectors.last().evaluate((node) => window.scrollBy({
      top: node.getBoundingClientRect().top - innerHeight * 0.4, behavior: 'instant',
    }))
    await expect(connectors.last().locator('span')).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)')
    if (width === 1440 || width === 320) await assertMonochrome(page, await capture(page, info, `stack-${width}`))

    await showSection(page, '#contact')
    await expect(page.locator('.site-header')).toHaveAttribute('data-section', 'contact')
    const contact = page.locator('#contact')
    const email = contact.getByRole('button', { name: 'Gabrielcastro.dev01@gmail.com' })
    await expect(contact.getByRole('button').or(contact.getByRole('link'))).toHaveCount(4)
    await expect(contact.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', 'https://wa.me/5511962074457')
    await expect(contact.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/bieuzl')
    await expect(contact.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/bieuzl')
    await expect(contact).not.toContainText(/96207-4457|Copiar e-mail/)
    await email.click()
    await expect(contact.getByRole('button', { name: 'E-mail copiado' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Gabrielcastro.dev01@gmail.com')
    if (width === 1440 || width === 320) {
      await jump(page, await page.evaluate(() => document.documentElement.scrollHeight - innerHeight))
      await page.waitForTimeout(1250)
      await assertMonochrome(page, await capture(page, info, `contato-${width}`))
      await expect(email).toBeVisible({ timeout: 3_000 })
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
    expect(errors).toEqual([])
  })
}

test('revela as portas e preserva o movimento do hero em quatro pontos do scroll', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('./#home')
  await expect(page.locator('.portrait-canvas')).toHaveAttribute('data-particles', /^\d+$/)
  await page.waitForTimeout(1550)
  const galleryTop = await page.locator('#doors').evaluate((node) => node.getBoundingClientRect().top + scrollY)
  const heroStates: number[] = []
  const doorStates: number[][] = []
  for (const step of [0, 35, 70, 100]) {
    await jump(page, galleryTop * step / 100)
    await page.waitForFunction((y) => Math.abs(window.scrollY - y) <= 2, galleryTop * step / 100)
    await page.waitForTimeout(90)
    const png = await capture(page, info, `hero-portas-${step}`)
    await assertBlackPixels(page, png, [[0, 105], [1439, 105], [0, 140]])
    heroStates.push(Number(await page.locator('.hero-type').evaluate((node) => getComputedStyle(node).opacity)))
    if (step >= 70) await expect(page.locator('.portrait-canvas')).toHaveCSS('opacity', '0')
    doorStates.push(await page.locator('.door-formation[data-cycle="0"] .door-bay').evaluateAll((nodes) => nodes.map((node) => Number(getComputedStyle(node).opacity))))
  }
  expect(heroStates[0]).toBe(1)
  expect(heroStates[1]).toBeGreaterThan(heroStates[2])
  expect(heroStates[3]).toBeLessThan(heroStates[2])
  expect(doorStates[0]).toEqual(Array(9).fill(0))
  expect(doorStates[1][0]).toBeGreaterThan(doorStates[1][3])
  expect(doorStates[3]).toEqual(Array(9).fill(1))
  await jump(page, 0)
  await expect(page.locator('.portrait-canvas')).toHaveCSS('opacity', '1')
})

for (const [width, height, reducedMotion] of [[1440, 900, 'no-preference'], [320, 640, 'reduce']] as const) {
  test(`carrossel de portas e sala do Prune em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion })
    await page.goto('./#doors')
    await phase(page, 'corridor')

    const gallery = page.locator('#doors')
    const track = gallery.getByRole('group', { name: 'Carrossel de projetos' })
    const trackBounds = (await track.boundingBox())!
    expect(trackBounds.x).toBe(0)
    expect(trackBounds.width).toBe(width)
    await expect(track).toHaveCSS('mask-image', 'none')
    const bays = track.locator('.door-formation[data-cycle="0"] > .door-bay')
    await expect(bays).toHaveCount(9)
    await expect(track.getByRole('button', { name: /^Entrar em / })).toHaveCount(5)
    const initialY = await page.evaluate(() => scrollY)
    const initialX = await track.evaluate((node) => node.scrollLeft)
    const firstX = (await bays.first().boundingBox())!.x
    await track.hover({ position: { x: width / 2, y: 200 } })
    await page.mouse.wheel(90, 0)
    await expect.poll(() => track.evaluate((node) => node.scrollLeft)).toBe(initialX + 90)
    expect((await bays.first().boundingBox())!.x).toBeCloseTo(firstX - 90)
    expect(await page.evaluate(() => scrollY)).toBe(initialY)

    const locked = track.getByRole('button', { name: /Porta \d+ trancada/ })
    await expect(locked).toHaveCount(4)
    for (const button of await locked.all()) {
      await button.focus()
      const animationDurations = await button.evaluate((element: HTMLButtonElement) => {
        element.click()
        return element.getAnimations({ subtree: true })
          .filter((animation) => (animation.effect as KeyframeEffect).target?.classList.contains('door-lever'))
          .map((animation) => animation.effect?.getTiming().duration)
      })
      expect(animationDurations).toEqual(reducedMotion === 'reduce' ? [] : [320])
      await expect(button.getByText('Trancada', { exact: true })).toHaveCSS('opacity', '1')
      await expect(page.locator('.portfolio')).toHaveAttribute('data-journal-phase', 'corridor')
    }

    const prune = gallery.getByRole('button', { name: 'Entrar em Prune' })
    await prune.scrollIntoViewIfNeeded()
    await prune.click()
    await phase(page, 'room')
    const roomOffset = await gallery.locator('.door-track').evaluate((node) => node.scrollLeft)
    const room = page.getByRole('region', { name: 'Prune' })
    await expect(room.getByRole('heading', { level: 1 })).toHaveText('Prune')
    await expect(room.getByRole('link', { name: 'GitHub', exact: true })).toHaveAttribute('href', 'https://github.com/bieuzl/prune')
    await expect(room.locator('.case-chapter')).toHaveCount(4)
    if (reducedMotion === 'reduce') {
      await page.keyboard.press('Escape')
    } else {
      const exitScales = await room.locator('.room-bar .room-back').evaluate((button: HTMLButtonElement) =>
        new Promise<number[]>((resolve) => {
          const portfolio = document.querySelector<HTMLElement>('.portfolio')!
          const camera = portfolio.querySelector('.door-camera')!
          const scales: number[] = []
          const sample = () => {
            if (portfolio.dataset.journalPhase === 'corridor') {
              resolve(scales)
              return
            }
            if (portfolio.dataset.journalPhase === 'leaving') {
              const transform = getComputedStyle(camera).transform
              scales.push(transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a)
            }
            requestAnimationFrame(sample)
          }
          button.click()
          requestAnimationFrame(sample)
        }),
      )
      expect(exitScales.length).toBeGreaterThan(0)
      expect(Math.max(...exitScales)).toBeCloseTo(1, 3)
    }
    await expect(prune).toBeFocused()
    await expect.poll(() => track.evaluate((node) => node.scrollLeft)).toBe(roomOffset)
    await page.keyboard.press('ArrowLeft')
    await expect(track.getByRole('button', { name: 'Entrar em Sabor Local' })).toBeFocused()
    await track.focus()
    const beforeKey = await track.evaluate((node) => node.scrollLeft)
    await page.keyboard.press('ArrowLeft')
    await expect.poll(() => track.evaluate((node) => node.scrollLeft)).toBeLessThan(beforeKey)

    await track.evaluate((node, left) => node.scrollTo({ left, behavior: 'instant' }), initialX)
    const bounds = (await track.getByRole('button', { name: 'Entrar em Ayllu' }).boundingBox())!
    const x = bounds.x + bounds.width / 2
    const y = bounds.y + bounds.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x - 65, y, { steps: 5 })
    await expect.poll(() => track.evaluate((node) => node.scrollLeft)).toBe(initialX + 65)
    await page.mouse.up()
    if (reducedMotion === 'reduce') {
      expect(await track.evaluate((node) => node.scrollLeft)).toBe(initialX + 65)
    } else {
      await expect.poll(() => track.evaluate((node) => node.scrollLeft)).toBeGreaterThan(initialX + 65)
    }
    await expect(page.locator('.portfolio')).toHaveAttribute('data-journal-phase', 'corridor')
  })
}

test('a fileira repete as portas nos dois sentidos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('./#doors')
  await phase(page, 'corridor')

  const track = page.getByRole('group', { name: 'Carrossel de projetos' })
  const cycle = await track.evaluate((node) => node.scrollLeft)
  expect(cycle).toBeGreaterThan(1440)
  await track.hover({ position: { x: 700, y: 200 } })
  await track.evaluate((node, width) => node.scrollTo({ left: width * 2 - 34, behavior: 'instant' }), cycle)
  await page.mouse.wheel(75, 0)
  await expect.poll(() => track.evaluate((node) => node.scrollLeft)).toBe(cycle + 41)

  await track.evaluate((node, width) => node.scrollTo({ left: width + 34, behavior: 'instant' }), cycle)
  await page.mouse.wheel(-75, 0)
  await expect.poll(() => track.evaluate((node) => node.scrollLeft)).toBe(cycle * 2 - 41)

  const repeated = track.locator('[data-cycle="1"] [data-door-bay="ayllu"] .door-button')
  await repeated.click()
  await phase(page, 'room')
  await expect(page.getByRole('region', { name: 'Ayllu' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(track.getByRole('button', { name: 'Entrar em Ayllu' })).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(track.getByRole('button', { name: 'Porta 09 trancada' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(track.getByRole('button', { name: 'Entrar em Ayllu' })).toBeFocused()
})

for (const hash of ['', '#doors']) {
  test(`recarrega na posição atual ${hash || 'sem âncora'} e adia o retrato`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('./#doors')
    await phase(page, 'corridor')
    await showSection(page, '#about')
    await page.evaluate((fragment) => window.history.replaceState(history.state, '', location.pathname + fragment), hash)
    const offset = await page.evaluate(() => scrollY)
    expect(offset).toBeGreaterThan(900)

    await page.reload()
    await phase(page, 'corridor')
    await expect.poll(() => page.evaluate((top) => Math.abs(scrollY - top), offset)).toBeLessThanOrEqual(2)
    await expect(page.locator('.portrait-canvas')).not.toHaveAttribute('data-particles', /.+/)
    expect(await page.evaluate(() => performance.getEntriesByType('resource').some(({ name }) => name.includes('portrait.worker')))).toBe(false)

    await showSection(page, '#home')
    await expect(page.locator('.portrait-canvas')).toHaveAttribute('data-particles', /^\d+$/)
  })
}

test('movimento reduzido preserva leitura e controles', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('./')
  await expect(page.locator('.hero-portfolio')).toBeVisible()
  await connectScrollTrigger(page)
  expect(await triggerRange(page, 'about-manifesto')).toBeNull()
  await expect(page.locator('.experience-step').last()).toHaveCSS('opacity', '1')
  await showSection(page, '#doors')
  const room = await roomFor(page, 0)
  await expect(room.locator('.case-chapter').first()).toHaveCSS('position', 'relative')
  await expect(room.locator('.case-surface').first()).toHaveCSS('transform', 'none')
  expect(await triggerRange(page, 'case-ayllu-1')).toBeNull()
  await room.locator('.room-bar .room-back').click()
  await expect(room).toHaveCount(0)
})

for (const [width, height] of [viewports[0], viewports[4]]) {
  test(`mede FPS e verifica a limpeza de acionadores e eventos em ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height })
    await installMetrics(page)
    await page.goto('about:blank')
    const blank = await page.evaluate(() => new Promise<[number, number]>((resolve) => {
      const start = performance.now()
      setTimeout(() => resolve([start, performance.now()]), 1800)
    }))
    const idle = await measure(page, ...blank)
    await page.goto('./')
    await phase(page, 'hero')
    const readings: Record<string, Awaited<ReturnType<typeof measure>>> = { introducao: await measure(page, 'intro', 'hero') }
    await showSection(page, '#doors')
    await connectScrollTrigger(page)
    const baseline = await snapshot(page)
    const scroller = await page.locator('.room-viewport').elementHandle()
    let warmed = baseline

    for (const [index, project] of projects.entries()) {
      const room = await roomFor(page, index)
      readings[`entrada-${project.id}`] = await measure(page, 'entering', 'room')
      expect((await snapshot(page)).triggers).toBe(baseline.triggers + 3)
      const lastCard = await triggerRange(page, `case-${project.id}-3`)
      const [from, to] = await room.locator('.room-viewport').evaluate((element, target) => new Promise<[number, number]>((resolve) => {
        const start = performance.now()
        function step(now: number) {
          const elapsed = now - start
          element.scrollTop = target * Math.min(1, elapsed / 1350)
          if (elapsed < 1350) requestAnimationFrame(step)
          else resolve([start, now])
        }
        requestAnimationFrame(step)
      }), lastCard!.end)
      readings[`pilha-${project.id}`] = await measure(page, from, to)
      await room.locator('.room-bar .room-back').click()
      await phase(page, 'corridor')
      readings[`retorno-${project.id}`] = await measure(page, 'leaving', 'corridor')
      await expect(room).toHaveCount(0)
      expect(await page.locator('.room-viewport').evaluate((node, persistent) => node === persistent, scroller)).toBe(true)
      if (index === 0) {
        warmed = await snapshot(page)
        expect(warmed.triggers).toBe(baseline.triggers)
        expect(warmed.listeners['sala:scroll:false'] ?? 0).toBeLessThanOrEqual(1)
        expect(warmed.listeners['sala:wheel:false'] ?? 0).toBeLessThanOrEqual(2)
        const outsideRoom = (counts: Record<string, number>) =>
          Object.fromEntries(Object.entries(counts).filter(([key]) => !key.startsWith('sala:')))
        expect(outsideRoom(warmed.listeners)).toEqual(outsideRoom(baseline.listeners))
        expect(Object.keys(warmed.listeners).filter((key) => key.startsWith('sala:'))).not.toContain('sala:pointermove:false')
      }
      await expect.poll(() => snapshot(page)).toEqual(warmed)
    }

    const range = await triggerRange(page, 'experience-focus')
    expect(range).not.toBeNull()
    await jump(page, 0)
    await phase(page, 'hero')
    await page.waitForTimeout(250)
    const [from, to] = await page.evaluate(({ end }) => new Promise<[number, number]>((resolve) => {
      const start = performance.now()
      const finalY = document.documentElement.scrollHeight - innerHeight
      const experienceEndTime = 2700
      const remainingTime = 2600
      function step(now: number) {
        const elapsed = now - start
        const y = elapsed < experienceEndTime
          ? end * (elapsed / experienceEndTime)
          : end + (finalY - end) * Math.min(1, (elapsed - experienceEndTime) / remainingTime)
        scrollTo({ top: y, behavior: 'instant' })
        if (elapsed < experienceEndTime + remainingTime) requestAnimationFrame(step)
        else resolve([start, now])
      }
      requestAnimationFrame(step)
    }), range!)
    readings.rolagem = await measure(page, from, to)
    expect(await snapshot(page)).toEqual(warmed)
    await info.attach('benchmark.json', { body: JSON.stringify({ idle, readings, baseline, warmed, after: await snapshot(page) }, null, 2), contentType: 'application/json' })
    for (const [name, result] of Object.entries(readings)) {
      expect(result.fps, name).toBeGreaterThanOrEqual(59.5)
      expect(result.p95Ms, name).toBeLessThanOrEqual(20)
    }
  })
}

test('redireciona links antigos de formação para a linha do tempo', async ({ page }) => {
  await page.goto('./#education')
  await expect(page.locator('.site-header')).toHaveAttribute('data-section', 'experience')
  await expect(page.locator('.experience-step[aria-current="step"]')).toContainText('Faculdade Impacta')
  await expect(page.locator('#education')).toHaveCount(0)
})
