# Donut and pie

`chart_type: donut` and `chart_type: pie` show the current values of the series as shares of a whole, for example where the power goes right now. A pie is the same chart, filled.

![Example: donut](../../assets/examples/donut.png){ width="460" }

??? example "YAML"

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

These charts show the value of this moment, so `graph_span` has no visible effect.
