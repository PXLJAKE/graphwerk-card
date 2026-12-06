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

  {
    // Unchanged apexcharts-card YAML (only the import report differs).
    type: "custom:apexcharts-card",
    header: { show: true, title: "Apex-Konfiguration mit Schwellwerten", show_states: true },
    graph_span: "24h",
    span: { start: "day" },
    now: { show: true },
    experimental: { color_threshold: true },
    apex_config: { chart: { height: "200px" }, legend: { show: false } },
    series: [
      {
        entity: "sensor.electricity_price",
        type: "column",
        unit: "ct/kWh",
        color: "#10b981",
        color_threshold: [{ value: 25, color: "#f59e0b" }, { value: 30, color: "#ef4444" }],
        data_generator: "return entity.attributes.today.map((p) => [new Date(p.startsAt).getTime(), p.total * 100]);",
      },
    ],
  },
];
