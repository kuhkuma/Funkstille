import * as T from 'three'
import { Mesh } from '../gfx/mesh'
import { bike } from '../world/props'
import type { World } from '../world/scene'

// Eigene Figuren: große Köpfe, Regenjacken, dünne Beine. Erkennbar an Farbe und Umriss.
export type Extra = 'zoepfe' | 'rucksack' | 'seil' | 'karte' | 'none'
const SKIN = 0xd9a98a,
  DENIM = 0x2b3a55,
  SHOE = 0xc9c6b8
const HAIR = [0x3a2a20, 0x6a4a2a, 0x1f1c1a, 0x8a6a3a, 0x7a3a22, 0x9a9a94]

let limbGeo: { leg: T.BufferGeometry; arm: (c: number) => T.BufferGeometry } | undefined
let shadeGeo: { body: T.BufferGeometry; arm: T.BufferGeometry } | undefined
let blobGeo: T.BufferGeometry | undefined
const blobMat = new T.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0.42, depthWrite: false })
const arms = new Map<number, T.BufferGeometry>()

/** Alle Figuren werden vergrößert gezeigt, damit man sie in der Straße gut erkennt. */
const SHOW = 1.5

function torso(coat: number, hair: number, extra: Extra, adult: boolean) {
  const j = new Mesh()
  const style = extra === 'none' ? (coat >> 5) % 4 : -1
  const stripe = [0xe8d8a0, 0xd8d8d8, 0x2a3a52, 0xe0a030][(coat >> 2) % 4]
  const dark = new T.Color(coat).multiplyScalar(0.72).getHex()
  // Jacke: unten weit, oben schmal, mit Kragen und Saum.
  j.round(coat, [0, 0.8, 0], 0.66, 0.29, 0.2, 12)
  j.ball(coat, [0, 1.1, 0], [0.21, 0.12, 0.2])
  j.round(dark, [0, 0.49, 0], 0.07, 0.31, 0.3, 12)
  j.round(dark, [0, 1.15, 0], 0.1, 0.17, 0.2, 12)
  j.block(dark, [0, 0.82, 0.25], [0.04, 0.6, 0.02])
  // Brustband und Taschen der Jacke.
  j.round(stripe, [0, 0.95, 0], 0.09, 0.235, 0.222, 12)
  for (const s of [-1, 1]) j.block(dark, [s * 0.13, 0.66, 0.25], [0.1, 0.09, 0.03])
  if (adult) {
    // Erwachsene: kleinerer Kopf auf längerem Hals, breitere Schultern.
    j.ball(coat, [0, 1.08, 0], [0.3, 0.12, 0.2])
    j.round(SKIN, [0, 1.22, 0], 0.12, 0.08, 0.08, 8)
    j.ball(SKIN, [0, 1.42, 0], [0.19, 0.21, 0.19])
    j.ball(hair, [0, 1.5, -0.03], [0.205, 0.17, 0.2])
    for (const s of [-1, 1]) j.block(0x14161a, [s * 0.07, 1.43, 0.18], [0.035, 0.04, 0.03])
    if (style === 1) j.ball(hair, [0, 1.36, -0.1], [0.2, 0.22, 0.14])
    if (style === 2) j.block(hair, [0, 1.35, 0.17], [0.16, 0.05, 0.04])
    return j.finish()
  }
  // Kopf und Haare.
  j.ball(SKIN, [0, 1.38, 0], [0.25, 0.26, 0.24])
  j.ball(hair, [0, 1.47, -0.04], [0.275, 0.23, 0.27])
  j.block(hair, [0, 1.53, 0.17], [0.34, 0.09, 0.1])
  for (const s of [-1, 1]) j.block(0x14161a, [s * 0.095, 1.38, 0.228], [0.05, 0.06, 0.03])
  if (style === 1) {
    // Schirmmütze.
    j.ball(stripe, [0, 1.52, -0.01], [0.285, 0.2, 0.28])
    j.block(stripe, [0, 1.5, 0.3], [0.32, 0.04, 0.22])
  }
  if (style === 2) {
    // Pudelmütze.
    j.ball(coat, [0, 1.54, -0.02], [0.285, 0.21, 0.28])
    j.round(stripe, [0, 1.47, -0.01], 0.07, 0.29, 0.29, 12)
    j.ball(stripe, [0, 1.78, -0.02], [0.08, 0.08, 0.08])
  }
  if (style === 3) j.ball(hair, [0, 1.3, -0.14], [0.24, 0.3, 0.15])
  if (style === 0) j.block(0x4a5058, [0, 0.9, -0.28], [0.34, 0.42, 0.18])
  if (extra === 'zoepfe') for (const s of [-1, 1]) {
    j.beam(hair, [s * 0.24, 1.42, -0.04], [s * 0.3, 1.0, -0.06], 0.09)
    j.block(0x9a3a2e, [s * 0.3, 1.02, -0.06], [0.1, 0.06, 0.1])
  }
  if (extra === 'rucksack') {
    j.block(0x4a5058, [0, 0.9, -0.3], [0.36, 0.44, 0.2])
    j.block(0x1d2024, [0.13, 1.45, -0.32], [0.02, 0.7, 0.02])
    j.block(0x8a2f28, [0, 1.6, 0.02], [0.4, 0.1, 0.44])
    j.block(0x8a2f28, [0, 1.56, 0.3], [0.3, 0.03, 0.2])
  }
  if (extra === 'seil') {
    j.round(0xb9a878, [0, 0.9, -0.27], 0.1, 0.2, 0.2, 8, new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2))
    j.block(0xa9a598, [0, 1.52, 0.0], [0.54, 0.06, 0.5])
    j.beam(hair, [0, 1.5, -0.22], [0, 1.2, -0.42], 0.1)
  }
  if (extra === 'karte') {
    j.beam(0xb9b3a0, [-0.2, 0.6, -0.28], [0.22, 1.1, -0.28], 0.1)
    for (const s of [-1, 1]) j.block(0x14161a, [s * 0.1, 1.38, 0.24], [0.13, 0.12, 0.02])
  }
  return j.finish()
}
function limbs() {
  const leg = new Mesh()
  leg.round(DENIM, [0, -0.2, 0], 0.4, 0.07, 0.06, 8)
  leg.block(SHOE, [0, -0.42, 0.04], [0.13, 0.08, 0.22])
  return {
    leg: leg.finish(),
    arm(c: number) {
      if (!arms.has(c)) {
        const a = new Mesh()
        a.round(c, [0, -0.2, 0], 0.42, 0.065, 0.055, 8)
        a.ball(c, [0, 0, 0], [0.075, 0.075, 0.075])
        a.ball(SKIN, [0, -0.44, 0], [0.06, 0.06, 0.06])
        arms.set(c, a.finish())
      }
      return arms.get(c)!
    },
  }
}
/** Schatten: lang, ohne Beine, mit zu langen Armen. Zerfließt zum Boden hin. */
function shade() {
  const b = new Mesh()
  b.round(0xffffff, [0, 0.9, 0], 1.8, 0.1, 0.24, 6)
  b.round(0xffffff, [0, 0.12, 0], 0.24, 0.5, 0.12, 6)
  b.ball(0xffffff, [0, 2.0, 0.03], [0.17, 0.26, 0.18])
  b.block(0xffffff, [0, 1.74, 0], [0.62, 0.1, 0.2])
  const a = new Mesh()
  a.beam(0xffffff, [0, 0, 0], [0, -0.75, 0.05], 0.08)
  a.beam(0xffffff, [0, -0.75, 0.05], [0, -1.45, 0.22], 0.06)
  return { body: b.finish(), arm: a.finish() }
}

export class Figure {
  group = new T.Group()
  private body = new T.Group()
  private legs: T.Mesh[] = []
  private arms: T.Mesh[] = []
  private bikeMesh?: T.Mesh
  private phase = Math.random() * 6
  private ghost: boolean
  private run = 0
  private talk = 0
  yaw = 0
  constructor(world: World, tint: number, public scale: number, opts: { bike?: number; extra?: Extra; material?: T.Material; shadow?: boolean } = {}) {
    limbGeo ??= limbs()
    blobGeo ??= new T.CircleGeometry(0.42, 14).rotateX(-Math.PI / 2)
    this.ghost = !!opts.material
    const adult = scale >= 0.95 && !opts.material
    this.scale = scale *= SHOW
    const mat = opts.material ?? world.mats.figure
    if (this.ghost) {
      shadeGeo ??= shade()
      this.body.add(new T.Mesh(shadeGeo.body, mat))
      for (const side of [-1, 1]) {
        const arm = new T.Mesh(shadeGeo.arm, mat)
        arm.position.set(side * 0.34, 1.72, 0)
        this.arms.push(arm)
        this.body.add(arm)
      }
    } else {
      const hair = HAIR[(tint >> 3) % HAIR.length]
      this.body.add(new T.Mesh(torso(tint, hair, opts.extra ?? 'none', adult), mat))
      if (!this.ghost) this.body.traverse((o) => (o.castShadow = true))
      for (const side of [-1, 1]) {
        const leg = new T.Mesh(limbGeo.leg, mat)
        leg.position.set(side * 0.1, 0.46, 0)
        if (adult) leg.scale.set(1.15, 1, 1.15)
        const arm = new T.Mesh(limbGeo.arm(tint), mat)
        arm.position.set(side * 0.3, 1.06, 0)
        arm.rotation.z = side * 0.12
        this.legs.push(leg)
        this.arms.push(arm)
        this.body.add(leg, arm)
      }
    }
    this.body.scale.setScalar(scale)
    this.group.add(this.body)
    if (opts.shadow !== false) {
      const blob = new T.Mesh(blobGeo, blobMat)
      blob.scale.setScalar(scale * 1.2)
      blob.position.y = 0.04
      this.group.add(blob)
    }
    if (opts.bike !== undefined) {
      this.bikeMesh = new T.Mesh(bike(opts.bike), mat)
      this.bikeMesh.scale.setScalar(scale * 1.22)
      this.bikeMesh.visible = false
      this.group.add(this.bikeMesh)
    }
    world.scene.add(this.group)
  }
  /** `speed` in m/s bestimmt Schritt- oder Trittfrequenz. */
  animate(dt: number, speed: number, biking: boolean, radio = false) {
    const s = this.scale
    if (this.ghost) {
      // Schatten gleiten und schwanken, die Arme pendeln nach.
      this.phase += dt * (1.2 + speed * 0.6)
      this.body.position.y = Math.sin(this.phase * 1.3) * 0.06
      this.body.rotation.set(0.1 + Math.min(0.3, speed * 0.06), 0, Math.sin(this.phase) * 0.07)
      this.arms.forEach((arm, i) => arm.rotation.set(Math.sin(this.phase + i * 2) * 0.25 - speed * 0.05, 0, (i ? 1 : -1) * 0.08))
      return
    }
    if (this.bikeMesh) this.bikeMesh.visible = biking
    if (biking) {
      this.phase += dt * (2 + speed * 1.1)
      const push = Math.min(1, speed)
      this.body.position.set(Math.sin(this.phase) * 0.02 * s * push, 0.4 * s, -0.12 * s)
      this.body.rotation.set(0.2 + Math.min(0.12, speed * 0.012), 0, Math.sin(this.phase) * 0.05 * push)
      this.legs.forEach((leg, i) => leg.rotation.set(-0.75 + Math.sin(this.phase + i * Math.PI) * 0.55 * push, 0, 0))
      this.arms.forEach((arm) => (arm.rotation.x = -1.1))
      if (this.bikeMesh) this.bikeMesh.rotation.z = Math.sin(this.phase) * 0.03 * push
      return
    }
    // Gehen und Rennen gehen weich ineinander über: Rennen heißt mehr Vorlage, größere Schritte, angewinkelte Arme.
    const moving = speed > 0.2
    this.run += ((speed > 3.2 ? 1 : 0) - this.run) * Math.min(1, dt * 6)
    const run = this.run
    this.phase += dt * (moving ? (3 + speed * 1.9) / (1 + run * 0.35) : 1.2)
    const stride = moving ? Math.sin(this.phase) : 0
    this.body.position.set(0, Math.abs(Math.cos(this.phase)) * (moving ? 0.035 + run * 0.05 : 0) * s, 0)
    this.body.rotation.set(moving ? 0.06 + run * 0.2 : Math.sin(this.phase) * 0.012, 0, (0.03 + run * 0.03) * stride)
    this.legs.forEach((leg, i) => (leg.rotation.x = (i * 2 - 1) * stride * (0.55 + run * 0.4)))
    this.arms.forEach((arm, i) => {
      arm.rotation.x = -(i * 2 - 1) * stride * (0.6 + run * 0.5) - run * 0.5 + (moving ? 0 : Math.sin(this.phase) * 0.03)
      arm.rotation.z = (i * 2 - 1) * 0.12
    })
    // Funken: Im Stehen hebt die Figur das Funkgerät ans Ohr.
    this.talk += ((radio && !moving ? 1 : 0) - this.talk) * Math.min(1, dt * 7)
    if (this.talk > 0.01 && this.arms[1]) {
      this.arms[1].rotation.x += (-2.5 - this.arms[1].rotation.x) * this.talk
      this.arms[1].rotation.z += (-0.5 - this.arms[1].rotation.z) * this.talk
      this.body.rotation.z += 0.05 * this.talk
    }
  }
  face(yaw: number, dt: number) {
    let d = yaw - this.yaw
    d = Math.atan2(Math.sin(d), Math.cos(d))
    this.yaw += d * Math.min(1, dt * 10)
    this.group.rotation.y = this.yaw
  }
}
