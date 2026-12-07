# Ranking

`chart_type: ranking` shows the current values as sorted bars, the largest on top. It answers questions such as "which room is warmest right now".

![Example: ranking](../../assets/examples/ranking.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    chart_type: ranking
    header:
      show: true
      title: Warmest room
    series:
      - entity: sensor.temperature_living
        name: Living room
      - entity: sensor.temperature_bedroom
        name: Bedroom
      - entity: sensor.temperature_office
        name: Office
      - entity: sensor.temperature_bath
        name: Bathroom
      - entity: sensor.temperature_outside
        name: Outside
    ```
