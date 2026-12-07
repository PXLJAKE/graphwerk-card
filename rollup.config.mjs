import resolve from "@rollup/plugin-node-resolve";
import typescript from "@rollup/plugin-typescript";
import terser from "@rollup/plugin-terser";
import { readFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync("./package.json", "utf8"));
// Replaces build-time constants: our version, and the NODE_ENV check that ECharts uses to
// strip its development warnings (browsers have no `process`, so it must not stay in the bundle).
const replaceConstants = {
  name: "replace-constants",
  transform: (code) =>
    code.includes("__VERSION__") || code.includes("process.env.NODE_ENV")
      ? { code: code.replaceAll("__VERSION__", version).replaceAll("process.env.NODE_ENV", '"production"'), map: null }
      : null,
};

// The entry file keeps the repository name (HACS requirement). Lazily loaded parts
// (ECharts, chart types, editor) become separate files with a content hash, so a
// browser never mixes an old cached chunk with a new entry file.
// Licence notice kept in every output file (Apache-2.0 §4: bundled ECharts and ZRender).
const banner =
  `/*! Graphwerk ${version} | Apache-2.0 | includes Apache ECharts (Apache-2.0), ZRender (BSD-3-Clause) and js-yaml (MIT), ` +
  "see https://github.com/PXLJAKE/graphwerk-card/blob/main/NOTICE */";

// Chart types that are only downloaded when a card uses them.
const LAZY_CHARTS = ["pie", "gauge", "heatmap", "scatter", "sankey", "lines"];
const lazyChart = new RegExp(`echarts[\\\\/]lib[\\\\/]chart[\\\\/](${LAZY_CHARTS.join("|")})([\\\\/]|\\.js$)`);
// Parts only one optional chart type needs: the continuous colour scale (heatmap), marked areas (xy density), moving dots (flow circles).
const lazyPart =
  /echarts[\\/]lib[\\/](component[\\/](visualMapContinuous\.js|visualMap[\\/](Continuous\w+|installVisualMapContinuous)\.js|markArea\.js|marker[\\/](MarkArea\w+|installMarkArea)\.js)|chart[\\/]helper[\\/](Effect\w+|LargeLineDraw)\.js)$/;
const isSharedEcharts = (id) => /node_modules[\\/](zrender|tslib|echarts)[\\/]/.test(id) && !lazyChart.test(id) && !lazyPart.test(id);

const isCore = (id) =>
  /node_modules[\\/](lit|lit-html|lit-element|@lit)[\\/]/.test(id) ||
  (/[\\/]src[\\/]/.test(id) && !/[\\/]src[\\/](editor[\\/]|chart[\\/](engine|\w+-module)\.ts)/.test(id));

export default {
  input: "src/graphwerk-card.ts",
  output: {
    dir: "dist",
    format: "es",
    entryFileNames: "graphwerk-card.js",
    chunkFileNames: "graphwerk-[name]-[hash].js",
    sourcemap: false,
    // One shared ECharts chunk; the code of optional chart types stays in their own lazily loaded files.
    // Card code and Lit live in a hashed "core" chunk that the entry file and the lazily loaded
    // editor both import. Lazy files must never import graphwerk-card.js itself: HACS loads it
    // with a version query (?v=…), and the same file under another URL would run twice.
    manualChunks: (id) => (isSharedEcharts(id) ? "echarts" : isCore(id) ? "core" : undefined),
    banner,
  },
  plugins: [
    resolve(),
    replaceConstants,
    typescript({ tsconfig: "./tsconfig.json", include: ["src/**/*.ts"] }),
    (process.env.DEBUG_BUILD ? { name: "no-minify" } : terser({ format: { comments: /^!/ } })),
  ],
};
