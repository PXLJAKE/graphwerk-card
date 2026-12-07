# Berechnungen

`calc` an einer Reihe rechnet aus den Werten eine neue Kurve, ohne Template-Sensor und ohne Code.

| `calc` | Was es tut | Zusatzschlüssel |
| --- | --- | --- |
| `moving_average` | Glättet eine unruhige Kurve: der Durchschnitt der letzten Zeit vor jedem Punkt. | `window`, Standard `1h` |
| `change` | Wie schnell sich der Wert ändert, zum Beispiel °C pro Stunde. | `per`, Standard `1h` |
| `sum` | Laufende Summe der Werte. | |
| `integral` | Fläche unter der Kurve: Aus W wird Wh, aus kW wird kWh. | |
| `delta` | Unterschied zum ersten Wert des Fensters. | |
| `trend` | Die Gerade, die am besten zu den Werten passt. | |

Schreibe es kurz (`calc: integral`), mit Zusatzschlüssel (`calc: { type: moving_average, window: 2h }`) oder als Liste, um mehrere Schritte zu verketten. Die Einheit folgt der Berechnung, zum Beispiel `°C/h` oder `kWh`.

Um die ursprüngliche und die berechnete Kurve zusammen zu sehen, trage denselben Sensor zweimal ein.

## Gleitender Durchschnitt

![Beispiel: moving-average](../../assets/examples/moving-average.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 24h
    header:
      show: true
      title: House power
    series:
      - entity: sensor.house_power
        name: House
        opacity: 0.5
      - entity: sensor.house_power
        name: Average over 2 h
        calc:
          type: moving_average
          window: 2h
        stroke_width: 3
        color: '#f59e0b'
    ```

## Änderung pro Stunde

![Beispiel: change](../../assets/examples/change.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 24h
    header:
      show: true
      title: How fast the bedroom cools down
      show_states: true
    lines:
      - value: 0
    series:
      - entity: sensor.temperature_bedroom
        name: Bedroom
        type: area
        group_by:
          func: avg
          duration: 30min
        calc: change
    ```

## Von Leistung zu Energie

![Beispiel: integral](../../assets/examples/integral.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 24h
    header:
      show: true
      title: Solar, last 24 hours
      show_states: true
    yaxis:
      - id: left
      - id: right
        opposite: true
    series:
      - entity: sensor.pv_power
        name: Power
        type: area
        color: '#f59e0b'
      - entity: sensor.pv_power
        name: Energy
        calc: integral
        yaxis_id: right
        color: '#8b5cf6'
    ```

## Trendlinie

![Beispiel: trend](../../assets/examples/trend.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 7d
    header:
      show: true
      title: Outside temperature, 7 days
    series:
      - entity: sensor.temperature_outside
        name: Outside
        group_by:
          func: avg
          duration: 1h
      - entity: sensor.temperature_outside
        name: Trend
        calc: trend
        line_style: dashed
        extend_to: false
    ```

## Wenn Code nötig ist

`transform` ändert jeden Wert mit einer Zeile JavaScript (`transform: "return x / 1000;"`), wie in der apexcharts-card. `invert: true` dreht das Vorzeichen ohne Code um.
