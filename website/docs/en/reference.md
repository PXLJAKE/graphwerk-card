# All options

Everything can be set in the visual editor. For YAML, these are the options. Options that apexcharts-card also has keep their meaning.

## Card

| Option | What it does | Default |
| --- | --- | --- |
| `series` | The list of sensors to show, see below. | required |
| `chart_type` | `line`, `mirror`, `donut`, `pie`, `gauge`, `ranking`, `histogram`, `heatmap`, `xy` or `flow`. | `line` |
| `graph_span` | How much time the chart shows, e.g. `6h`, `24h`, `7d`. | `24h` |
| `span.start` / `span.end` | Start at the beginning (or end at the end) of the current `day`, `week`, `month`, … instead of counting back from now. |  |
| `span.offset` | Shifts the window, e.g. `-1d` for yesterday. |  |
| `header.show`, `header.title`, `header.show_states`, `header.colorize_states` | Title and current values above the chart. |  |
| `style` | Overall look: `modern`, `minimal` or `energy`. | `modern` |
| `palette` | Colour set: `modern`, `energy`, `muted`, `ocean`, `sunset`, `forest`, `pastel`, `accessible`. | from style |
| `color_list` | Your own colours in order. |  |
| `stacked` | Puts the series on top of each other. | `false` |
| `yaxis` | List of axes with `id`, `min`, `max`, `decimals`, `opposite` (right side), `show`. `min: ~0` is a soft limit: at least this range, more when the data needs it. | one axis |
| `now.show`, `now.label`, `now.color` | Vertical line at the current time. |  |
| `lines` | Horizontal limit lines: `value`, `label`, `color`, `yaxis_id`. |  |
| `zoom` | Ctrl + mouse wheel or two fingers zoom, dragging moves, double-click resets. | `false` |
| `toolbar` | Buttons for zoom in, zoom out, reset and save as image. | `false` |
| `range_buttons` | `true` for arrows to earlier periods, or a list such as `[24h, 7d, 30d]` to also switch the range. |  |
| `legend.show` | Show or hide the legend. | automatic |
| `height` | Fixed chart height in pixels. | fills the card |
| `update_interval` | How often the history is reloaded completely. New values arrive right away anyway. | `10min` |
| `all_series_config` | Options applied to every series. A series can override them. |  |
| `flow_style` | For `flow`: `bands` or `circles`. | `bands` |
| `flow_hub`, `flow_rest` | For `flow`: the label in the middle and the label for the unlisted rest. |  |
| `flow_animation` | For `flow` with circles: `false` stops the moving dots. | `true` |
| `flow_threshold` | For `flow`: values up to this size count as "nothing flows". | `0` |
| `xy_histograms`, `xy_density` | For `xy`: distribution at the edges, coloured density. | `false` |
| `locale` | Language for numbers and dates. | Home Assistant language |

## Series

| Option | What it does | Default |
| --- | --- | --- |
| `entity` | The sensor. | required |
| `attribute` | Show an attribute instead of the state. |  |
| `name`, `color`, `unit` | Name, colour and unit. | from Home Assistant |
| `type` | `line`, `area` or `column`. | `line` |
| `curve` | `straight`, `smooth` or `stepline`. | from style |
| `line_style` | `solid`, `dashed` or `dotted`. | `solid` |
| `stroke_width`, `opacity` | Line width and strength of the area fill. | from style |
| `yaxis_id` | The axis this series belongs to. | first axis |
| `panel` | Chart area: `1` is the top one, `2` the one below, and so on. | `1` |
| `group_by` | Summarise readings: `func`, `duration`, `fill`. See [Grouping and statistics](data/grouping.md). | raw values |
| `statistics` | Use long-term statistics: `type`, `period`. |  |
| `data_path` | Values from an attribute list: `attribute`, optional `time`, `value`, `multiply`. |  |
| `calc` | `moving_average`, `change`, `sum`, `integral`, `delta`, `trend`, or a list of them. |  |
| `band` | Pale band from the lowest to the highest value of each time step. | `false` |
| `compare` | Also draw the same series from earlier: `1d`, `7d`, `30d`, `365d`. |  |
| `offset` | Draw older data in the current window, e.g. `-1d`. |  |
| `color_threshold` | List of `value` and `color`: the colour changes when the value reaches a threshold. |  |
| `show.extremas` | Mark the highest and lowest value: `true`, `min` or `max`. | `false` |
| `show.average` | Thin line at the average. | `false` |
| `show.in_header`, `show.in_legend`, `show.in_chart`, `show.hidden_by_default` | Where the series appears. |  |
| `extend_to` | Draw the last value on to `end`, to `now`, or not at all (`false`). | `end` |
| `float_precision` | Decimals. | automatic |
| `invert` | Flip the sign. | `false` |
| `side` | For `mirror`: `top` or `bottom`. |  |
| `min`, `max` | For `gauge`: start and end of the ring. | 0 to 100 % or the next round number |
| `flow` | For `flow`: `in` (source) or `out` (consumer). | by sign |
| `flow_extra` | For `flow` with circles: more values in the circle. Entity ids, or objects with `entity`, `attribute`, `label`, `unit`, `float_precision`. |  |
| `transform`, `data_generator` | JavaScript as in apexcharts-card, for cases that need code. |  |

## Durations

Durations are written as a number and a unit, for example `30min`, `15m`, `6h`, `1d`, `7d`.
