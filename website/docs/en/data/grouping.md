# Grouping and statistics

A sensor can deliver thousands of values per day. For long time ranges it is faster and easier to read when the values are summarised.

## group_by

`group_by` summarises the readings of a series into steps of equal length.

```yaml
series:
  - entity: sensor.outside_temperature
    group_by:
      func: avg
      duration: 1h
```

| Key | Values |
| --- | --- |
| `func` | `avg` (average), `min`, `max`, `sum`, `first`, `last`, `median`, `delta` (highest minus lowest), `diff` (last minus first). Without `func` the raw values are drawn. |
| `duration` | Length of one step, for example `15m`, `1h`, `1d`. Steps are aligned to local midnight, so `1d` means calendar days. |
| `fill` | What a step without readings shows: `last` (the previous value, default), `zero` or `null` (a gap). |

Steps that have not started yet stay empty.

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

## statistics

`statistics` reads Home Assistant's long-term statistics instead of the history. They are kept much longer than the history and are the best choice for months and years.

```yaml
graph_span: 365d
series:
  - entity: sensor.outside_temperature
    statistics:
      type: mean
      period: day
```

| Key | Values |
| --- | --- |
| `type` | `mean`, `min`, `max`, `sum`, `state`, `change` |
| `period` | `5minute`, `hour`, `day`, `week`, `month` |

Only sensors for which Home Assistant records statistics have them (sensors with a state class).

## Band from lowest to highest

`band: true` on a grouped series draws a pale band from the lowest to the highest value of each step behind the line. It needs `group_by` or `statistics` for the step size.

![Example: band](../../assets/examples/band.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 7d
    header:
      show: true
      title: Outside temperature
    series:
      - entity: sensor.temperature_outside
        name: Outside
        band: true
        curve: smooth
        group_by:
          func: avg
          duration: 6h
    ```
