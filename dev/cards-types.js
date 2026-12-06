// Chart types and styles (example data).
export default [
  {
    type: "custom:graphwerk-card",
    chart_type: "donut",
    style: "energy",
    header: { show: true, title: "Gerade jetzt" },
    series: [
      { entity: "sensor.pv_power", name: "PV" },
      { entity: "sensor.temperature_living", name: "Haus", unit: "kW" },
      { entity: "sensor.temperature_outside", name: "Wallbox", unit: "kW" },
    ],
  },
  {
    type: "custom:graphwerk-card",
    chart_type: "mirror",
    style: "energy",
    header: { show: true, title: "Netz: Bezug oben, Einspeisung unten" },
    graph_span: "1d",
    span: { start: "day" },
    now: { show: true },
    series: [
      { entity: "sensor.temperature_outside", name: "Bezug", type: "column", color: "#ef4444", unit: "kWh", group_by: { func: "avg", duration: "1h" } },
      { entity: "sensor.pv_power", name: "Einspeisung", type: "column", color: "#fbbf24", unit: "kWh", group_by: { func: "avg", duration: "1h" } },
    ],
  },
  {
    type: "custom:graphwerk-card",
    style: "minimal",
    header: { show: true, title: "Minimal", show_states: true },
    graph_span: "24h",
    series: [{ entity: "sensor.temperature_living", type: "area" }],
  },
];
