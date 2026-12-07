# Heatmap

`chart_type: heatmap` setzt die Tage nebeneinander und die Stunden von oben nach unten. Die Farbe zeigt den Wert jeder Stunde. Tagesmuster werden auf einen Blick sichtbar, zum Beispiel wann die Sonne üblicherweise liefert oder wann das Haus am meisten Strom braucht.

Die Karte fasst die Werte pro Stunde selbst zusammen. Eine Stunde ohne neuen Wert behält den letzten, ein Sensor, der die ganze Nacht auf 0 steht, bleibt also nicht leer.

![Beispiel: heatmap](../../assets/examples/heatmap.png){ width="460" }

??? example "YAML"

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
