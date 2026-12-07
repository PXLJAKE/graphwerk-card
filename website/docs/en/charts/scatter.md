# Scatter

`chart_type: xy` draws the first series horizontally and the others vertically. Each dot is one moment. This shows how two values depend on each other, for example heating power against outside temperature.

- `xy_histograms: true` adds small histograms above and to the right, which show how the values are distributed.
- `xy_density: true` colours the area behind the dots by how many dots lie there. The density is drawn as cells, not as contour lines.

![Example: xy](../../assets/examples/xy.png){ width="460" }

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
