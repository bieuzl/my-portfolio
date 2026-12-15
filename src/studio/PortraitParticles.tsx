import { useEffect, useLayoutEffect, useRef } from 'react'
import portraitUrl from '../assets/gabriel-particles.png'
import { createPortraitScene, portraitExitProgress, type PortraitLayout, type PortraitPointer } from './portrait-engine'
import type { PortraitCommand, PortraitUpdate } from './portrait.worker'

export function PortraitParticles({ visible, reduced }: { visible: boolean; reduced: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const entryStartTime = useRef<number | null>(null)
  const publishEntry = useRef<((time: number | null) => void) | null>(null)

  useLayoutEffect(() => {
    entryStartTime.current = visible ? performance.now() : null
    publishEntry.current?.(entryStartTime.current)
  }, [visible])

  useEffect(() => {
    const canvas = canvasRef.current
    const hero = canvas?.parentElement
    if (!canvas || !hero) return
    const context = canvas.getContext('2d')
    if (!context) return
    canvas.dataset.renderer = 'canvas2d'

    let image: HTMLImageElement | undefined
    let worker: Worker | undefined
    let scene: ReturnType<typeof createPortraitScene> | undefined
    let disposed = false
    let inView = false
    let rendering = false
    let frame = 0
    let needsLayout = true
    let layout: PortraitLayout | undefined
    let heroTop = 0
    let pointer: PortraitPointer | null = null
    let sentPointer: PortraitPointer | null = null
    let sentProgress = 0

    function send(command: PortraitCommand, transfer: Transferable[] = []) {
      worker?.postMessage(command, transfer)
    }

    function setRendering(active: boolean) {
      if (active === rendering) return
      rendering = active
      send({ type: 'visibility', active })
      if (!active) sentPointer = null
    }

    function sizeCanvas(width: number, height: number, count: number) {
      canvas!.width = width
      canvas!.height = height
      canvas!.dataset.particles = String(count)
    }

    function queue() {
      if (inView && !frame) frame = requestAnimationFrame(tick)
    }

    function tick(time: number) {
      frame = 0
      if (needsLayout || !layout) {
        const { clientWidth: width, clientHeight: height } = canvas!
        if (!width || !height) return
        const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(3_600_000 / (width * height))))
        const navHeight = parseFloat(getComputedStyle(canvas!).getPropertyValue('--nav-height')) || 0
        layout = { width, height, dpr, navHeight }
        heroTop = hero!.getBoundingClientRect().top + window.scrollY
        needsLayout = false
        send({ type: 'layout', layout, reduced })
        if (!worker && image?.naturalWidth) {
          scene = createPortraitScene(image, layout, !reduced, (columns, rows) => {
            const sample = document.createElement('canvas')
            sample.width = columns
            sample.height = rows
            return sample.getContext('2d', { willReadFrequently: true })
          })
          sizeCanvas(scene.buffer.width, scene.buffer.height, scene.count)
        }
      }

      const scrollProgress = reduced ? 0 : Math.min(1, Math.max(0, (window.scrollY - heroTop) / layout.height))
      setRendering(scrollProgress < portraitExitProgress)
      if (!rendering) return
      if (!worker) queue()

      const rect = pointer && canvas!.getBoundingClientRect()
      const localPointer = pointer && rect?.width && rect.height
        ? {
          x: (pointer.x - rect.left) * layout.width / rect.width,
          y: (pointer.y - rect.top) * layout.height / rect.height,
        }
        : null

      if (scrollProgress !== sentProgress || localPointer?.x !== sentPointer?.x || localPointer?.y !== sentPointer?.y) {
        send({ type: 'motion', pointer: localPointer, scrollProgress })
        sentPointer = localPointer
        sentProgress = scrollProgress
      }
      const dirty = scene?.step(time, localPointer, scrollProgress, entryStartTime.current)
      if (scene && dirty) context!.putImageData(scene.buffer, 0, 0, dirty.x, dirty.y, dirty.width, dirty.height)
    }

    function fallBackToMainThread(event?: Event) {
      event?.preventDefault()
      worker?.terminate()
      worker = undefined
      needsLayout = true
      queue()
    }

    const startPortrait = () => {
      const portrait = new Image()
      image = portrait
      if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function') {
        try {
          worker = new Worker(new URL('./portrait.worker.ts', import.meta.url), { type: 'module' })
          publishEntry.current = time => send({ type: 'entry', time: time === null ? null : performance.timeOrigin + time })
          publishEntry.current(entryStartTime.current)
          worker.onerror = fallBackToMainThread
          worker.onmessage = ({ data }: MessageEvent<PortraitUpdate>) => {
            if (data.type === 'layout') {
              sizeCanvas(data.width, data.height, data.count)
            } else {
              if (rendering) context.putImageData(new ImageData(data.data, data.width, data.height), data.x, data.y)
              send({ type: 'recycle', buffer: data.data.buffer }, [data.data.buffer])
            }
          }
        } catch {
          fallBackToMainThread()
        }
      }

      portrait.onload = () => {
        if (worker) {
          void createImageBitmap(portrait).then(bitmap => {
            if (disposed || !worker) bitmap.close()
            else send({ type: 'image', image: bitmap }, [bitmap])
          }, () => fallBackToMainThread())
        } else {
          needsLayout = true
          queue()
        }
      }
      portrait.src = portraitUrl
    }

    const movePointer = (event: PointerEvent) => {
      if (!inView || event.pointerType === 'touch') return
      pointer = { x: event.clientX, y: event.clientY }
      queue()
    }
    const clearPointer = () => {
      pointer = null
      queue()
    }
    const intersection = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio > 0
      if (inView && !image) startPortrait()
      if (inView) {
        queue()
      } else {
        cancelAnimationFrame(frame)
        frame = 0
        clearPointer()
        setRendering(false)
      }
    }, { threshold: [0, Number.EPSILON] })
    intersection.observe(hero)

    const updateLayout = () => {
      needsLayout = true
      queue()
    }
    const resize = new ResizeObserver(updateLayout)
    resize.observe(canvas)
    window.addEventListener('resize', updateLayout, { passive: true })
    if (!reduced) {
      window.addEventListener('scroll', queue, { passive: true })
      window.addEventListener('pointermove', movePointer, { passive: true })
      window.addEventListener('pointerleave', clearPointer)
      document.documentElement.addEventListener('pointerleave', clearPointer)
      window.addEventListener('blur', clearPointer)
    }

    return () => {
      disposed = true
      intersection.disconnect()
      resize.disconnect()
      cancelAnimationFrame(frame)
      worker?.terminate()
      publishEntry.current = null
      if (image) image.onload = null
      window.removeEventListener('resize', updateLayout)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('pointermove', movePointer)
      window.removeEventListener('pointerleave', clearPointer)
      document.documentElement.removeEventListener('pointerleave', clearPointer)
      window.removeEventListener('blur', clearPointer)
    }
  }, [reduced])

  return <canvas ref={canvasRef} className="portrait-canvas" aria-hidden="true" />
}
