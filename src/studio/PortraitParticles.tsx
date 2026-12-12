import { useEffect, useLayoutEffect, useRef } from 'react'
import { preload } from 'react-dom'
import portraitUrl from '../assets/gabriel-particles.png'
import {
  clamp, createPortraitMotion, entryEnd, particleStride, samplePortrait, type PortraitLayout, type PortraitPointer,
} from './portrait-engine'
import { createCanvasPortrait, createWebGLPortrait } from './portrait-renderer'
import type { PortraitRequest, PortraitResponse } from './portrait.worker'

export function PortraitParticles({ visible, reduced }: { visible: boolean; reduced: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const entryStart = useRef<number | null>(null)
  preload(portraitUrl, { as: 'image' })

  useLayoutEffect(() => {
    entryStart.current = visible ? performance.now() : null
  }, [visible])

  useEffect(() => {
    const canvas = canvasRef.current
    const hero = canvas?.parentElement
    if (!canvas || !hero) return
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, preserveDrawingBuffer: true })
    const context = gl ? null : canvas.getContext('2d')
    let renderer = gl ? createWebGLPortrait(gl) : context && createCanvasPortrait(context)
    const fallback = !gl
    canvas.dataset.renderer = fallback ? 'canvas2d' : 'webgl'

    const image = new Image()
    let worker: Worker | undefined
    let disposed = false
    let inView = false
    let frame = 0
    let needsLayout = true
    let heroTop = 0
    let revision = 0
    let layout: PortraitLayout | undefined
    let pointer: PortraitPointer | null = null
    let particles: Float32Array | undefined
    let motion: ReturnType<typeof createPortraitMotion> | undefined
    let renderedElapsed = -1

    function send(request: PortraitRequest, transfer: Transferable[] = []) {
      worker?.postMessage(request, transfer)
    }

    function applyField(data: Float32Array) {
      if (!layout) return
      particles = data
      canvas!.width = Math.round(layout.width * layout.dpr)
      canvas!.height = Math.round(layout.height * layout.dpr)
      canvas!.dataset.particles = String(data.length / particleStride)
      renderer?.resize(layout, data)
      motion = createPortraitMotion(data, layout.width)
      if (gl && inView && entryStart.current === null) renderer?.draw(0, 0, motion.offsets, false)
      renderedElapsed = -1
    }

    function readOnMainThread() {
      if (!layout || !image.naturalWidth) return
      applyField(samplePortrait(image, layout, (width, height) => {
        const sample = document.createElement('canvas')
        sample.width = width
        sample.height = height
        return sample.getContext('2d', { willReadFrequently: true })
      }))
    }

    function queue() {
      if (inView && !frame) frame = requestAnimationFrame(tick)
    }

    function tick(time: number) {
      frame = 0
      queue()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (needsLayout || layout?.dpr !== dpr) {
        const { clientWidth: width, clientHeight: height } = canvas!
        if (!width || !height) return
        const navHeight = parseFloat(getComputedStyle(canvas!).getPropertyValue('--nav-height')) || 0
        heroTop = hero!.getBoundingClientRect().top + window.scrollY
        needsLayout = false
        if (!layout || layout.width !== width || layout.height !== height || layout.dpr !== dpr || layout.navHeight !== navHeight) {
          layout = { width, height, dpr, navHeight, fallback }
          if (worker) send({ type: 'layout', layout, revision: ++revision })
          else readOnMainThread()
        }
      }

      if (!motion || !renderer || entryStart.current === null) return
      const elapsed = reduced ? entryEnd : clamp((time - entryStart.current) / 1000, 0, entryEnd)
      const scroll = reduced ? 0 : clamp((window.scrollY - heroTop) / layout.height)
      const rect = pointer && elapsed >= entryEnd && canvas!.getBoundingClientRect()
      const localPointer = pointer && rect && rect.width && rect.height
        ? { x: (pointer.x - rect.left) * layout.width / rect.width, y: (pointer.y - rect.top) * layout.height / rect.height }
        : null
      const state = motion.step(time, scroll, localPointer)
      if (elapsed === renderedElapsed && !state.changed) return
      renderer.draw(elapsed, state.scroll, motion.offsets, state.offsetsChanged)
      renderedElapsed = elapsed
    }

    function sampleOnMainThread(event?: Event) {
      event?.preventDefault()
      worker?.terminate()
      worker = undefined
      readOnMainThread()
    }

    if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function') {
      try {
        worker = new Worker(new URL('./portrait.worker.ts', import.meta.url), { type: 'module' })
        worker.onerror = sampleOnMainThread
        worker.onmessage = ({ data }: MessageEvent<PortraitResponse>) => {
          if (data.revision === revision) applyField(data.particles)
        }
      } catch {
        sampleOnMainThread()
      }
    }

    image.onload = () => {
      if (worker) {
        void createImageBitmap(image).then(bitmap => {
          if (disposed || !worker) bitmap.close()
          else send({ type: 'image', image: bitmap }, [bitmap])
        }, () => sampleOnMainThread())
      } else {
        readOnMainThread()
      }
    }
    image.src = portraitUrl

    const movePointer = (event: PointerEvent) => {
      if (inView && event.pointerType !== 'touch') pointer = { x: event.clientX, y: event.clientY }
    }
    const clearPointer = () => { pointer = null }
    const contextLost = (event: Event) => {
      event.preventDefault()
      renderer = null
    }
    const contextRestored = () => {
      if (!gl) return
      renderer = createWebGLPortrait(gl)
      if (layout && particles) applyField(particles)
    }

    const intersection = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio > 0
      if (inView) queue()
      else {
        cancelAnimationFrame(frame)
        frame = 0
        clearPointer()
      }
    }, { threshold: [0, Number.EPSILON] })
    intersection.observe(hero)

    const resize = new ResizeObserver(() => { needsLayout = true })
    resize.observe(canvas)
    canvas.addEventListener('webglcontextlost', contextLost)
    canvas.addEventListener('webglcontextrestored', contextRestored)
    if (!reduced) {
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
      renderer?.dispose()
      image.onload = null
      canvas.removeEventListener('webglcontextlost', contextLost)
      canvas.removeEventListener('webglcontextrestored', contextRestored)
      window.removeEventListener('pointermove', movePointer)
      window.removeEventListener('pointerleave', clearPointer)
      document.documentElement.removeEventListener('pointerleave', clearPointer)
      window.removeEventListener('blur', clearPointer)
    }
  }, [reduced])

  return <canvas ref={canvasRef} className="portrait-canvas" aria-hidden="true" />
}
