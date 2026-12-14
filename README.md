# Graphwerk

[![Release](https://img.shields.io/github/v/release/PXLJAKE/graphwerk-card)](https://github.com/PXLJAKE/graphwerk-card/releases)
[![HACS validation](https://github.com/PXLJAKE/graphwerk-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/PXLJAKE/graphwerk-card/actions/workflows/hacs.yml)
[![CI](https://github.com/PXLJAKE/graphwerk-card/actions/workflows/ci.yml/badge.svg)](https://github.com/PXLJAKE/graphwerk-card/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/PXLJAKE/graphwerk-card)](LICENSE)

Modern chart card for Home Assistant dashboards, built on [Apache ECharts](https://echarts.apache.org/).
An alternative to `apexcharts-card` that reads its configuration format: your existing YAML keeps working after changing the card type.

![Graphwerk cards in the light theme (example data)](docs/images/overview-light.png)

## What it can do

- **16 kinds of charts in one card**: lines, areas, columns, stacked, mirrored, donut, pie, gauge, rings, ranking, heatmap, histogram, scatter, energy flow as bands or as circles, and several charts below each other on one time axis
- **Past and future in one chart**: electricity prices (Tibber, Nordpool, EPEX) and solar forecasts (Solcast, Forecast.Solar) straight from attributes, no JavaScript needed
- **Calculations without code**: moving average, change per hour, running total, power to energy, trend line, band from lowest to highest
- **Marks and comparison**: highest and lowest value, average, limit lines, "now" line, the same series from yesterday or last week
- **Controls on the card**: page to earlier periods, switch the time range, zoom, save as image
- **Visual editor** in German and English, where every option is explained in one plain sentence
- **Takes over apexcharts-card configs**: change the card type or paste the YAML into the editor and get a short report of what was adapted
- **Light on resources**: the card itself is about 25 KB (gzip), ECharts and each chart type load only when a card on screen needs them, charts off screen are not drawn, cards with the same sensor share one request

![Graphwerk cards in the dark theme (example data)](docs/images/overview-dark.png)

All images on this page are drawn from example data.

**Contents:** [Installation](#installation) · [Quick start](#quick-start) · [Examples](#examples) · [Options](#options) · [Coming from apexcharts-card](#coming-from-apexcharts-card) · [Questions and answers](#questions-and-answers) · [Development](#development)

## Installation

Graphwerk is installed through HACS, which is called **Marketplace** since Home Assistant 2026.11. It needs Home Assistant 2025.1 or newer.

[![Open this repository in your Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=PXLJAKE&repository=graphwerk-card&category=plugin)

1. Click the button above, or open **HACS** (**Settings → Marketplace**), choose **Custom repositories** in the menu (⋮) and add `https://github.com/PXLJAKE/graphwerk-card` with the type **Dashboard**.
2. Search for **Graphwerk** and download it.
3. Reload the browser. The card is now in the card picker as **Graphwerk**.

Without HACS: download all `.js` files of the [latest release](https://github.com/PXLJAKE/graphwerk-card/releases/latest) into `config/www/graphwerk/` and add `/local/graphwerk/graphwerk-card.js` as a dashboard resource of the type **JavaScript module**. The files belong together, so copy all of them.

## Quick start

Add a card to your dashboard, search for **Graphwerk** and pick your sensors in the visual editor. Or in YAML:

```yaml
type: custom:graphwerk-card
header:
  title: Temperatures
  show_states: true
graph_span: 24h
series:
  - entity: sensor.living_room_temperature
    type: area
  - entity: sensor.outside_temperature
```

## Examples

Every example shows the card and the YAML behind it. Replace the entity names with your own sensors.

<!-- examples:start -->

### Lines, areas and columns

#### Lines with current values

The simplest card: one line per sensor, the current values on top.

<img src="docs/images/examples/lines.png" alt="Lines with current values (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

#### Area, line and a second axis

Sensors with very different values (kW and %) each get their own axis.

<img src="docs/images/examples/two-axes.png" alt="Area, line and a second axis (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

#### Prices today and tomorrow, coloured by value

Future values come straight from an attribute list (`data_path`), no JavaScript needed. Colours change at the thresholds, a limit line marks the personal price limit.

<img src="docs/images/examples/prices.png" alt="Prices today and tomorrow, coloured by value (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

#### Stacked

`stacked: true` puts the series on top of each other, so the upper edge is the total.

<img src="docs/images/examples/stacked.png" alt="Stacked (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

#### Mirrored

`chart_type: mirror` draws one series above the zero line and the other below, e.g. grid import and export.

<img src="docs/images/examples/mirror.png" alt="Mirrored (example data)" width="460">

<details>
<summary>YAML</summary>

```yaml
type: custom:graphwerk-card
chart_type: mirror
graph_span: 48h
header:
  show: true
  title: 'Grid: import above, export below'
all_series_config:
  type: column
  group_by:
    func: avg
    duration: 30min
series:
  - entity: sensor.grid_import
    name: Import
    side: top
    color: '#ef4444'
  - entity: sensor.grid_export
    name: Export
    side: bottom
    color: '#22c55e'
```

</details>

#### One value per day

`group_by` summarises many readings into one value per period, here the highest and lowest temperature of each day.

<img src="docs/images/examples/daily.png" alt="One value per day (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

### Energy flow

#### Energy distribution with today's totals

`flow_extra` puts more values into a circle, below the live value: today's energy, the battery level, import and export. With `flow_threshold` a few watts of standby do not count as a flow, so nothing moves when nothing really flows.

<img src="docs/images/examples/flow-details.png" alt="Energy distribution with today's totals (example data)" width="460">

<details>
<summary>YAML</summary>

```yaml
type: custom:graphwerk-card
chart_type: flow
flow_style: circles
flow_hub: Total
flow_threshold: 0.02
height: 330
header:
  show: true
  title: Energy distribution
all_series_config:
  float_precision: 1
series:
  - entity: sensor.pv_power
    name: Solar
    flow: in
    color: '#f59e0b'
    flow_extra:
      - sensor.pv_energy_today
  - entity: sensor.grid_power
    name: Grid
    color: '#ef4444'
    flow_extra:
      - entity: sensor.grid_import_today
        label: ←
      - entity: sensor.grid_export_today
        label: →
  - entity: sensor.battery_power
    name: Battery
    color: '#22c55e'
    flow_extra:
      - sensor.battery_soc
  - entity: sensor.house_power
    name: House
    flow: out
    color: '#3b82f6'
    flow_extra:
      - sensor.house_energy_today
  - entity: sensor.wallbox_power
    name: Wallbox
    flow: out
    color: '#a855f7'
```

</details>

#### Energy distribution as circles

Sources on the left, consumers on the right, the total in the middle. Dots travel in the direction of the flow; more power means a thicker line and faster dots. Sensors that change sign (grid, battery) switch sides on their own.

<img src="docs/images/examples/flow-circles.png" alt="Energy distribution as circles (example data)" width="460">

<details>
<summary>YAML</summary>

```yaml
type: custom:graphwerk-card
chart_type: flow
flow_style: circles
flow_hub: Total
height: 250
header:
  show: true
  title: Energy distribution
all_series_config:
  float_precision: 1
series:
  - entity: sensor.pv_power
    name: Solar
    flow: in
    color: '#f59e0b'
  - entity: sensor.grid_power
    name: Grid
    color: '#ef4444'
  - entity: sensor.battery_power
    name: Battery
    color: '#22c55e'
  - entity: sensor.house_power
    name: House
    flow: out
    color: '#3b82f6'
  - entity: sensor.heating_power
    name: Heat pump
    flow: out
    color: '#14b8a6'
  - entity: sensor.wallbox_power
    name: Wallbox
    flow: out
    color: '#a855f7'
```

</details>

#### Energy flow as bands

The same data as bands: the width shows the share.

<img src="docs/images/examples/flow-bands.png" alt="Energy flow as bands (example data)" width="460">

<details>
<summary>YAML</summary>

```yaml
type: custom:graphwerk-card
chart_type: flow
flow_rest: Other
header:
  show: true
  title: Energy flow
all_series_config:
  float_precision: 1
series:
  - entity: sensor.pv_power
    name: Solar
    flow: in
    color: '#f59e0b'
  - entity: sensor.grid_power
    name: Grid
    color: '#ef4444'
  - entity: sensor.battery_power
    name: Battery
    color: '#22c55e'
  - entity: sensor.house_power
    name: House
    flow: out
    color: '#3b82f6'
  - entity: sensor.heating_power
    name: Heat pump
    flow: out
    color: '#14b8a6'
  - entity: sensor.wallbox_power
    name: Wallbox
    flow: out
    color: '#a855f7'
```

</details>

#### Donut and pie

Shares right now. `chart_type: pie` is the filled variant.

<img src="docs/images/examples/donut.png" alt="Donut and pie (example data)" width="460">

<details>
<summary>YAML</summary>

```yaml
type: custom:graphwerk-card
chart_type: donut
style: energy
header:
  show: true
  title: Where the power goes
series:
  - entity: sensor.house_power
    name: House
  - entity: sensor.heating_power
    name: Heat pump
  - entity: sensor.wallbox_power
    name: Wallbox
  - entity: sensor.battery_charge
    name: Battery
```

</details>

### Current values

#### Gauge

One value as a ring. Colour thresholds work here too.

<img src="docs/images/examples/gauge.png" alt="Gauge (example data)" width="460">

<details>
<summary>YAML</summary>

```yaml
type: custom:graphwerk-card
chart_type: gauge
header:
  show: true
  title: Battery
series:
  - entity: sensor.battery_soc
    name: Battery
    color: '#22c55e'
    color_threshold:
      - value: 0
        color: '#ef4444'
      - value: 20
        color: '#f59e0b'
      - value: 50
        color: '#22c55e'
```

</details>

#### Rings

Several series in a gauge become rings inside each other.

<img src="docs/images/examples/rings.png" alt="Rings (example data)" width="460">

<details>
<summary>YAML</summary>

```yaml
type: custom:graphwerk-card
chart_type: gauge
header:
  show: true
  title: Humidity
series:
  - entity: sensor.humidity_living
    name: Living room
  - entity: sensor.humidity_bedroom
    name: Bedroom
  - entity: sensor.humidity_bath
    name: Bathroom
```

</details>

#### Ranking

Current values as sorted bars.

<img src="docs/images/examples/ranking.png" alt="Ranking (example data)" width="460">

<details>
<summary>YAML</summary>

```yaml
type: custom:graphwerk-card
chart_type: ranking
header:
  show: true
  title: Warmest room
series:
  - entity: sensor.temperature_living
    name: Living room
  - entity: sensor.temperature_bedroom
    name: Bedroom
  - entity: sensor.temperature_office
    name: Office
  - entity: sensor.temperature_bath
    name: Bathroom
  - entity: sensor.temperature_outside
    name: Outside
```

</details>

### Patterns and relations

#### Heatmap

Days side by side, hours top to bottom. Sunny and cloudy days are visible at a glance.

<img src="docs/images/examples/heatmap.png" alt="Heatmap (example data)" width="460">

<details>
<summary>YAML</summary>

```yaml
type: custom:graphwerk-card
chart_type: heatmap
graph_span: 14d
span:
  end: day
header:
  show: true
  title: Solar power by hour
series:
  - entity: sensor.pv_power
    name: Solar
    color: '#f59e0b'
```

</details>

#### Histogram

How long a value stayed in which range, in percent of the time.

<img src="docs/images/examples/histogram.png" alt="Histogram (example data)" width="460">

<details>
<summary>YAML</summary>

```yaml
type: custom:graphwerk-card
chart_type: histogram
graph_span: 7d
header:
  show: true
  title: How warm for how long
series:
  - entity: sensor.temperature_living
    name: Living room
  - entity: sensor.temperature_bedroom
    name: Bedroom
```

</details>

#### Scatter with distribution and density

One sensor against another: the first series is horizontal. `xy_histograms` adds the distribution at the edges, `xy_density` colours the areas where most dots are.

<img src="docs/images/examples/xy.png" alt="Scatter with distribution and density (example data)" width="460">

<details>
<summary>YAML</summary>

```yaml
type: custom:graphwerk-card
chart_type: xy
graph_span: 14d
height: 300
xy_histograms: true
xy_density: true
header:
  show: true
  title: Heat pump against outside temperature
series:
  - entity: sensor.temperature_outside
    name: Outside
  - entity: sensor.heating_power
    name: Heat pump
    color: '#ef4444'
```

</details>

#### Several charts, one time axis

`panel: 2` puts a series into its own chart area below. Zoom, pointer and tooltip move together.

<img src="docs/images/examples/panels.png" alt="Several charts, one time axis (example data)" width="460">

<details>
<summary>YAML</summary>

```yaml
type: custom:graphwerk-card
graph_span: 48h
height: 360
zoom: true
now:
  show: true
header:
  show: true
  title: Bathroom
series:
  - entity: sensor.temperature_bath
    name: Temperature
    panel: 1
    color: '#ef4444'
  - entity: sensor.humidity_bath
    name: Humidity
    type: area
    panel: 2
    color: '#06b6d4'
  - entity: sensor.heating_power
    name: Heat pump
    type: column
    panel: 3
    color: '#f59e0b'
    group_by:
      func: avg
      duration: 1h
```

</details>

### Calculations without code

#### Band from lowest to highest

`band: true` shows the range of each time step behind the average line.

<img src="docs/images/examples/band.png" alt="Band from lowest to highest (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

#### Moving average

Calms a noisy curve. Show both by adding the sensor twice.

<img src="docs/images/examples/moving-average.png" alt="Moving average (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

#### Change per hour

`calc: change` shows how fast a value rises or falls. The unit becomes °C/h.

<img src="docs/images/examples/change.png" alt="Change per hour (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

#### From power to energy

`calc: integral` adds up the area under the curve: kW becomes kWh.

<img src="docs/images/examples/integral.png" alt="From power to energy (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

#### Trend line

The straight line that fits the values best.

<img src="docs/images/examples/trend.png" alt="Trend line (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

### Marks, comparison and controls

#### Highest, lowest, average and yesterday

`show.extremas` marks the highest and lowest value, `show.average` draws the mean, `compare: 1d` shows the day before pale behind it.

<img src="docs/images/examples/marks.png" alt="Highest, lowest, average and yesterday (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

#### Time range buttons and toolbar

`range_buttons` adds arrows to page to earlier periods and a quick choice of the range. `toolbar: true` adds zoom in, zoom out, reset and save as image.

<img src="docs/images/examples/controls.png" alt="Time range buttons and toolbar (example data)" width="460">

<details>
<summary>YAML</summary>

```yaml
type: custom:graphwerk-card
graph_span: 7d
toolbar: true
range_buttons:
  - 24h
  - 7d
  - 30d
header:
  show: true
  title: Solar power
series:
  - entity: sensor.pv_power
    name: Solar
    type: area
    color: '#f59e0b'
```

</details>

#### Sudden jumps

A window is opened and the temperature drops at once: Graphwerk draws the jump as a jump instead of a slow slope.

<img src="docs/images/examples/jumps.png" alt="Sudden jumps (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

### Looks

#### Line styles and palettes

`line_style` tells several lines apart. `palette` picks a ready-made colour set: modern, energy, muted, ocean, sunset, forest, pastel or accessible.

<img src="docs/images/examples/line-styles.png" alt="Line styles and palettes (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

#### Style minimal

`style` changes the overall look: `modern` (default), `minimal` or `energy`.

<img src="docs/images/examples/style-minimal.png" alt="Style minimal (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

#### Style energy

Warm colours and filled areas for energy dashboards.

<img src="docs/images/examples/style-energy.png" alt="Style energy (example data)" width="460">

<details>
<summary>YAML</summary>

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

</details>

<!-- examples:end -->

## Options

Everything can be set in the visual editor. For YAML, these are the options.

### Card

| Option | What it does | Default |
| --- | --- | --- |
| `series` | The list of sensors to show, see below. | required |
| `chart_type` | `line`, `mirror`, `donut`, `pie`, `gauge`, `ranking`, `histogram`, `heatmap`, `xy` or `flow`. | `line` |
| `graph_span` | How much time the chart shows, e.g. `6h`, `24h`, `7d`. | `24h` |
| `span.start` / `span.end` | Start at the beginning (or end at the end) of the current `day`, `week`, `month`, … instead of counting back from now. | |
| `span.offset` | Shifts the window, e.g. `-1d` for yesterday. | |
| `header.title`, `header.show_states`, `header.colorize_states` | Title and current values above the chart. | |
| `style` | Overall look: `modern`, `minimal` or `energy`. | `modern` |
| `palette` | Colour set: `modern`, `energy`, `muted`, `ocean`, `sunset`, `forest`, `pastel`, `accessible`. | from style |
| `color_list` | Your own colours in order. | |
| `stacked` | Puts the series on top of each other. | `false` |
| `yaxis` | List of axes with `id`, `min`, `max`, `decimals`, `opposite` (right side), `show`. `min: ~0` is a soft limit. | one axis |
| `now.show`, `now.label`, `now.color` | Vertical line at the current time. | |
| `lines` | Horizontal limit lines: `value`, `label`, `color`, `yaxis_id`. | |
| `zoom` | Ctrl + mouse wheel or two fingers zoom, dragging moves, double-click resets. | `false` |
| `toolbar` | Buttons for zoom in, zoom out, reset and save as image. | `false` |
| `range_buttons` | `true` for arrows to earlier periods, or a list such as `[24h, 7d, 30d]` to also switch the range. | |
| `legend.show` | Show or hide the legend. | automatic |
| `height` | Fixed chart height in pixels. | fills the card |
| `update_interval` | How often the history is reloaded completely. New values arrive right away anyway. | `10min` |
| `all_series_config` | Options applied to every series. | |
| `flow_style`, `flow_hub`, `flow_rest`, `flow_animation` | For `flow`: `bands` or `circles`, the label in the middle, the label for the unlisted rest, moving dots on or off. | `bands` |
| `flow_threshold` | For `flow`: values up to this size count as "nothing flows" (no dots, dashed circle), e.g. `10` for a few watts of standby. | `0` |
| `xy_histograms`, `xy_density` | For `xy`: distribution at the edges, coloured density. | `false` |
| `locale` | Language for numbers and dates. | Home Assistant language |

### Series

| Option | What it does | Default |
| --- | --- | --- |
| `entity` | The sensor. | required |
| `attribute` | Show an attribute instead of the state. | |
| `name`, `color`, `unit` | Name, colour and unit. | from Home Assistant |
| `type` | `line`, `area` or `column`. | `line` |
| `curve` | `straight`, `smooth` or `stepline`. | from style |
| `line_style` | `solid`, `dashed` or `dotted`. | `solid` |
| `stroke_width`, `opacity` | Line width and strength of the area fill. | from style |
| `yaxis_id` | The axis this series belongs to. | first axis |
| `panel` | Chart area: `1` is the top one, `2` the one below, and so on. | `1` |
| `group_by` | Summarise readings: `func` (`avg`, `min`, `max`, `sum`, `last`, `delta`, `diff`), `duration` (e.g. `1h`), `fill` (`last`, `zero`, `null`). | raw values |
| `statistics` | Use Home Assistant's long-term statistics: `type` (`mean`, `min`, `max`, `sum`, `state`, `change`), `period` (`5minute`, `hour`, `day`, `week`, `month`). Best for months and years. | |
| `data_path` | Future values from an attribute list: `attribute`, optional `time`, `value`, `multiply`. | |
| `calc` | `moving_average` (with `window`), `change` (with `per`), `sum`, `integral`, `delta`, `trend`, or a list of them. | |
| `band` | Pale band from the lowest to the highest value of each time step. | `false` |
| `compare` | Also draw the same series from earlier: `1d`, `7d`, `30d`, `365d`. | |
| `offset` | Draw older data in the current window, e.g. `-1d`. | |
| `color_threshold` | List of `value` and `color`: the colour changes when the value reaches a threshold. | |
| `show.extremas` | Mark the highest and lowest value: `true`, `min` or `max`. | `false` |
| `show.average` | Thin line at the average. | `false` |
| `show.in_header`, `show.in_legend`, `show.in_chart`, `show.hidden_by_default` | Where the series appears. | |
| `extend_to` | Draw the last value on to `end`, to `now`, or not at all (`false`). | `end` |
| `float_precision` | Decimals. | automatic |
| `invert` | Flip the sign. | `false` |
| `side` | For `mirror`: `top` or `bottom`. | |
| `min`, `max` | For `gauge`: start and end of the ring. | 0 to 100 % or the next round number |
| `flow` | For `flow`: `in` (source) or `out` (consumer). Without it the sign decides. | by sign |
| `flow_extra` | For `flow` with circles: more values in the circle below the live value, e.g. today's energy or the battery level. A list of entity ids, or of `{ entity, attribute, label, unit, float_precision }`. | none |
| `transform`, `data_generator` | JavaScript as in apexcharts-card, for cases that need code. | |

## Coming from apexcharts-card

Change `type: custom:apexcharts-card` to `type: custom:graphwerk-card`, or open the Graphwerk editor, choose
**Import apexcharts-card config** and paste your YAML. The editor then lists what was taken over unchanged,
what was adapted and what is not supported.

Works unchanged: `series` with `entity`, `attribute`, `type`, `color`, `curve`, `stroke_width`, `opacity`,
`group_by`, `statistics`, `offset`, `invert`, `extend_to`, `float_precision`, `yaxis_id`, `transform`,
`data_generator`, `show.extremas`; and `graph_span`, `span`, `yaxis`, `now`, `header`, `all_series_config`,
`color_list`, `update_interval`, `stacked` and the chart types `line`, `pie`, `donut`.

Handled differently:

| apexcharts-card | Graphwerk |
| --- | --- |
| `chart_type: radialBar` | Becomes `chart_type: gauge`. |
| `color_threshold` | Colours change in steps at the thresholds instead of as a soft gradient. |
| `apex_config` | Height, legend, stacking, axis limits and dash patterns are taken over. Options that only style ApexCharts are ignored. |
| `fill_raw` | Gaps stay gaps; `group_by.fill` fills them. |
| `cache`, `update_delay`, `section_mode` | Not needed, Graphwerk does this on its own. |
| `range_selector` (3.0) | Becomes `range_buttons` with back and forward arrows. Presets like `last_7d` are taken over, calendar presets like `this_week` become rolling ranges (`7d`). |
| `compare` (3.0) | One earlier period is drawn: `true` becomes the card's `graph_span`, `-1y` becomes `1y`, of a list the first entry counts. |
| `type: rangeArea` (3.0) | With `statistics` or `group_by` it becomes a line with a min/max band (`band: true`). A band from two sources (`range`) is not supported yet. |
| `show.chart_stats` (3.0) | `avg` becomes `show.average`, `min` and `max` become `show.extremas`. Other stats are not drawn. |
| `curve: monotoneCubic` (3.0) | Becomes `curve: smooth`. |
| `layout`, `modern_tooltip`, `downsample`, header `icon`, `mode`, `position`, `size` (3.0) | Ignored. Graphwerk has its own look (`style`), always shows all series in the tooltip and thins out long series on its own. |
| JavaScript in options: `[[[ ... ]]]`, `EVAL:` | Not run. The option falls back to its default and the editor names it. `transform` and `data_generator` keep working. |
| `brush`, `time_delta`, `header_actions`, `show.datalabels`, and from 3.0 `sync`, `energy_date_selection`, `chart_id`, `config_templates`, `show.header_stats`, `stack_group`, the chart type `timeline` and the series type `candlestick` | Not supported yet. The card still loads and the editor tells you. |

For prices and forecasts you often no longer need a `data_generator`: `data_path` reads the list from the attribute directly.

## Good to know

- **Performance.** Long time ranges with many sensors are fastest with `group_by` or `statistics`, because far fewer points are drawn.
- **Moving dots** in the circle flow stop while the card is off screen and for users who prefer reduced motion. `flow_animation: false` turns them off completely.
- **Privacy.** The card only talks to your own Home Assistant. It loads nothing from the internet.

## Questions and answers

**The card does not show up after installing.**
Reload the browser without cache (Ctrl + F5, in the app: Settings → Companion app → Debugging → Reset frontend cache). After an update the old files are often still cached.

**Can apexcharts-card stay installed?**
Yes. Both cards work side by side, so you can move over one card at a time.

**My chart is slow or shows far too many points.**
Add `group_by` (for example `func: avg`, `duration: 15m`) or use `statistics`. Home Assistant then delivers a few hundred values instead of tens of thousands.

**Something from apexcharts-card looks different or is missing.**
Paste the YAML into the editor under **Import apexcharts-card config**. It lists what was adapted and what is not supported yet. If something important is missing, [open an issue](https://github.com/PXLJAKE/graphwerk-card/issues) with the YAML of the card.

**Why is there no 3D chart?**
3D needs a second large library. Graphwerk is meant to stay light on small devices such as a Raspberry Pi or a wall tablet.

**Does the card send data anywhere?**
No. It only reads from your own Home Assistant and loads nothing from the internet.

## Development

```bash
npm ci
npm run check   # typecheck, lint, tests, build, size budget
```

`dev/preview.html` shows the cards with example data. `node scripts/readme.cjs` rebuilds the images and the
examples on this page from `dev/examples.js` (needs Playwright with Chromium).

## License

[Apache-2.0](LICENSE). Includes Apache ECharts and ZRender, see [NOTICE](NOTICE).
