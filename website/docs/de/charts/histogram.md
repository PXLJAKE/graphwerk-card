# Histogramm

`chart_type: histogram` zeigt, wie lange ein Wert in welchem Bereich lag, als Anteil der Zeit. Beispiel: Zu wie viel Prozent der letzten Tage lag das Wohnzimmer zwischen 21 und 22 °C?

![Beispiel: histogram](../../assets/examples/histogram.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    chart_type: histogram
    graph_span: 7d
    header:
      show: true
      title: How warm for how long
    series:
      - entity: sensor.temperature_living
        name: Living room
      - entity: sensor.temperature_bedroom
        name: Bedroom
    ```
