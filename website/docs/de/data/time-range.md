# Zeitraum

Drei Optionen legen fest, welchen Zeitraum das Diagramm zeigt.

| Option | Was sie tut |
| --- | --- |
| `graph_span` | Wie viel Zeit das Diagramm zeigt, zum Beispiel `6h`, `24h`, `7d`. Standard: `24h`. |
| `span.start` | Beginnt am Anfang des aktuellen Tags (`day`), der Woche (`week`), des Monats (`month`) und so weiter und zeigt von dort `graph_span`. |
| `span.end` | Endet am Ende der aktuellen Einheit und zeigt `graph_span` bis dorthin. |
| `span.offset` | Verschiebt das Fenster, zum Beispiel `-1d` für gestern oder `+1d` für morgen. |

Ohne `span` zeigt das Diagramm die letzten `graph_span` bis jetzt.

## Heute ab Mitternacht, mit Zukunft

`span.start: day` mit `graph_span: 24h` zeigt den ganzen heutigen Tag. Der Teil nach „jetzt“ bleibt frei für Prognosen, und `now.show: true` zeichnet eine Linie an der aktuellen Uhrzeit.

```yaml
graph_span: 24h
span:
  start: day
now:
  show: true
```

## Wie weit der letzte Wert gezeichnet wird

Ein Sensor meldet nur, wenn sich sein Wert ändert. Darum wird der letzte Wert standardmäßig bis zum Ende des Fensters weitergezeichnet (`extend_to: end`). In einem Fenster, das in die Zukunft reicht, sieht das wie eine flache Linie nach „jetzt“ aus. Setze an der Reihe `extend_to: now`, um an der aktuellen Uhrzeit aufzuhören, oder `extend_to: false`, um nach dem letzten Wert nichts mehr zu zeichnen.

## Blättern und Umschalten auf der Karte

`range_buttons: true` zeigt Pfeile, mit denen du zu früheren Zeiträumen blätterst. Mit einer Liste wie `[24h, 7d, 30d]` lässt sich der Zeitraum auch auf der Karte umschalten. Siehe [Knöpfe und Zoom](../display/controls.md).
