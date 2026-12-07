# Markierungen und Vergleich

## Höchster, tiefster Wert und Durchschnitt

- `show.extremas: true` an einer Reihe markiert ihren höchsten und tiefsten Wert. `min` oder `max` markiert nur einen davon.
- `show.average: true` zeichnet eine dünne Linie am Durchschnitt der sichtbaren Werte.

## Mit einem früheren Zeitraum vergleichen

`compare` zeichnet dieselbe Reihe aus einem früheren Zeitraum darüber, blass und gestrichelt: `1d` für gestern, `7d` für letzte Woche, `30d`, `365d`.

![Beispiel: marks](../../assets/examples/marks.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 24h
    header:
      show: true
      title: Living room
      show_states: true
    series:
      - entity: sensor.temperature_living
        name: Living room
        curve: smooth
        compare: 1d
        show:
          extremas: true
          average: true
    ```

## Grenzlinien

`lines` zeichnet waagrechte Linien an festen Werten, zum Beispiel eine Preisgrenze oder die Frostgrenze. Jede Linie hat einen `value` und wahlweise ein `label`, eine `color` und eine `yaxis_id`.

```yaml
lines:
  - value: 30
    label: Grenze 30 ct
    color: "#ef4444"
```

## Die „Jetzt“-Linie

`now.show: true` zeichnet eine senkrechte Linie an der aktuellen Uhrzeit. Das hilft, wenn das Diagramm in die Zukunft reicht. `now.label` setzt einen kurzen Text an die Linie, `now.color` legt ihre Farbe fest.

## Kopfzeile

`header.show: true` zeigt eine Kopfzeile mit `header.title`. `header.show_states: true` ergänzt den aktuellen Wert jeder Reihe, und `header.colorize_states: true` färbt diese Werte wie ihre Reihe. Mit `show.in_header: false` bleibt eine Reihe aus der Kopfzeile heraus.
