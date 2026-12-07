# Several charts on one time axis

`panel` on a series puts it into its own chart area: `1` is the top one, `2` the one below, and so on. All areas share the time axis, so zoom, pointer and tooltip move together.

This is clearer than two axes when values have little to do with each other in size, such as temperature, humidity and power.

![Example: panels](../../assets/examples/panels.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 48h
    height: 360
    zoom: true
    now:
      show: true
    header:
      show: true
      title: Bathroom
    series:
      - entity: sensor.temperature_bath
        name: Temperature
        panel: 1
        color: '#ef4444'
      - entity: sensor.humidity_bath
        name: Humidity
        type: area
        panel: 2
        color: '#06b6d4'
      - entity: sensor.heating_power
        name: Heat pump
        type: column
        panel: 3
        color: '#f59e0b'
        group_by:
          func: avg
          duration: 1h
    ```

!!! note "Known limitation"
    Combining `panel` with your own `yaxis` ids currently draws every axis in every area. Until this is fixed, leave `yaxis` out when you use `panel`.
