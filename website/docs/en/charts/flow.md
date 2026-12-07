# Energy flow

`chart_type: flow` shows where the power comes from and where it goes **right now**. Sources are on the left, consumers on the right.

Each series is a source or a consumer:

- `flow: in` marks a source, `flow: out` a consumer.
- Without `flow`, the sign decides: a positive value is a source, a negative one a consumer. This suits sensors that change direction, such as grid or battery power.
- A series with a fixed role only counts in its own direction. A source that reports a negative value is shown as "nothing flows".

## As circles

`flow_style: circles` draws every source and consumer as a circle, with the total in the middle (`flow_hub` sets its label). Dots travel along the lines in the direction of the flow. More power means a thicker line and faster dots.

Lines and dots follow the power of this moment only. When nothing flows, the line is thin, no dots move and the circle is dashed.

![Example: flow-circles](../../assets/examples/flow-circles.png){ width="460" }

??? example "YAML"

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

## Live values and daily totals together

`flow_extra` puts more values into a circle, small below the live value: today's energy, the battery level, import and export. Each entry is an entity id, or an object with `entity` and optionally `attribute`, `label` (a short text or arrow in front), `unit` and `float_precision`.

`flow_threshold` sets up to which size a value counts as "nothing flows". With `flow_threshold: 10` a few watts of standby at night do not move any dots. The number is in the unit of your sensors.

![Example: flow-details](../../assets/examples/flow-details.png){ width="460" }

??? example "YAML"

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

## As bands

Without `flow_style`, the flow is drawn as bands whose width shows the share. What the sources deliver but no listed consumer takes is shown as a rest (`flow_rest` sets its label), so both sides add up.

![Example: flow-bands](../../assets/examples/flow-bands.png){ width="460" }

??? example "YAML"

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

## Moving dots and performance

The dots stop while the card is off screen and for users whose device asks for reduced motion. `flow_animation: false` turns them off completely, which saves a little power on weak tablets.
