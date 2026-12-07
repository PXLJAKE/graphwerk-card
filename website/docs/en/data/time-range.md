# Time range

Three options decide which period the chart shows.

| Option | What it does |
| --- | --- |
| `graph_span` | How much time the chart shows, for example `6h`, `24h`, `7d`. Default: `24h`. |
| `span.start` | Start at the beginning of the current `day`, `week`, `month` and so on, and show `graph_span` from there. |
| `span.end` | End at the end of the current unit and show `graph_span` up to there. |
| `span.offset` | Shifts the window, for example `-1d` for yesterday or `+1d` for tomorrow. |

Without `span`, the chart shows the last `graph_span` up to now.

## Today from midnight, with the future

`span.start: day` with `graph_span: 24h` shows the whole of today. The part after "now" stays free for forecasts, and `now.show: true` draws a line at the current time.

```yaml
graph_span: 24h
span:
  start: day
now:
  show: true
```

## How far the last value is drawn

A sensor only reports when its value changes. By default the last value is therefore drawn on to the end of the window (`extend_to: end`). In a window that reaches into the future this looks like a flat line after "now". Set `extend_to: now` on the series to stop at the current time, or `extend_to: false` to draw nothing after the last value.

## Paging and switching on the card

`range_buttons: true` shows arrows to page to earlier periods. With a list such as `[24h, 7d, 30d]` the range can also be switched on the card. See [Buttons and zoom](../display/controls.md).
