import * as T from 'three'
import { buildBuilding, makeRecipe } from '../lab/assets/buildings'
import { plant, isNatural, type PlantKind } from '../lab/assets/nature'
import { prop, type PropKind } from '../lab/assets/props'
import { skiff } from '../lab/figures'
import type { Save, WorldId } from '../core/types'
import { Colliders } from './collide'
import { BEACONS, DISHES, FENCES, HIDES, LOTS, P, ROADS, scatter, type Placement } from './layout'
import * as props from './props'
import { AREAS, buildGround, buildRoads, heightAt } from './terrain'

export interface Toggle {
  obj: T.Object3D
  on?: string
  off?: string
  world?: WorldId
}
export type World = ReturnType<typeof buildWorld>

export function buildWorld() {
  const scene = new T.Scene()
  const uDrueben = { value: 0 }
  // Alle Flächen teilen sich die Entsättigung fürs Drüben.
  const patch = <M extends T.Material>(m: M) => {
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uDrueben = uDrueben
      shader.fragmentShader =
        'uniform float uDrueben;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `float lum=dot(outgoingLight,vec3(.3,.59,.11));
           outgoingLight=mix(outgoingLight,vec3(lum*.74,lum*.86,lum*1.02),uDrueben*.88);
           #include <opaque_fragment>`,
        )
    }
    return m
  }
  const solid = patch(new T.MeshLambertMaterial({ vertexColors: true }))
  const glass = patch(new T.MeshLambertMaterial({ vertexColors: true }))
  const paint = (color: number) => patch(new T.MeshLambertMaterial({ vertexColors: true, color }))
  const colliders = new Colliders()
  const toggles: Toggle[] = []
  const dummy = new T.Object3D()

  scene.add(buildGround(solid), buildRoads(ROADS, solid))

  const water = new T.Mesh(
    new T.PlaneGeometry(700, 330).rotateX(-Math.PI / 2),
    patch(new T.MeshLambertMaterial({ color: 0x4a9aa8, transparent: true, opacity: 0.86 })),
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

  // Häuser aus dem 3D-Lab.
  const lots = LOTS.map((lot, i) => {
    const recipe = makeRecipe(lot.kind, 4711 + i * 97, lot.variant ?? 0)
    const model = buildBuilding(recipe)
    place(model.solid, lot.x, lot.z, lot.yaw)
    if (model.glass) place(model.glass, lot.x, lot.z, lot.yaw, glass).castShadow = false
    colliders.add({ x: lot.x, z: lot.z, w: recipe.width + 0.3, d: recipe.depth + 0.3, yaw: lot.yaw })
    return { ...lot, w: recipe.width, d: recipe.depth }
  })

  // Pflanzen und Stadtmöbel.
  const { items, trunks } = scatter()
  for (const s of trunks) colliders.add(s)
  const sizes: Partial<Record<string, [number, number]>> = {
    lamp: [0.4, 0.4], bench: [1.8, 0.7], fountain: [3.4, 3.4], market: [2.6, 1.8], cart: [1.6, 1.8], barrel: [0.8, 0.8], rock: [0.9, 0.9], outcrop: [1.6, 1.6], willow: [0.9, 0.9],
  }
  const lamps: Placement[] = items.get('lamp') ?? []
  for (const [kind, entries] of items) {
    if (isNatural(kind)) instances(plant(kind as PlantKind, 87 + kind.length, kind === 'pine'), entries)
    else {
      const model = prop(kind as PropKind)
      instances(model.solid, entries)
      if (model.glass) instances(model.glass, entries, glass, false)
    }
    const size = sizes[kind]
    if (size) for (const [x, z, yaw, s] of entries) colliders.add({ x, z, w: size[0] * s, d: size[1] * s, yaw })
  }

  // Zäune, Tore, Gestrüpp.
  const fenceGeo = { wire: props.fence('wire'), wood: props.fence('wood'), junk: props.fence('junk'), brush: plant('shrub', 5) }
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
    const mesh = instances(fenceGeo[f.kind], entries)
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
  const boatParts = skiff()
  const wood = patch(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  const boats = [[-86, -96, 0.2, 0xd9483a], [-85, -108, 3.3, 0x3d6fb5], [-118, -121, 1.5, 0xe8e2d0], [-136, -122, 1.7, 0x4f8a6b]].map(([x, z, yaw, c]) => {
    const g = new T.Group()
    g.add(new T.Mesh(boatParts.hull, patch(new T.MeshLambertMaterial({ vertexColors: true, color: c, side: T.DoubleSide }))), new T.Mesh(boatParts.timber, wood))
    g.position.set(x, 0, z)
    g.rotation.y = yaw
    g.scale.setScalar(1.25)
    scene.add(g)
    return g
  })

  let level = -2
  function setWater(y: number, drueben: boolean) {
    level = y
    water.position.y = y
    for (const b of boats) {
      const ground = heightAt(b.position.x, b.position.z)
      const afloat = !drueben && y > ground + 0.25
      b.position.y = afloat ? y - 0.12 : ground + 0.12
      b.rotation.z = afloat ? Math.sin(performance.now() / 900 + b.position.x) * 0.04 : 0.22
    }
  }
  function refresh(save: Save) {
    for (const t of toggles)
      t.obj.visible = (!t.on || !!save.flags[t.on]) && (!t.off || !save.flags[t.off]) && (!t.world || t.world === save.world)
  }
  return {
    scene, solid, glass, paint, patch, colliders, toggles, uDrueben, lots, lamps, dishes, portal, beaconLights, boats,
    place, instances, setWater, refresh,
    get waterY() {
      return level
    },
  }
}
