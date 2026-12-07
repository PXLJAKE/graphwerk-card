// Chart types added in 0.4.0 (example data).
const T = "custom:graphwerk-card";
export default [
  {
    type: T,
    chart_type: "flow",
    style: "energy",
    header: { show: true, title: "Energiefluss gerade jetzt" },
    series: [
      { entity: "sensor.pv_power", name: "Sonne", color: "#fbbf24" },
      { entity: "sensor.grid_power", name: "Netz", color: "#3b82f6" },
      { entity: "sensor.battery_power", name: "Akku", color: "#22c55e" },
      { entity: "sensor.house_power", name: "Haus", flow: "out", color: "#ef4444" },
      { entity: "sensor.wallbox_power", name: "Wallbox", flow: "out", color: "#a855f7" },
    ],
  },
  {
    type: T,
    chart_type: "gauge",
    header: { show: true, title: "Akku" },
    series: [{ entity: "sensor.battery_soc", name: "Ladestand", color_threshold: [{ value: 0, color: "#ef4444" }, { value: 30, color: "#f59e0b" }, { value: 60, color: "#22c55e" }] }],
  },
  {
    type: T,
    chart_type: "gauge",
    header: { show: true, title: "Ringe" },
    series: [
      { entity: "sensor.battery_soc", name: "Akku" },
      { entity: "sensor.humidity_bath", name: "Luftfeuchte Bad" },
      { entity: "sensor.pv_power", name: "PV", max: 8 },
    ],
  },
  {
    type: T,
    chart_type: "heatmap",
    graph_span: "7d",
    span: { end: "day" },
    header: { show: true, title: "Heatmap: PV-Leistung je Stunde" },
    series: [{ entity: "sensor.pv_power", name: "PV", color: "#f59e0b" }],
  },
  {
    type: T,
    chart_type: "histogram",
    graph_span: "3d",
    header: { show: true, title: "Häufigkeit: wie warm war es wie lange" },
    series: [{ entity: "sensor.temperature_living", name: "Wohnzimmer" }, { entity: "sensor.temperature_bath", name: "Bad" }],
  },
  {
    type: T,
    chart_type: "ranking",
    header: { show: true, title: "Rangliste: Temperaturen" },
    series: [
      { entity: "sensor.temperature_living", name: "Wohnzimmer" },
      { entity: "sensor.temperature_bath", name: "Bad" },
      { entity: "sensor.temperature_outside", name: "Außen", color_threshold: [{ value: -50, color: "#3b82f6" }, { value: 15, color: "#f59e0b" }] },
    ],
  },
  {
    type: T,
    chart_type: "xy",
    graph_span: "3d",
    header: { show: true, title: "Punktwolke: Heizleistung gegen Außentemperatur" },
    series: [{ entity: "sensor.temperature_outside", name: "Außentemperatur" }, { entity: "sensor.heating_power", name: "Heizleistung", color: "#ef4444" }],
  },
];
