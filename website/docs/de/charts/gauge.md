# Tacho und Ringe

`chart_type: gauge` zeigt den aktuellen Wert als Ring. Eine Reihe ergibt einen Ring mit dem Wert in der Mitte, mehrere Reihen ergeben mehrere Ringe ineinander.

`min` und `max` an einer Reihe legen Anfang und Ende ihres Rings fest. Ohne sie läuft ein Ring bei Prozentwerten von 0 bis 100, sonst bis zur nächsten runden Zahl. Mit `color_threshold` wechselt der Ring die Farbe, wenn der Wert eine Schwelle erreicht.

![Beispiel: gauge](../../assets/examples/gauge.png){ width="460" }

??? example "YAML"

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

## Mehrere Ringe

![Beispiel: rings](../../assets/examples/rings.png){ width="460" }

??? example "YAML"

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

`chart_type: radialBar` aus der apexcharts-card wird zu `gauge`.
