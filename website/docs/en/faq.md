# FAQ

## Can apexcharts-card stay installed?

Yes. Both cards work side by side, so you can move over one card at a time.

## Do I have to write YAML?

No. Everything can be set in the visual editor, and every option is explained there in one sentence. YAML is there for those who prefer it.

## Does the card send data anywhere?

No. It only reads from your own Home Assistant and loads nothing from the internet. Fonts, scripts and chart library are part of the downloaded files.

## Does it run on a Raspberry Pi and on old tablets?

It is built for that. The card itself is about 25 KB (gzip), the chart library is loaded once and only when a chart is visible, and charts off screen are not drawn. On weak tablets, long time ranges should use `group_by` or `statistics`, and the moving dots of the energy flow can be turned off with `flow_animation: false`.

## Why is there no 3D chart?

3D needs a second large library. Graphwerk is meant to stay light on small devices.

## Which languages does the editor speak?

German and English. It follows the language of your Home Assistant user. Numbers and dates in the chart follow that language too, or `locale`.

## Why does my energy flow not move at night?

That is intended. Lines and dots show what flows at this moment. When no power flows, nothing moves. Daily totals can be shown in the circles with `flow_extra`, see [Energy flow](charts/flow.md).

## Where do I report a problem or a wish?

In the [issues on GitHub](https://github.com/PXLJAKE/graphwerk-card/issues). Please add the YAML of the card and leave out private values.
