# Mirrored

`chart_type: mirror` draws the first series above the zero line and the others below it. This fits pairs such as grid import and export, or charging and discharging. The labels still show positive values.

With `side: top` or `side: bottom` on a series you decide the side yourself.

![Example: mirror](../../assets/examples/mirror.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    chart_type: mirror
    graph_span: 48h
    header:
      show: true
      title: 'Grid: import above, export below'
    all_series_config:
      type: column
      group_by:
        func: avg
        duration: 30min
    series:
      - entity: sensor.grid_import
        name: Import
        side: top
        color: '#ef4444'
      - entity: sensor.grid_export
        name: Export
        side: bottom
        color: '#22c55e'
    ```
