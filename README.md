# Graphwerk

Modern chart card for Home Assistant dashboards, built on [Apache ECharts](https://echarts.apache.org/).
A successor for the archived `apexcharts-card`: your existing YAML keeps working after changing the card type.

> **Pre-release.** Graphwerk is in early testing. The visual editor follows in the next versions.

![Graphwerk cards in the light theme (example data)](docs/images/overview-light.png)

## Features

- **Line, area, column, stacked and step charts**, several y axes, "now" line
- **Past and future in one chart**: electricity prices (Tibber, Nordpool, EPEX), PV forecasts (Solcast, Forecast.Solar) straight from attributes, no JavaScript needed
- **Donut and pie** for current values, **mirror charts** (e.g. grid import above, export below)
- **Thresholds**: colours change with the value (cheap green, expensive red)
- **Style presets** `modern`, `minimal`, `energy`; follows the Home Assistant light and dark theme
- **Light on resources**: small entry file, ECharts and chart types load only when needed, charts off screen are not drawn, cards with the same sensor share one request

![Graphwerk cards in the dark theme (example data)](docs/images/overview-dark.png)

## Installation

1. Open **HACS** in Home Assistant.
2. Menu (⋮) → **Custom repositories** → add `https://github.com/PXLJAKE/graphwerk-card`, type **Dashboard**.
3. Search for **Graphwerk**, download it and reload the browser.

## Usage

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

Electricity price today and tomorrow from an attribute list:

```yaml
type: custom:graphwerk-card
graph_span: 48h
span:
  start: day
now:
  show: true
series:
  - entity: sensor.electricity_price
    type: column
    unit: ct/kWh
    data_path:
      attribute: today   # list of {startsAt, total}; keys are detected automatically
      multiply: 100      # EUR → ct
```

### Coming from apexcharts-card

Change `type: custom:apexcharts-card` to `type: custom:graphwerk-card`. Most options work unchanged,
including `series`, `graph_span`, `span`, `group_by`, `statistics`, `yaxis`, `now`, `header`,
`data_generator`, `transform` and `color_threshold`. Options that Graphwerk handles differently
(`apex_config`, `brush`, …) are ignored without breaking the card.

## License

[Apache-2.0](LICENSE). Includes Apache ECharts and ZRender, see [NOTICE](NOTICE).
