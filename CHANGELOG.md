# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/), versions follow [Semantic Versioning](https://semver.org/).

## Unreleased

- Data layer: history, long-term statistics and time series from attributes (e.g. electricity prices, PV forecasts) without JavaScript; grouping (avg, min, max, sum, median, delta, diff), time windows like apexcharts-card (`graph_span`, `span`, `offset`), shared cache so cards with the same sensor load it only once.
- Project scaffold: build, lint, tests, CI with bundle size budget, HACS validation and release workflow.
