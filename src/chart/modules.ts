/**
 * Optional ECharts parts per chart type. Each one is a separate file that is only
 * downloaded when a card on the screen needs it.
 */
import type { ChartType } from "../config";

const loaders: Partial<Record<ChartType, () => Promise<unknown>>> = {
  pie: () => import("./pie-module"),
  donut: () => import("./pie-module"),
  gauge: () => import("./gauge-module"),
  heatmap: () => import("./heatmap-module"),
  xy: () => import("./scatter-module"),
  flow: () => import("./sankey-module"),
};

const loaded = new Set<ChartType>();

/** Loads the module for a chart type. Returns true when something new was registered. */
export async function loadChartModule(type: ChartType | undefined): Promise<boolean> {
  if (!type || loaded.has(type) || !loaders[type]) return false;
  await loaders[type]!();
  loaded.add(type);
  return true;
}
