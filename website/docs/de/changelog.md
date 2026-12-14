# Changelog

Die maßgebliche Liste ist [CHANGELOG.md](https://github.com/PXLJAKE/graphwerk-card/blob/main/CHANGELOG.md) im Repository. Releases stehen auf der [Release-Seite](https://github.com/PXLJAKE/graphwerk-card/releases). Die Einträge sind englisch.

## 0.8.0

Released 2026-12-14.

- Import understands apexcharts-card 3.0 configs: `range_selector` becomes range buttons, `compare` (true, number, `-1y`, list) one earlier period, `type: rangeArea` with statistics or grouping a min/max band, `show.chart_stats` the average line and extremas, `curve: monotoneCubic` smooth. Look-only options (`layout`, `modern_tooltip`, `downsample`, new header options) are explained and ignored; `sync`, `energy_date_selection`, timeline and candlestick are reported as not supported yet.
- JavaScript in options (`[[[ ... ]]]` and `EVAL:`) is no longer passed on as text: the option falls back to its default and the import report names it. `transform` and `data_generator` are unchanged.

- Documentation: `apexcharts-card` is no longer described as archived. The project is active again and released 3.0.0.

## 0.7.1

Released 2026-12-14.

- Security: tooltips escape names, units and colours before they are shown. A name or unit containing markup (for example from an integration or MQTT discovery) is now displayed as text and no longer runs as HTML.
- Documentation website in English and German. It is attached to every stable release as `graphwerk-docs-<version>.zip`.

## 0.7.0

Released 2026-12-07.

- Energy flow as circles: more values per circle (`flow_extra`), shown small below the live value, e.g. today's energy, the battery level, import and export. Live power and daily totals are visible at the same time.
- Energy flow: `flow_threshold` treats small values as "nothing flows", so a few watts of standby at night neither move dots nor draw a band.

## 0.6.1

Released 2026-12-07.

- README with a gallery of all chart types: every example has a picture and the YAML to copy. The pictures are generated from the example data with `node scripts/readme.cjs`.
- Heatmap: hours without a new value keep the last one instead of staying empty (solar power no longer leaves the night blank).
- Grouped values (`group_by`) are no longer repeated into hours that have not started yet.
- Energy flow as bands: name and value sit on one line, so small neighbours no longer overlap.
- Limit lines: the label stays readable on top of bars of the same colour.

## 0.6.0

Released 2026-12-07.

- Energy flow as circles (`flow_style: circles`): every source and consumer is a circle, dots travel along the lines in the direction of the flow. Dots stop for users who prefer reduced motion, with `flow_animation: false`, and while the card is off screen.
- Band from lowest to highest value (`band: true` per series), pale behind the line.
- Several chart areas below each other with a shared time axis (`panel: 2` per series): zoom, pointer and tooltip move together.
- Scatter charts (`xy`) can show the distribution at the edges (`xy_histograms`) and a coloured density behind the dots (`xy_density`).
- Toolbar (`toolbar: true`): zoom in, zoom out, reset zoom and save the chart as an image.
- All of the above can be set in the visual editor.

## 0.5.0

Released 2026-12-07.

- Calculations without code (`calc` per series): `moving_average` (smooths noisy curves), `change` (rate per hour), `sum` (running total), `integral` (area under the curve, W becomes Wh), `delta` (difference to the first value) and `trend` (best-fitting straight line). Several steps can be chained in a list. The unit follows the calculation (`°C/h`, `Wh`).
- Time range buttons (`range_buttons`): arrows page to earlier periods, and with a list such as `[24h, 7d, 30d]` the range can be switched right on the card.
- Both can be set in the visual editor.

## 0.4.0

Released 2026-12-07.

- Six new chart types, each in its own small file that is only downloaded when a card uses it:
  - `flow`: energy flow as bands from sources to consumers (solar, grid, battery, house, wallbox), with `flow: in | out` per series, `flow_hub` and `flow_rest`.
  - `gauge`: current value as a ring; several series give several rings (`min`, `max` per series). `radialBar` from apexcharts-card is taken over as `gauge`.
  - `heatmap`: days side by side, hours top to bottom, colour shows the value.
  - `histogram`: how long a value stayed in which range, in percent of the time.
  - `ranking`: current values as sorted bars.
  - `xy`: one sensor against another as a scatter plot (first series horizontal).
- All new types can be picked in the visual editor; series only show the fields that matter for the chosen type.
- Text inside charts now uses the dashboard font everywhere.

## 0.3.0

Released 2026-12-07.

- Zoom (`zoom: true`): Ctrl + mouse wheel or two fingers zoom, dragging moves, double-click resets. Plain scrolling keeps moving the dashboard.
- Limit lines (`lines`): horizontal lines with a label, e.g. a price limit or the frost point.
- Highest and lowest value in the chart (`show.extremas`, as in apexcharts-card) and an average line (`show.average`).
- Comparison (`compare: 1d`): the same series from the previous day, week, 30 days or year, pale and dashed behind the current one.
- Line style per series (`line_style: dashed | dotted`), also in the editor.
- Colour palettes (`palette`): modern, energy, muted, ocean, sunset, forest, pastel and accessible (distinguishable with colour blindness).
- All of the above can be set in the visual editor.
- Fixed: a series `offset` of `-1d` now shows the day before, as in apexcharts-card (it loaded the day after).
- Sudden jumps (e.g. a window is opened and the temperature drops) are drawn as a jump. Before, the line sloped slowly towards the jump because Home Assistant only stores values when they change.
- Smooth lines no longer swing above or below the real values around jumps.
- Editor: the style field explains that series settings (colour, line width, opacity, curve) win over the style, so imported cards change less.

## 0.2.0

Released 2026-12-06.

- Visual editor with four tabs (Data, Chart, Time range, Look) built on Home Assistant's own form fields, in German and English.
- "Import apexcharts-card config" in the editor: paste YAML, get a Graphwerk card plus a short report of what was taken over, adapted or is not supported yet.
- The editor code is only downloaded when you open the editor; dashboards stay as light as before.
- New cards start with a sensible example (a temperature or power sensor of your system).
- Cards with a fixed chart height (`height`, or `apex_config.chart.height` from apexcharts-card) now grow in the sections view instead of being cut off.
- Header and labels show `0` instead of `-0` (e.g. battery power with `return -x;`).

## 0.1.1

Released 2026-12-06.

- apexcharts-card configs from real dashboards: hex colours without `#` (`4DD0E1`) work, units with a leading space (`" W"`) are trimmed, `apex_config.chart.stacked` and `apex_config.stroke.dashArray` are taken over.
- Header values apply `transform` and `invert` like the chart (e.g. battery power with `return -x;`).
- Month change on the time axis is shown as date (`1.12.`) instead of an English month name.

## 0.1.0

Released 2026-12-06.

First stable test version, same features as 0.1.0-beta.1. Published as a stable release because the Home Assistant Marketplace (HACS) cannot install a repository whose only release is a pre-release. The visual editor follows in 0.2.0.

- HACS validation runs only after stable releases.

## 0.1.0-beta.1 - 2026-12-06

First pre-release for testing.

- New chart types: `chart_type: pie` and `donut` (current values, e.g. where the power goes right now) and `mirror` (e.g. grid import above and export below the zero line; labels stay positive, `side: top|bottom` per series). Pie code is only downloaded when a card uses it.
- Style presets via `style`: `modern` (default), `minimal` (no grid, thin lines, muted colours) and `energy` (familiar energy colours, smooth lines, rounder columns).
- apexcharts-card compatibility: existing YAML works after changing the card type (even `custom:apexcharts-card` configs are accepted). Supports `data_generator` and `transform` (expert options, JavaScript like in apexcharts-card), `color_threshold` (without the experimental switch), `color_list`, `locale`, `legend` and the common `apex_config` parts (height, legend, stroke, colours, y axis). Every other option is explained in an import report: taken over, adapted or not supported yet.
- Columns always start at zero; `group_by` fills empty buckets with the last value by default (like apexcharts-card).
- Time series charts: line, area (soft gradient), column, smooth and step curves, stacking, several y axes with soft limits (`~40`), "now" line, `extend_to`, legend and header with current values. Values from price and forecast lists show the price valid right now. Charts follow the Home Assistant theme (light and dark), are only drawn when visible and redraw at most once per second.
- Data layer: history, long-term statistics and time series from attributes (e.g. electricity prices, PV forecasts) without JavaScript; grouping (avg, min, max, sum, median, delta, diff), time windows like apexcharts-card (`graph_span`, `span`, `offset`), shared cache so cards with the same sensor load it only once.
- README with installation, examples and screenshots (example data).
- Project scaffold: build, lint, tests, CI with bundle size budget, HACS validation and release workflow.
