# Coming from apexcharts-card

Graphwerk reads the configuration format of `apexcharts-card` 2.x, so you can move over one card at a time. Options added in apexcharts-card 3.0 are not covered yet; the import report in the editor tells you what was not taken over. Both cards can stay installed side by side.

## Two ways

1. **Change the type.** Replace `type: custom:apexcharts-card` with `type: custom:graphwerk-card` in the YAML of the card.
2. **Import in the editor.** Add a Graphwerk card, choose **Import apexcharts-card config** at the top of the editor and paste your YAML. The editor then lists what was taken over unchanged, what was adapted and what is not supported.

## Works unchanged

For series: `entity`, `attribute`, `type`, `color`, `curve`, `stroke_width`, `opacity`, `group_by`, `statistics`, `offset`, `invert`, `extend_to`, `float_precision`, `yaxis_id`, `transform`, `data_generator`, `show.extremas`.

For the card: `graph_span`, `span`, `yaxis`, `now`, `header`, `all_series_config`, `color_list`, `update_interval`, `stacked`, and the chart types `line`, `pie` and `donut`.

## Handled differently

| apexcharts-card | Graphwerk |
| --- | --- |
| `chart_type: radialBar` | Becomes `chart_type: gauge`. |
| `color_threshold` | Colours change in steps at the thresholds instead of as a soft gradient. |
| `apex_config` | Height, legend, stacking, axis limits and dash patterns are taken over. Options that only style ApexCharts are ignored. |
| `fill_raw` | Gaps stay gaps. `group_by.fill` fills them. |
| `cache`, `update_delay`, `section_mode` | Not needed, Graphwerk does this on its own. |
| `brush`, `layout`, `time_delta`, `header_actions`, `show.datalabels` | Not supported yet. The card still loads and the editor tells you. |

## Worth changing by hand

- **Prices and forecasts.** A `data_generator` that only reads a list from one attribute can become a `data_path`, see [Prices and forecasts](data/attributes.md).
- **Two axes for unrelated values.** Consider [several charts on one time axis](display/panels.md).
- **Flat line into the future.** Like apexcharts-card, Graphwerk draws the last value on to the end of the window. In charts that reach into the future, set `extend_to: now`.
