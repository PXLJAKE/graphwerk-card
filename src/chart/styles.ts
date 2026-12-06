import type { StyleName } from "../config";

/** Visual presets. Each one only changes looks, never which data is shown. */
export interface StylePreset {
  palette: string[];
  lineWidth: number;
  areaOpacity: number;
  barRadius: number;
  gridLines: boolean;
  smoothDefault: boolean;
}

export const STYLES: Record<StyleName, StylePreset> = {
  // Calm colours, soft gradients, light dashed grid.
  modern: {
    palette: ["#3b82f6", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"],
    lineWidth: 2,
    areaOpacity: 0.35,
    barRadius: 3,
    gridLines: true,
    smoothDefault: false,
  },
  // As little ink as possible: thin lines, no grid, muted colours. Good for small cards and wall panels.
  minimal: {
    palette: ["#64748b", "#94a3b8", "#0ea5e9", "#a78bfa", "#f472b6", "#34d399", "#fbbf24", "#f87171"],
    lineWidth: 1.5,
    areaOpacity: 0.15,
    barRadius: 2,
    gridLines: false,
    smoothDefault: false,
  },
  // Colours people know from energy dashboards: sun yellow, grid blue, battery green, consumption red.
  energy: {
    palette: ["#fbbf24", "#3b82f6", "#22c55e", "#ef4444", "#a855f7", "#14b8a6", "#f97316", "#64748b"],
    lineWidth: 2.5,
    areaOpacity: 0.45,
    barRadius: 5,
    gridLines: true,
    smoothDefault: true,
  },
};

export function stylePreset(name: StyleName | undefined): StylePreset {
  return STYLES[name ?? "modern"] ?? STYLES.modern;
}
