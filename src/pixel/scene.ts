// Ortsdaten der gemalten Dorfstraße. Alle Angaben in Bildpunkten des Bildes (1672 × 941).
export type P = readonly [number, number]
export const W = 1672
export const H = 941

/** Fläche, auf der die Räder aufsetzen dürfen: Straße, Weg zum Deich, Weg nach Süden. */
export const WALK: P[] = [
  [-20, 668], [852, 668], [888, 655], [892, 560], [893, 428], [920, 428], [942, 520], [985, 640], [1018, 661],
  [1086, 661], [1112, 673], [1262, 673], [1290, 690], [1640, 690], [1700, 684], [1700, 838], [925, 838], [880, 856],
  [876, 960], [776, 960], [772, 856], [738, 838], [-20, 838],
]
export const GATE: P = [906, 430]
export const LAMP: P = [1102, 476]
export const LAMP_BASE = 671
/** Fenster: Mitte und Lichtradius. */
export const WINDOWS: [number, number, number][] = [
  [115, 408, 46], [49, 520, 46], [153, 515, 32], [533, 422, 50], [395, 522, 52], [532, 515, 34], [689, 522, 52],
  [1181, 414, 46], [1262, 512, 38], [1581, 504, 52], [1660, 504, 40], [247, 890, 40], [1628, 868, 50], [1360, 106, 20], [1454, 156, 26], [1518, 156, 22],
]
export const CHIMNEYS: P[] = [[80, 244], [609, 247], [1109, 247], [1638, 230]]

/** Liegt der Punkt in der Fahrfläche? */
export function inside(x: number, y: number) {
  let hit = false
  for (let i = 0, j = WALK.length - 1; i < WALK.length; j = i++) {
    const [xi, yi] = WALK[i], [xj, yj] = WALK[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}
/** Weiter hinten am Deich ist Mia etwas kleiner. */
export const sizeAt = (y: number) => 0.74 + 0.26 * Math.min(1, Math.max(0, (y - 428) / 235))
