# Calculations

`calc` on a series computes a new curve from the values, without a template sensor and without code.

| `calc` | What it does | Extra key |
| --- | --- | --- |
| `moving_average` | Smooths a noisy curve: the average of the last while before each point. | `window`, default `1h` |
| `change` | How fast the value changes, for example °C per hour. | `per`, default `1h` |
| `sum` | Running total of the values. | |
| `integral` | Area under the curve: W becomes Wh, kW becomes kWh. | |
| `delta` | Difference to the first value of the window. | |
| `trend` | The straight line that fits the values best. | |

Write it short (`calc: integral`), with its extra key (`calc: { type: moving_average, window: 2h }`), or as a list to chain several steps. The unit follows the calculation, for example `°C/h` or `kWh`.

To see the original and the calculated curve together, add the same sensor twice.

## Moving average

![Example: moving-average](../../assets/examples/moving-average.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 24h
    header:
      show: true
      title: House power
    series:
      - entity: sensor.house_power
        name: House
        opacity: 0.5
      - entity: sensor.house_power
        name: Average over 2 h
        calc:
          type: moving_average
          window: 2h
        stroke_width: 3
        color: '#f59e0b'
    ```

## Change per hour

![Example: change](../../assets/examples/change.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 24h
    header:
      show: true
      title: How fast the bedroom cools down
      show_states: true
    lines:
      - value: 0
    series:
      - entity: sensor.temperature_bedroom
        name: Bedroom
        type: area
        group_by:
          func: avg
          duration: 30min
        calc: change
    ```

## From power to energy

![Example: integral](../../assets/examples/integral.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 24h
    header:
      show: true
      title: Solar, last 24 hours
      show_states: true
    yaxis:
      - id: left
      - id: right
        opposite: true
    series:
      - entity: sensor.pv_power
        name: Power
        type: area
        color: '#f59e0b'
      - entity: sensor.pv_power
        name: Energy
        calc: integral
        yaxis_id: right
        color: '#8b5cf6'
    ```

## Trend line

![Example: trend](../../assets/examples/trend.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 7d
    header:
      show: true
      title: Outside temperature, 7 days
    series:
      - entity: sensor.temperature_outside
        name: Outside
        group_by:
          func: avg
          duration: 1h
      - entity: sensor.temperature_outside
        name: Trend
        calc: trend
        line_style: dashed
        extend_to: false
    ```

## When code is needed

`transform` changes every value with a line of JavaScript (`transform: "return x / 1000;"`), as in apexcharts-card. `invert: true` flips the sign without code.
