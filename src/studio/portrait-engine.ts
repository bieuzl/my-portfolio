export interface PortraitLayout {
  width: number
  height: number
  dpr: number
  navHeight: number
  fallback: boolean
}

export interface PortraitPointer {
  x: number
  y: number
}

type PortraitImage = ImageBitmap | HTMLImageElement
type MakeSample = (width: number, height: number) => CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null

// Two positions, a scatter vector, three appearance values and three timings.
export const particleStride = 12
export const entryDuration = 1.85
export const entryEnd = entryDuration + 0.45

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function cellJitter(x: number, y: number, seed: number) {
  let hash = Math.imul(x ^ seed, 0x9e3779b1) ^ Math.imul(y ^ seed, 0x85ebca77)
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d)
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b)
  return (((hash ^ (hash >>> 16)) >>> 0) / 4294967296 - 0.5) * 0.76
}

export function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value))
}

export function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp((value - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

export function scatterAmount(scroll: number, delay: number) {
  const t = Math.max(0, scroll - delay) / (1 - delay)
  return t * (0.62 + 0.38 * t)
}

export function samplePortrait(image: PortraitImage, layout: PortraitLayout, makeSample: MakeSample) {
  const { width, height, navHeight, fallback } = layout
  const safeTop = navHeight + 14
  const floor = height - Math.min(94, height * 0.12)
  const gutter = clamp(width * 0.035, 10, 40)
  const aspect = image.width / image.height
  const portraitWidth = Math.min(width - 2 * gutter, (floor - safeTop) * aspect, 720)
  if (portraitWidth <= 0) return new Float32Array()

  const portraitHeight = portraitWidth / aspect
  const top = safeTop + Math.min(26, (floor - safeTop - portraitHeight) * 0.16)
  const left = (width - portraitWidth) / 2
  const faceY = top + portraitHeight * 0.43
  const reach = Math.min(width * 0.72, height * 0.76)
  const target = width < 640 ? (fallback ? 7500 : 18000) : (fallback ? 12500 : 40000)

  function readGrid(columns: number) {
    const rows = Math.round(columns / aspect)
    const context = makeSample(columns, rows)
    if (!context) return null
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, 0, 0, columns, rows)
    const { data } = context.getImageData(0, 0, columns, rows)
    const gray = new Float32Array(columns * rows)
    let count = 0

    for (let i = 0; i < gray.length; i++) {
      const offset = i * 4
      const red = data[offset]
      const green = data[offset + 1]
      const blue = data[offset + 2]
      if (data[offset + 3] < 25) continue
      gray[i] = (red * 0.2126 + green * 0.7152 + blue * 0.0722) / 255
      count++
    }
    return { rows, columns, data, gray, count }
  }

  const estimate = Math.round(Math.sqrt(target * aspect / 0.7))
  const probe = readGrid(estimate)
  if (!probe?.count) return new Float32Array()
  const corrected = Math.round(estimate * Math.sqrt(target / probe.count))
  const { columns, rows, data, gray } = Math.abs(corrected - estimate) < 4 ? probe : readGrid(corrected) ?? probe
  const step = portraitWidth / columns
  const stepY = portraitHeight / rows
  const pointSize = clamp(step * 2.65, 1.4, 8.2)
  const random = seededRandom(76139)
  const values = new Float32Array(columns * rows * particleStride)
  const launchRadius = Math.min(width, height)
  let offset = 0

  for (let y = 0; y < rows; y++) {
    const baseFade = 1 - smoothstep(0.88, 1, (y + 0.5) / rows)
    const above = Math.max(0, y - 1) * columns
    const below = Math.min(rows - 1, y + 1) * columns
    for (let x = 0; x < columns; x++) {
      const i = y * columns + x
      const alpha = data[i * 4 + 3]
      if (alpha < 25) continue

      const homeX = left + (x + 0.5 + cellJitter(x, y, 97)) * step
      const homeY = top + (y + 0.5 + cellJitter(x, y, 193)) * stepY
      const opacity = baseFade * alpha / 255
      if (opacity < 0.013) continue

      const original = gray[i]
      const prev = Math.max(0, x - 1)
      const next = Math.min(columns - 1, x + 1)
      const west = gray[y * columns + prev]
      const east = gray[y * columns + next]
      const north = gray[above + x]
      const south = gray[below + x]
      const detail = clamp(original - (west + east + north + south) / 4, -0.15, 0.15) * 0.4
      const level = smoothstep(0.025, 0.87, original + detail)
      let luma = level > 0.94 ? 0.94 + (level - 0.94) * 0.7 : level
      if (alpha > 160 && original < 0.28) {
        const nw = gray[above + prev], ne = gray[above + next]
        const sw = gray[below + prev], se = gray[below + next]
        const gx = ne + 2 * east + se - nw - 2 * west - sw
        const gy = sw + 2 * south + se - nw - 2 * north - ne
        const edge = clamp(Math.hypot(gx, gy) * 0.12, 0, 0.085)
        const lift = 1 - smoothstep(0.18, 0.28, original)
        luma = Math.max(luma, 0.17 + 0.07 * smoothstep(0.04, 0.23, original) * lift) + edge * lift
      }

      const angle = random() * Math.PI * 2
      const distance = launchRadius * (0.14 + random() * 0.44)
      const direction = Math.atan2(homeY - faceY, homeX - width / 2) + (random() - 0.5) * 1.12
      const travel = reach * (0.28 + 0.65 * random())
      const faceDistance = Math.hypot((homeX - width / 2) / portraitWidth, (homeY - faceY) / portraitHeight)
      const entryDelay = clamp(faceDistance * 1.05 + (random() - 0.5) * 0.21, 0, 0.45)
      const scrollDelay = random() * 0.065
      const fadeStart = 0.79 - 0.21 * travel / reach + random() * 0.04

      values[offset++] = homeX
      values[offset++] = homeY
      values[offset++] = homeX + Math.cos(angle) * distance
      values[offset++] = homeY + Math.sin(angle) * distance
      values[offset++] = Math.cos(direction) * travel
      values[offset++] = Math.sin(direction) * travel - reach * 0.1
      values[offset++] = luma
      values[offset++] = opacity
      values[offset++] = pointSize
      values[offset++] = entryDelay
      values[offset++] = scrollDelay
      values[offset++] = fadeStart
    }
  }

  return values.slice(0, offset)
}

export function createPortraitMotion(particles: Float32Array, width: number) {
  const offsets = new Float32Array(particles.length / particleStride * 2)
  const velocities = new Float32Array(offsets.length)
  const radius = clamp(width * 0.13, 44, 154)
  let scroll = 0
  let velocity = 0
  let lastTime = 0
  let displacing = false

  function step(time: number, target: number, pointer: PortraitPointer | null) {
    const dt = lastTime ? clamp((time - lastTime) / (1000 / 60), 0.25, 1.5) : 1
    lastTime = time
    const damping = 0.81 ** dt
    const priorScroll = scroll
    if (scroll !== target || velocity) {
      velocity = (velocity + (target - scroll) * 0.045 * dt) * damping
      scroll += velocity * dt
      if (Math.abs(target - scroll) + Math.abs(velocity) < 0.0002) {
        scroll = target
        velocity = 0
      }
    }

    const easedScroll = clamp(scroll)
    const strength = 1 - smoothstep(0.12, 0.5, easedScroll)
    let offsetsChanged = false
    if (displacing || (pointer && strength)) {
      displacing = false

      for (let i = 0, j = 0; i < particles.length; i += particleStride, j += 2) {
        const x = offsets[j], y = offsets[j + 1]
        let ax = -x * 0.045
        let ay = -y * 0.045
        let repelling = false

        if (pointer && strength) {
          const spread = scatterAmount(easedScroll, particles[i + 10])
          const dx = particles[i] + particles[i + 4] * spread + x - pointer.x
          const dy = particles[i + 1] + particles[i + 5] * spread + y - pointer.y
          const distanceSquared = dx * dx + dy * dy
          repelling = distanceSquared < radius * radius
          if (repelling) {
            const distance = Math.sqrt(distanceSquared)
            const force = strength * radius * 0.036 * (1 - distance / radius) ** 2
            ax += distance ? dx / distance * force : force
            ay += distance ? dy / distance * force : 0
          }
        }

        if (!repelling && !x && !y && !velocities[j] && !velocities[j + 1]) continue
        velocities[j] = (velocities[j] + ax * dt) * damping
        velocities[j + 1] = (velocities[j + 1] + ay * dt) * damping
        offsets[j] = x + velocities[j] * dt
        offsets[j + 1] = y + velocities[j + 1] * dt

        if (!repelling && Math.abs(offsets[j]) + Math.abs(offsets[j + 1])
            + Math.abs(velocities[j]) + Math.abs(velocities[j + 1]) < 0.08) {
          offsets[j] = 0
          offsets[j + 1] = 0
          velocities[j] = 0
          velocities[j + 1] = 0
        } else {
          displacing = true
        }
        offsetsChanged ||= offsets[j] !== x || offsets[j + 1] !== y
      }
    }

    return { scroll: easedScroll, changed: scroll !== priorScroll || offsetsChanged, offsetsChanged }
  }

  return { offsets, step }
}
