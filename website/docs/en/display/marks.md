# Marks and comparison

## Highest, lowest and average

- `show.extremas: true` on a series marks its highest and lowest value. `min` or `max` marks only one of them.
- `show.average: true` draws a thin line at the average of the visible values.

## Compare with an earlier period

`compare` draws the same series from an earlier period on top, pale and dashed: `1d` for yesterday, `7d` for last week, `30d`, `365d`.

![Example: marks](../../assets/examples/marks.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 24h
    header:
      show: true
      title: Living room
      show_states: true
    series:
      - entity: sensor.temperature_living
        name: Living room
        curve: smooth
        compare: 1d
        show:
          extremas: true
          average: true
    ```

## Limit lines

`lines` draws horizontal lines at fixed values, for example a price limit or the frost point. Each line has a `value` and optionally a `label`, a `color` and a `yaxis_id`.

```yaml
lines:
  - value: 30
    label: limit 30 ct
    color: "#ef4444"
```

## The "now" line

`now.show: true` draws a vertical line at the current time. It is useful when the chart reaches into the future. `now.label` puts a short text at the line, `now.color` sets its colour.

## Header

`header.show: true` shows a header with `header.title`. `header.show_states: true` adds the current value of each series, and `header.colorize_states: true` colours these values like their series. With `show.in_header: false` a series is left out of the header.
