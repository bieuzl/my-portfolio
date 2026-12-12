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
  const safeTop = navHeight + 12
  const floor = height - Math.max(86, height * 0.12)
  const aspect = image.width / image.height
  const portraitWidth = Math.min(width * 1.21, (floor - safeTop) * aspect, 720)
  if (portraitWidth <= 0) return new Float32Array()

  const portraitHeight = portraitWidth / aspect
  const top = safeTop + (floor - safeTop - portraitHeight) * 0.43
  const left = (width - portraitWidth) / 2
  const faceY = top + portraitHeight * 0.43
  const reach = Math.min(width * 0.72, height * 0.76)
  const target = width < 640 ? (fallback ? 7500 : 18000) : (fallback ? 12500 : 40000)
  const visibleFraction = Math.min(1, width / portraitWidth)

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
      const alpha = data[offset + 3]
      if (alpha < 25 || (alpha < 245 && green > Math.max(red, blue) + 14)) continue
      gray[i] = (red * 0.2126 + green * 0.7152 + blue * 0.0722) / 255
      const x = left + (i % columns + 0.5) * portraitWidth / columns
      if (x > 2 && x < width - 2) count++
    }
    return { rows, columns, data, gray, count }
  }

  const estimate = Math.round(Math.sqrt(target * aspect / (0.68 * visibleFraction)))
  const probe = readGrid(estimate)
  if (!probe?.count) return new Float32Array()
  const corrected = Math.round(estimate * Math.sqrt(target / probe.count))
  const { columns, rows, data, gray } = Math.abs(corrected - estimate) < 4 ? probe : readGrid(corrected) ?? probe
  const step = portraitWidth / columns
  const random = seededRandom(76139)
  const values = new Float32Array(columns * rows * particleStride)
  const edgeFade = Math.min(48, width * 0.12)
  const launchRadius = Math.min(width, height)
  let offset = 0

  for (let y = 1; y < rows - 1; y++) {
    const baseFade = 1 - smoothstep(0.79, 1, y / rows)
    const rowOffset = y % 2 ? 0.25 : -0.25
    for (let x = 1; x < columns - 1; x++) {
      const i = y * columns + x
      const alpha = data[i * 4 + 3]
      const red = data[i * 4]
      const green = data[i * 4 + 1]
      const blue = data[i * 4 + 2]
      if (alpha < 25 || (alpha < 245 && green > Math.max(red, blue) + 14)) continue

      // A lightly jittered grid retains local features without random holes in the skin.
      const homeX = left + (x + 0.5 + rowOffset + (random() - 0.5) * 0.28) * step
      const homeY = top + (y + 0.5 + (random() - 0.5) * 0.28) * step
      const opacity = baseFade * (alpha / 255) * smoothstep(0, 0.09, Math.min(x, columns - 1 - x) / columns)
        * smoothstep(2, edgeFade, Math.min(homeX, width - homeX))
      if (opacity < 0.013) continue

      const original = gray[i]
      const neighbors = (gray[i - 1] + gray[i + 1] + gray[i - columns] + gray[i + columns]) / 4
      const detail = clamp(original - neighbors, -0.12, 0.12) * 0.32
      const level = clamp((original + detail - 0.015) / 0.77) ** 1.15
      const light = level > 0.82 ? 0.82 + 0.075 * (1 - Math.exp(-(level - 0.82) / 0.09)) : level
      const shadowLift = 0.08 * (1 - smoothstep(0.1, 0.38, light))
      const luma = alpha > 180 ? Math.max(light + shadowLift, 0.13) : light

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
      values[offset++] = clamp(2.08 + 0.18 * light + (random() - 0.5) * 0.14, 1.2, 2.2)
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
