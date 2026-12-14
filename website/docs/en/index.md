# Graphwerk

**A modern chart card for Home Assistant dashboards, built on Apache ECharts.**

Graphwerk draws your sensors as lines, areas, columns, donuts, gauges, heatmaps, scatter charts and energy flows. It is an alternative to `apexcharts-card` that reads its configuration format: existing YAML keeps working after changing the card type, and everything can also be set in a visual editor.

![Graphwerk cards in the light theme](../assets/overview-light.png)

*All pictures on this website are drawn from example data, not from a real home.*

## What you get

- **Many kinds of charts in one card**: over time (lines, areas, columns, stacked, mirrored), donut and pie, gauge and rings, ranking, heatmap, histogram, scatter, and energy flow as bands or circles.
- **Past and future in one chart**: electricity prices and solar forecasts come straight from an attribute list, without JavaScript.
- **Calculations without code**: moving average, change per hour, running total, power to energy, trend line, band from lowest to highest.
- **Marks and comparison**: highest and lowest value, average, limit lines, a "now" line, the same series from yesterday or last week.
- **Controls on the card**: page to earlier periods, switch the time range, zoom, save as image.
- **A visual editor** in English and German that explains every option in one plain sentence.
- **Takes over apexcharts-card configs** and tells you what was adapted.

## Light on resources

The card itself is about 25 KB (gzip). Apache ECharts and each chart type are loaded only when a card on screen needs them, charts off screen are not drawn, and cards that show the same sensor share one request. The card only talks to your own Home Assistant.

## Where to go next

- [Installation](installation.md)
- [Your first card](first-card.md)
- [Chart types](charts/time.md)
- [All options](reference.md)
- [Coming from apexcharts-card](migration.md)
