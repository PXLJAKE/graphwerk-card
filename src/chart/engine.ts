/**
 * ECharts core, loaded lazily. Modules are imported by their own path instead of the
 * "echarts/charts" barrel, so the bundler can keep optional chart types (pie, …) in separate
 * files that are only downloaded when a card needs them.
 */
import { use, init, type ECharts } from "echarts/core";
import "echarts/lib/chart/line.js";
import "echarts/lib/chart/bar.js";
import "echarts/lib/component/grid.js";
import "echarts/lib/component/tooltip.js";
import "echarts/lib/component/legend.js";
import "echarts/lib/component/markLine.js";
import "echarts/lib/component/markPoint.js";
import "echarts/lib/component/dataZoomInside.js";
import "echarts/lib/component/visualMapPiecewise.js";
import { install as installCanvasRenderer } from "echarts/lib/renderer/installCanvasRenderer.js";

use([installCanvasRenderer]);

export type { ECharts };

export function createChart(el: HTMLElement): ECharts {
  return init(el, undefined, { renderer: "canvas" });
}
