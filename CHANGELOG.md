# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/), versions follow [Semantic Versioning](https://semver.org/).

## Unreleased

- Time series charts: line, area (soft gradient), column, smooth and step curves, stacking, several y axes with soft limits (`~40`), "now" line, `extend_to`, legend and header with current values. Values from price and forecast lists show the price valid right now. Charts follow the Home Assistant theme (light and dark), are only drawn when visible and redraw at most once per second.
- Data layer: history, long-term statistics and time series from attributes (e.g. electricity prices, PV forecasts) without JavaScript; grouping (avg, min, max, sum, median, delta, diff), time windows like apexcharts-card (`graph_span`, `span`, `offset`), shared cache so cards with the same sensor load it only once.
- Project scaffold: build, lint, tests, CI with bundle size budget, HACS validation and release workflow.
