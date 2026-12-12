import { samplePortrait, type PortraitLayout } from './portrait-engine'

export type PortraitRequest =
  | { type: 'image'; image: ImageBitmap }
  | { type: 'layout'; layout: PortraitLayout; revision: number }

export interface PortraitResponse {
  particles: Float32Array<ArrayBuffer>
  revision: number
}

let image: ImageBitmap | undefined
let pending: Extract<PortraitRequest, { type: 'layout' }> | undefined

self.onmessage = ({ data }: MessageEvent<PortraitRequest>) => {
  if (data.type === 'image') image = data.image
  else pending = data
  if (!image || !pending) return

  const { layout, revision } = pending
  pending = undefined
  const particles = samplePortrait(image, layout, (width, height) =>
    new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true }),
  )
  const result: PortraitResponse = { particles, revision }
  self.postMessage(result, { transfer: [particles.buffer] })
}
