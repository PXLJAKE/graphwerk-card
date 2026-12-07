# Over time

The default chart (`chart_type: line`) shows values over time. Every series can be a line, an area or columns (`type: line`, `area` or `column`), and they can be mixed in one card.

## Lines and areas

![Example: lines](../../assets/examples/lines.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 48h
    header:
      show: true
      title: Temperatures
      show_states: true
      colorize_states: true
    all_series_config:
      curve: smooth
    series:
      - entity: sensor.temperature_living
        name: Living room
      - entity: sensor.temperature_bedroom
        name: Bedroom
      - entity: sensor.temperature_office
        name: Office
    ```

## Two axes

Sensors with very different values, such as kW and %, each get their own axis. Define the axes under `yaxis` with an `id` and point each series to one with `yaxis_id`. `opposite: true` puts an axis on the right.

![Example: two-axes](../../assets/examples/two-axes.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 24h
    span:
      start: day
    now:
      show: true
    header:
      show: true
      title: Solar and battery
      show_states: true
      colorize_states: true
    yaxis:
      - id: power
        min: 0
      - id: level
        min: 0
        max: 100
        opposite: true
    series:
      - entity: sensor.pv_power
        name: Solar
        type: area
        color: '#f59e0b'
        yaxis_id: power
        extend_to: now
      - entity: sensor.battery_soc
        name: Battery
        color: '#22c55e'
        curve: smooth
        yaxis_id: level
        extend_to: now
    ```

## Columns

Columns suit values per time step, such as prices per hour or energy per day. `group_by` decides how long one step is.

![Example: daily](../../assets/examples/daily.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 14d
    span:
      end: day
    header:
      show: true
      title: 'Outside: highest and lowest per day'
    series:
      - entity: sensor.temperature_outside
        name: Highest
        type: column
        color: '#f97316'
        group_by:
          func: max
          duration: 1d
      - entity: sensor.temperature_outside
        name: Lowest
        type: column
        color: '#3b82f6'
        group_by:
          func: min
          duration: 1d
    ```

## Stacked

`stacked: true` puts the series on top of each other, so the top edge is the sum.

![Example: stacked](../../assets/examples/stacked.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    stacked: true
    graph_span: 24h
    header:
      show: true
      title: Who uses the power
    all_series_config:
      type: column
      group_by:
        func: avg
        duration: 1h
    series:
      - entity: sensor.house_power
        name: House
      - entity: sensor.heating_power
        name: Heat pump
      - entity: sensor.wallbox_power
        name: Wallbox
    ```

## Sudden jumps

When a value jumps (a window is opened, a device switches on), the line holds the old value up to the jump instead of drawing a slope across the gap. Smooth curves do not overshoot at jumps.

![Example: jumps](../../assets/examples/jumps.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 24h
    header:
      show: true
      title: Bathroom, window opened at 10:00
    series:
      - entity: sensor.temperature_bath
        name: Bathroom
        color: '#06b6d4'
    ```
