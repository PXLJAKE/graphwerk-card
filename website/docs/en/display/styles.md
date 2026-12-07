# Styles and colours

## Style

`style` changes the overall look of the chart: `modern` (default), `minimal` or `energy`.

![Example: style-minimal](../../assets/examples/style-minimal.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    style: minimal
    graph_span: 48h
    header:
      show: true
      title: Style minimal
    series:
      - entity: sensor.temperature_living
        name: Living room
      - entity: sensor.temperature_bedroom
        name: Bedroom
      - entity: sensor.temperature_office
        name: Office
    ```

![Example: style-energy](../../assets/examples/style-energy.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    style: energy
    graph_span: 24h
    header:
      show: true
      title: Style energy
    series:
      - entity: sensor.pv_power
        name: Solar
        type: area
      - entity: sensor.house_power
        name: House
        type: area
    ```

## Colours

- `palette` picks a ready-made colour set: `modern`, `energy`, `muted`, `ocean`, `sunset`, `forest`, `pastel` or `accessible`.
- `color_list` sets your own colours in order.
- `color` on a series sets the colour of that series.

Settings on a series win over the style. If a style seems to change nothing, the series has its own `color`, `curve` or `stroke_width`.

## Lines

`line_style` draws a line `solid`, `dashed` or `dotted`. `curve` chooses between `straight`, `smooth` and `stepline`, `stroke_width` sets the width and `opacity` the strength of an area fill.

![Example: line-styles](../../assets/examples/line-styles.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 48h
    palette: sunset
    header:
      show: true
      title: Palette sunset
    all_series_config:
      curve: smooth
    series:
      - entity: sensor.temperature_living
        name: Solid
      - entity: sensor.temperature_office
        name: Dashed
        line_style: dashed
      - entity: sensor.temperature_bedroom
        name: Dotted
        line_style: dotted
    ```

## Colour by value

`color_threshold` changes the colour of a series when the value reaches a threshold, for example green for cheap and red for expensive prices. The colour changes in steps at the thresholds.

![Example: prices](../../assets/examples/prices.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 48h
    span:
      start: day
    now:
      show: true
      label: now
    header:
      show: true
      title: Electricity price
      show_states: true
    lines:
      - value: 30
        label: limit 30 ct
        color: '#ef4444'
    series:
      - entity: sensor.electricity_price
        unit: ct/kWh
        float_precision: 1
        name: Price
        type: column
        color: '#22c55e'
        color_threshold:
          - value: 26
            color: '#f59e0b'
          - value: 30
            color: '#ef4444'
        data_path:
          attribute: prices
          multiply: 100
        group_by:
          func: avg
          duration: 1h
        show:
          in_header: before_now
    ```

## Theme

The card takes text, grid and background colours from your Home Assistant theme and follows light and dark mode.
