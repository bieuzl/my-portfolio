import { useEffect, useRef } from 'react'
import type { MutableRefObject } from 'react'
import portraitUrl from '../assets/gabriel.jpg'

type PortraitParticlesProps = {
  energy: MutableRefObject<number>
  visible: boolean
  reduced: boolean
}

type Particle = {
  x: number
  y: number
  dustX: number
  dustY: number
  size: number
}

type ParticleField = Particle[][]
type PortraitFraming = { safeTop: number; eyeLine: number }

// Normalized position of the lower eye in the bundled portrait crop.
const portraitEyeLine = 0.71

const tones = [34, 52, 73, 98, 130, 165, 205, 248]
const portraitColors = tones.map((tone) => `rgb(${tone}, ${tone}, ${tone})`)

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function photograph(image: HTMLImageElement, resolution: number) {
  const sample = document.createElement('canvas')
  sample.width = sample.height = resolution
  const ctx = sample.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  const square = Math.min(image.naturalWidth, image.naturalHeight)
  ctx.drawImage(image, (image.naturalWidth - square) / 2, (image.naturalHeight - square) / 2,
    square, square, 0, 0, resolution, resolution)
  const { data } = ctx.getImageData(0, 0, resolution, resolution)
  const background = new Uint8Array(resolution * resolution)
  const pending: number[] = []

  // Remove edge-connected backdrop pixels without erasing bright features on the subject.
  function mark(x: number, y: number) {
    if (x < 0 || x >= resolution || y < 0 || y >= resolution) return
    const index = y * resolution + x
    if (background[index]) return
    const red = data[index * 4]
    const green = data[index * 4 + 1]
    const blue = data[index * 4 + 2]
    if (Math.min(red, green, blue) < 207 || Math.max(red, green, blue) > Math.min(red, green, blue) + 12) return
    background[index] = 1
    pending.push(index)
  }

  for (let edge = 0; edge < resolution; edge++) {
    mark(edge, 0)
    mark(edge, resolution - 1)
    mark(0, edge)
    mark(resolution - 1, edge)
  }

  for (let index = 0; index < pending.length; index++) {
    const x = pending[index] % resolution
    const y = (pending[index] - x) / resolution
    mark(x - 1, y)
    mark(x + 1, y)
    mark(x, y - 1)
    mark(x, y + 1)
  }

  const luma = new Float32Array(resolution * resolution)
  for (let index = 0; index < luma.length; index++) {
    if (background[index]) continue
    const luminance = (data[index * 4] * 0.22 + data[index * 4 + 1] * 0.72 + data[index * 4 + 2] * 0.06) / 255
    luma[index] = luminance ** 0.72
  }
  return { luma, background }
}

function buildField(width: number, height: number, image: HTMLImageElement | null, framing: PortraitFraming): ParticleField {
  const random = seededRandom(76139)
  const field: ParticleField = tones.map(() => [])
  const compact = width < 640
  const { safeTop, eyeLine } = framing
  const eyeFit = (eyeLine - safeTop) / portraitEyeLine
  const size = Math.min(width * (compact ? 1.03 : 0.64), height * (compact ? 0.74 : 0.64),
    height - safeTop, Math.max(104, eyeFit), 720)
  if (size <= 0) return field
  const resolution = Math.max(56, Math.min(118, Math.round(size / 5)))
  const step = size / resolution
  const left = (width - size) * 0.5
  const top = Math.max(safeTop, eyeLine - size * portraitEyeLine)
  const source = image && photograph(image, resolution)

  for (let y = 0; y < resolution; y++) {
    for (let x = 0; x < resolution; x++) {
      const index = y * resolution + x
      const jitter = random()
      let intensity: number

      if (source) {
        if (source.background[index]) continue
        const luminance = source.luma[index]
        const contrast = Math.abs(luminance - (source.luma[index + 1] ?? luminance))
          + Math.abs(luminance - (source.luma[index + resolution] ?? luminance))
        intensity = Math.min(1, Math.pow(luminance, 1.45) * 1.15 + contrast * 0.42)
        intensity *= Math.min(1, (1 - y / resolution) * 3.4)
        if (intensity < 0.035 || jitter > 0.4 + intensity) continue
      } else {
        // When the asset is unavailable, draw an abstract wave of dust.
        const wave = Math.sin(x / resolution * Math.PI * 3.2) * resolution * 0.19
        const distance = Math.abs(y - resolution / 2 - wave)
        intensity = Math.max(0, 1 - distance / (resolution * 0.16)) * jitter
        if (intensity < 0.14) continue
      }

      const bucket = Math.min(tones.length - 1, Math.floor(intensity * tones.length))
      field[bucket].push({
        x: left + (x + random() * 0.84) * step,
        y: top + (y + random() * 0.84) * step,
        dustX: random() * width,
        dustY: random() * height,
        size: Math.max(0.66, Math.min(2.55, step * (0.13 + intensity * 0.23 + random() * 0.1))),
      })
    }
  }
  return field
}

export function PortraitParticles({ energy, visible, reduced }: PortraitParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !visible) return
    const context = canvas.getContext('2d')
    if (!context) return

    const image = new Image()
    const wordmark = canvas.parentElement?.querySelector<HTMLElement>('.hero-portfolio')
    const pointer = { x: -1000, y: -1000, strength: 0, inside: false }
    const start = performance.now()
    let source: HTMLImageElement | null = null
    let field: ParticleField = []
    let width = 0
    let height = 0
    let dpr = 1
    let framing: PortraitFraming = { safeTop: 0, eyeLine: 0 }
    let settled = false
    let active = typeof IntersectionObserver === 'undefined'
    let frame = 0

    function draw(now: number) {
      if (!context) return
      const progress = Math.min(1, Math.max(0, (now - start - 140) / 1400))
      const converge = reduced ? 1 : progress * progress * (3 - 2 * progress)
      const spread = reduced ? 0 : Math.max(1 - converge, Math.min(1, Math.max(0, energy.current)))
      const pull = 1 - spread
      const tide = reduced ? 0 : Math.sin(now * 0.0014) * 1.65 * pull
      const cursorRadius = 112
      pointer.strength += ((pointer.inside ? 1 : 0) - pointer.strength) * 0.13
      context.clearRect(0, 0, width, height)
      context.globalAlpha = 0.98 * pull + (0.3 + converge * 0.16) * spread

      for (let tone = 0; tone < field.length; tone++) {
        context.fillStyle = portraitColors[tone]
        for (const particle of field[tone]) {
          let x = particle.x * pull + particle.dustX * spread
          let y = particle.y * pull + particle.dustY * spread
          const dx = x - pointer.x
          const dy = y - pointer.y
          const distance = dx * dx + dy * dy
          if (distance < cursorRadius * cursorRadius) {
            const influence = (1 - distance / (cursorRadius * cursorRadius)) * pointer.strength * pull * 0.27
            x += dx * influence
            y += dy * influence
          }

          x += (x - width / 2) / width * tide
          y += (y - height / 2) / height * tide
          const dot = particle.size * (0.67 + pull * 0.33)
          context.fillRect(x, y, dot, dot)
        }
      }
      context.globalAlpha = 1
    }

    function tick(time: number) {
      frame = requestAnimationFrame(tick)
      draw(time)
    }

    function sync() {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      if (!settled || !active || document.hidden || !width || !height) return
      if (reduced) draw(performance.now())
      else frame = requestAnimationFrame(tick)
    }

    function sizeCanvas() {
      if (!canvas || !context) return
      const nextWidth = canvas.clientWidth
      const nextHeight = canvas.clientHeight
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.75)
      if (!nextWidth || !nextHeight) return
      if (nextWidth === width && nextHeight === height && nextDpr === dpr) return
      width = nextWidth
      height = nextHeight
      dpr = nextDpr
      const navHeight = Number.parseFloat(getComputedStyle(canvas).getPropertyValue('--nav-height')) || 0
      const preferredEyeLine = height * 0.455
      const wordmarkCapTop = wordmark
        ? wordmark.getBoundingClientRect().top - canvas.getBoundingClientRect().top
          + Number.parseFloat(getComputedStyle(wordmark).fontSize) * 0.08
        : preferredEyeLine + 10
      framing = { safeTop: navHeight + 12, eyeLine: Math.min(preferredEyeLine, wordmarkCapTop - 10) }
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (settled) field = buildField(width, height, source, framing)
      sync()
    }

    function pointerMove(event: PointerEvent) {
      if (!active || !canvas || event.pointerType === 'touch') return
      const bounds = canvas.getBoundingClientRect()
      pointer.x = event.clientX - bounds.left
      pointer.y = event.clientY - bounds.top
      pointer.inside = pointer.x >= 0 && pointer.x <= width && pointer.y >= 0 && pointer.y <= height
    }

    function pointerLeave() {
      pointer.inside = false
    }

    function load(photograph: HTMLImageElement | null) {
      source = photograph
      field = buildField(width, height, source, framing)
      settled = true
      sync()
    }

    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(sizeCanvas)
    const intersection = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting
      sync()
    })
    resize?.observe(canvas)
    intersection?.observe(canvas)
    window.addEventListener('resize', sizeCanvas, { passive: true })
    document.addEventListener('visibilitychange', sync)
    if (!reduced) {
      window.addEventListener('pointermove', pointerMove, { passive: true })
      document.documentElement.addEventListener('pointerleave', pointerLeave)
    }

    sizeCanvas()
    image.onload = () => load(image)
    image.onerror = () => load(null)
    image.src = portraitUrl

    return () => {
      if (frame) cancelAnimationFrame(frame)
      resize?.disconnect()
      intersection?.disconnect()
      image.onload = image.onerror = null
      window.removeEventListener('resize', sizeCanvas)
      window.removeEventListener('pointermove', pointerMove)
      document.documentElement.removeEventListener('pointerleave', pointerLeave)
      document.removeEventListener('visibilitychange', sync)
      context.clearRect(0, 0, width, height)
    }
  }, [energy, reduced, visible])

  return <canvas ref={canvasRef} className="portrait-canvas" aria-hidden="true" />
}
