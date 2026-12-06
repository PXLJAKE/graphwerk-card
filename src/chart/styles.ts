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

/** Ready-made colour sets, independent of the style. */
export const PALETTES: Record<string, string[]> = {
  modern: STYLES.modern.palette,
  energy: STYLES.energy.palette,
  muted: STYLES.minimal.palette,
  ocean: ["#0ea5e9", "#14b8a6", "#6366f1", "#22d3ee", "#3b82f6", "#34d399", "#818cf8", "#0f766e"],
  sunset: ["#f97316", "#ef4444", "#eab308", "#ec4899", "#a855f7", "#fb7185", "#f59e0b", "#be123c"],
  forest: ["#16a34a", "#84cc16", "#0d9488", "#ca8a04", "#65a30d", "#059669", "#a16207", "#4d7c0f"],
  pastel: ["#93c5fd", "#fcd34d", "#86efac", "#fca5a5", "#c4b5fd", "#67e8f9", "#f9a8d4", "#bef264"],
  // Okabe-Ito: stays distinguishable with the common forms of colour blindness.
  accessible: ["#0072b2", "#e69f00", "#009e73", "#d55e00", "#cc79a7", "#56b4e9", "#f0e442", "#000000"],
};
