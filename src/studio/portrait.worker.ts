import { createPortraitScene, type PortraitLayout, type PortraitPointer } from './portrait-engine'

export type PortraitCommand =
  | { type: 'image'; image: ImageBitmap }
  | { type: 'layout'; layout: PortraitLayout; reduced: boolean }
  | { type: 'entry'; time: number | null }
  | { type: 'visibility'; active: boolean }
  | { type: 'motion'; pointer: PortraitPointer | null; scrollProgress: number }
  | { type: 'recycle'; buffer: ArrayBuffer }

export type PortraitUpdate =
  | { type: 'layout'; width: number; height: number; count: number }
  | { type: 'frame'; x: number; y: number; width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> }

let image: ImageBitmap | undefined
let layout: PortraitLayout | undefined
let reduced = false
let active = false
let frame = 0
let inFlight = false
let recycled: ArrayBuffer | undefined
let pointer: PortraitPointer | null = null
let scrollProgress = 0
let entryStartTime: number | null = null
let scene: ReturnType<typeof createPortraitScene> | undefined

function update(message: PortraitUpdate, transfer: Transferable[] = []) {
  self.postMessage(message, { transfer })
}

function draw(time: number) {
  frame = requestAnimationFrame(draw)
  if (inFlight) return
  const dirty = scene?.step(time, pointer, scrollProgress, entryStartTime)
  if (!dirty || !scene) return

  const { x, y, width, height } = dirty
  const { buffer } = scene
  const length = width * height * 4
  const data = recycled && recycled.byteLength >= length
    ? new Uint8ClampedArray(recycled, 0, length)
    : new Uint8ClampedArray(length)
  for (let row = 0; row < height; row++) {
    const start = ((y + row) * buffer.width + x) * 4
    data.set(buffer.data.subarray(start, start + width * 4), row * width * 4)
  }
  recycled = undefined
  inFlight = true
  update({ type: 'frame', ...dirty, data }, [data.buffer])
}

function refresh() {
  if (!image || !layout) return
  scene = createPortraitScene(image, layout, !reduced, (width, height) =>
    new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true }),
  )
  const { buffer, count } = scene
  update({ type: 'layout', width: buffer.width, height: buffer.height, count })
}

self.onmessage = ({ data: command }: MessageEvent<PortraitCommand>) => {
  switch (command.type) {
    case 'image':
      image = command.image
      if (active) refresh()
      break
    case 'layout':
      layout = command.layout
      reduced = command.reduced
      if (active) refresh()
      else scene = undefined
      break
    case 'entry':
      entryStartTime = command.time === null ? null : command.time - performance.timeOrigin
      break
    case 'visibility':
      active = command.active
      if (active) {
        if (!scene) refresh()
        if (!frame) frame = requestAnimationFrame(draw)
      } else {
        cancelAnimationFrame(frame)
        frame = 0
        pointer = null
      }
      break
    case 'motion':
      pointer = command.pointer
      scrollProgress = command.scrollProgress
      break
    case 'recycle':
      recycled = command.buffer
      inFlight = false
      break
  }
}
