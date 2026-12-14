import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

const surfaceVertex = /* glsl */ `
  varying vec2 vMapUv;
  varying vec3 vNormal;
  varying vec3 vTangent;
  varying vec3 vEye;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vMapUv = uv;
    vNormal = normalMatrix * normal;
    vTangent = normalMatrix * cross(vec3(0.0, 1.0, 0.0), normal);
    vEye = -viewPosition.xyz;
    gl_Position = projectionMatrix * viewPosition;
  }
`

const earthFragment = /* glsl */ `
  uniform sampler2D dayMap;
  uniform sampler2D nightMap;
  uniform sampler2D normalMap;
  uniform sampler2D oceanMap;
  uniform vec3 sun;
  varying vec2 vMapUv;
  varying vec3 vNormal;
  varying vec3 vTangent;
  varying vec3 vEye;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 tangent = normalize(vTangent + vec3(0.00001));
    vec3 bitangent = cross(normal, tangent);
    vec3 relief = texture2D(normalMap, vMapUv).rgb * 2.0 - 1.0;
    float ocean = texture2D(oceanMap, vMapUv).r;
    vec3 terrainNormal = normalize(normal + (tangent * relief.x + bitangent * relief.y) * 4.5 * (1.0 - ocean));
    float lambert = max(dot(terrainNormal, sun), 0.0);
    float day = texture2D(dayMap, vMapUv).r;
    float albedo = mix(0.046 + 0.56 * pow(day, 1.65), 0.009 + day * 0.059, ocean);
    float reflection = pow(max(dot(normal, normalize(sun + normalize(vEye))), 0.0), 21.0);
    float night = texture2D(nightMap, vMapUv).r;
    float cityLights = pow(night, 1.7) * (1.0 - smoothstep(-0.26, 0.34, dot(normal, sun)));
    float tone = albedo * (0.055 + lambert * 0.95) + reflection * ocean * 0.058 + cityLights * 0.33;

    gl_FragColor = vec4(vec3(tone), 1.0);
    #include <colorspace_fragment>
  }
`

const shellVertex = /* glsl */ `
  varying vec2 vMapUv;
  varying vec3 vNormal;
  varying vec3 vEye;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vMapUv = uv;
    vNormal = normalMatrix * normal;
    vEye = -viewPosition.xyz;
    gl_Position = projectionMatrix * viewPosition;
  }
`

const cloudsFragment = /* glsl */ `
  uniform sampler2D cloudMap;
  uniform vec3 sun;
  varying vec2 vMapUv;
  varying vec3 vNormal;

  void main() {
    float density = texture2D(cloudMap, vMapUv).r;
    float light = max(dot(normalize(vNormal), sun), 0.0);
    gl_FragColor = vec4(vec3(0.023 + 0.47 * light), smoothstep(0.04, 1.0, density) * 0.55);
    #include <colorspace_fragment>
  }
`

const atmosphereFragment = /* glsl */ `
  uniform vec3 sun;
  varying vec3 vNormal;
  varying vec3 vEye;

  void main() {
    vec3 normal = normalize(vNormal);
    float grazing = 1.0 - max(dot(normal, normalize(vEye)), 0.0);
    float fresnel = pow(grazing, 13.0);
    float sunlight = smoothstep(-0.42, 0.86, dot(normal, sun));
    gl_FragColor = vec4(vec3(1.0), fresnel * (0.35 + 0.52 * sunlight));
  }
`

const initialLongitude = -Math.PI * 38 / 180
const cameraDistance = 2.65
const atmosphereScale = 1.006
const textureRoot = `${import.meta.env.BASE_URL}textures/earth/`

export function ContactGlobe({ section }: { section: RefObject<HTMLElement | null> }) {
  const layer = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = layer.current
    const contact = section.current
    if (!host || !contact) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    let horizonVisible = false
    let loading = false
    let disposed = false
    let dirty = true
    let frame = 0
    let lastTime = 0
    let elapsed = 0
    let render: ((seconds: number) => void) | undefined
    let release: (() => void) | undefined

    function animate(now: number) {
      frame = 0
      if (lastTime) elapsed += Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      render?.(elapsed)
      frame = window.requestAnimationFrame(animate)
    }

    function update() {
      const canRender = visible && horizonVisible
      if (!canRender || reducedMotion.matches) {
        window.cancelAnimationFrame(frame)
        frame = 0
        lastTime = 0
      }
      if (!canRender || !render) return
      if (reducedMotion.matches) {
        if (dirty) render(0)
      } else if (!frame) {
        // Paint on entry before scheduling the continuous rotation.
        render(elapsed)
        frame = window.requestAnimationFrame(animate)
      }
      dirty = false
    }

    async function loadGlobe(host: HTMLDivElement) {
      const { Group, Mesh, PerspectiveCamera, Scene, ShaderMaterial, SphereGeometry,
        TextureLoader, Vector3, WebGLRenderer } = await import('three')
      if (disposed) return

      const canvas = document.createElement('canvas')
      const options = { alpha: true, antialias: true, powerPreference: 'high-performance' } as const
      const context = canvas.getContext('webgl2', options)
      if (!context || !(context instanceof WebGL2RenderingContext)) return

      const renderer = new WebGLRenderer({ canvas, context, ...options })
      const loader = new TextureLoader()
      const textures: ReturnType<typeof loader.load>[] = []
      release = () => {
        textures.forEach((texture) => texture.dispose())
        renderer.dispose()
        renderer.forceContextLoss()
        canvas.remove()
      }

      const [dayMap, nightMap, normalMap, oceanMap, cloudMap] = await Promise.all(
        ['daymap', 'nightmap', 'normal_map', 'specular_map', 'clouds'].map((name) =>
          new Promise<(typeof textures)[number]>((resolve, reject) => {
            textures.push(loader.load(`${textureRoot}${name}.webp`, resolve, undefined, reject))
          }),
        ),
      )
      if (disposed) return
      textures.forEach((texture) => { texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()) })

      const scene = new Scene()
      const camera = new PerspectiveCamera(42, 1, 0.1, 10)
      camera.position.z = cameraDistance

      // The light vector and ambient term are evaluated in view space by the shaders.
      const sun = { value: new Vector3(-0.69, 0.68, 0.42).normalize() }
      const surface = new ShaderMaterial({
        vertexShader: surfaceVertex,
        fragmentShader: earthFragment,
        uniforms: { sun, dayMap: { value: dayMap }, nightMap: { value: nightMap }, normalMap: { value: normalMap }, oceanMap: { value: oceanMap } },
      })
      const clouds = new ShaderMaterial({
        vertexShader: shellVertex,
        fragmentShader: cloudsFragment,
        uniforms: { sun, cloudMap: { value: cloudMap } },
        transparent: true,
        depthWrite: false,
      })
      const atmosphere = new ShaderMaterial({
        vertexShader: shellVertex,
        fragmentShader: atmosphereFragment,
        uniforms: { sun },
        transparent: true,
        depthWrite: false,
      })

      const sphere = new SphereGeometry(1, 128, 96)
      const earth = new Mesh(sphere, surface)
      const cloudLayer = new Mesh(sphere, clouds)
      cloudLayer.scale.setScalar(1.001)
      cloudLayer.renderOrder = 1
      const air = new Mesh(sphere, atmosphere)
      air.scale.setScalar(atmosphereScale)
      air.renderOrder = 2
      const planet = new Group()
      planet.add(earth, cloudLayer, air)
      scene.add(planet)

      let width = 0
      let height = 0
      let pixelRatio = 0
      let nextWidth = host.clientWidth
      let nextHeight = host.clientHeight
      const updateSize = () => {
        nextWidth = host.clientWidth
        nextHeight = host.clientHeight
        dirty = true
        update()
      }
      const resize = new ResizeObserver(updateSize)
      const releaseRenderer = release
      release = () => {
        resize.disconnect()
        window.removeEventListener('resize', updateSize)
        sphere.dispose()
        surface.dispose()
        clouds.dispose()
        atmosphere.dispose()
        releaseRenderer()
      }

      // Compile off the critical render path and upload the maps separately so the
      // first frame does not stall the scroll with five textures and three programs.
      await renderer.compileAsync(scene, camera)
      for (const texture of textures) {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 20))
        if (disposed) return
        renderer.initTexture(texture)
      }

      render = (seconds) => {
        if (!nextWidth || !nextHeight) return
        const nextPixelRatio = Math.min(window.devicePixelRatio, 1.5)
        if (width !== nextWidth || height !== nextHeight || pixelRatio !== nextPixelRatio) {
          width = nextWidth
          height = nextHeight
          pixelRatio = nextPixelRatio
          renderer.setPixelRatio(pixelRatio)
          renderer.setSize(width, height, false)

          // Use the perspective silhouette of a sphere to derive the projected radius.
          // Offset the lens so the apex sits below the actions and the center is offscreen.
          const edgeDrop = height * 0.78
          const edgeRadius = ((width / 2) ** 2 + edgeDrop ** 2) / (2 * edgeDrop)
          const radius = Math.max(width * 0.84, height * 0.96, edgeRadius)
          const halfFov = Math.atan(height / (2 * radius * Math.sqrt(cameraDistance ** 2 - 1)))
          camera.fov = 2 * halfFov * 180 / Math.PI
          camera.setViewOffset(width, height, 0, height / 2 - radius - 12, width, height)

          // Shallow crops need a more southerly view to keep Brazil in frame.
          const tilt = 36 + 23 * (1 - Math.min(1, height / (radius * 0.63)))
          planet.rotation.x = -Math.PI * tilt / 180
        }
        earth.rotation.y = initialLongitude + seconds * 0.018
        cloudLayer.rotation.y = initialLongitude + seconds * 0.024
        renderer.render(scene, camera)
      }

      host.append(canvas)
      resize.observe(host)
      window.addEventListener('resize', updateSize, { passive: true })
      update()
    }

    function motionChanged() {
      dirty = true
      update()
    }

    const intersection = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === contact) visible = entry.isIntersecting
        else horizonVisible = entry.isIntersecting
      }
      if (visible && !loading) {
        loading = true
        void loadGlobe(host).catch(() => {
          release?.()
          release = undefined
        })
      }
      update()
    })

    intersection.observe(contact)
    intersection.observe(host)
    reducedMotion.onchange = motionChanged
    return () => {
      disposed = true
      window.cancelAnimationFrame(frame)
      intersection.disconnect()
      reducedMotion.onchange = null
      release?.()
    }
  }, [section])

  return <div ref={layer} className="contact-globe" aria-hidden="true" />
}
