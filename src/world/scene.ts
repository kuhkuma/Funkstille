import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { createMaterials, lit } from '../gfx/materials'
import type { Parts, Surface } from '../gfx/mesh'
import type { Save, WorldId } from '../core/types'
import { Colliders } from './collide'
import { autumnTree, flora, isFlora, leans } from './flora'
import { house } from './houses'
import { BEACONS, DISHES, FENCES, HIDES, LOTS, P, ROADS, scatter, type Placement } from './layout'
import * as props from './props'
import { AREAS, buildGround, buildRoads, heightAt, type Road } from './terrain'

export interface Toggle {
  obj: T.Object3D
  on?: string
  off?: string
  world?: WorldId
}
export type World = ReturnType<typeof buildWorld>

export function buildWorld() {
  const scene = new T.Scene()
  const mats = createMaterials()
  const solid = mats.plain,
    glass = mats.glow
  /** Lichtpunkte [x, y, z, Reichweite] und Lichthöfe [x, y, z, Größe]. */
  const lights: [number, number, number, number][] = []
  const halos: [number, number, number, number][] = []
  const colliders = new Colliders()
  const toggles: Toggle[] = []
  const dummy = new T.Object3D()

  // Boden, Plätze, Gehwege, Straßen und gelbe Mittelstreifen.
  const isStreet = (r: Road) => r.w >= 5 && r.w <= 6 && r.color === ROADS[2].color
  const walks: Road[] = [],
    dashes: Road[] = []
  for (const r of ROADS.filter(isStreet)) {
    dashes.push({ pts: r.pts, w: 0.16, color: 0xd8b84a, dash: true })
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1],
        [bx, bz] = r.pts[i]
      const len = Math.hypot(bx - ax, bz - az)
      const ox = (-(bz - az) / len) * (r.w / 2 + 1),
        oz = ((bx - ax) / len) * (r.w / 2 + 1)
      for (const q of [-1, 1]) walks.push({ pts: [[ax + ox * q, az + oz * q], [bx + ox * q, bz + oz * q]], w: 2, color: 0xa9a79f })
    }
  }
  scene.add(
    buildGround(mats.ground),
    buildRoads([...walks, ...ROADS.filter((r) => r.w > 10)], mats.concrete, 0),
    buildRoads(ROADS.filter((r) => r.w <= 10), mats.asphalt, 2),
    buildRoads(dashes, mats.plain, 4),
  )

  const water = new T.Mesh(
    new T.PlaneGeometry(700, 330).rotateX(-Math.PI / 2),
    lit(new T.MeshStandardMaterial({ color: 0x2a5a66, transparent: true, opacity: 0.88, roughness: 0.12 })),
  )
  water.position.set(0, -2, -225)
  scene.add(water)
  toggles.push({ obj: water, world: 'hier' })

  function place(g: T.BufferGeometry, x: number, z: number, yaw = 0, material: T.Material = solid, y = heightAt(x, z)) {
    const m = new T.Mesh(g, material)
    m.position.set(x, y, z)
    m.rotation.y = yaw
    m.castShadow = m.receiveShadow = true
    scene.add(m)
    return m
  }
  function instances(g: T.BufferGeometry, entries: Placement[], material: T.Material = solid, shadow = true) {
    const m = new T.InstancedMesh(g, material, entries.length)
    entries.forEach(([x, z, yaw, scale], i) => {
      dummy.position.set(x, heightAt(x, z), z)
      dummy.rotation.set(0, yaw, 0)
      dummy.scale.setScalar(scale)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.castShadow = m.receiveShadow = shadow
    m.computeBoundingSphere()
    scene.add(m)
    return m
  }

  // Alles Feste wird je Oberfläche zu einer einzigen Geometrie verschmolzen.
  const fixed = new Map<Surface, T.BufferGeometry[]>()
  const move = new T.Matrix4()
  function stamp(parts: Parts, x: number, z: number, yaw = 0, y = heightAt(x, z)) {
    move.makeRotationY(yaw).setPosition(x, y, z)
    for (const [surface, g] of Object.entries(parts) as [Surface, T.BufferGeometry][]) {
      g.applyMatrix4(move)
      if (!fixed.has(surface)) fixed.set(surface, [])
      fixed.get(surface)!.push(g)
    }
  }
  function instancesOf(parts: Parts, entries: Placement[]) {
    for (const [surface, g] of Object.entries(parts) as [Surface, T.BufferGeometry][]) instances(g, entries, mats[surface], surface !== 'glow' && surface !== 'window')
  }

  // Häuser.
  let beamAt = new T.Vector3()
  const lots = LOTS.map((lot, i) => {
    const model = house(lot.kind, 4711 + i * 97, lot.variant ?? 0)
    stamp(model.parts, lot.x, lot.z, lot.yaw)
    colliders.add({ x: lot.x, z: lot.z, w: model.w + 0.3, d: model.d + 0.3, yaw: lot.yaw })
    const y = heightAt(lot.x, lot.z)
    if (model.glow) {
      const [lx, ly, lz, r] = model.glow
      lights.push([lot.x + lx * Math.cos(lot.yaw) + lz * Math.sin(lot.yaw), y + ly, lot.z - lx * Math.sin(lot.yaw) + lz * Math.cos(lot.yaw), r])
    }
    if (lot.kind === 'tower') {
      beamAt.set(lot.x, y + 12.4, lot.z)
      halos.push([lot.x, y + 12.4, lot.z, 9])
    }
    return { ...lot, w: model.w, d: model.d }
  })
  // Suchlicht des Ausgucks: ein flacher Lichtkeil, der nachts über den Hafen streicht.
  const beamGeo = new T.BufferGeometry()
  beamGeo.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 90, -5, -9, 90, -5, 9, 0, 0, 0, -90, -5, 9, -90, -5, -9], 3))
  const beam = new T.Mesh(beamGeo, new T.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.1, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }))
  beam.position.copy(beamAt)
  beam.frustumCulled = false
  scene.add(beam)

  // Pflanzen und Stadtmöbel.
  const { items, trunks } = scatter()
  for (const s of trunks) colliders.add(s)
  const sizes: Partial<Record<string, [number, number]>> = {
    lamp: [0.4, 0.4], bench: [1.8, 0.7], fountain: [3.4, 3.4], market: [2.6, 1.8], cart: [1.4, 1.8], barrel: [0.8, 0.8], rock: [0.9, 0.9], outcrop: [1.6, 1.6], willow: [1, 1],
  }
  const lamps: Placement[] = items.get('lamp') ?? []
  for (const [x, z] of lamps) {
    lights.push([x + 0.9, heightAt(x, z) + 3.9, z, 19])
    halos.push([x + 0.9, heightAt(x, z) + 4.1, z, 4.2])
  }
  const furniture: Record<string, () => T.BufferGeometry | { solid: T.BufferGeometry; glass: T.BufferGeometry }> = {
    lamp: props.lamp, bench: props.bench, fountain: props.fountain, barrel: props.barrel, sign: props.sign, market: props.market, cart: props.cart,
  }
  for (const [kind, entries] of items) {
    if (isFlora(kind)) {
      // Bäume beugen sich alle nach Osten: nur leicht verdrehen.
      const list = leans(kind) ? entries.map(([x, z, yaw, sc]): Placement => [x, z, (yaw % 0.7) - 0.35, sc]) : entries
      instancesOf(flora(kind), list)
    } else if (furniture[kind]) {
      const model = furniture[kind]()
      if ('solid' in model) {
        instances(model.solid, entries)
        instances(model.glass, entries, glass, false)
      } else instances(model, entries)
    }
    const size = sizes[kind]
    if (size) for (const [x, z, yaw, s] of entries) colliders.add({ x, z, w: size[0] * s, d: size[1] * s, yaw })
  }

  // Mias Straße: Herbstbäume, Hecken, Lattenzäune, geparkte Autos, Strommasten.
  {
    const trees: [number, number, number, number][] = [
      [-53, -9, 0, 1], [-67.5, -8.5, 1, 0.9], [-81, -9.5, 2, 1.05], [-39.5, -10, 2, 0.95], [-95, -8.5, 0, 1],
      [-51, 9.5, 1, 1], [-65, 9, 2, 0.9], [-79, 10, 0, 1.05], [-93, 9, 1, 0.95], [-37, 10, 0, 0.9],
      [-60, -21, 2, 1.1], [-74, -22, 0, 1.15], [-46, -21.5, 1, 1.1],
    ]
    for (const tone of [0, 1, 2]) {
      const list = trees.filter((t) => t[2] === tone).map(([x, z, , sc], i): Placement => [x, z, i * 1.7, sc])
      instancesOf(autumnTree(tone), list)
      for (const [x, z] of list) colliders.add({ x, z, w: 0.9, d: 0.9, yaw: 0 })
    }
    // Autos: in Einfahrten und am Straßenrand.
    const cars: ['kombi' | 'pickup' | 'bus', number, number, number, number][] = [
      ['kombi', 0x6a7a5a, -67, -2.1, Math.PI / 2 - 0.03], ['pickup', 0x8a3a2e, -55.2, 5.9, Math.PI], ['bus', 0xc8862a, -84.5, -4.5, Math.PI / 2 + 0.04],
      ['kombi', 0x3a5a7a, -41.2, 4.6, Math.PI / 2], ['pickup', 0x9aa0a0, -76.6, 6.6, Math.PI - 0.1],
    ]
    for (const [kind, paint, x, z, yaw] of cars) {
      stamp(props.vehicle(kind, paint), x, z, yaw)
      colliders.add({ x, z, w: 1.9, d: 4.7, yaw })
    }
    // Strommasten hinter den Gärten der Nordseite: so hängt nie eine Leitung vor der Kamera.
    const poles: [number, number][] = [[-100, -23.5], [-81, -24], [-67, -23.2], [-53, -24], [-36, -23.5]]
    poles.forEach(([x, z], i) => {
      stamp(props.powerPole(i % 2 === 0), x, z, 0)
      colliders.add({ x, z, w: 0.4, d: 0.4, yaw: 0 })
      if (i) stamp(props.wires([poles[i - 1][0], heightAt(poles[i - 1][0], poles[i - 1][1]), poles[i - 1][1]], [x, heightAt(x, z), z]), 0, 0, 0, 0)
    })
    // Lattenzäune vor den Gärten, Hecken zwischen den Grundstücken.
    const pickets: Placement[] = [],
      hedges: Placement[] = []
    const run = (list: Placement[], ax: number, az: number, bx: number, bz: number) => {
      const len = Math.hypot(bx - ax, bz - az),
        n = Math.round(len / 2)
      const yaw = -Math.atan2(bz - az, bx - ax)
      for (let i = 0; i < n; i++) list.push([ax + ((bx - ax) * (i + 0.5)) / n, az + ((bz - az) * (i + 0.5)) / n, yaw, 1])
      colliders.add({ x: (ax + bx) / 2, z: (az + bz) / 2, w: len, d: 0.3, yaw })
    }
    run(pickets, -72, -6.2, -67.8, -6.2)
    run(pickets, -80.6, -6.4, -76.4, -6.2)
    run(pickets, -52.6, -6.3, -47.6, -6.3)
    run(pickets, -44.4, -6.3, -40.4, -6.3)
    run(pickets, -50, 6.8, -46, 6.8)
    run(pickets, -42, 6.9, -38, 6.9)
    run(hedges, -53, -8, -53, -18)
    run(hedges, -81, -7.5, -81, -17.5)
    run(hedges, -65, 8.5, -65, 18.5)
    run(hedges, -37.5, -8, -37.5, -18)
    instances(props.picket(), pickets)
    instancesOf(props.hedge(), hedges)
  }

  // Zäune, Tore, Gestrüpp.
  const fenceGeo = { wire: props.fence('wire'), wood: props.fence('wood'), junk: props.fence('junk'), brush: flora('shrub').leaf! }
  for (const f of FENCES) {
    const entries: Placement[] = []
    for (let i = 1; i < f.pts.length; i++) {
      const [ax, az] = f.pts[i - 1],
        [bx, bz] = f.pts[i]
      const len = Math.hypot(bx - ax, bz - az),
        yaw = Math.atan2(-(bz - az), bx - ax)
      const n = Math.max(1, Math.round(len / (f.kind === 'brush' ? 1.6 : 3)))
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n
        entries.push([ax + (bx - ax) * t, az + (bz - az) * t, yaw, f.kind === 'brush' ? 1.9 : len / n / 3])
      }
      const thick = f.kind === 'brush' ? 1.5 : f.kind === 'junk' ? 1.4 : 0.3
      colliders.add({ x: (ax + bx) / 2, z: (az + bz) / 2, w: len, d: thick, yaw, pass: f.pass, off: f.off })
    }
    const mesh = instances(fenceGeo[f.kind], entries, f.kind === 'brush' ? mats.leaf : solid)
    if (f.off) toggles.push({ obj: mesh, off: f.off })
    if (f.gate && f.kind === 'junk') mesh.visible = false // das Rohr bleibt als Lücke sichtbar
  }

  // Baumhaus.
  place(props.treehouse(), P.baumhaus[0], P.baumhaus[1], 0)
  colliders.add({ x: P.baumhaus[0], z: P.baumhaus[1], w: 1.6, d: 1.6 })
  colliders.add({ x: P.baumhaus[0] - 3.6, z: P.baumhaus[1] + 3.4, w: 2, d: 0.9 })

  // Horchstation.
  const [sx, sz] = P.station
  place(props.station(), sx + 4, sz - 6, 0)
  colliders.add({ x: sx + 4, z: sz - 6, w: 14.4, d: 8.4 })
  colliders.add({ x: sx - 5.5, z: sz - 7.5, w: 3, d: 3 })
  const dishGeo = props.dish()
  const dishes = DISHES.map(([x, z]) => {
    colliders.add({ x, z, w: 2, d: 2 })
    return place(dishGeo, x, z, 0)
  })
  const consoleGeo = props.console_()
  place(consoleGeo, sx + 9.6, sz - 1.4, 0)
  for (const [i, [x, z]] of DISHES.entries()) place(consoleGeo, x + (i === 2 ? -2.6 : 2.6), z + 1, i === 2 ? -1.2 : 1.2)

  // Pfahlkreis im Watt mit dem Durchgang.
  const ringPts: Placement[] = []
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2
    ringPts.push([P.pfahlkreis[0] + Math.cos(a) * 5, P.pfahlkreis[1] + Math.sin(a) * 5, a * 3, 0.8 + ((i * 7) % 5) * 0.12])
  }
  instances(props.pole(), ringPts)
  const portal = new T.Mesh(
    new T.CylinderGeometry(4.2, 4.2, 5, 24, 1, true),
    new T.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }),
  )
  portal.position.set(P.pfahlkreis[0], heightAt(P.pfahlkreis[0], P.pfahlkreis[1]) + 2.4, P.pfahlkreis[1])
  scene.add(portal)

  // Schrottplatz.
  const S = AREAS.scrap
  const wrecks: Placement[] = [[112, 76, 0.3, 1], [118, 76, -0.2, 1], [112, 104, 1.6, 1], [128, 106, 1.4, 1], [131, 84, 0.8, 1], [147, 90, 0, 1]]
  const piles: Placement[] = [[124, 76, 0, 1.3], [134, 72, 1, 1.5], [110, 97, 2, 1.2], [120, 106, 0.5, 1.4], [137, 94, 2.2, 1.6], [149, 107, 1, 1.3]]
  const stacks: Placement[] = [[108, 72, 0, 1], [127, 96, 1, 1], [116, 84, 2, 1], [136, 108, 0, 1], [148, 86, 1, 0.9]]
  instances(props.wreck(), wrecks.filter((_, i) => i % 2 === 0))
  instances(props.wreck(0x5f7f8a), wrecks.filter((_, i) => i % 2 === 1))
  instances(props.scrap(), piles)
  instances(props.tyres(), stacks)
  for (const [x, z, yaw] of wrecks) colliders.add({ x, z, w: 1.8, d: 3.8, yaw })
  for (const [x, z, , s] of piles) colliders.add({ x, z, w: 2.4 * s, d: 2.4 * s })
  for (const [x, z] of stacks) colliders.add({ x, z, w: 1.8, d: 1.8 })
  void S

  // Verstecke.
  const boothModel = props.booth()
  const booths = HIDES.filter((h) => h.kind === 'booth').map((h): Placement => [h.x, h.z, 0, 1])
  const crates = HIDES.filter((h) => h.kind === 'crates').map((h, i): Placement => [h.x, h.z, i * 1.3, 1])
  instances(boothModel.solid, booths)
  instances(boothModel.glass, booths, glass, false)
  instances(props.crates(), crates)

  // Sieltor, Leuchtfeuer, Jonas' Rad.
  place(props.sluice(), P.sieltor[0], P.sieltor[1], Math.PI / 2)
  const beaconGeo = props.beacon()
  const beaconLights = BEACONS.map(([x, z]) => {
    place(beaconGeo, x, z)
    const lamp = new T.Mesh(new T.BoxGeometry(0.44, 0.5, 0.44), new T.MeshBasicMaterial({ color: 0x33383f }))
    lamp.position.set(x, heightAt(x, z) + 2.85, z)
    scene.add(lamp)
    return lamp
  })
  const jonasBike = place(props.bike(0x3d6fb5), P.deichRad[0], P.deichRad[1], 1)
  jonasBike.rotation.z = 1.35
  jonasBike.position.y += 0.2

  // Boote am Kai: schwimmen bei Flut, liegen bei Ebbe im Schlick.
  const boats = ([[-86, -96, 0.2, 0x6a2c26, 1], [-85, -108, 3.3, 0x2b3a55, 0], [-118, -121, 1.5, 0x8f8b80, 1], [-136, -122, 1.7, 0x2f4a3c, 0]] as const).map(([x, z, yaw, c, cabin]) => {
    const g = new T.Group()
    const m = new T.Mesh(props.boat(c, !!cabin), solid)
    m.castShadow = true
    g.add(m)
    g.position.set(x, 0, z)
    g.rotation.y = yaw
    g.scale.setScalar(1.25)
    scene.add(g)
    return g
  })

  for (const [surface, list] of fixed) {
    const mesh = new T.Mesh(mergeGeometries(list), mats[surface])
    mesh.castShadow = surface !== 'window' && surface !== 'glow'
    mesh.receiveShadow = true
    scene.add(mesh)
    for (const g of list) g.dispose()
  }

  let level = -2
  function setWater(y: number, drueben: boolean) {
    level = y
    water.position.y = y
    for (const b of boats) {
      const ground = heightAt(b.position.x, b.position.z)
      const afloat = !drueben && y > ground + 0.25
      b.position.y = afloat ? y - 0.35 : ground + 0.05
      b.rotation.z = afloat ? Math.sin(performance.now() / 900 + b.position.x) * 0.04 : 0.22
    }
  }
  function refresh(save: Save) {
    for (const t of toggles)
      t.obj.visible = (!t.on || !!save.flags[t.on]) && (!t.off || !save.flags[t.off]) && (!t.world || t.world === save.world)
  }
  return {
    scene, solid, glass, mats, colliders, toggles, lots, lamps, lights, halos, beam, dishes, portal, beaconLights, boats,
    groundAt: heightAt,
    place, instances, setWater, refresh,
    get waterY() {
      return level
    },
  }
}
