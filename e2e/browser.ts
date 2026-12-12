import { expect } from '@playwright/test'
import type { Page, TestInfo } from '@playwright/test'

interface Trigger {
  start: number
  end: number
  scroller?: Element | Window
}

declare global {
  interface Window {
    studioScrollTrigger: { getAll: () => Trigger[]; getById: (id: string) => Trigger | undefined }
    studioListeners: () => Record<string, number>
    studioFrames: (from: number, to: number) => number[]
    studioPhaseTimes: Record<string, number>
  }
}

export const projects = [
  { id: 'ayllu', name: 'Ayllu', link: 'https://github.com/bieuzl/ayllu', proof: /project-queue.ts[\s\S]*58 testes[\s\S]*30,27%/, source: 'src/services/project-queue.ts' },
  { id: 'ayni', name: 'Ayni CRM', proof: /Asta[\s\S]*Atlas[\s\S]*Google Gemini[\s\S]*Validação interna/i },
  { id: 'financer', name: 'Financer AI', link: 'https://github.com/EzequielMags/FinancerAI', proof: /Fastify[\s\S]*Google Gemini[\s\S]*Spring Boot[\s\S]*TransactionRepository[\s\S]*dashboard\/summary/, source: 'backend-node/src/services/whatsapp.service.js' },
  { id: 'sabor', name: 'Sabor Local', link: 'https://github.com/bieuzl/sabor-local', proof: /Flutter[\s\S]*Firebase[\s\S]*Brevo[\s\S]*DadosCadastroPendente[\s\S]*Xcode/, source: 'lib/backend/api_requests/api_calls.dart' },
]

const residual = /&|Rocketseat|\bAstas\b|La Pasta(?! Fina)|scroll to explore|magic happens|back to the doors|\bcheckout\b|\bsandbox\b|\bbuilds\b|\bdeploy\b|\bdemo técnica\b|\buptime\b|busca de (vaga|emprego)|\b(?:estágio|júnior|disponibilidade|híbrido|remoto)\b|Engenharia de instruções|Chamada de ferramentas/i

export async function validateCopy(page: Page, selector: string) {
  const terms = await page.locator(selector).evaluate((element) => [
    (element as HTMLElement).innerText,
    ...Array.from(element.querySelectorAll('[aria-label], [alt]'), (node) => node.getAttribute('aria-label') ?? node.getAttribute('alt')),
  ].join('\n'))
  expect(terms).not.toMatch(residual)
}

export async function jump(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
}

export async function showSection(page: Page, id: string) {
  await page.locator(id).evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }))
}

export async function phase(page: Page, name: string) {
  await expect(page.locator('.portfolio')).toHaveAttribute('data-journal-phase', name, { timeout: 12_000 })
}

export async function roomFor(page: Page, index: number) {
  await page.getByRole('button', { name: 'Entrar em ' + projects[index].name, exact: true }).click()
  await phase(page, 'room')
  return page.locator('.room[data-room]')
}

export async function connectScrollTrigger(page: Page) {
  await page.evaluate(async () => {
    // Import the same GSAP module already loaded by the page.
    const resource = performance.getEntriesByType('resource').find(({ name }) =>
      /\/(?:gsap_ScrollTrigger|gsap-[^/]+)\.js$/.test(new URL(name).pathname))
    if (!resource) throw new Error('Módulo GSAP ausente na página.')
    const modules = await import(resource.name)
    const trigger = Object.values(modules).find((value): value is Window['studioScrollTrigger'] =>
      typeof (value as Window['studioScrollTrigger'])?.getAll === 'function' &&
      typeof (value as Window['studioScrollTrigger'])?.getById === 'function')
    if (!trigger) throw new Error('ScrollTrigger ausente na página.')
    window.studioScrollTrigger = trigger
  })
}

export async function triggerRange(page: Page, id: string) {
  return page.evaluate((key) => {
    const trigger = window.studioScrollTrigger.getById(key)
    return trigger ? { start: trigger.start, end: trigger.end } : null
  }, id)
}

export async function installMetrics(page: Page) {
  await page.addInitScript(() => {
    const studio = window
    const add = EventTarget.prototype.addEventListener
    const remove = EventTarget.prototype.removeEventListener
    const types = /^(scroll|wheel|resize|keydown|visibilitychange|touch(start|move|end)|pointer(move|enter|leave|down|up)|change)$/
    type Listener = EventListenerOrEventListenerObject
    const globalTargets = new Set<EventTarget>([window, document, document.documentElement].filter(Boolean))
    const targets = new WeakMap<EventTarget, Map<string, Set<Listener>>>()
    const counts: Record<string, number> = {}
    const countFor = (target: EventTarget, type: string, options?: boolean | EventListenerOptions) => {
      if (!types.test(type)) return
      const name = globalTargets.has(target) || target === document.documentElement
        ? 'global'
        : target instanceof MediaQueryList ? 'media'
          : target instanceof Element && target.matches('.room-viewport, .case-surface') ? 'sala' : ''
      if (!name) return
      const key = name + ':' + type + ':' + Boolean(typeof options === 'boolean' ? options : options?.capture)
      const entries = targets.get(target) ?? new Map<string, Set<Listener>>()
      targets.set(target, entries)
      const listeners = entries.get(key) ?? new Set<Listener>()
      entries.set(key, listeners)
      return { key, listeners }
    }

    EventTarget.prototype.addEventListener = function (type, callback, options) {
      add.call(this, type, callback, options)
      if (!callback || (typeof options === 'object' && (options.once || options.signal))) return
      const tracked = countFor(this, type, options)
      if (!tracked || tracked.listeners.has(callback)) return
      tracked.listeners.add(callback)
      counts[tracked.key] = (counts[tracked.key] ?? 0) + 1
    }
    EventTarget.prototype.removeEventListener = function (type, callback, options) {
      remove.call(this, type, callback, options)
      if (!callback) return
      const tracked = countFor(this, type, options)
      if (tracked?.listeners.delete(callback)) counts[tracked.key]--
    }
    studio.studioListeners = () => Object.fromEntries(Object.entries(counts).filter(([, count]) => count !== 0))

    const frames: number[] = []
    const sample = (time: number) => {
      frames.push(time)
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
    studio.studioFrames = (from, to) => frames.filter((time) => time >= from && time <= to)
    studio.studioPhaseTimes = {}
    let phase = ''
    new MutationObserver(() => {
      const next = document.querySelector<HTMLElement>('.portfolio')?.dataset.journalPhase
      if (!next || next === phase) return
      phase = next
      studio.studioPhaseTimes[next] = performance.now()
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-journal-phase'] })
  })
}

export function snapshot(page: Page) {
  return page.evaluate(() => {
    const studio = window
    return {
      triggers: studio.studioScrollTrigger.getAll().length,
      listeners: studio.studioListeners(),
    }
  })
}

export async function measure(page: Page, from: string | number, to: string | number) {
  const timestamps = await page.evaluate(([first, last]) => {
    const studio = window
    const start = typeof first === 'number' ? first : studio.studioPhaseTimes[first]
    const end = typeof last === 'number' ? last : studio.studioPhaseTimes[last]
    return studio.studioFrames(start, end)
  }, [from, to] as const)
  expect(timestamps.length).toBeGreaterThan(32)
  const delta = timestamps.slice(1).map((time, index) => time - timestamps[index])
  const sorted = [...delta].sort((a, b) => a - b)
  return {
    fps: Number((1000 * delta.length / (timestamps.at(-1)! - timestamps[0])).toFixed(1)),
    p95Ms: Number(sorted[Math.floor(sorted.length * 0.95)].toFixed(1)),
    maxMs: Number(sorted.at(-1)!.toFixed(1)),
    quadros: timestamps.length,
  }
}

export async function assertBlackPixels(page: Page, png: Buffer, points: [number, number][]) {
  const pixels = await page.evaluate(async ({ url, points }) => {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0)
    return points.map(([x, y]) => [...context.getImageData(x, y, 1, 1).data])
  }, { url: 'data:image/png;base64,' + png.toString('base64'), points })
  expect(pixels).toEqual(points.map(() => [0, 0, 0, 255]))
}

export async function assertMonochrome(page: Page, png: Buffer) {
  const tintedPixels = await page.evaluate(async (url) => {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
    let tinted = 0
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
      if (Math.max(r, g, b) - Math.min(r, g, b) > 1) tinted++
    }
    return tinted
  }, 'data:image/png;base64,' + png.toString('base64'))
  expect(tintedPixels).toBe(0)
}

export async function capture(page: Page, info: TestInfo, name: string) {
  const png = await page.screenshot({ path: info.outputPath(name + '.png') })
  await info.attach(name, { body: png, contentType: 'image/png' })
  return png
}

export async function scrollRoom(page: Page, y: number) {
  await page.locator('.room-viewport').evaluate((node, top) => node.scrollTo({ top, behavior: 'instant' }), y)
}
