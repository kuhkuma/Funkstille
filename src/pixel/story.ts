// Kapitel 1: Gespräche, Ziele und Notizbuch. Nur Daten und Regeln, keine Darstellung.
export type Who = 'mia' | 'mama' | 'brodersen' | 'jonas' | 'tobi'
export type Line = readonly [Who, string]
export const NAMES: Record<Who, string> = { mia: 'Mia', mama: 'Mama', brodersen: 'Hafenmeister Brodersen', jonas: 'Jonas, im Funk', tobi: 'Tobi, im Funk' }
export const FLAGS = ['mama', 'sawBoat', 'locked', 'asked', 'shed', 'lamp', 'key', 'coil', 'contact', 'shadow', 'tobi'] as const
export type Flag = (typeof FLAGS)[number]
export type Facts = Record<Flag, boolean> & { visits: number }
export const fresh = (): Facts => ({ ...(Object.fromEntries(FLAGS.map((f) => [f, false])) as Record<Flag, boolean>), visits: 0 })

export const TALK = {
  mamaFirst: [
    ['mama', 'Mia! Es wird gleich dunkel. Bleib bitte in der Nähe.'],
    ['mia', 'Hast du was von Jonas gehört?'],
    ['mama', 'Nein. Alle sagen, er ist abgehauen. Nach unserem Streit …'],
    ['mia', 'Jonas haut nicht ab. Und schon gar nicht ohne sein Funkgerät.'],
    ['mama', 'Das Ding rauscht seit der Sturmnacht. Nimm es ruhig mit.'],
  ],
  mamaLater: [['mama', 'Pass auf dich auf. Und sei vom Deich weg, bevor die Flut kommt.']],
  mamaEnd: [['mama', 'Du siehst aus, als hättest du ein Gespenst gesehen.'], ['mia', 'So was Ähnliches.']],
  brodersenFirst: [
    ['brodersen', 'Moin, Deern. Bei dem Nebel noch auf dem Rad?'],
    ['mia', 'Haben Sie Jonas gesehen?'],
    ['brodersen', 'Ihn nicht. Aber in der Sturmnacht war Licht im Watt. Mitten in der Ebbe, wo keiner was verloren hat.'],
    ['brodersen', 'Und am Deichtor spielt seitdem jeder Funk verrückt.'],
  ],
  brodersenAsk: [
    ['mia', 'Ich muss ins Steuerhaus vom blauen Kutter.'],
    ['brodersen', 'So, so. Den Schlüssel hab ich. Aber erst will ich meine Öllampe wieder.'],
    ['brodersen', 'Die hängt im Netzschuppen, links vom Steg. Seit dem Sturm klemmt da die Tür.'],
  ],
  brodersenWait: [['brodersen', 'Der Netzschuppen, links vom Steg. Mit Kraft geht die Tür nicht auf, das hab ich versucht.']],
  brodersenKey: [
    ['brodersen', 'Meine Lampe! Wie hast du denn die Tür aufgekriegt?'],
    ['mia', 'Von der anderen Seite.'],
    ['brodersen', 'Hm. Hier, der Schlüssel. Und die Lampe behältst du. Manchmal ist es klug, ein Licht stehen zu lassen und selbst woanders zu sein.'],
    ['brodersen', 'Noch was. In meinem Logbuch steht: Die erste Schüssel der Station zeigte immer aufs offene Meer. Keiner weiß, warum.'],
  ],
  brodersenLater: [['brodersen', 'Wenn das Wasser geht, geh nicht hinterher. Alte Hafenregel.']],
  jonasFirst: [
    ['jonas', 'Mia? … Ich höre dich kaum … hier ist alles leer. Das Wasser ist weg …'],
    ['mia', 'Jonas! Wo bist du?'],
    ['jonas', '… du brauchst eine stärkere Spule … auf dem blauen Kutter im Hafen …'],
  ],
  jonasClear: [
    ['jonas', 'Mia! Jetzt höre ich dich klar.'],
    ['mia', 'Wo steckst du?'],
    ['jonas', 'In der Horchstation hinterm Deich. Aber auf dieser Seite. Ich komme nicht raus.'],
    ['mia', 'Ich hole dich.'],
    ['jonas', 'Dann komm durchs Deichtor. Und sei leise, wenn du drüben bist.'],
  ],
  shadows: [
    ['jonas', 'Mia, halt an. Siehst du sie? Die Schatten.'],
    ['jonas', 'Sie sehen schlecht, aber Licht zieht sie an. Mach die Lampe aus und versteck dich im Schilf.'],
    ['jonas', 'Oder stell ein Licht irgendwo hin. Dann laufen sie zu dem.'],
  ],
  ending: [
    ['mia', 'Jonas! Ich bin am Tor!'],
    ['jonas', 'Der Riegel sitzt ganz oben. Den erreichst du nicht. Und das Schloss ist auf deiner Seite zu.'],
    ['mia', 'Dann finde ich jemanden, der klettern kann. Und jemanden für das Schloss.'],
    ['tobi', 'Äh … hallo? Hier ist Tobi. Ich hab alles mitgehört.'],
    ['tobi', 'Allein schaffst du das nie. Komm morgen zum Baumhaus. Ich bringe die anderen mit.'],
  ],
} satisfies Record<string, readonly Line[]>

export function goal(f: Facts, drueben: boolean) {
  if (f.tobi) return 'Kapitel 1 geschafft. Fortsetzung folgt.'
  if (f.contact) return drueben ? 'Schleich zum Tor der Horchstation.' : 'Fahr durchs Deichtor. Zu Jonas geht es nur im Drüben.'
  if (f.coil) return 'Funke vom Ende des Stegs.'
  if (f.visits) {
    if (f.key) return drueben ? 'Hol die Spule vom blauen Kutter.' : 'Wechsle am Stegende ins Drüben und geh zum Kutter.'
    if (f.lamp) return 'Bring Brodersen seine Öllampe.'
    if (f.shed) return drueben ? 'Wechsle zurück und sieh im Netzschuppen nach.' : 'Hol die Öllampe aus dem Netzschuppen.'
    if (f.asked) return 'Öffne den Netzschuppen. Vielleicht von der anderen Seite?'
    if (f.locked) return 'Frag Hafenmeister Brodersen nach dem Schlüssel.'
    return 'Such im Hafen den blauen Kutter.'
  }
  return f.mama ? 'Folge dem Funksignal.' : 'Sprich mit Mama vor dem Haus.'
}
export function items(f: Facts): [string, string][] {
  const list: [string, string][] = [['Jonas’ Funkgerät', f.coil ? 'Mit der neuen Spule reicht es bis zur Horchstation.' : 'Rauscht seit der Sturmnacht.']]
  if (f.lamp) list.push(['Öllampe', f.key ? 'Brodersen hat sie Mia geschenkt. Lockt Schatten an.' : 'Gehört Hafenmeister Brodersen.'])
  if (f.key) list.push(['Kutterschlüssel', 'Für das Steuerhaus des blauen Kutters.'])
  if (f.coil) list.push(['Funkspule', 'Vom blauen Kutter, aus dem Drüben.'])
  return list
}
export function notes(f: Facts): [string, string][] {
  const all: [boolean, string, string][] = [
    [f.mama, 'Jonas ist weg', 'Alle glauben, er ist nach dem Streit abgehauen. Aber sein Funkgerät hat er dagelassen.'],
    [f.visits > 0, 'Das Drüben', 'Dasselbe Dorf, nur leer und grau. Es geht nur bei Ebbe hinüber. Kommt die Flut, ist Mia wieder zurück.'],
    [f.visits > 0, 'Die Spule', 'Jonas: „Auf dem blauen Kutter im Hafen.“ Im Drüben liegt der Hafen trocken. Auch am Stegende klappt der Wechsel.'],
    [f.locked, 'Das Steuerhaus', 'Abgeschlossen. Am Schloss hängt ein Schild: Hafenmeister.'],
    [f.asked, 'Brodersens Öllampe', 'Sie hängt im Netzschuppen. Die Tür klemmt, mit Kraft geht sie nicht auf.'],
    [f.shed, 'Zwei Dörfer, ein Schloss', 'Was Mia auf einer Seite öffnet, ist auch auf der anderen offen.'],
    [f.key, 'Aus dem Logbuch', 'In der Sturmnacht war Licht im Watt. Die erste Schüssel der Station zeigte immer aufs offene Meer.'],
    [f.contact, 'Jonas lebt', 'Er sitzt in der Horchstation fest, auf der anderen Seite.'],
    [f.shadow, 'Die Schatten', 'Sie sehen schlecht, aber Licht zieht sie an. Lampe aus, ins Schilf, oder die Öllampe als Köder abstellen.'],
    [f.tobi, 'Nicht allein', 'Der Riegel ist zu hoch, das Schloss ist zu. Tobi bringt die anderen zum Baumhaus.'],
  ]
  return all.filter(([on]) => on).map(([, a, b]) => [a, b])
}
