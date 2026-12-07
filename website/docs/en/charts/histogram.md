# Histogram

`chart_type: histogram` shows how long a value stayed in which range, as a share of the time. Example: for how many percent of the last days was the living room between 21 and 22 °C?

![Example: histogram](../../assets/examples/histogram.png){ width="460" }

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
