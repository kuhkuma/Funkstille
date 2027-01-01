// Ortsdaten der gemalten Schauplätze. Alle Angaben in Bildpunkten des Bildes (1672 × 941).
import { GLITTER } from './glitter'
export type P = readonly [number, number]
export type PlaceId = 'dorf' | 'hafen' | 'deich'
export const W = 1672
export const H = 941

export interface Place {
  name: string
  /** Fläche, auf der die Räder aufsetzen dürfen. */
  walk: P[]
  /** Nachbarorte am linken und rechten Bildrand. */
  left?: PlaceId
  right?: PlaceId
  /** Quelle des Funksignals. */
  signal: P
  /** Laternenkopf, Höhe des Lichtscheins auf der Straße, Fußpunkt. */
  lamps: { head: P; base: number; road?: number }[]
  /** Hohe Dinge mitten im Bild (Schilf): Ausschnitt und Fußlinie. */
  reeds: { x: number; w: number; base: number }[]
  /** Ohne Vordergrund am unteren Bildrand. */
  open?: boolean
  /** Nasses Pflaster, auf dem sich Mia spiegelt. */
  wet?: (x: number, y: number) => boolean
  /** Fenster und andere warme Lichter: Mitte und Lichtradius. */
  lights: readonly (readonly [number, number, number])[]
  chimneys: P[]
  /** Oben am Weg ist Mia kleiner: Höhe unten, Höhe oben, kleinste Größe. */
  depth: [number, number, number]
  flood: boolean
  glitter: readonly P[]
}

export const PLACES: Record<PlaceId, Place> = {
  dorf: {
    name: 'Dorfstraße',
    walk: [
      [-20, 668], [852, 668], [888, 655], [892, 560], [893, 428], [920, 428], [942, 520], [985, 640], [1018, 661],
      [1086, 661], [1112, 673], [1262, 673], [1290, 690], [1640, 690], [1700, 684], [1700, 838], [925, 838], [880, 856],
      [876, 960], [776, 960], [772, 856], [738, 838], [-20, 838],
    ],
    right: 'hafen',
    signal: [906, 430],
    reeds: [],
    lamps: [{ head: [1102, 476], base: 671 }],
    lights: [
      [115, 408, 46], [49, 520, 46], [153, 515, 32], [533, 422, 50], [395, 522, 52], [532, 515, 34], [689, 522, 52], [1181, 414, 46],
      [1262, 512, 38], [1581, 504, 52], [1660, 504, 40], [247, 890, 40], [1628, 868, 50], [1360, 106, 20], [1454, 156, 26], [1518, 156, 22],
    ],
    chimneys: [[80, 244], [609, 247], [1109, 247], [1638, 230]],
    depth: [663, 428, 0.74],
    flood: true,
    glitter: [],
  },
  hafen: {
    name: 'Hafen',
    walk: [
      [-20, 664], [752, 664], [796, 648], [806, 540], [814, 462], [836, 238], [862, 238], [882, 462], [890, 540], [904, 648], [940, 664],
      [1700, 664], [1700, 836], [900, 836], [842, 858], [838, 960], [748, 960], [744, 858], [690, 836], [-20, 836],
    ],
    left: 'dorf',
    signal: [848, 240],
    reeds: [],
    lamps: [{ head: [297, 478], base: 674 }, { head: [1092, 480], base: 674 }],
    lights: [
      [22, 506, 46], [358, 537, 42], [473, 537, 34], [596, 537, 42], [1041, 543, 34], [1167, 546, 56], [1310, 540, 34], [1444, 546, 56],
      [1222, 418, 42], [1393, 418, 42], [184, 900, 34], [1533, 900, 34], [532, 229, 40], [1322, 232, 34], [617, 103, 30], [1142, 97, 30], [1111, 180, 30],
    ],
    chimneys: [[1446, 266]],
    depth: [664, 240, 0.64],
    flood: false,
    glitter: GLITTER,
  },
  deich: {
    name: 'Deichvorland',
    walk: [[-20, 530], [1552, 530], [1552, 645], [1600, 645], [1600, 960], [-20, 960]],
    signal: [205, 540],
    reeds: [{ x: 8, w: 330, base: 792 }, { x: 370, w: 352, base: 792 }, { x: 946, w: 342, base: 792 }, { x: 1316, w: 342, base: 792 }],
    open: true,
    wet: (x, y) => y < 622 || (x > 765 && x < 908),
    lamps: [{ head: [1355, 342], base: 0, road: 565 }],
    lights: [[1251, 179, 44], [1402, 267, 44], [1495, 267, 40]],
    chimneys: [],
    depth: [800, 530, 0.84],
    flood: true,
    glitter: [],
  },
}
/** Der blaue Kutter: wo es glimmt und ab welcher Höhe auf dem Steg Mia ihn erreicht. */
export const BOAT: P = [548, 226]
export const PIER_Y = 345
/** Bewohner (nur in der normalen Welt) und die Tür des Netzschuppens. */
export const FOLK = [
  { who: 'mama' as const, place: 'dorf' as PlaceId, x: 606, y: 676, h: 138 },
  { who: 'brodersen' as const, place: 'hafen' as PlaceId, x: 1236, y: 674, h: 138 },
]
/** Bedienhebel des Krans und Lage der Laufbrücke. */
export const LEVER: P = [150, 676]
export const PLANK = { from: [792, 300] as P, to: [716, 284] as P }
export const SHED: P = [474, 668]
/** Mitten im Schilf: von Schatten nicht zu sehen. */
export const inReed = (place: Place, x: number, y: number) => y > 645 && y < 788 && place.reeds.some((q) => x > q.x + 48 && x < q.x + q.w - 48)
/** Deichtor im Dorf und Stationstor im Vorland. */
export const DIKE_GATE_Y = 438
export const atStation = (x: number, y: number) => x > 1310 && y < 585
/** Weg vom Vorland zurück durchs Deichtor. */
export const onLane = (x: number) => x > 735 && x < 935
/** Leuchtfeuer auf der Mole. */
export const BEACONS = [{ at: [390, 76] as P, red: false }, { at: [1514, 64] as P, red: true }]

/** Liegt der Punkt in der Fahrfläche? */
export function inside(place: Place, x: number, y: number) {
  const w = place.walk
  let hit = false
  for (let i = 0, j = w.length - 1; i < w.length; j = i++) {
    const [xi, yi] = w[i], [xj, yj] = w[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}
export const sizeAt = (place: Place, y: number) => {
  const [low, high, min] = place.depth
  return min + (1 - min) * Math.min(1, Math.max(0, (y - high) / (low - high)))
}
