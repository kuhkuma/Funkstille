import * as T from 'three'
import { contactPatch, outfit } from '../lab/figures'
import { Joinery } from '../lab/assets/props/joinery'
import { bike } from '../world/props'
import type { World } from '../world/scene'

let parts: ReturnType<typeof outfit> | undefined
let patchGeo: T.BufferGeometry | undefined
let plainMat: T.Material | undefined
const patchMat = new T.MeshBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false, color: 0x322433 })

export type Extra = 'zoepfe' | 'rucksack' | 'seil' | 'karte' | 'none'
function extra(kind: Extra) {
  const j = new Joinery()
  if (kind === 'zoepfe') for (const s of [-1, 1]) j.block(0x533527, [s * 0.22, 1.28, -0.08], [0.09, 0.34, 0.09])
  if (kind === 'rucksack') {
    j.block(0x69707a, [0, 0.98, -0.3], [0.36, 0.44, 0.2])
    j.block(0x2c3440, [0.13, 1.5, -0.32], [0.02, 0.7, 0.02])
  }
  if (kind === 'seil') {
    j.block(0xe9d8a6, [0, 1.02, -0.27], [0.34, 0.34, 0.08])
    j.block(0xffffff, [0, 1.56, 0.0], [0.5, 0.07, 0.5])
  }
  if (kind === 'karte') {
    j.beam(0xfff1cf, [-0.2, 0.75, -0.28], [0.22, 1.25, -0.28], 0.1)
    j.block(0x293449, [0, 1.46, 0.215], [0.36, 0.035, 0.02])
  }
  return j.finish()
}

/** Eine Figur aus dem 3D-Lab-Bausatz, wahlweise mit Fahrrad. */
export class Figure {
  group = new T.Group()
  private body = new T.Group()
  private legs: T.Mesh[] = []
  private arms: T.Mesh[] = []
  private bikeMesh?: T.Mesh
  private phase = Math.random() * 6
  yaw = 0
  constructor(world: World, tint: number, public scale: number, opts: { bike?: number; extra?: Extra; material?: T.Material; shadow?: boolean } = {}) {
    parts ??= outfit()
    patchGeo ??= contactPatch()
    // Eigene Materialien: Figuren behalten im Drüben ihre Farbe.
    const coat = opts.material ?? new T.MeshLambertMaterial({ vertexColors: true, color: tint })
    const plain = opts.material ?? (plainMat ??= new T.MeshLambertMaterial({ vertexColors: true }))
    this.body.add(new T.Mesh(parts.coat, coat), new T.Mesh(parts.face, plain))
    if (opts.extra && opts.extra !== 'none') this.body.add(new T.Mesh(extra(opts.extra), plain))
    for (const side of [-1, 1]) {
      const leg = new T.Mesh(parts.legs, plain)
      leg.position.set(side * 0.107, 0.69, 0)
      const arm = new T.Mesh(parts.arms, coat)
      arm.position.set(side * 0.282, 1.178, 0)
      arm.rotation.z = side * 0.084
      this.legs.push(leg)
      this.arms.push(arm)
      this.body.add(leg, arm)
    }
    this.body.scale.setScalar(scale)
    this.group.add(this.body)
    if (opts.shadow !== false) {
      const patch = new T.Mesh(patchGeo, patchMat)
      patch.scale.setScalar(scale * 1.2)
      patch.position.y = 0.03
      this.group.add(patch)
    }
    if (opts.bike !== undefined) {
      this.bikeMesh = new T.Mesh(bike(opts.bike), plain)
      this.bikeMesh.scale.setScalar(scale * 1.22)
      this.bikeMesh.visible = false
      this.group.add(this.bikeMesh)
    }
    world.scene.add(this.group)
  }
  /** `speed` in m/s bestimmt Schritt- oder Trittfrequenz. */
  animate(dt: number, speed: number, biking: boolean) {
    const s = this.scale
    if (this.bikeMesh) this.bikeMesh.visible = biking
    if (biking) {
      this.phase += dt * (2 + speed * 1.1)
      this.body.position.set(0, 0.36 * s, -0.12 * s)
      this.body.rotation.set(0.16, 0, 0)
      this.legs.forEach((leg, i) => leg.rotation.set(-0.75 + Math.sin(this.phase + i * Math.PI) * 0.5 * Math.min(1, speed), 0, 0))
      this.arms.forEach((arm) => (arm.rotation.x = -1.05))
      this.group.rotation.z = 0
      return
    }
    this.phase += dt * (speed > 0.2 ? 3 + speed * 1.9 : 1.2)
    const stride = speed > 0.2 ? Math.sin(this.phase) : 0
    const tilt = Math.abs(0.424 * stride)
    this.body.position.set(0, (0.705 * Math.cos(tilt) + 0.1685 * Math.sin(tilt) - 0.69 + 0.015) * s, 0)
    this.body.rotation.set(0, 0, 0.025 * stride)
    this.legs.forEach((leg, i) => (leg.rotation.x = (i * 2 - 1) * stride * 0.424))
    this.arms.forEach((arm, i) => (arm.rotation.x = -(i * 2 - 1) * stride * 0.59 + (speed > 0.2 ? 0 : Math.sin(this.phase) * 0.03)))
  }
  face(yaw: number, dt: number) {
    let d = yaw - this.yaw
    d = Math.atan2(Math.sin(d), Math.cos(d))
    this.yaw += d * Math.min(1, dt * 10)
    this.group.rotation.y = this.yaw
  }
}
