# Prices and forecasts

Many integrations put a list of future values into an attribute: electricity prices for today and tomorrow, or a solar forecast. `data_path` reads such a list directly, without JavaScript.

```yaml
series:
  - entity: sensor.electricity_price
    data_path:
      attribute: prices
      multiply: 100
```

| Key | What it does |
| --- | --- |
| `attribute` | The attribute that holds the list. Dots go deeper: `forecast.today`. |
| `time` | Key of the time in each entry. Found automatically when left out. |
| `value` | Key of the value in each entry. Found automatically when left out. |
| `multiply` | Multiplies every value, for example `100` for EUR to ct or `1000` for kW to W. |

The card recognises common names for the time (`start`, `startsAt`, `start_time`, `period_start`, `datetime`, `time`, `from`, `date`, `hour`) and for the value (`value`, `price`, `total`, `pv_estimate`, `power`, `energy`).

The header of the card shows the value that is valid right now, not the first one of the list.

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

## One attribute per series

`data_path` reads one attribute. If an integration splits its values into several attributes (for example `today` and `tomorrow`), either use one series per attribute, or a `data_generator` as in apexcharts-card:

```yaml
series:
  - entity: sensor.electricity_price
    data_generator: |
      return entity.attributes.today.concat(entity.attributes.tomorrow || [])
        .map((p) => [new Date(p.startsAt).getTime(), p.total * 100]);
```

A `data_generator` is JavaScript that returns a list of `[time, value]`. It receives `entity`, `start`, `end` and `hass`.

## Showing an attribute instead of the state

`attribute` on a series draws the history of one attribute instead of the state, for example the current temperature of a climate entity.
