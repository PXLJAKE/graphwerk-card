/**
 * ECharts core, loaded lazily as its own chunk. Only the modules registered here
 * end up in the bundle (tree-shaking); further chart types get their own chunks later.
 */
import { use, init, type ECharts } from "echarts/core";
import { LineChart, BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent, LegendComponent, MarkLineComponent, VisualMapPiecewiseComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

use([LineChart, BarChart, GridComponent, TooltipComponent, LegendComponent, MarkLineComponent, VisualMapPiecewiseComponent, CanvasRenderer]);

export type { ECharts };

export function createChart(el: HTMLElement): ECharts {
  return init(el, undefined, { renderer: "canvas" });
}
