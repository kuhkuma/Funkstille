import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CircleGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
} from 'three'

const white = 0xffffff,
  ink = 0x293449,
  boot = 0x533527

// Bake part transforms and flat-shaded colours once. Each model is instanced
// independently of the palette and movement phase of its wearer.
class Parts {
  private vertices: number[] = []
  private colors: number[] = []
  private add(geometry: BufferGeometry, color: number, x: number, y: number, z: number) {
    const p = geometry.getAttribute('position'),
      index = geometry.index
    const c = new Color(color)
    for (let i = 0; i < (index?.count ?? p.count); i++) {
      const n = index ? index.getX(i) : i
      this.vertices.push(x + p.getX(n), y + p.getY(n), z + p.getZ(n))
      this.colors.push(c.r, c.g, c.b)
    }
    geometry.dispose()
  }
  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) {
    this.add(new BoxGeometry(w, h, d).rotateY(angle), c, x, y, z)
  }
  taper(c: number, y: number, top: number, bottom: number, h: number, ratio = 1) {
    this.add(
      new CylinderGeometry(top, bottom, h, 8).rotateY(Math.PI / 8).scale(1, 1, ratio),
      c,
      0,
      y,
      0,
    )
  }
  tuft(c: number, x: number, y: number, z: number, r: number) {
    this.add(new IcosahedronGeometry(r), c, x, y, z)
  }
  hair() {
    // Five facets hug the rear and sides of the head under the knitted cap.
    this.add(
      new CylinderGeometry(
        0.239,
        0.227,
        0.251,
        5,
        1,
        false,
        (Math.PI * 3) / 8,
        (Math.PI * 5) / 4,
      ).scale(1, 1, 0.95),
      boot,
      0,
      1.475,
      0,
    )
  }
  panel(color: number, a: number[], b: number[], c: number[], d: number[]) {
    const tint = new Color(color)
    this.vertices.push(...a, ...b, ...c, ...a, ...c, ...d)
    for (let i = 0; i < 6; i++) this.colors.push(tint.r, tint.g, tint.b)
  }
  finish() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.vertices, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    return g
  }
}

export function contactPatch() {
  const g = new CircleGeometry(1, 12).rotateX(-Math.PI / 2).scale(0.39, 1, 0.48)
  const rgba = [1, 1, 1, 0.37]
  for (let i = 1; i < g.getAttribute('position').count; i++) rgba.push(1, 1, 1, 0)
  g.setAttribute('color', new Float32BufferAttribute(rgba, 4))
  return g
}

export function outfit() {
  const coat = new Parts(),
    face = new Parts(),
    legs = new Parts(),
    arms = new Parts()
  coat.taper(white, 0.951, 0.241, 0.287, 0.634, 0.77)
  coat.taper(0xcacfd9, 0.659, 0.289, 0.292, 0.046, 0.78)
  coat.taper(0xcdd4dc, 1.71, 0.147, 0.249, 0.18)
  coat.taper(white, 1.625, 0.26, 0.26, 0.082)
  coat.tuft(white, 0, 1.809, 0, 0.068)
  face.taper(0xe4aa80, 1.435, 0.225, 0.21, 0.33, 0.93)
  face.taper(0xffedc6, 1.277, 0.246, 0.233, 0.098, 0.92)
  face.box(0xffe6aa, -0.097, 1.16, 0.192, 0.106, 0.23, 0.041)
  for (const x of [-0.079, 0.079]) face.box(ink, x, 1.452, 0.19, 0.034, 0.049, 0.021)
  face.hair()
  for (const y of [0.812, 0.974, 1.117]) face.box(0xffcb71, 0.016, y, 0.2, 0.035, 0.038, 0.035)
  legs.box(ink, 0, -0.309, 0, 0.155, 0.585, 0.166)
  legs.box(boot, 0, -0.622, 0.036, 0.178, 0.166, 0.265)
  arms.box(white, 0, -0.224, 0, 0.137, 0.508, 0.175)
  arms.box(0x65594f, 0, -0.51, 0, 0.139, 0.118, 0.15)
  return {
    coat: coat.finish(),
    face: face.finish(),
    legs: legs.finish(),
    arms: arms.finish(),
  }
}

export function skiff() {
  const hull = new Parts(),
    timber = new Parts(),
    foam = new Parts()
  // Half-beam, station along keel, sheer.
  const stations = [
    [0.38, -1.47, 0.31],
    [0.59, -1.03, 0.279],
    [0.68, -0.26, 0.255],
    [0.635, 0.58, 0.275],
    [0.422, 1.15, 0.319],
    [0.043, 1.57, 0.376],
  ]
  const rim = (i: number, side: number, scale: number, y: number) => {
    const [w, z, h] = stations[i]
    const inset = i === 0 || i === stations.length - 1 ? 0.55 + scale * 0.45 : 1
    return [side * w * scale, h * y, z * inset]
  }
  function strake(
    part: Parts,
    c: number,
    lower: number,
    upper: number,
    lowWidth: number,
    highWidth: number,
  ) {
    for (const side of [-1, 1]) {
      for (let i = 1; i < stations.length; i++) {
        part.panel(
          c,
          rim(i - 1, side, lowWidth, lower),
          rim(i, side, lowWidth, lower),
          rim(i, side, highWidth, upper),
          rim(i - 1, side, highWidth, upper),
        )
      }
    }
    for (const i of [0, stations.length - 1]) {
      part.panel(
        c,
        rim(i, -1, lowWidth, lower),
        rim(i, 1, lowWidth, lower),
        rim(i, 1, highWidth, upper),
        rim(i, -1, highWidth, upper),
      )
    }
  }
  strake(hull, white, -0.43, 0.68, 0.69, 0.97)
  strake(timber, 0xffe7bc, 0.68, 0.86, 0.97, 1)
  strake(timber, 0x985732, 0.86, 1, 1, 1)
  strake(timber, 0xf5bd77, 1, 1, 1, 0.9)
  strake(timber, 0xb37448, 1, 0.24, 0.9, 0.745)
  for (let i = 1; i < stations.length; i++) {
    timber.panel(
      i % 2 ? 0x85482c : 0x9a5c35,
      rim(i - 1, -1, 0.745, 0.24),
      rim(i - 1, 1, 0.745, 0.24),
      rim(i, 1, 0.745, 0.24),
      rim(i, -1, 0.745, 0.24),
    )
  }
  for (const z of [-0.76, 0.46]) timber.box(0xe1a56a, 0, 0.203, z, 1.094, 0.071, 0.285)
  timber.box(0xecc087, 0.25, 0.263, -0.181, 0.052, 0.044, 2.053, -0.105)
  timber.box(0xf4d693, 0.348, 0.264, -1.097, 0.157, 0.052, 0.454, -0.105)
  timber.box(ink, -0.22, 0.169, -0.143, 0.399, 0.165, 0.505)
  timber.box(0xd4e8d6, -0.22, 0.278, -0.143, 0.42, 0.055, 0.524)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const tail = -i * 0.66,
        x = side * (0.66 + i * 0.172)
      const span = 0.42 - 0.049 * i,
        w = side * (0.053 - 0.009 * i)
      foam.panel(
        0xbde9df,
        [x - w, 0.034, tail + span],
        [x + w, 0.034, tail + span * 0.43],
        [x + side * 0.16, 0.034, tail - 0.1],
        [x + side * 0.068, 0.034, tail - 0.04],
      )
      foam.box(
        0xe0fffa,
        x + side * 0.156,
        0.036,
        tail + 0.1,
        0.061 - i * 0.009,
        0.008,
        0.102,
        -side * 0.32,
      )
    }
  }
  return { hull: hull.finish(), timber: timber.finish(), foam: foam.finish() }
}
