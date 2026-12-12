import { useEffect, useRef } from 'react'
import portraitUrl from '../assets/gabriel-particles.png'

const tones = [51, 65, 81, 100, 121, 144, 169, 192]
const colors = tones.map(tone => `rgb(${tone}, ${tone}, ${tone})`)

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function samplePortrait(image: HTMLImageElement, columns: number, rows: number) {
  const sample = document.createElement('canvas')
  sample.width = columns
  sample.height = rows
  const context = sample.getContext('2d')
  if (!context) return null

  context.drawImage(image, 0, 0, columns, rows)
  const { data } = context.getImageData(0, 0, columns, rows)
  const histogram = new Uint32Array(256)
  let count = 0
  for (let offset = 0; offset < data.length; offset += 4) {
    if (data[offset + 3] < 20) continue
    histogram[data[offset]]++
    count++
  }

  const percentile = (fraction: number) => {
    let seen = 0
    for (let level = 0; level < histogram.length; level++) {
      seen += histogram[level]
      if (seen >= count * fraction) return level
    }
    return 255
  }

  const black = percentile(0.03)
  const white = Math.max(black + 12, percentile(0.985))
  return { data, black, white }
}

function paintPortrait(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D, image: HTMLImageElement) {
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (!width || !height) return

  const dpr = Math.min(window.devicePixelRatio || 1, 1.75)
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  context.setTransform(dpr, 0, 0, dpr, 0, 0)

  const navHeight = Number.parseFloat(getComputedStyle(canvas).getPropertyValue('--nav-height'))
  const safeTop = navHeight + 14
  const floor = height - Math.max(86, height * 0.12)
  const aspect = image.naturalWidth / image.naturalHeight
  const portraitWidth = Math.min(width * 1.21, (floor - safeTop) * aspect, 690)
  if (portraitWidth <= 0) return

  const portraitHeight = portraitWidth / aspect
  const top = safeTop + (floor - safeTop - portraitHeight) * 0.43
  const left = (width - portraitWidth) * 0.5
  const columns = Math.round(Math.max(105, Math.min(238, portraitWidth / 2.75)))
  const rows = Math.round(columns / aspect)
  const step = portraitWidth / columns
  const sample = samplePortrait(image, columns, rows)
  if (!sample) return

  const { data, black, white } = sample
  const random = seededRandom(76139)
  const groups: Path2D[] = colors.map(() => new Path2D())
  const edge = Math.min(50, width * 0.12)
  let count = 0

  for (let y = 0; y < rows; y++) {
    const baseFade = 1 - smoothstep(0.77, 1, y / rows)
    for (let x = 0; x < columns; x++) {
      const offset = (y * columns + x) * 4
      const alpha = data[offset + 3]
      if (alpha < 20) continue

      const px = left + (x + 0.18 + random() * 0.58) * step
      const py = top + (y + 0.18 + random() * 0.58) * step
      const sourceEdge = smoothstep(0, 0.09, Math.min(x, columns - 1 - x) / columns)
      const sideFade = sourceEdge * smoothstep(5, edge, px) * smoothstep(5, edge, width - px)
      const fade = baseFade * sideFade * alpha / 255
      const luma = Math.min(1.7, Math.max(0, (data[offset] - black) / (white - black)))
      // Lift the dark hair and compress the brightest lens reflections into a soft shoulder.
      const lifted = luma ** 0.82
      const rolled = lifted > 0.63 ? 0.63 + 0.27 * (1 - Math.exp(-(lifted - 0.63) / 0.29)) : lifted
      const intensity = (0.12 + rolled * 0.88) * (0.4 + fade * 0.6)
      if (random() > (0.82 + intensity * 0.2) * fade) continue

      const tone = Math.min(colors.length - 1, Math.floor(intensity * colors.length))
      const dot = Math.max(0.72, step * (0.22 + intensity * 0.49 + random() * 0.14))
      groups[tone].rect(px, py, dot, dot)
      count++
    }
  }

  groups.forEach((group, index) => {
    context.fillStyle = colors[index]
    context.fill(group)
  })
  canvas.dataset.particles = String(count)
}

export function PortraitParticles({ visible }: { visible: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !visible) return
    const context = canvas.getContext('2d')
    if (!context) return

    const image = new Image()
    let frame = 0

    const schedulePaint = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        if (image.naturalWidth) paintPortrait(canvas, context, image)
      })
    }

    const resize = new ResizeObserver(schedulePaint)
    resize.observe(canvas)
    image.onload = schedulePaint
    image.src = portraitUrl

    return () => {
      resize.disconnect()
      image.onload = null
      if (frame) cancelAnimationFrame(frame)
    }
  }, [visible])

  return <canvas ref={canvasRef} className="portrait-canvas" aria-hidden="true" />
}
