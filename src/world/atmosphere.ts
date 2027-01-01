import * as T from 'three'
import { LAMPS, light } from '../gfx/materials'
import type { World } from './scene'

type Key = { at: number; sun: number; power: number; sky: number; fill: number; bg: number; glow: number }
// Tageslauf: 0 = Mitternacht, 0.5 = Mittag. Auch der Tag bleibt verhangen und grau,
// die Dämmerung ist lang, nachts tragen Laternen und Fenster das Bild.
// Herbst an der Küste: bedeckter Himmel am Tag, lange Dämmerung, tiefe Nacht.
const night: Omit<Key, 'at'> = { sun: 0x5a7ac8, power: 1.5, sky: 0x2c4688, fill: 1.25, bg: 0x070d18, glow: 1 }
const dusk: Omit<Key, 'at'> = { sun: 0xff8a50, power: 2.6, sky: 0x4a5a98, fill: 1.9, bg: 0x2a2c48, glow: 0.85 }
const keys: Key[] = [
  { at: 0, ...night },
  { at: 0.22, ...night },
  { at: 0.3, ...dusk, sun: 0xffa070 },
  { at: 0.4, sun: 0xd8dce0, power: 3.4, sky: 0x8a9ab0, fill: 2.7, bg: 0x7f8c96, glow: 0.22 },
  { at: 0.56, sun: 0xe0d8c8, power: 3.4, sky: 0x8a98ac, fill: 2.6, bg: 0x7a8690, glow: 0.25 },
  { at: 0.66, ...dusk },
  { at: 0.76, ...dusk, power: 1.8, bg: 0x1a1c34, glow: 0.95 },
  { at: 0.84, ...night },
  { at: 1, ...night },
]
// Drüben: fahl, kalt, ohne ein einziges brennendes Licht.
const there = { sun: 0x9fb2c8, power: 2.2, sky: 0x8c9fb0, fill: 2.4, bg: 0x5f6f78 }

const soft = (color: T.IUniform, power: T.IUniform, additive: boolean) =>
  new T.ShaderMaterial({
    uniforms: { uColor: color, uPower: power },
    transparent: true,
    depthWrite: false,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: additive
      ? `varying vec2 vUv; void main(){ vUv=uv; vec4 mv=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
         mv.xy+=position.xy*length(instanceMatrix[0].xyz); gl_Position=projectionMatrix*mv; }`
      : `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader: additive
      ? `uniform vec3 uColor; uniform float uPower; varying vec2 vUv;
         void main(){ float a=pow(max(0.,1.-length(vUv-.5)*2.),2.4); gl_FragColor=vec4(uColor*a*uPower,1.); }`
      : `uniform vec3 uColor; uniform float uPower; varying vec2 vUv;
         void main(){ float a=max(0.,1.-length(vUv-.5)*2.); gl_FragColor=vec4(uColor,a*a*uPower); }`,
  })

export function createAtmosphere(world: World, renderer: T.WebGLRenderer, shadows: boolean) {
  const { scene } = world
  const sun = new T.DirectionalLight(),
    hemi = new T.HemisphereLight(0xffffff, 0x2a2620)
  scene.add(sun, sun.target, hemi)
  const fog = new T.Fog(0xffffff, 30, 200)
  scene.fog = fog
  const bg = new T.Color()
  scene.background = bg
  if (shadows) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.autoUpdate = false
    sun.castShadow = true
    sun.shadow.mapSize.setScalar(2048)
    Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 320 })
    sun.shadow.normalBias = 0.05
    sun.shadow.bias = -0.0002
    sun.shadow.intensity = 0.85
  }
  const dummy = new T.Object3D()

  // Lichthöfe um Laternen und Turmlaterne.
  const haloPower = { value: 0 }
  const halos = new T.InstancedMesh(new T.PlaneGeometry(1, 1), soft({ value: new T.Color(1, 0.58, 0.24) }, haloPower, true), world.halos.length)
  world.halos.forEach(([x, y, z, size], i) => {
    dummy.position.set(x, y, z)
    dummy.scale.setScalar(size)
    dummy.updateMatrix()
    halos.setMatrixAt(i, dummy.matrix)
  })
  halos.frustumCulled = false
  halos.renderOrder = 5
  scene.add(halos)

  // Bodennebel: flache, weiche Schwaden, die mit dem Wind ziehen.
  const W = shadows ? 26 : 12,
    box = 110
  const wispColor = { value: new T.Color() },
    wispPower = { value: 0.2 }
  const wisps = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), soft(wispColor, wispPower, false), W)
  const drift = Array.from({ length: W }, (_, i) => ({ x: Math.random() * box, z: Math.random() * box, s: 16 + (i % 5) * 5, v: 0.5 + (i % 3) * 0.35 }))
  wisps.frustumCulled = false
  wisps.renderOrder = 4
  scene.add(wisps)

  // Herbstlaub treibt mit dem Wind über die Straße.
  const LN = shadows ? 90 : 40
  const leafPts = new Float32Array(LN * 3),
    leafCol = new Float32Array(LN * 3)
  for (let j = 0; j < LN; j++) {
    leafPts.set([(Math.random() - 0.5) * 50, Math.random() * 5, (Math.random() - 0.5) * 36], j * 3)
    const c = new T.Color([0xc8641e, 0xd89a2a, 0xa8341e, 0xb87a2a][j % 4])
    leafCol.set([c.r, c.g, c.b], j * 3)
  }
  const leafGeo = new T.BufferGeometry()
  leafGeo.setAttribute('position', new T.BufferAttribute(leafPts, 3))
  leafGeo.setAttribute('color', new T.BufferAttribute(leafCol, 3))
  const leaves = new T.Points(leafGeo, new T.PointsMaterial({ size: 0.2, vertexColors: true, transparent: true, opacity: 0.95 }))
  leaves.frustumCulled = false
  scene.add(leaves)

  // Regen: fällt nachts und bei Sturm, die Tropfen bewegt der Shader.
  const R = shadows ? 1800 : 700
  const drops = new Float32Array(R * 6),
    seeds = new Float32Array(R * 2)
  for (let i = 0; i < R; i++) {
    const x = (Math.random() - 0.5) * 60,
      y = Math.random() * 22,
      z = (Math.random() - 0.5) * 60
    drops.set([x, y, z, x, y, z], i * 6)
    seeds.set([0, 1], i * 2)
  }
  const rainGeo = new T.BufferGeometry()
  rainGeo.setAttribute('position', new T.BufferAttribute(drops, 3))
  rainGeo.setAttribute('end', new T.BufferAttribute(seeds, 1))
  const rainU = { uTime: { value: 0 }, uPower: { value: 0 } }
  const rain = new T.LineSegments(
    rainGeo,
    new T.ShaderMaterial({
      uniforms: rainU,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute float end; uniform float uTime;
        void main(){ vec3 p=position; p.y=mod(p.y-uTime*24.,22.)-end*.7; p.x+=end*.08;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: 'uniform float uPower; void main(){ gl_FragColor=vec4(.7,.8,.95,.16*uPower); }',
    }),
  )
  rain.frustumCulled = false
  scene.add(rain)

  // Schwebeteilchen im Drüben.
  const N = 420,
    span = 70
  const pts = new Float32Array(N * 3)
  for (let i = 0; i < N * 3; i++) pts[i] = (Math.random() - 0.5) * span
  const flakeGeo = new T.BufferGeometry()
  flakeGeo.setAttribute('position', new T.BufferAttribute(pts, 3))
  const flakes = new T.Points(flakeGeo, new T.PointsMaterial({ color: 0xdfeaf2, size: 0.1, transparent: true, opacity: 0.75, depthWrite: false }))
  flakes.frustumCulled = false
  scene.add(flakes)

  const a = new T.Color(),
    b = new T.Color(),
    dir = new T.Vector3()
  const snap = new T.Vector3(1e9, 0, 0),
    overhead = new T.Vector3(-0.3, 1, 0.3)
  let shadowClock = 0,
    lampClock = 0,
    time = 0
  let glow = 0
  const order = world.lights.map((_, i) => i)
  let wet = 0
  function update(dt: number, day: number, drueben: number, focus: T.Vector3, storm = 0, dread = 0) {
    time += dt
    let i = 0
    while (keys[i + 1].at <= day) i++
    const k0 = keys[i],
      k1 = keys[i + 1]
    const t = (day - k0.at) / (k1.at - k0.at)
    const mix = (x: number, y: number) => x + (y - x) * t
    const blend = (h0: number, h1: number, h2: number) => a.setHex(h0).lerp(b.setHex(h1), t).lerp(b.setHex(h2), drueben)
    sun.color.copy(blend(k0.sun, k1.sun, there.sun))
    sun.intensity = mix(k0.power, k1.power) * (1 - drueben) + there.power * drueben
    hemi.color.copy(blend(k0.sky, k1.sky, there.sky))
    hemi.intensity = mix(k0.fill, k1.fill) * (1 - drueben) + there.fill * drueben
    bg.copy(blend(k0.bg, k1.bg, there.bg))
    fog.color.copy(bg)
    glow = mix(k0.glow, k1.glow) * (1 - drueben)
    fog.near = 20 - 6 * glow - 10 * drueben
    fog.far = 150 - 45 * glow - 70 * drueben
    light.uDrueben.value = drueben
    // Ist etwas Unheimliches nah, setzen die Lichter immer wieder kurz aus.
    const flick = dread > 0.05 && Math.sin(time * 31) * Math.sin(time * 13.7) > 0.55 - dread * 0.5 ? 1 - dread * 0.85 : 1
    light.uGlow.value = (0.2 + glow * 1.0) * flick
    // Laternen flackern ganz leicht, das hält die Nacht lebendig.
    light.uLampPower.value = flick * glow * (3 + Math.sin(time * 9) * 0.03 + Math.sin(time * 23) * 0.02)
    haloPower.value = glow * 0.35 * flick
    wispColor.value.copy(bg).lerp(a.setHex(0xd4dee4), 0.55 + drueben * 0.15)
    wispPower.value = 0.2 + glow * 0.12 + drueben * 0.25
    // Nachts und bei Sturm regnet es, die Straßen werden nass und spiegeln.
    const raining = Math.max(storm, Math.min(1, Math.max(0, glow - 0.96) * 25)) * (1 - drueben)
    wet += (raining - wet) * Math.min(1, dt * 0.5)
    light.uWet.value = wet
    world.mats.asphalt.roughness = 0.85 - wet * 0.55
    world.mats.concrete.roughness = 0.8 - wet * 0.4
    rainU.uTime.value = time
    rainU.uPower.value = raining
    rain.visible = raining > 0.02
    rain.position.set(focus.x, focus.y - 1, focus.z)

    // Die acht nächsten Lichtpunkte gehen an den Shader.
    lampClock -= dt
    if (lampClock < 0) {
      lampClock = 0.3
      const L = world.lights
      order.sort((p, q) => (L[p][0] - focus.x) ** 2 + (L[p][2] - focus.z) ** 2 - ((L[q][0] - focus.x) ** 2 + (L[q][2] - focus.z) ** 2))
      for (let n = 0; n < LAMPS; n++) {
        const l = L[order[n]]
        if (l) light.uLamps.value[n].set(l[0], l[1], l[2], l[3])
        else light.uLamps.value[n].set(0, -99, 0, 1)
      }
    }
    // Sonne wandert von Ost nach West, nachts steht der Mond im Norden.
    const arc = (day - 0.25) / 0.6
    if (arc > 0 && arc < 1) dir.set(Math.cos(arc * Math.PI) * 0.9, 0.28 + Math.sin(arc * Math.PI) * 0.5, 0.5)
    else dir.set(0.45, 0.8, -0.6)
    dir.lerp(overhead, drueben).normalize()
    const sx = Math.round(focus.x / 12) * 12,
      sz = Math.round(focus.z / 12) * 12
    shadowClock += dt
    if (sx !== snap.x || sz !== snap.z || shadowClock > 3) {
      snap.set(sx, 0, sz)
      shadowClock = 0
      sun.target.position.copy(snap)
      sun.position.copy(snap).addScaledVector(dir, 150)
      if (shadows) renderer.shadowMap.needsUpdate = true
    }
    halos.visible = glow > 0.03
    world.beam.visible = glow > 0.3
    world.beam.rotation.y = time * 0.45
    ;(world.beam.material as T.MeshBasicMaterial).opacity = 0.1 * glow

    for (let n = 0; n < W; n++) {
      const d = drift[n]
      d.x = (d.x + dt * d.v) % box
      const x = focus.x + d.x - box / 2,
        z = focus.z + d.z - box / 2
      dummy.position.set(x, Math.max(world.groundAt(x, z), world.waterY) + 0.7 + (n % 4) * 0.25, z)
      // Zum Rand hin schrumpfen die Schwaden, damit keine plötzlich auftaucht.
      dummy.scale.setScalar(d.s * Math.sin((d.x / box) * Math.PI))
      dummy.updateMatrix()
      wisps.setMatrixAt(n, dummy.matrix)
    }
    wisps.instanceMatrix.needsUpdate = true

    leaves.visible = drueben < 0.5
    if (leaves.visible) {
      for (let j = 0; j < LN; j++) {
        const gust = 1.2 + Math.sin(time * 0.4 + j) * 0.8
        leafPts[j * 3] += dt * gust * (1 + (j % 5) * 0.25)
        leafPts[j * 3 + 1] += dt * (Math.sin(time * 1.7 + j * 2.1) * 0.6 - 0.12)
        leafPts[j * 3 + 2] += dt * Math.sin(time * 0.9 + j) * 0.5
        if (leafPts[j * 3] > 25) leafPts[j * 3] -= 50
        if (leafPts[j * 3 + 1] < 0.1) leafPts[j * 3 + 1] = 0.1
        if (leafPts[j * 3 + 1] > 5) leafPts[j * 3 + 1] = 5
      }
      leafGeo.attributes.position.needsUpdate = true
      leaves.position.set(focus.x, world.groundAt(focus.x, focus.z), focus.z)
    }

    flakes.visible = drueben > 0.02
    if (flakes.visible) {
      ;(flakes.material as T.PointsMaterial).opacity = 0.75 * drueben
      for (let j = 0; j < N; j++) {
        pts[j * 3] += dt * (0.5 + (j % 7) * 0.07)
        pts[j * 3 + 1] += dt * 0.12 * Math.sin(j + pts[j * 3] * 0.3)
        if (pts[j * 3] > span / 2) pts[j * 3] -= span
      }
      flakeGeo.attributes.position.needsUpdate = true
      flakes.position.set(focus.x, focus.y + 8, focus.z)
    }
  }
  return {
    update,
    sun,
    get night() {
      return glow
    },
    /** Im Pixel-Look ist das Bild kleiner: Laub und Flocken entsprechend verkleinern. */
    pointScale(f: number) {
      ;(leaves.material as T.PointsMaterial).size = 0.2 * f
      ;(flakes.material as T.PointsMaterial).size = 0.1 * f
    },
    redrawShadows() {
      shadowClock = 99
    },
  }
}
