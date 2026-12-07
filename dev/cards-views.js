// New in 0.6.0: flow as circles, min-max band, panels, xy with histograms and density, toolbar (example data).
const base = { type: "custom:graphwerk-card", graph_span: "24h" };
export default [
  {
    type: "custom:graphwerk-card",
    chart_type: "flow",
    flow_style: "circles",
    flow_hub: "Gesamt",
    style: "energy",
    height: 260,
    header: { show: true, title: "Energieverteilung" },
    series: [
      { entity: "sensor.pv_power", name: "Sonne", flow: "in", color: "#f59e0b" },
      { entity: "sensor.grid_power", name: "Netz", flow: "in", color: "#ef4444" },
      { entity: "sensor.battery_power", name: "Akku", color: "#22c55e" },
      { entity: "sensor.house_power", name: "Haus", flow: "out", color: "#3b82f6" },
      { entity: "sensor.wallbox_power", name: "Wallbox", flow: "out", color: "#a855f7" },
      { entity: "sensor.heating_power", name: "Heizung", flow: "out", color: "#14b8a6" },
    ],
  },
  {
    ...base,
    graph_span: "7d",
    toolbar: true,
    range_buttons: ["24h", "7d", "30d"],
    header: { show: true, title: "Band von Tiefst- bis Höchstwert", show_states: true },
    series: [{ entity: "sensor.temperature_outside", name: "Außen", curve: "smooth", band: true, group_by: { func: "avg", duration: "6h" } }],
  },
  {
    ...base,
    height: 360,
    zoom: true,
    toolbar: true,
    now: { show: true },
    header: { show: true, title: "Drei Diagramme, eine Zeitachse" },
    series: [
      { entity: "sensor.pv_power", name: "PV", type: "area", panel: 1 },
      { entity: "sensor.temperature_living", name: "Wohnzimmer", panel: 2 },
      { entity: "sensor.temperature_bath", name: "Bad", panel: 2 },
      { entity: "sensor.humidity_bath", name: "Luftfeuchte Bad", type: "column", group_by: { func: "avg", duration: "1h" }, panel: 3 },
    ],
  },
  {
    type: "custom:graphwerk-card",
    chart_type: "xy",
    graph_span: "7d",
    height: 320,
    xy_histograms: true,
    xy_density: true,
    toolbar: true,
    header: { show: true, title: "Heizleistung gegen Außentemperatur" },
    series: [
      { entity: "sensor.temperature_outside", name: "Außentemperatur" },
      { entity: "sensor.heating_power", name: "Heizleistung", color: "#ef4444" },
    ],
  },
];
