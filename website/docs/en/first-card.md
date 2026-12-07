# Your first card

## With the visual editor

1. Open a dashboard, choose **Edit dashboard** and **Add card**.
2. Search for **Graphwerk**.
3. The editor has four tabs:
    - **Data**: the sensors. Add a series, pick the sensor, and choose how it is drawn (line, area or column).
    - **Chart**: the kind of chart, shown as a gallery with a short description each.
    - **Time**: how much time the chart shows and where it starts.
    - **Look**: style, colours, header, marks and the buttons on the card.
4. Every option has one sentence below it that says what it does. The preview next to the editor changes right away.
5. Save.

If you have an apexcharts-card configuration, choose **Import apexcharts-card config** at the top of the editor and paste the YAML. More about this under [Coming from apexcharts-card](migration.md).

## With YAML

The smallest card needs the type and one sensor:

```yaml
type: custom:graphwerk-card
series:
  - entity: sensor.living_room_temperature
```

A typical card with a title, current values and two sensors:

```yaml
type: custom:graphwerk-card
header:
  show: true
  title: Temperatures
  show_states: true
graph_span: 24h
series:
  - entity: sensor.living_room_temperature
    type: area
  - entity: sensor.outside_temperature
```

![Example: lines](../assets/examples/lines.png){ width="460" }

??? example "YAML"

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

Replace the entity names in all examples with your own sensors.

## How the card gets its data

The card reads the history of the sensors from your Home Assistant when it becomes visible, and adds new values as they arrive. The complete history is reloaded every 10 minutes (`update_interval`). For long time ranges, read [Grouping and statistics](data/grouping.md).
