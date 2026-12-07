# FAQ

## Kann die apexcharts-card installiert bleiben?

Ja. Beide Karten funktionieren nebeneinander, du kannst also Karte für Karte umziehen.

## Muss ich YAML schreiben?

Nein. Alles lässt sich im visuellen Editor einstellen, und jede Option wird dort in einem Satz erklärt. YAML ist für alle da, die es lieber mögen.

## Schickt die Karte Daten irgendwohin?

Nein. Sie liest nur aus deinem eigenen Home Assistant und lädt nichts aus dem Internet. Schriften, Skripte und Diagramm-Bibliothek sind Teil der heruntergeladenen Dateien.

## Läuft sie auf einem Raspberry Pi und auf alten Tablets?

Dafür ist sie gebaut. Die Karte selbst ist etwa 25 KB groß (gzip), die Diagramm-Bibliothek wird einmal und erst geladen, wenn ein Diagramm sichtbar ist, und Diagramme außerhalb des Bildschirms werden nicht gezeichnet. Auf schwachen Tablets sollten lange Zeiträume `group_by` oder `statistics` nutzen, und die bewegten Punkte des Energieflusses lassen sich mit `flow_animation: false` ausschalten.

## Warum gibt es kein 3D-Diagramm?

3D braucht eine zweite große Bibliothek. Graphwerk soll auf kleinen Geräten leicht bleiben.

## Welche Sprachen spricht der Editor?

Deutsch und Englisch. Er folgt der Sprache deines Home-Assistant-Benutzers. Zahlen und Datum im Diagramm folgen ebenfalls dieser Sprache oder `locale`.

## Warum bewegt sich mein Energiefluss nachts nicht?

Das ist Absicht. Linien und Punkte zeigen, was in diesem Moment fließt. Fließt kein Strom, bewegt sich nichts. Tageswerte lassen sich mit `flow_extra` in den Kreisen zeigen, siehe [Energiefluss](charts/flow.md).

## Wo melde ich ein Problem oder einen Wunsch?

In den [Issues auf GitHub](https://github.com/PXLJAKE/graphwerk-card/issues). Bitte füge das YAML der Karte bei und lass private Werte weg.
