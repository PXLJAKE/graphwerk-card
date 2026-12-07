# Knöpfe und Zoom

## Zeitraum-Knöpfe

- `range_buttons: true` zeigt Pfeile, mit denen du zu früheren Zeiträumen und zurück blätterst.
- `range_buttons: [24h, 7d, 30d]` zeigt zusätzlich Knöpfe, um den Zeitraum auf der Karte umzuschalten.

Die Knöpfe gibt es für Diagramme mit Zeitachse: Zeitverlauf, gespiegelt, Heatmap, Histogramm und Punktwolke.

## Zoom

`zoom: true` schaltet das Zoomen ein: Strg + Mausrad oder zwei Finger zoomen, Ziehen verschiebt die Ansicht, ein Doppelklick setzt sie zurück.

## Werkzeugleiste

`toolbar: true` zeigt Knöpfe für Vergrößern, Verkleinern, Zurücksetzen und **als Bild speichern**. Sie schaltet das Zoomen von selbst ein. Die Zoom-Knöpfe gibt es bei Zeitverlauf und gespiegelten Diagrammen, das Speichern als Bild bei allen.

![Beispiel: controls](../../assets/examples/controls.png){ width="460" }

??? example "YAML"

    ```yaml
    type: custom:graphwerk-card
    graph_span: 7d
    toolbar: true
    range_buttons:
      - 24h
      - 7d
      - 30d
    header:
      show: true
      title: Solar power
    series:
      - entity: sensor.pv_power
        name: Solar
        type: area
        color: '#f59e0b'
    ```

## Legende und Höhe

`legend.show` blendet die Legende ein oder aus. `height` legt eine feste Diagrammhöhe in Pixeln fest. Ohne sie füllt das Diagramm die Karte.
