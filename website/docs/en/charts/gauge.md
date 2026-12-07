# Gauge and rings

`chart_type: gauge` shows the current value as a ring. One series gives one ring with the value in the middle, several series give several rings inside each other.

`min` and `max` on a series set the start and end of its ring. Without them a ring runs from 0 to 100 for percent values, or to the next round number. With `color_threshold` the ring changes colour when the value reaches a threshold.

![Example: gauge](../../assets/examples/gauge.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    chart_type: gauge
    header:
      show: true
      title: Battery
    series:
      - entity: sensor.battery_soc
        name: Battery
        color: '#22c55e'
        color_threshold:
          - value: 0
            color: '#ef4444'
          - value: 20
            color: '#f59e0b'
          - value: 50
            color: '#22c55e'
    ```

## Several rings

![Example: rings](../../assets/examples/rings.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    chart_type: gauge
    header:
      show: true
      title: Humidity
    series:
      - entity: sensor.humidity_living
        name: Living room
      - entity: sensor.humidity_bedroom
        name: Bedroom
      - entity: sensor.humidity_bath
        name: Bathroom
    ```

`chart_type: radialBar` from apexcharts-card becomes `gauge`.
