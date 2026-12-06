// New in 0.3.0: limit lines, extremas, average, line styles, comparison, palettes, zoom (example data).
const base = { type: "custom:graphwerk-card", graph_span: "1d", span: { start: "day" } };
export default [
  {
    ...base,
    header: { show: true, title: "Höchst-/Tiefstwert und Durchschnitt", show_states: true },
    series: [{ entity: "sensor.temperature_outside", name: "Außen", curve: "smooth", show: { extremas: true, average: true } }],
  },
  {
    ...base,
    graph_span: "2d",
    header: { show: true, title: "Grenzlinien", show_states: true },
    now: { show: true },
    lines: [
      { value: 0.3, label: "teuer ab 30 ct", color: "#ef4444" },
      { value: 0.2, label: "günstig bis 20 ct", color: "#22c55e" },
    ],
    series: [
      { entity: "sensor.electricity_price", name: "Heute", unit: "€/kWh", curve: "stepline", extend_to: false, data_path: { attribute: "today" } },
      { entity: "sensor.electricity_price", name: "Morgen", unit: "€/kWh", curve: "stepline", show: { in_header: false }, data_path: { attribute: "tomorrow" } },
    ],
  },
  {
    ...base,
    header: { show: true, title: "Vergleich mit gestern", show_states: true },
    zoom: true,
    series: [{ entity: "sensor.temperature_bath", name: "Bad", compare: "1d" }],
  },
  {
    ...base,
    palette: "sunset",
    header: { show: true, title: "Linienarten und Palette „Sonnenuntergang“" },
    series: [
      { entity: "sensor.temperature_living", name: "Durchgezogen" },
      { entity: "sensor.temperature_outside", name: "Gestrichelt", line_style: "dashed" },
      { entity: "sensor.temperature_bath", name: "Gepunktet", line_style: "dotted" },
    ],
  },
];
