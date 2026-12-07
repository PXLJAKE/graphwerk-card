# Donut und Torte

`chart_type: donut` und `chart_type: pie` zeigen die aktuellen Werte der Reihen als Anteile eines Ganzen, zum Beispiel wohin der Strom gerade geht. Die Torte ist dasselbe Diagramm, gefüllt.

![Beispiel: donut](../../assets/examples/donut.png){ width="460" }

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

Diese Diagramme zeigen den Wert von diesem Moment, `graph_span` hat darum keine sichtbare Wirkung.
