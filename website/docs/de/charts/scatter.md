# Punktwolke

`chart_type: xy` zeichnet die erste Reihe waagrecht und die anderen senkrecht. Jeder Punkt ist ein Zeitpunkt. So siehst du, wie zwei Werte zusammenhängen, zum Beispiel die Heizleistung und die Außentemperatur.

- `xy_histograms: true` ergänzt kleine Histogramme oben und rechts, die zeigen, wie die Werte verteilt sind.
- `xy_density: true` färbt die Fläche hinter den Punkten danach, wie viele Punkte dort liegen. Die Dichte wird als Felder gezeichnet, nicht als Höhenlinien.

![Beispiel: xy](../../assets/examples/xy.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    chart_type: xy
    graph_span: 14d
    height: 300
    xy_histograms: true
    xy_density: true
    header:
      show: true
      title: Heat pump against outside temperature
    series:
      - entity: sensor.temperature_outside
        name: Outside
      - entity: sensor.heating_power
        name: Heat pump
        color: '#ef4444'
    ```
