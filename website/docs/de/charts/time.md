# Zeitverlauf

Das Standard-Diagramm (`chart_type: line`) zeigt Werte über die Zeit. Jede Reihe kann eine Linie, eine Fläche oder Balken sein (`type: line`, `area` oder `column`), und sie lassen sich in einer Karte mischen.

## Linien und Flächen

![Beispiel: lines](../../assets/examples/lines.png){ width="460" }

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

## Zwei Achsen

Sensoren mit sehr unterschiedlichen Werten, etwa kW und %, bekommen je eine eigene Achse. Lege die Achsen unter `yaxis` mit einer `id` an und weise jeder Reihe mit `yaxis_id` eine zu. `opposite: true` setzt eine Achse nach rechts.

![Beispiel: two-axes](../../assets/examples/two-axes.png){ width="460" }

??? example "YAML"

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

## Balken

Balken passen zu Werten pro Zeitschritt, etwa Preise pro Stunde oder Energie pro Tag. `group_by` legt fest, wie lang ein Schritt ist.

![Beispiel: daily](../../assets/examples/daily.png){ width="460" }

??? example "YAML"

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

## Gestapelt

`stacked: true` setzt die Reihen aufeinander, die Oberkante ist dann die Summe.

![Beispiel: stacked](../../assets/examples/stacked.png){ width="460" }

??? example "YAML"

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

## Plötzliche Sprünge

Wenn ein Wert springt (ein Fenster wird geöffnet, ein Gerät schaltet ein), hält die Linie den alten Wert bis zum Sprung, statt eine Schräge über die Lücke zu ziehen. Geglättete Kurven schwingen an Sprüngen nicht über.

![Beispiel: jumps](../../assets/examples/jumps.png){ width="460" }

??? example "YAML"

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
