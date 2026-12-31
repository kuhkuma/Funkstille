import type { CharId, Save, WorldId } from '../core/types'
import { BEACONS, DISHES, HIDES, P } from '../world/layout'

/** Was Handlungsskripte dürfen. Die Spielklasse setzt das um. */
export interface Api {
  s: Save
  stepId: string
  ebbe: boolean
  has(flag: string): boolean
  flag(flag: string): void
  count(item: string): number
  give(item: string, n?: number): void
  take(item: string, n?: number): boolean
  note(id: string): void
  noted(id: string): boolean
  say(key: string, then?: () => void): void
  toast(text: string): void
  open(panel: string, arg?: number): void
  cross(): void
  hide(x: number, z: number): void
  setChar(c: CharId): void
}
type XZ = [number, number] | number[]
export interface Step {
  id: string
  done: (a: Api) => boolean
  at?: XZ
  world?: WorldId
  enter?: (a: Api) => void
}
export interface Spot {
  id: string
  at: XZ
  r?: number
  world?: WorldId
  label: string
  auto?: boolean
  gem?: number
  show?: (a: Api) => boolean
  use: (a: Api) => void
}
export interface Npc {
  id: string
  at: XZ
  yaw?: number
  tint: number
  scale?: number
  world: WorldId
  show?: (a: Api) => boolean
}

export const DISH_GOAL = [0, 4, 6]
export const DISH_START = [2, 7, 1]
const allFires = (a: Api) => [0, 1, 2].every((i) => a.has('feuer' + i))
const jonasAt: XZ = [136.5, -111.5]
const schalter: XZ = [139.6, -111.4]

export const STEPS: Step[] = [
  { id: 'k1_mama', done: (a) => a.has('mama'), at: [-58, -4.5], enter: (a) => a.say('intro') },
  { id: 'k1_rad', done: (a) => a.has('bande'), at: P.baumhaus },
  { id: 'k1_funk', done: (a) => a.has('r_jonas1'), at: P.baumhaus },
  { id: 'k1_spur', done: (a) => a.has('rad'), at: P.deichRad },
  { id: 'k1_hafen', done: (a) => a.has('lichter'), at: P.hafen },
  { id: 'k1_pinnwand', done: (a) => a.noted('schluss_watt'), at: P.pinnwand },
  { id: 'k2_teile', done: (a) => a.has('up_antenne') || (a.count('draht') >= 2 && a.count('antenne') >= 1), at: P.schrottTor, enter: (a) => a.say('k2_start') },
  { id: 'k2_bauen', done: (a) => a.has('up_antenne'), at: P.baumhaus },
  { id: 'k2_signal', done: (a) => a.has('r_watt'), enter: (a) => a.say('antenne_fertig') },
  { id: 'k2_tor', done: (a) => a.has('tor_offen'), at: P.pfahlkreis },
  { id: 'k2_rueber', done: (a) => a.has('war_drueben'), at: P.pfahlkreis },
  { id: 'k2_stimme', done: (a) => a.has('r_jonas2'), world: 'drueben' },
  { id: 'k2_schule', done: (a) => a.has('schulzettel'), at: P.schulTuer, world: 'drueben' },
  { id: 'k2_zurueck', done: (a) => a.s.world === 'hier', at: P.pfahlkreis, world: 'drueben' },
  { id: 'k3_svenja', done: (a) => a.has('auto'), at: [-25, 99], enter: (a) => a.say('k2_ende') },
  { id: 'k3_schluessel', done: (a) => a.has('luehrs'), at: [23, 9] },
  { id: 'k3_lichtung', done: (a) => a.count('schluessel') > 0 || a.has('schule_offen'), at: P.lichtung },
  { id: 'k3_tuer', done: (a) => a.has('schule_offen'), at: P.schulTuer },
  { id: 'k3_drueben', done: (a) => a.has('rucksack'), at: P.schulTuer, world: 'drueben' },
  { id: 'k3_hinweise', done: (a) => a.noted('logbuch') && a.noted('zeitung') && a.noted('protokoll'), at: P.hafen },
  { id: 'k3_station', done: (a) => a.has('station_tor'), at: P.stationTor },
  { id: 'k3_schuesseln', done: (a) => a.has('schuesseln'), at: P.station },
  { id: 'k4_siel', done: (a) => a.has('siel_zu'), at: P.sieltor, enter: (a) => a.say('k4_start') },
  { id: 'k4_feuer', done: allFires, at: BEACONS[1] },
  { id: 'k4_jonas', done: (a) => a.has('jonas_dabei'), at: jonasAt, world: 'drueben' },
  { id: 'k4_heim', done: (a) => a.has('jonas_fest'), at: P.pfahlkreis, world: 'drueben' },
  { id: 'k5_plan', done: (a) => a.noted('schluss_plan'), at: P.pinnwand },
  { id: 'k5_tobi', done: (a) => a.has('tobi_wartet'), at: schalter, enter: (a) => a.say('plan') },
  { id: 'k5_sicherung', done: (a) => a.has('sicherung'), at: schalter, world: 'drueben' },
  { id: 'k5_zeichen', done: (a) => a.has('station_aus'), world: 'drueben' },
  { id: 'k5_lauf', done: (a) => a.has('ende'), at: P.pfahlkreis, world: 'drueben' },
  { id: 'ende', done: () => false },
]
export const chapterOf = (step: number) => (STEPS[step].id === 'ende' ? 6 : +STEPS[step].id[1])

export const LINKS: [string, string, string][] = [
  ['stimme', 'lichter', 'schluss_watt'],
  ['rad', 'lichter', 'schluss_nacht'],
  ['protokoll', 'festgehalten', 'schluss_plan'],
]
export const RECIPES: { id: string; needs: Record<string, number> }[] = [
  { id: 'up_antenne', needs: { draht: 2, antenne: 1 } },
  { id: 'up_verstaerker', needs: { batterie: 2, draht: 1 } },
  { id: 'up_reifen', needs: { flickzeug: 2 } },
  { id: 'up_dynamo', needs: { batterie: 1, draht: 1 } },
]
export const PARKING: { id: string; zone: string; at: XZ }[] = [
  { id: 'wald', zone: 'wald', at: [5, 52] },
  { id: 'stadtkern', zone: 'stadtkern', at: [5.5, -44] },
  { id: 'hafen', zone: 'hafen', at: [-105, -46] },
  { id: 'schule', zone: 'schule', at: [108, 7.5] },
  { id: 'schrottplatz', zone: 'schrottplatz', at: [94, 72] },
  { id: 'horchstation', zone: 'horchstation', at: [135, -47] },
]

export interface Source {
  id: string
  at: XZ
  world: WorldId
  freq: number
  range: number
  when: (a: Api) => boolean
  on?: (a: Api) => void
}
export const SOURCES: Source[] = [
  { id: 'r_jonas1', at: P.baumhaus, world: 'hier', freq: 94.5, range: 60, when: (a) => a.stepId === 'k1_funk', on: (a) => (a.note('stimme'), a.say('stimme')) },
  { id: 'r_watt', at: P.pfahlkreis, world: 'hier', freq: 94.5, range: 150, when: (a) => a.has('up_antenne') && a.s.chapter === 2, on: (a) => (a.note('frequenz'), a.say('watt')) },
  { id: 'r_tor', at: P.pfahlkreis, world: 'hier', freq: 103, range: 45, when: (a) => a.has('r_watt') && a.ebbe && !a.has('tor_offen'), on: (a) => (a.flag('tor_offen'), a.say('tor')) },
  { id: 'r_jonas2', at: P.schulTuer, world: 'drueben', freq: 94.5, range: 115, when: (a) => a.s.chapter === 2, on: (a) => a.say('jonas2') },
  { id: 'r_station', at: P.station, world: 'hier', freq: 88.8, range: 110, when: (a) => a.s.chapter >= 3 && !a.has('station_aus') },
  {
    id: 'r_tobi', at: P.station, world: 'drueben', freq: 100, range: 90, when: (a) => a.has('sicherung'),
    on: (a) => {
      a.flag('station_aus')
      a.s.vars.endlauf = 120
      a.say('aus')
    },
  },
]

export const NPCS: Npc[] = [
  { id: 'mama', at: [-58, -4.5], yaw: -0.6, tint: 0x6f9bb8, world: 'hier' },
  { id: 'hansen', at: [5, -12.5], yaw: 0.3, tint: 0x44608a, world: 'hier' },
  { id: 'grete', at: [-22.6, -6], yaw: 1.5, tint: 0xc98aa0, world: 'hier' },
  { id: 'brodersen', at: [-106, -101], yaw: -1.4, tint: 0xe2b23c, world: 'hier' },
  { id: 'hinnerk', at: [101, 85.5], yaw: -1.2, tint: 0x7a6a4a, world: 'hier' },
  { id: 'luehrs', at: [22.6, 6], yaw: -1.5, tint: 0x8e5a8a, world: 'hier' },
  { id: 'svenja', at: [-25, 99], yaw: 0.8, tint: 0xe86a8a, scale: 0.92, world: 'hier', show: (a) => a.s.chapter >= 3 },
  { id: 'jonas', at: jonasAt, yaw: 0, tint: 0x8a5fb0, scale: 0.9, world: 'drueben', show: (a) => a.stepId === 'k4_jonas' },
]
export const jonasFollows = (s: Save) => !!s.flags.jonas_dabei && (s.world === 'drueben' || !!s.flags.ende)

/** Schatten im Drüben: Mittelpunkt, Streifradius, ab Kapitel. */
export const SHADOWS: [number, number, number, number][] = [
  [0, -48, 16, 2], [-50, -50, 14, 2], [50, -20, 14, 2], [92, 0, 11, 2], [-20, 12, 14, 2],
  [60, -56, 13, 3], [104, -58, 11, 3], [121, -105, 6, 3], [142, -124, 6, 4], [128, -78, 7, 4],
  [131, -100, 5, 5], [124, -118, 5, 5], [24, -104, 10, 5], [70, -64, 10, 5],
]

const pick = (id: string, item: string, x: number, z: number, world: WorldId = 'hier', show?: (a: Api) => boolean): Spot => ({
  id, at: [x, z], r: 1.5, world, label: 'nehmen', gem: { batterie: 0xffd23f, draht: 0xff8a3d, flickzeug: 0x6fd08c, antenne: 0x7fd4ff }[item],
  show: (a) => !a.has(id) && (!show || show(a)),
  use: (a) => {
    a.flag(id)
    a.give(item)
    if (id === 'p_antenne') a.say('nische')
  },
})

export const SPOTS: Spot[] = [
  { id: 'mama', at: [-58, -4.5], label: 'reden', world: 'hier', use: (a) => (a.has('mama') ? a.say('mama2') : (a.flag('mama'), a.say('mama'))) },
  { id: 'ankunft', at: P.baumhaus, r: 9, auto: true, label: '', world: 'hier', show: (a) => a.stepId === 'k1_rad', use: (a) => (a.flag('bande'), a.say('bande')) },
  { id: 'pinnwand', at: P.pinnwand, r: 2.4, label: 'pinnwand', world: 'hier', show: (a) => a.has('bande'), use: (a) => a.open('pinnwand') },
  { id: 'werkbank', at: [-34.5, 106.5], r: 2.2, label: 'werkbank', world: 'hier', show: (a) => a.has('bande'), use: (a) => a.open('werkbank') },
  { id: 'lager', at: [-33, 100.5], r: 2.2, label: 'lager', world: 'hier', use: (a) => a.open('lager') },
  { id: 'jonas_rad', at: P.deichRad, r: 2.6, label: 'ansehen', world: 'hier', show: (a) => a.has('r_jonas1') && !a.has('rad'), use: (a) => (a.flag('rad'), a.note('rad'), a.give('lampe'), a.say('rad')) },
  {
    id: 'brodersen', at: [-106, -101], label: 'reden', world: 'hier',
    use: (a) => {
      if (a.s.chapter >= 3 && !a.noted('logbuch')) (a.note('logbuch'), a.say('brodersen3'))
      else if (a.has('rad') && !a.has('lichter')) (a.flag('lichter'), a.note('lichter'), a.say('brodersen1'))
      else a.say('brodersen2')
    },
  },
  { id: 'hinnerk', at: [101, 85.5], label: 'reden', world: 'hier', use: (a) => a.say('hinnerk') },
  { id: 'hansen', at: [5, -12.5], label: 'reden', world: 'hier', use: (a) => a.say('hansen') },
  { id: 'grete', at: [-22.6, -6], label: 'reden', world: 'hier', use: (a) => (a.has('grete') ? a.say('grete2') : (a.flag('grete'), a.give('batterie'), a.say('grete1'))) },
  {
    id: 'luehrs', at: [22.6, 6], label: 'reden', world: 'hier',
    use: (a) => {
      if (a.s.chapter < 3) a.say('luehrs0')
      else if (!a.has('luehrs')) (a.flag('luehrs'), a.note('zeitung'), a.say('luehrs1'))
      else a.say('luehrs2')
    },
  },
  { id: 'schrott_riegel', at: [106.2, 89], r: 1.9, label: 'riegel', world: 'hier', show: (a) => !a.has('schrott_tor'), use: (a) => (a.flag('schrott_tor'), a.say('schrott_tor')) },
  { id: 'station_riegel', at: [130, -95.2], r: 1.9, label: 'riegel', show: (a) => !a.has('station_tor'), use: (a) => (a.flag('station_tor'), a.say('station_tor')) },
  {
    id: 'pfahlkreis', at: P.pfahlkreis, r: 3.4, label: 'durchgang', show: (a) => a.has('tor_offen'),
    use: (a) => {
      if (a.s.world === 'drueben' && a.has('jonas_dabei') && !a.has('jonas_fest')) return (a.flag('jonas_fest'), a.note('festgehalten'), a.say('fest'))
      if (a.s.world === 'hier' && !a.ebbe) return a.toast('torZu')
      a.cross()
    },
  },
  { id: 'schatten_tut', at: [0, -62], r: 16, auto: true, label: '', world: 'drueben', show: (a) => !a.has('schatten_tut'), use: (a) => (a.flag('schatten_tut'), a.note('schatten'), a.say('schatten')) },
  {
    id: 'schule_d', at: P.schulTuer, r: 2.4, label: 'tuer', world: 'drueben',
    use: (a) => {
      if (!a.has('schule_offen')) {
        if (a.has('schulzettel')) return a.toast('gate')
        a.flag('schulzettel')
        a.note('schulzettel')
        a.note('spiegel')
        a.say('schule_zu')
      } else if (!a.has('rucksack')) (a.flag('rucksack'), a.note('protokoll'), a.say('rucksack'))
    },
  },
  {
    id: 'schule_h', at: P.schulTuer, r: 2.4, label: 'tuer', world: 'hier', show: (a) => a.s.chapter >= 3 && !a.has('schule_offen'),
    use: (a) => (a.count('schluessel') ? (a.flag('schule_offen'), a.say('schule_auf')) : a.toast('gate')),
  },
  { id: 'svenja', at: [-25, 99], label: 'reden', world: 'hier', show: (a) => a.s.chapter >= 3, use: (a) => (a.has('auto') ? a.open('reise') : (a.flag('auto'), a.say('svenja'))) },
  { id: 'baum', at: P.lichtung, r: 2.6, label: 'baum', world: 'hier', show: (a) => a.has('luehrs') && !a.has('baum'), use: (a) => (a.flag('baum'), a.give('schluessel'), a.say('lichtung')) },
  ...DISHES.map((d, i): Spot => ({
    id: 'dish' + i, at: [d[0] + (i === 2 ? -2.6 : 2.6), d[1] + 1], r: 2.2, label: 'schuessel', world: 'hier',
    show: (a) => a.s.chapter >= 3 && !a.has('schuesseln'), use: (a) => a.open('dish', i),
  })),
  {
    id: 'sieltor', at: [P.sieltor[0] - 2.6, P.sieltor[1]], r: 2.6, label: 'kurbel', world: 'hier', show: (a) => a.s.chapter >= 4 && !a.has('siel_zu'),
    use: (a) => {
      if (a.s.char !== 'tobi') return a.toast('nurTobi')
      if (!a.count('flickzeug') || !a.count('draht')) return a.toast('fehltTeil|Flickzeug, Draht')
      a.take('flickzeug')
      a.take('draht')
      a.flag('siel_zu')
      a.say('siel')
    },
  },
  ...BEACONS.map((b, i): Spot => ({
    id: 'feuer' + i, at: b, r: 2.4, label: 'feuer', world: 'hier', show: (a) => a.s.chapter >= 4 && !a.has('feuer' + i),
    use: (a) => {
      if (!a.take('batterie')) return a.toast('fehltTeil|Batterie')
      a.flag('feuer' + i)
      a.say('feuer', () => {
        if (allFires(a)) (a.note('feuer'), a.say('feuer_alle'))
      })
    },
  })),
  { id: 'jonas', at: jonasAt, label: 'reden', world: 'drueben', show: (a) => a.stepId === 'k4_jonas', use: (a) => (a.flag('jonas_dabei'), a.say('jonas')) },
  {
    id: 'schalter', at: schalter, r: 2.2, label: 'schalter', world: 'hier', show: (a) => a.stepId === 'k5_tobi',
    use: (a) => {
      if (a.s.char !== 'tobi') return a.toast('tobiMuss')
      a.flag('tobi_wartet')
      a.setChar('mia')
      a.say('tobi_wartet')
    },
  },
  { id: 'sicherung', at: schalter, r: 2.2, label: 'sicherung', world: 'drueben', show: (a) => a.stepId === 'k5_sicherung', use: (a) => (a.flag('sicherung'), a.say('sicherung')) },
  ...PARKING.map((p): Spot => ({ id: 'park_' + p.id, at: p.at, r: 3, label: 'auto', world: 'hier', show: (a) => a.has('auto'), use: (a) => a.open('reise') })),
  ...HIDES.map((h, i): Spot => ({ id: 'hide' + i, at: [h.x, h.z], r: 2.2, label: 'verstecken', world: 'drueben', use: (a) => a.hide(h.x, h.z) })),
  pick('p_draht1', 'draht', 114, 91),
  pick('p_draht2', 'draht', 133, 101),
  pick('p_draht3', 'draht', 60, -58),
  pick('p_draht4', 'draht', -128, -105),
  pick('p_draht5', 'draht', 6, 9, 'drueben'),
  pick('p_antenne', 'antenne', P.nische[0], P.nische[1]),
  pick('p_bat1', 'batterie', -65, -8),
  pick('p_bat2', 'batterie', 110, -5),
  pick('p_bat3', 'batterie', -121, -29),
  pick('p_bat4', 'batterie', -60, 82),
  pick('p_bat5', 'batterie', 146, 96),
  pick('p_bat6', 'batterie', 105, -8, 'drueben'),
  pick('p_bat7', 'batterie', -100, -60, 'drueben'),
  pick('p_bat8', 'batterie', 34, -44),
  pick('p_flick1', 'flickzeug', -88, 52),
  pick('p_flick2', 'flickzeug', 20, 19),
  pick('p_flick3', 'flickzeug', 121, 81),
  pick('p_flick4', 'flickzeug', 60, -50, 'drueben'),
]
