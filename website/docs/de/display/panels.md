# Mehrere Diagramme auf einer Zeitachse

`panel` an einer Reihe setzt sie in ein eigenes Diagrammfeld: `1` ist das oberste, `2` das darunter und so weiter. Alle Felder teilen sich die Zeitachse, Zoom, Zeiger und Tooltip bewegen sich also gemeinsam.

Das ist übersichtlicher als zwei Achsen, wenn Werte in ihrer Größe wenig miteinander zu tun haben, etwa Temperatur, Luftfeuchte und Leistung.

![Beispiel: panels](../../assets/examples/panels.png){ width="460" }

??? example "YAML"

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

!!! note "Bekannte Einschränkung"
    `panel` zusammen mit eigenen `yaxis`-IDs zeichnet derzeit jede Achse in jedes Feld. Bis das behoben ist, lass `yaxis` weg, wenn du `panel` verwendest.
