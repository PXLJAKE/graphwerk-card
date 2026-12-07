# Gespiegelt

`chart_type: mirror` zeichnet die erste Reihe über der Nulllinie und die anderen darunter. Das passt zu Paaren wie Netzbezug und Einspeisung oder Laden und Entladen. Die Beschriftungen zeigen trotzdem positive Werte.

Mit `side: top` oder `side: bottom` an einer Reihe legst du die Seite selbst fest.

![Beispiel: mirror](../../assets/examples/mirror.png){ width="460" }

??? example "YAML"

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
