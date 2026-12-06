// Example cards in apexcharts-card syntax (only the type differs).
export default [
  {
    type: "custom:graphwerk-card",
    header: { show: true, title: "Temperaturen", show_states: true, colorize_states: true },
    graph_span: "24h",
    series: [
      { entity: "sensor.temperature_living", type: "area", curve: "smooth" },
      { entity: "sensor.temperature_outside", curve: "smooth" },
    ],
  },
  {
    type: "custom:graphwerk-card",
    header: { show: true, title: "Strompreis heute und morgen", show_states: true },
    graph_span: "48h",
    span: { start: "day" },
    now: { show: true, label: "Jetzt" },
    yaxis: [{ min: 0, decimals: 0 }],
    series: [{ entity: "sensor.electricity_price", name: "Preis", unit: "ct/kWh", type: "column", float_precision: 1, data_path: { attribute: "today", multiply: 100 } },
             { entity: "sensor.electricity_price", name: "Morgen", unit: "ct/kWh", type: "column", float_precision: 1, show: { in_header: false }, data_path: { attribute: "tomorrow", multiply: 100 } }],
  },
  {
    type: "custom:graphwerk-card",
    header: { show: true, title: "PV und Akku", show_states: true, colorize_states: true },
    graph_span: "1d",
    span: { start: "day" },
    now: { show: true },
    yaxis: [{ id: "kw", min: 0, decimals: 1 }, { id: "pct", opposite: true, min: 0, max: 100 }],
    series: [
      { entity: "sensor.pv_power", type: "area", yaxis_id: "kw", extend_to: "now", color: "#f59e0b", group_by: { func: "avg", duration: "15min" } },
      { entity: "sensor.battery_soc", yaxis_id: "pct", curve: "smooth", extend_to: "now", color: "#10b981" },
    ],
  },
];
