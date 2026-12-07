# Buttons and zoom

## Time range buttons

- `range_buttons: true` shows arrows to page to earlier periods and back.
- `range_buttons: [24h, 7d, 30d]` also shows buttons to switch the time range on the card.

The buttons are available for charts with a time axis: over time, mirrored, heatmap, histogram and scatter.

## Zoom

`zoom: true` turns zooming on: Ctrl + mouse wheel or two fingers zoom, dragging moves the view, a double-click resets it.

## Toolbar

`toolbar: true` shows buttons for zoom in, zoom out, reset and **save as image**. It turns zooming on by itself. The zoom buttons are shown for charts over time and mirrored charts, saving as image for all.

![Example: controls](../../assets/examples/controls.png){ width="460" }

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

## Legend and height

`legend.show` shows or hides the legend. `height` sets a fixed chart height in pixels. Without it the chart fills the card.
