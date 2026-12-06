// Curve shapes on a sudden jump (example data: window opened in the bathroom).
const base = { type: "custom:graphwerk-card", graph_span: "1d", span: { start: "day" } };
export default ["(default)", "smooth", "straight", "stepline"].map((curve) => ({
  ...base,
  header: { show: true, title: `Kurve: ${curve}`, show_states: true },
  series: [{ entity: "sensor.temperature_bath", name: "Bad", ...(curve.startsWith("(") ? {} : { curve }) }],
}));
