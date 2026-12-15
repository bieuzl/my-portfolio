export interface PortraitLayout {
  width: number
  height: number
  dpr: number
  navHeight: number
}

export interface PortraitPointer {
  x: number
  y: number
}

type PortraitImage = ImageBitmap | HTMLImageElement
type MakeSample = (width: number, height: number) => CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null

const toneCount = 48
const radiusCount = 9
const entryDuration = 1900
const maxEntryDelay = 350
export const portraitExitProgress = 0.58

interface Particle {
  homeX: number
  homeY: number
  startX: number
  startY: number
  entryDelay: number
  x: number
  y: number
  vx: number
  vy: number
  tone: number
  size: number
  scatterX: number
  scatterY: number
  delay: number
  inverseDuration: number
  fadeStart: number
  sizeShift: number
  drawTone: number
  drawSize: number
}

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function samplePortrait(image: PortraitImage, columns: number, rows: number, makeSample: MakeSample) {
  const context = makeSample(columns, rows)
  if (!context) return null

  context.imageSmoothingQuality = 'high'
  context.drawImage(image, 0, 0, columns, rows)
  const { data } = context.getImageData(0, 0, columns, rows)
  const luma = new Float32Array(columns * rows)
  const matte = new Float32Array(luma.length)
  const histogram = new Uint32Array(256)
  let count = 0

  for (let i = 0; i < luma.length; i++) {
    const offset = i * 4
    const alpha = data[offset + 3]
    const light = data[offset] * 0.2126 + data[offset + 1] * 0.7152 + data[offset + 2] * 0.0722
    luma[i] = light / 255
    matte[i] = luma[i] * alpha / 255
    if (alpha < 128) continue
    histogram[Math.round(light)]++
    count++
  }

  const percentile = (fraction: number) => {
    let seen = 0
    for (let level = 0; level < histogram.length; level++) {
      seen += histogram[level]
      if (seen >= count * fraction) return level / 255
    }
    return 1
  }

  const black = percentile(0.025)
  const white = Math.max(black + 0.05, percentile(0.997))
  return { data, luma, matte, black, white }
}

function createParticles(image: PortraitImage, { width, height, navHeight }: PortraitLayout, animateEntry: boolean, makeSample: MakeSample) {
  const safeTop = navHeight + 12
  const floor = height - clamp(height * 0.072, 44, 72)
  const aspect = image.width / image.height
  const gutter = clamp(width * 0.026, 9, 40)
  const portraitWidth = Math.min(width - 2 * gutter, (floor - safeTop) * aspect, 720)
  if (portraitWidth <= 0) return []

  const portraitHeight = portraitWidth / aspect
  const top = safeTop + Math.min(24, (floor - safeTop - portraitHeight) * 0.43)
  const left = (width - portraitWidth) / 2
  const columns = Math.round(clamp(portraitWidth / 2.12, 80, 268))
  const rows = Math.round(columns / aspect)
  const step = portraitWidth / columns
  const stepY = portraitHeight / rows
  // Read the photograph at the actual jittered positions, including sub-cell detail.
  const resolution = 3
  const sampleWidth = columns * resolution
  const sampleHeight = rows * resolution
  const sample = samplePortrait(image, sampleWidth, sampleHeight, makeSample)
  if (!sample) return []

  const { data, luma, matte, black, white } = sample
  const random = seededRandom(76139)
  const scatter = seededRandom(19071)
  const drift = seededRandom(42861)
  const entry = seededRandom(86179)
  const particles: Particle[] = []
  const faceY = top + portraitHeight * 0.43
  const reach = Math.min(width * 0.72, height * 0.76)
  // Continue the cropped sleeve with nearby fabric, leaving room at the viewport edge.
  const sleeveExtension = Math.min(0.115, Math.max(0, left - 8) / portraitWidth)

  for (let y = 0; y < rows; y++) {
    const portraitY = (y + 0.5) / rows
    const baseFade = 1 - smoothstep(0.88, 1, portraitY)
    const shoulder = clamp((portraitY - 0.49) / 0.16, 0, 1)
    const sleeveEdge = 0.10 * (1 - shoulder) ** 3
      - sleeveExtension * (1 - (1 - shoulder) ** 2)
      + 0.035 * smoothstep(0.67, 0.96, portraitY)
    const firstColumn = Math.min(0, Math.floor(sleeveEdge * columns))
    for (let x = firstColumn; x < columns; x++) {
      const px = x + 0.5 + (random() - 0.5) * 0.9
      const py = y + 0.5 + (random() - 0.5) * 0.9
      const sx = Math.floor(Math.abs(px) * resolution)
      const sy = Math.floor(py * resolution)
      const row = sy * sampleWidth
      const i = row + sx
      const alpha = data[i * 4 + 3] / 255
      if (alpha < 0.08) continue

      const homeX = left + px * step
      const homeY = top + py * stepY
      const sleeveFade = portraitY > 0.47 ? smoothstep(sleeveEdge, sleeveEdge + 0.045, px / columns) : 1
      const fade = baseFade * alpha * sleeveFade

      // Evaluate local contrast over one particle spacing.
      const above = Math.max(0, sy - resolution) * sampleWidth
      const below = Math.min(sampleHeight - 1, sy + resolution) * sampleWidth
      const prev = Math.max(0, sx - resolution)
      const next = Math.min(sampleWidth - 1, sx + resolution)
      const lt = matte[above + prev], ct = matte[above + sx], rt = matte[above + next]
      const lm = matte[row + prev], rm = matte[row + next]
      const lb = matte[below + prev], cb = matte[below + sx], rb = matte[below + next]
      const gx = rt + 2 * rm + rb - lt - 2 * lm - lb
      const gy = lb + 2 * cb + rb - lt - 2 * ct - rt
      const edge = Math.min(1, Math.hypot(gx, gy) / 1.8)
      const detail = clamp(matte[i] - (ct + cb + lm + rm) / 4, -0.09, 0.09)
      const detailStrength = 0.55 + 0.28 * smoothstep(0.65, 1, alpha)
      const level = Math.max(0, (luma[i] + detailStrength * detail - black) / (white - black))
      const contrast = (level + smoothstep(0, 1, level)) / 2
      const inGlasses = x > columns * 0.25 && x < columns * 0.73 && y > rows * 0.30 && y < rows * 0.44
      const light = inGlasses && contrast > 0.88
        ? 0.88 + 0.065 * (1 - Math.exp(-(contrast - 0.88) / 0.075))
        : Math.min(contrast, 1)
      const intensity = clamp(0.17 + light * 0.83 + edge * (1 - light) * 0.24, 0, 1)
      if (random() > fade * Math.min(1, 0.42 + intensity * 0.61 + edge * 0.55)) continue

      const angle = scatter() * Math.PI * 2
      const distance = Math.min(width, height) * (0.07 + scatter() * 0.26)
      const startX = homeX + Math.cos(angle) * distance
      const startY = homeY + Math.sin(angle) * distance
      const direction = Math.atan2(homeY - faceY, homeX - width / 2) + (drift() - 0.5) * 1.12
      const travel = reach * (0.28 + 0.65 * drift())
      const delay = drift() * 0.065
      // Keep the zipper highlights on the photographed side of the seam.
      const tone = Math.round((x < 0 ? Math.min(intensity, 0.23) : intensity) * (toneCount - 1))
      const size = x < 0 ? 0 : Math.round(clamp(light ** 1.3 + edge * 0.13, 0, 1) * (radiusCount - 1))
      particles.push({
        homeX,
        homeY,
        startX,
        startY,
        entryDelay: entry() * maxEntryDelay,
        x: animateEntry ? startX : homeX,
        y: animateEntry ? startY : homeY,
        vx: 0,
        vy: 0,
        tone,
        size,
        scatterX: Math.cos(direction) * travel,
        scatterY: Math.sin(direction) * travel - reach * 0.1,
        delay,
        inverseDuration: 1 / (1 - delay),
        fadeStart: 0.79 - 0.21 * travel / reach + drift() * 0.04,
        sizeShift: (drift() - 0.68) * 3,
        drawTone: tone,
        drawSize: size,
      })
    }
  }

  return particles
}

function createSprites(dpr: number) {
  const padding = Math.ceil(1.38 * dpr + 0.5)
  const width = padding * 2 + 1
  const pixels: Uint32Array[] = []

  for (let size = 0; size < radiusCount; size++) {
    const radius = (0.74 + 0.64 * size / (radiusCount - 1)) * dpr
    const coverage = new Float32Array(width * width)
    for (let y = -padding; y <= padding; y++) {
      for (let x = -padding; x <= padding; x++) {
        coverage[(y + padding) * width + x + padding] = clamp(radius + 0.5 - Math.hypot(x, y), 0, 1)
      }
    }

    for (let tone = 0; tone < toneCount; tone++) {
      const gray = tone * 255 / (toneCount - 1)
      pixels.push(Uint32Array.from(coverage, opacity => {
        const alpha = Math.round(opacity * gray)
        return alpha ? (alpha << 24) | 0x00ffffff : 0
      }))
    }
  }

  return { padding, width, pixels }
}

export function createPortraitScene(image: PortraitImage, layout: PortraitLayout, animateEntry: boolean, makeSample: MakeSample) {
  const { width, height, dpr } = layout
  const buffer = new ImageData(Math.round(width * dpr), Math.round(height * dpr))
  const scaleX = buffer.width / width
  const scaleY = buffer.height / height
  const pixels = new Uint32Array(buffer.data.buffer)
  const particles = createParticles(image, layout, animateEntry, makeSample)
  const sprites = createSprites(dpr)
  let moving = false
  let wasEntering = false
  let firstFrame = true
  let lastTime = 0
  let lastProgress = 0

  function step(time: number, pointer: PortraitPointer | null, scrollProgress: number, entryStartTime: number | null) {
    if (animateEntry && entryStartTime === null) return
    const elapsed = animateEntry && entryStartTime !== null ? time - entryStartTime : Infinity
    const entering = elapsed < entryDuration + maxEntryDelay
    const placing = entering || wasEntering || (animateEntry && firstFrame)
    wasEntering = entering
    if (placing) scrollProgress = 0

    const scrollChanged = scrollProgress !== lastProgress
    lastProgress = scrollProgress
    const mouseStrength = 1 - smoothstep(0.12, 0.5, scrollProgress)
    const edgeFade = smoothstep(0.14, 0.55, scrollProgress)
    const bottomFadeStart = height - clamp(height * 0.13, 68, 130)
    if (!placing && !firstFrame && !moving && !(pointer && mouseStrength) && !scrollChanged) {
      lastTime = 0
      return
    }

    const mouseX = pointer?.x ?? -Infinity
    const mouseY = pointer?.y ?? -Infinity
    const radius = clamp(width * 0.13, 44, 154)
    const dt = lastTime ? clamp((time - lastTime) / (1000 / 60), 0.25, 1.5) : 1
    lastTime = time
    const damping = 0.81 ** dt
    let left = width
    let right = 0
    let top = height
    let bottom = 0
    moving = placing

    for (const particle of particles) {
      const { x, y, homeX, homeY } = particle
      if (placing) {
        const t = clamp((elapsed - particle.entryDelay) / entryDuration, 0, 1)
        const remaining = (1 - t) ** 4
        particle.x = homeX + (particle.startX - homeX) * remaining
        particle.y = homeY + (particle.startY - homeY) * remaining
        particle.drawTone = Math.round(particle.tone * smoothstep(0, 0.35, t))
        left = Math.min(left, x, particle.x)
        right = Math.max(right, x, particle.x)
        top = Math.min(top, y, particle.y)
        bottom = Math.max(bottom, y, particle.y)
        continue
      }
      const progress = Math.max(0, scrollProgress - particle.delay) * particle.inverseDuration
      const spread = progress * (0.62 + 0.38 * progress)
      const targetX = homeX + particle.scatterX * spread
      const targetY = homeY + particle.scatterY * spread
      const dx = x - mouseX
      const dy = y - mouseY
      const repelling = mouseStrength > 0 && dx * dx + dy * dy < radius * radius
      if (!firstFrame && !scrollChanged && !repelling && x === targetX && y === targetY && !particle.vx && !particle.vy) continue

      if (scrollChanged) {
        const edgeOpacity = targetY > bottomFadeStart ? 1 - edgeFade * smoothstep(bottomFadeStart, height, targetY) : 1
        const opacity = (1 - 0.24 * spread) * (1 - smoothstep(particle.fadeStart, 1, scrollProgress)) * edgeOpacity
        particle.drawTone = Math.round(particle.tone * opacity)
        particle.drawSize = clamp(Math.round(particle.size + spread * particle.sizeShift), 0, radiusCount - 1)
      }

      let ax = (targetX - x) * 0.045
      let ay = (targetY - y) * 0.045
      if (repelling) {
        const distance = Math.hypot(dx, dy)
        const force = mouseStrength * radius * 0.036 * (1 - distance / radius) ** 2
        ax += distance ? dx / distance * force : force
        ay += distance ? dy / distance * force : 0
      }

      particle.vx = (particle.vx + ax * dt) * damping
      particle.vy = (particle.vy + ay * dt) * damping
      particle.x += particle.vx * dt
      particle.y += particle.vy * dt

      if (!repelling && Math.abs(targetX - particle.x) + Math.abs(targetY - particle.y)
          + Math.abs(particle.vx) + Math.abs(particle.vy) < 0.08) {
        particle.x = targetX
        particle.y = targetY
        particle.vx = 0
        particle.vy = 0
      } else {
        moving = true
      }

      left = Math.min(left, x, particle.x)
      right = Math.max(right, x, particle.x)
      top = Math.min(top, y, particle.y)
      bottom = Math.max(bottom, y, particle.y)
    }

    firstFrame = false
    if (left > right || top > bottom) return

    // Rebuild only the affected rectangle. Keeping the same blend for every dot
    // makes a partial redraw identical to a full portrait at the same positions.
    const { padding, width: spriteWidth, pixels: stamps } = sprites
    const stride = buffer.width
    const x0 = Math.max(0, Math.floor(left * scaleX) - padding - 1)
    const y0 = Math.max(0, Math.floor(top * scaleY) - padding - 1)
    const x1 = Math.min(stride, Math.ceil(right * scaleX) + padding + 1)
    const y1 = Math.min(buffer.height, Math.ceil(bottom * scaleY) + padding + 1)
    if (x0 >= x1 || y0 >= y1) return

    for (let y = y0; y < y1; y++) pixels.fill(0, y * stride + x0, y * stride + x1)

    for (const { x, y, drawTone, drawSize } of particles) {
      if (!drawTone) continue
      const dotX = Math.floor(x * scaleX) - padding
      const dotY = Math.floor(y * scaleY) - padding
      if (dotX + spriteWidth <= x0 || dotX >= x1 || dotY + spriteWidth <= y0 || dotY >= y1) continue

      const stamp = stamps[drawSize * toneCount + drawTone]
      const startX = Math.max(x0, dotX)
      const endX = Math.min(x1, dotX + spriteWidth)
      const endY = Math.min(y1, dotY + spriteWidth)
      for (let row = Math.max(y0, dotY); row < endY; row++) {
        let source = (row - dotY) * spriteWidth + startX - dotX
        let target = row * stride + startX
        const end = row * stride + endX
        for (; target < end; source++, target++) {
          if (stamp[source] > pixels[target]) pixels[target] = stamp[source]
        }
      }
    }
    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }
  }

  return { buffer, count: particles.length, step }
}
