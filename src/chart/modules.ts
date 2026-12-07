/**
 * Optional ECharts parts per chart type. Each one is a separate file that is only
 * downloaded when a card on the screen needs it.
 */
import type { GraphwerkConfig } from "../config";

const loaders: Record<string, () => Promise<unknown>> = {
  pie: () => import("./pie-module"),
  donut: () => import("./pie-module"),
  gauge: () => import("./gauge-module"),
  heatmap: () => import("./heatmap-module"),
  xy: () => import("./scatter-module"),
  flow: () => import("./sankey-module"),
  "flow-circles": () => import("./circles-module"),
};

const loaded = new Set<string>();

/** Name of the optional module a config needs ("line" needs none). */
export function moduleKey(config: GraphwerkConfig): string {
  const type = config.chart_type ?? "line";
  return type === "flow" && config.flow_style === "circles" ? "flow-circles" : type;
}

/** Loads the module with that name, once. */
export async function loadChartModule(key: string): Promise<void> {
  if (loaded.has(key) || !loaders[key]) return;
  await loaders[key]();
  loaded.add(key);
}
