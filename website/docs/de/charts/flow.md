# Energiefluss

`chart_type: flow` zeigt, woher der Strom **gerade jetzt** kommt und wohin er geht. Quellen stehen links, Verbraucher rechts.

Jede Reihe ist eine Quelle oder ein Verbraucher:

- `flow: in` kennzeichnet eine Quelle, `flow: out` einen Verbraucher.
- Ohne `flow` entscheidet das Vorzeichen: Ein positiver Wert ist eine Quelle, ein negativer ein Verbraucher. Das passt zu Sensoren, die die Richtung wechseln, etwa Netz- oder Akkuleistung.
- Eine Reihe mit fester Rolle zählt nur in ihrer eigenen Richtung. Eine Quelle, die einen negativen Wert meldet, wird als „nichts fließt“ gezeigt.

## Als Kreise

`flow_style: circles` zeichnet jede Quelle und jeden Verbraucher als Kreis, mit der Summe in der Mitte (`flow_hub` legt ihre Beschriftung fest). Punkte wandern auf den Linien in Flussrichtung. Mehr Leistung bedeutet eine dickere Linie und schnellere Punkte.

Linien und Punkte richten sich nur nach der Leistung in diesem Moment. Fließt nichts, ist die Linie dünn, es bewegen sich keine Punkte und der Kreis ist gestrichelt.

![Beispiel: flow-circles](../../assets/examples/flow-circles.png){ width="460" }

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

## Live-Werte und Tageswerte zusammen

`flow_extra` setzt weitere Werte in einen Kreis, klein unter dem Live-Wert: die Energie von heute, den Akkustand, Bezug und Einspeisung. Jeder Eintrag ist eine Entitäts-ID oder ein Objekt mit `entity` und wahlweise `attribute`, `label` (ein kurzer Text oder Pfeil davor), `unit` und `float_precision`.

`flow_threshold` legt fest, bis zu welcher Größe ein Wert als „nichts fließt“ gilt. Mit `flow_threshold: 10` bewegen ein paar Watt Standby nachts keine Punkte. Die Zahl hat die Einheit deiner Sensoren.

![Beispiel: flow-details](../../assets/examples/flow-details.png){ width="460" }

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

## Als Bänder

Ohne `flow_style` wird der Fluss als Bänder gezeichnet, deren Breite den Anteil zeigt. Was die Quellen liefern, aber kein aufgeführter Verbraucher abnimmt, erscheint als Rest (`flow_rest` legt seine Beschriftung fest), damit beide Seiten aufgehen.

![Beispiel: flow-bands](../../assets/examples/flow-bands.png){ width="460" }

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

## Bewegte Punkte und Leistung

Die Punkte halten an, solange die Karte nicht auf dem Bildschirm ist, und bei Nutzern, deren Gerät reduzierte Bewegung verlangt. `flow_animation: false` schaltet sie ganz aus, das spart auf schwachen Tablets etwas Leistung.
