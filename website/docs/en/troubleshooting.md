# Troubleshooting

## The card does not show up or is still the old version

The browser keeps the old files. Reload without cache: Ctrl + F5 on a computer. In the Home Assistant app, reset the frontend cache in the settings of the Companion app (under Debugging or Troubleshooting, depending on the app version), then restart the app.

If the card is missing completely, check that the resource exists under **Settings → Dashboards → ⋮ → Resources**. HACS adds it by itself. After a manual installation you add `/local/graphwerk/graphwerk-card.js` as a **JavaScript module** yourself.

## "Custom element doesn't exist: graphwerk-card"

The card file was not loaded. See the point above. After a manual installation, also check that **all** `.js` files of the release are in the folder.

## The chart stays empty

- Check the entity id and whether the sensor has a history (open the sensor in Home Assistant and look at its history).
- Sensors that are excluded from the recorder have no history. Graphwerk can then only show the current value.
- With `statistics`, the sensor needs long-term statistics. Sensors without a state class have none.
- With `data_path`, check the name of the attribute in the developer tools under **States**.

## A flat line runs into the future

The last value is drawn on to the end of the window. Set `extend_to: now` on the series, see [Time range](data/time-range.md).

## The chart is slow

Long time ranges with raw values mean tens of thousands of points. Add `group_by` or use `statistics`, see [Grouping and statistics](data/grouping.md).

## A style or palette changes nothing

Settings on a series (`color`, `curve`, `stroke_width`) win over the style. Remove them from the series or from `all_series_config`.

## Axes overlap when using panels

Leave `yaxis` out when you use `panel`, see [Several charts on one time axis](display/panels.md).

## An error message appears in the card

The card shows configuration errors as text, for example a missing `series`. These messages are currently in German only. Messages about `data_generator` or `transform` come from the JavaScript in your configuration.

## Still stuck

Open an [issue on GitHub](https://github.com/PXLJAKE/graphwerk-card/issues) with the YAML of the card, the Graphwerk version and your Home Assistant version.
