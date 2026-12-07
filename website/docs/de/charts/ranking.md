# Rangliste

`chart_type: ranking` zeigt die aktuellen Werte als sortierte Balken, der größte oben. Das beantwortet Fragen wie „welcher Raum ist gerade am wärmsten“.

![Beispiel: ranking](../../assets/examples/ranking.png){ width="460" }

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
