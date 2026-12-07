# Stile und Farben

## Stil

`style` ändert das gesamte Aussehen des Diagramms: `modern` (Standard), `minimal` oder `energy`.

![Beispiel: style-minimal](../../assets/examples/style-minimal.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    style: minimal
    graph_span: 48h
    header:
      show: true
      title: Style minimal
    series:
      - entity: sensor.temperature_living
        name: Living room
      - entity: sensor.temperature_bedroom
        name: Bedroom
      - entity: sensor.temperature_office
        name: Office
    ```

![Beispiel: style-energy](../../assets/examples/style-energy.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    style: energy
    graph_span: 24h
    header:
      show: true
      title: Style energy
    series:
      - entity: sensor.pv_power
        name: Solar
        type: area
      - entity: sensor.house_power
        name: House
        type: area
    ```

## Farben

- `palette` wählt einen fertigen Farbsatz: `modern`, `energy`, `muted`, `ocean`, `sunset`, `forest`, `pastel` oder `accessible`.
- `color_list` legt eigene Farben in Reihenfolge fest.
- `color` an einer Reihe legt die Farbe dieser Reihe fest.

Einstellungen an einer Reihe haben Vorrang vor dem Stil. Wenn ein Stil scheinbar nichts ändert, hat die Reihe ein eigenes `color`, `curve` oder `stroke_width`.

## Linien

`line_style` zeichnet eine Linie durchgezogen (`solid`), gestrichelt (`dashed`) oder gepunktet (`dotted`). `curve` wählt zwischen `straight`, `smooth` und `stepline`, `stroke_width` legt die Breite fest und `opacity` die Stärke einer Flächenfüllung.

![Beispiel: line-styles](../../assets/examples/line-styles.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 48h
    palette: sunset
    header:
      show: true
      title: Palette sunset
    all_series_config:
      curve: smooth
    series:
      - entity: sensor.temperature_living
        name: Solid
      - entity: sensor.temperature_office
        name: Dashed
        line_style: dashed
      - entity: sensor.temperature_bedroom
        name: Dotted
        line_style: dotted
    ```

## Farbe nach Wert

`color_threshold` wechselt die Farbe einer Reihe, wenn der Wert eine Schwelle erreicht, zum Beispiel grün für günstige und rot für teure Preise. Die Farbe wechselt in Stufen an den Schwellen.

![Beispiel: prices](../../assets/examples/prices.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 48h
    span:
      start: day
    now:
      show: true
      label: now
    header:
      show: true
      title: Electricity price
      show_states: true
    lines:
      - value: 30
        label: limit 30 ct
        color: '#ef4444'
    series:
      - entity: sensor.electricity_price
        unit: ct/kWh
        float_precision: 1
        name: Price
        type: column
        color: '#22c55e'
        color_threshold:
          - value: 26
            color: '#f59e0b'
          - value: 30
            color: '#ef4444'
        data_path:
          attribute: prices
          multiply: 100
        group_by:
          func: avg
          duration: 1h
        show:
          in_header: before_now
    ```

## Design

Die Karte übernimmt Text-, Gitter- und Hintergrundfarben aus deinem Home-Assistant-Design und folgt dem hellen und dunklen Modus.
