import { clamp, entryDuration, particleStride, scatterAmount, smoothstep, type PortraitLayout } from './portrait-engine'

export interface PortraitRenderer {
  resize(layout: PortraitLayout, particles: Float32Array): void
  draw(elapsed: number, scroll: number, offsets: Float32Array, uploadOffsets: boolean): void
  dispose(): void
}

const vertexSource = `
  attribute vec2 aHomePos;
  attribute vec2 aStartPos;
  attribute vec2 aScatterVec;
  attribute vec3 aAppearance;
  attribute vec3 aTiming;
  attribute vec2 aOffset;
  uniform vec2 uViewport;
  uniform float uDpr;
  uniform float uTime;
  uniform float uScroll;
  varying float vLuma;
  varying float vAlpha;

  void main() {
    float t = clamp((uTime - aTiming.x) / ${entryDuration}, 0.0, 1.0);
    float remaining = 1.0 - t;
    float eased = 1.0 - remaining * remaining * remaining * remaining;
    float progress = max(0.0, uScroll - aTiming.y) / (1.0 - aTiming.y);
    float spread = progress * (0.62 + 0.38 * progress);
    vec2 target = aHomePos + aScatterVec * spread + aOffset;
    vec2 position = mix(aStartPos, target, eased) / uViewport;
    gl_Position = vec4(position * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
    gl_PointSize = uDpr * aAppearance.z * (1.0 - spread * mix(0.08, 0.23, aTiming.y / 0.065));
    vLuma = aAppearance.x;
    vAlpha = aAppearance.y * smoothstep(0.0, 0.35, t)
      * (1.0 - 0.24 * spread) * (1.0 - smoothstep(aTiming.z, 1.0, uScroll));
  }
`

const fragmentSource = `
  precision mediump float;
  varying float vLuma;
  varying float vAlpha;
  void main() {
    float coverage = 1.0 - smoothstep(0.21, 0.50, length(gl_PointCoord - vec2(0.5)));
    float alpha = vAlpha * coverage;
    gl_FragColor = vec4(vec3(vLuma) * alpha, alpha);
  }
`

export function createWebGLPortrait(gl: WebGLRenderingContext): PortraitRenderer | null {
  const program = gl.createProgram()
  const field = gl.createBuffer()
  const motion = gl.createBuffer()
  const vertex = gl.createShader(gl.VERTEX_SHADER)
  const fragment = gl.createShader(gl.FRAGMENT_SHADER)
  function dispose() {
    gl.deleteBuffer(field)
    gl.deleteBuffer(motion)
    gl.deleteProgram(program)
  }

  if (!program || !field || !motion || !vertex || !fragment) {
    gl.deleteShader(vertex)
    gl.deleteShader(fragment)
    dispose()
    return null
  }

  gl.shaderSource(vertex, vertexSource)
  gl.compileShader(vertex)
  gl.shaderSource(fragment, fragmentSource)
  gl.compileShader(fragment)
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose()
    return null
  }

  gl.useProgram(program)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)
  const viewport = gl.getUniformLocation(program, 'uViewport')
  const dpr = gl.getUniformLocation(program, 'uDpr')
  const time = gl.getUniformLocation(program, 'uTime')
  const scroll = gl.getUniformLocation(program, 'uScroll')
  const attributes = [
    ['aHomePos', 2, 0], ['aStartPos', 2, 2], ['aScatterVec', 2, 4],
    ['aAppearance', 3, 6], ['aTiming', 3, 9],
  ] as const
  let count = 0

  return {
    resize(layout, particles) {
      count = particles.length / particleStride
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
      gl.uniform2f(viewport, layout.width, layout.height)
      gl.uniform1f(dpr, layout.dpr)
      gl.bindBuffer(gl.ARRAY_BUFFER, field)
      gl.bufferData(gl.ARRAY_BUFFER, particles, gl.STATIC_DRAW)
      for (const [name, size, offset] of attributes) {
        const location = gl.getAttribLocation(program, name)
        gl.enableVertexAttribArray(location)
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, particleStride * 4, offset * 4)
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, motion)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(count * 2), gl.DYNAMIC_DRAW)
      const offset = gl.getAttribLocation(program, 'aOffset')
      gl.enableVertexAttribArray(offset)
      gl.vertexAttribPointer(offset, 2, gl.FLOAT, false, 0, 0)
    },
    draw(elapsed, progress, offsets, uploadOffsets) {
      if (uploadOffsets) {
        gl.bindBuffer(gl.ARRAY_BUFFER, motion)
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, offsets)
      }
      gl.uniform1f(time, elapsed)
      gl.uniform1f(scroll, progress)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.POINTS, 0, count)
    },
    dispose,
  }
}

export function createCanvasPortrait(context: CanvasRenderingContext2D): PortraitRenderer {
  const atlas = document.createElement('canvas')
  const tile = 14
  const tones = 40
  atlas.width = tile * tones
  atlas.height = tile
  const brush = atlas.getContext('2d')
  if (brush) {
    for (let tone = 0; tone < tones; tone++) {
      const gray = Math.round(tone * 255 / (tones - 1))
      const x = (tone + 0.5) * tile
      const y = tile / 2
      const gradient = brush.createRadialGradient(x, y, tile * 0.21, x, y, tile / 2)
      gradient.addColorStop(0, `rgb(${gray}, ${gray}, ${gray})`)
      gradient.addColorStop(1, `rgb(${gray}, ${gray}, ${gray}, 0)`)
      brush.fillStyle = gradient
      brush.fillRect(tone * tile, 0, tile, tile)
    }
  }
  let data: Float32Array = new Float32Array()
  let width = 0
  let height = 0

  return {
    resize(layout, particles) {
      data = particles
      width = layout.width
      height = layout.height
      context.setTransform(context.canvas.width / width, 0, 0, context.canvas.height / height, 0, 0)
    },
    draw(elapsed, scroll, offsets) {
      context.clearRect(0, 0, width, height)
      for (let i = 0, j = 0; i < data.length; i += particleStride, j += 2) {
        const t = clamp((elapsed - data[i + 9]) / entryDuration)
        const spread = scatterAmount(scroll, data[i + 10])
        const alpha = data[i + 7] * smoothstep(0, 0.35, t)
          * (1 - 0.24 * spread) * (1 - smoothstep(data[i + 11], 1, scroll))
        if (alpha < 0.005) continue

        const eased = 1 - (1 - t) ** 4
        const x = data[i + 2] + (data[i] + data[i + 4] * spread + offsets[j] - data[i + 2]) * eased
        const y = data[i + 3] + (data[i + 1] + data[i + 5] * spread + offsets[j + 1] - data[i + 3]) * eased
        const tone = Math.round(data[i + 6] * (tones - 1))
        const size = data[i + 8] * (1 - spread * (0.08 + 0.15 * data[i + 10] / 0.065))
        context.globalAlpha = alpha
        context.drawImage(atlas, tone * tile, 0, tile, tile, x - size / 2, y - size / 2, size, size)
      }
      context.globalAlpha = 1
    },
    dispose() {},
  }
}
