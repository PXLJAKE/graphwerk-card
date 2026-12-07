// New in 0.5.0: calculations without code and time range buttons (example data).
const base = { type: "custom:graphwerk-card", graph_span: "24h" };
export default [
  {
    ...base,
    header: { show: true, title: "Gleitender Mittelwert", show_states: true },
    range_buttons: ["24h", "7d", "30d"],
    series: [
      { entity: "sensor.pv_power", name: "PV", opacity: 0.5 },
      { entity: "sensor.pv_power", name: "PV geglättet", calc: { type: "moving_average", window: "3h" }, stroke_width: 3 },
    ],
  },
  {
    ...base,
    header: { show: true, title: "Änderung pro Stunde", show_states: true },
    range_buttons: true,
    series: [{ entity: "sensor.temperature_outside", name: "Außen", type: "area", group_by: { func: "avg", duration: "30min" }, calc: "change" }],
  },
  {
    ...base,
    header: { show: true, title: "Aus Leistung wird Energie (integral)", show_states: true },
    yaxis: [{ id: "left" }, { id: "right", opposite: true }],
    series: [
      { entity: "sensor.pv_power", name: "Leistung", type: "area" },
      { entity: "sensor.pv_power", name: "Energie", calc: "integral", yaxis_id: "right" },
    ],
  },
  {
    ...base,
    graph_span: "48h",
    header: { show: true, title: "Trendlinie" },
    series: [
      { entity: "sensor.temperature_living", name: "Wohnzimmer" },
      { entity: "sensor.temperature_living", name: "Trend", calc: "trend", line_style: "dashed", extend_to: false },
    ],
  },
];
