// Ortsdaten der gemalten Schauplätze. Alle Angaben in Bildpunkten des Bildes (1672 × 941).
import { GLITTER } from './glitter'
export type P = readonly [number, number]
export type PlaceId = 'dorf' | 'hafen' | 'deich' | 'markt' | 'wald' | 'schrott'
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
  reeds: { x: number; w: number; base: number; top?: number }[]
  /** Im Schilf kann man sich verstecken. */
  hide?: boolean
  /** Deckung hinter hohen Dingen: Rechtecke (x0, y0, x1, y1). */
  cover?: [number, number, number, number][]
  /** Hindernisse mitten in der Fahrfläche. */
  holes?: P[][]
  /** Übergänge nach oben oder unten: Zone (x0, y0, x1, y1), Ziel, Ankunft, Blickrichtung (1 zum Betrachter, 2 weg). */
  doors?: { zone: [number, number, number, number]; to: PlaceId; at: P; look: 1 | 2 }[]
  /** Ohne Funkempfang. */
  silent?: boolean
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

export const PLACES = {
  dorf: {
    name: 'Dorfstraße',
    walk: [
      [-20, 668], [852, 668], [888, 655], [892, 560], [893, 428], [920, 428], [942, 520], [985, 640], [1018, 661],
      [1086, 661], [1112, 673], [1262, 673], [1290, 690], [1640, 690], [1700, 684], [1700, 838], [925, 838], [880, 856],
      [876, 960], [776, 960], [772, 856], [738, 838], [-20, 838],
    ],
    right: 'hafen',
    left: 'markt',
    doors: [{ zone: [760, 920, 892, 980], to: 'wald', at: [905, 62], look: 1 }],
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
    doors: [{ zone: [736, 920, 850, 980], to: 'schrott', at: [835, 62], look: 1 }],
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
    hide: true,
    wet: (x: number, y: number) => y < 622 || (x > 765 && x < 908),
    lamps: [{ head: [1355, 342], base: 0, road: 565 }],
    lights: [[1251, 179, 44], [1402, 267, 44], [1495, 267, 40]],
    chimneys: [],
    depth: [800, 530, 0.84],
    flood: true,
    glitter: [],
  },
} as unknown as Record<PlaceId, Place>
const box = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
const quiet = { signal: [0, 0] as P, silent: true, chimneys: [] as P[], flood: false, glitter: [] as P[] }
// Kapitel 2.
Object.assign(PLACES, {
  markt: {
    ...quiet,
    name: 'Marktplatz',
    walk: [[-20, 604], [1608, 604], [1612, 662], [1700, 662], [1700, 842], [1440, 842], [1400, 826], [960, 826], [925, 850], [920, 960], [722, 960], [718, 850], [600, 815], [430, 772], [-20, 772]],
    holes: [[[762, 716], [894, 716], [902, 738], [880, 754], [776, 754], [754, 738]]],
    right: 'dorf',
    reeds: [{ x: 750, w: 156, base: 752, top: 572 }],
    lamps: [{ head: [1426, 428], base: 0, road: 650 }],
    lights: [
      [190, 500, 60], [382, 500, 60], [290, 510, 40], [187, 368, 34], [285, 368, 34], [385, 368, 34], [556, 520, 60], [640, 520, 40], [702, 495, 30], [590, 340, 36],
      [828, 425, 50], [930, 425, 50], [1127, 430, 44], [1132, 240, 40], [1515, 510, 50], [125, 897, 36], [248, 910, 30], [205, 128, 16], [790, 128, 14], [900, 128, 14],
    ],
    chimneys: [[143, 165], [420, 170], [648, 210], [75, 718]],
    depth: [604, 603, 1],
  },
  wald: {
    ...quiet,
    name: 'Krähenholz',
    walk: [
      [815, -20], [985, -20], [1010, 100], [950, 200], [985, 300], [1010, 400], [1000, 470], [1040, 505], [1190, 520], [1240, 560], [1330, 595], [1560, 610], [1590, 640], [1575, 700],
      [1480, 760], [1300, 800], [900, 850], [400, 800], [250, 770], [110, 730], [100, 680], [150, 620], [290, 585], [420, 560], [560, 535], [650, 530], [760, 510], [850, 470],
      [880, 400], [875, 300], [855, 200], [835, 100],
    ],
    doors: [{ zone: [790, -40, 1030, 14], to: 'dorf', at: [826, 892], look: 2 }],
    reeds: [],
    wet: () => false,
    lamps: [],
    lights: [[673, 225, 64], [502, 222, 36], [612, 520, 56]],
    depth: [520, 0, 0.6],
  },
  schrott: {
    ...quiet,
    name: 'Schrottplatz',
    cover: [[200, 222, 680, 301], [985, 222, 1460, 307], [155, 535, 670, 627], [960, 535, 1525, 627]],
    walk: [[750, -20], [920, -20], [925, 215], [1635, 215], [1635, 800], [70, 800], [70, 210], [745, 205]],
    holes: [box(175, 300, 700, 400), box(960, 306, 1480, 400), box(132, 626, 688, 748), box(937, 626, 1546, 752)],
    doors: [{ zone: [730, -40, 940, 14], to: 'hafen', at: [793, 892], look: 2 }],
    reeds: [{ x: 162, w: 550, base: 398, top: 212 }, { x: 948, w: 544, base: 398, top: 202 }, { x: 122, w: 576, base: 746, top: 552 }, { x: 926, w: 632, base: 750, top: 538 }],
    lamps: [{ head: [1198, 90], base: 0, road: 215 }],
    lights: [[1385, 130, 70], [1503, 135, 30]],
    depth: [800, 799, 1],
  },
} satisfies Partial<Record<PlaceId, Place>>)

/** Der blaue Kutter: wo es glimmt und ab welcher Höhe auf dem Steg Mia ihn erreicht. */
export const BOAT: P = [548, 226]
export const PIER_Y = 345
/** Bewohner (nur in der normalen Welt) und die Tür des Netzschuppens. */
export const FOLK = [
  { who: 'mama' as const, place: 'dorf' as PlaceId, x: 606, y: 676, h: 138 },
  { who: 'brodersen' as const, place: 'hafen' as PlaceId, x: 1236, y: 674, h: 138 },
  { who: 'luehrs' as const, place: 'markt' as PlaceId, x: 352, y: 618, h: 138 },
  { who: 'hinnerk' as const, place: 'schrott' as PlaceId, x: 1572, y: 246, h: 138 },
]
/** Bedienhebel des Krans und Lage der Laufbrücke. */
export const LEVER: P = [150, 676]
export const PLANK = { from: [792, 300] as P, to: [716, 284] as P }
export const SHED: P = [474, 668]
/** Mitten im Schilf: von Schatten nicht zu sehen. */
export const inReed = (place: Place, x: number, y: number) => !!place.cover?.some((c) => x > c[0] && x < c[2] && y > c[1] && y < c[3]) || !!place.hide && y > 645 && y < 788 && place.reeds.some((q) => x > q.x + 48 && x < q.x + q.w - 48)
/** Deichtor im Dorf und Stationstor im Vorland. */
export const DIKE_GATE_Y = 438
export const atStation = (x: number, y: number) => x > 1310 && y < 585
/** Weg vom Vorland zurück durchs Deichtor. */
export const onLane = (x: number) => x > 735 && x < 935
/** Leuchtfeuer auf der Mole. */
export const BEACONS = [{ at: [390, 76] as P, red: false }, { at: [1514, 64] as P, red: true }]

/** Liegt der Punkt in der Fahrfläche? */
export function inside(place: Place, x: number, y: number) {
  return within(place.walk, x, y) && !place.holes?.some((h) => within(h, x, y))
}
function within(w: readonly P[], x: number, y: number) {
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
