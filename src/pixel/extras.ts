// Kapitel 1, Ausbau: Funkfrequenzen, Kran, Funkspuren, Fundstücke und Dinge zum Ansehen. Nur Daten und Regeln.
import type { PlaceId } from './scene'
import type { Flag, Line } from './story'

/** Frequenz je Funkort. Die Zahl steht jeweils irgendwo in der Welt. */
export const TUNE: Record<PlaceId, { mhz: number; flag: Flag }> = {
  dorf: { mhz: 94.5, flag: 'fDorf' }, hafen: { mhz: 98.2, flag: 'fSteg' }, deich: { mhz: 103.7, flag: 'fBoot' },
}
export const closeness = (mhz: number, target: number) => Math.max(0, 1 - Math.abs(mhz - target) / 2.6)
const WORDS = 'Mia … hörst du mich … bei Ebbe … komm … hier'.split(' ')
/** Der Funkspruch wird lesbarer, je näher die Frequenz liegt. */
export const garble = (c: number, t: number) => c >= 0.97 ? '„Mia … hörst du mich? … Bei Ebbe … komm …“'
  : WORDS.map((w, i) => (Math.abs(Math.sin(i * 12.9 + Math.floor(t * 3))) < c * 0.9 ? w : '~'.repeat(Math.min(5, w.length)))).join(' ')

// ---------- Kran: Das Getriebe ist verschlissen, er dreht nur zwei Rasten vor oder drei zurück. ----------
export const CRANE = { slots: 7, load: 5, drop: 3, fwd: 2, back: 3 }
export interface Crane { at: number; holds: boolean; done: boolean }
export const craneStart = (): Crane => ({ at: 0, holds: false, done: false })
export const canTurn = (c: Crane, by: number) => !c.done && c.at + by >= 0 && c.at + by < CRANE.slots
export function hook(c: Crane): 'gefasst' | 'abgesetzt' | 'leer' | 'falsch' {
  if (!c.holds) { if (c.at !== CRANE.load) return 'leer'; c.holds = true; return 'gefasst' }
  if (c.at !== CRANE.drop) return 'falsch'
  c.holds = false; c.done = true; return 'abgesetzt'
}

// ---------- Funkspuren: sechs freiwillige Aufnahmen von Jonas ----------
export interface Find { flag: Flag; place: PlaceId; drueben: boolean; x: number; y: number }
export const TAPES: (Find & { title: string; text: readonly string[] })[] = [
  { flag: 't1', place: 'dorf', drueben: false, x: 96, y: 806, title: 'Die vier Töne', text: ['Aufnahme eins. Die Horchstation steht angeblich seit Jahren still. Stimmt nicht.', 'Jede Nacht um zehn nach drei sendet sie vier Töne. Immer dieselben.'] },
  { flag: 't2', place: 'dorf', drueben: true, x: 1540, y: 742, title: 'Der Streit', text: ['Aufnahme zwei. Ich wollte Mama von den Tönen erzählen. Sie hat gesagt, ich soll das Ding endlich ausmachen.', 'Ich war nicht wütend auf sie. Ich hatte Angst. Das hätte ich sagen sollen.'] },
  { flag: 't3', place: 'hafen', drueben: false, x: 1572, y: 704, title: 'Das Wasser', text: ['Aufnahme drei. Ich habe die Töne zurückgespielt. Danach war die Ebbe elf Minuten zu früh.', 'Elf Minuten! Ich habe dreimal nachgemessen.'] },
  { flag: 't4', place: 'hafen', drueben: true, x: 796, y: 902, title: 'Zehn nach drei', text: ['Aufnahme vier. Es gibt ein zweites Dorf. Ich stehe gerade darin.', 'In der Kneipe ist noch gedeckt. Alle Uhren zeigen zehn nach drei.'] },
  { flag: 't5', place: 'deich', drueben: false, x: 548, y: 884, title: 'Die Sturmnacht', text: ['Aufnahme fünf. Der Sturm ist da. Wenn ich die Töne heute Nacht noch einmal spiele, schließt sich vielleicht alles wieder.', 'Mia schläft. Ich lasse ihr das Funkgerät da. Nur für den Fall.'] },
  { flag: 't6', place: 'deich', drueben: true, x: 128, y: 872, title: 'Die Antwort', text: ['Aufnahme sechs. Ich habe einen Fehler gemacht. Die Töne waren kein Signal.', 'Sie waren eine Frage. Und ich habe geantwortet.'] },
]
export const SECRET: readonly Line[] = [
  ['mia', 'Das sind alle sechs. Moment … unter dem Rauschen ist noch etwas.'],
  ['fremd', '… hallo? … Ist da jemand? … Hier ist Deichhaven …'],
  ['mia', 'Das ist nicht Jonas.'],
  ['fremd', '… wir haben Herbst 1957 … das Wasser ist weg … bitte antworten Sie …'],
  ['mia', '1957? Das ist dreißig Jahre her.'],
]

/** Teile für die Rufanlage am Stationstor. */
export const PARTS: (Find & { name: string; text: string })[] = [
  { flag: 'batt', place: 'deich', drueben: true, x: 772, y: 546, name: 'Batterie', text: 'Zwischen dem Treibholz steckt eine alte Bootsbatterie. Sie summt noch ganz leise.' },
  { flag: 'cable', place: 'deich', drueben: true, x: 1556, y: 888, name: 'Kabel', text: 'Ein langes Stück Kabel, halb im Schlick vergraben. Genau richtig.' },
]

/** Dinge zum Ansehen: kein Muss, aber manche verraten etwas. */
export const SIGHTS: { place: PlaceId; x: number; y: number; r: number; hier: string; drueben: string; flag?: Flag }[] = [
  { place: 'dorf', x: 1174, y: 676, r: 64, flag: 'zettel', hier: 'In der Telefonzelle klebt ein Zettel in Jonas’ Schrift: „Deichtor, 94,5. Nur bei Ebbe!“', drueben: 'Der Hörer baumelt am Kabel. Mia hält ihn ans Ohr. Es rauscht wie eine Muschel.' },
  { place: 'dorf', x: 1450, y: 700, r: 80, hier: 'Frau Lührs’ Kombi. Auf dem Rücksitz liegen Bücherkisten und ein Regenschirm.', drueben: 'Der Kombi steht offen. Der Schlüssel steckt, der Tacho zeigt null Kilometer.' },
  { place: 'dorf', x: 290, y: 690, r: 60, hier: 'Der windschiefe Baum. Jonas und Mia haben hier ihre Namen eingeritzt.', drueben: 'Der Baum ist kahl. Im Stamm steht nur ein einziger Name: Jonas.' },
  { place: 'hafen', x: 1318, y: 688, r: 56, hier: 'Hafenkneipe „Zum Priel“. Drinnen lacht jemand. Es riecht nach Bratkartoffeln.', drueben: 'Durch die blinde Scheibe sieht Mia gedeckte Tische. Die Wanduhr steht auf zehn nach drei.' },
  { place: 'hafen', x: 610, y: 686, r: 56, hier: 'Taue, Fässer, Bojen. Die Möwe schaut, als hätte Mia etwas zu essen dabei.', drueben: 'Die Netze sind starr wie Draht. Keine Möwe weit und breit.' },
]
