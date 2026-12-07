# Heatmap

`chart_type: heatmap` puts the days side by side and the hours from top to bottom. The colour shows the value of each hour. Daily patterns become visible at a glance, for example when the sun usually delivers or when the house needs the most power.

The card summarises the values per hour by itself. An hour without a new value keeps the last one, so a sensor that stays at 0 all night is not left blank.

![Example: heatmap](../../assets/examples/heatmap.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    chart_type: heatmap
    graph_span: 14d
    span:
      end: day
    header:
      show: true
      title: Solar power by hour
    series:
      - entity: sensor.pv_power
        name: Solar
        color: '#f59e0b'
    ```
