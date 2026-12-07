// All README examples in one place (example data only). `scripts/readme.cjs` turns this list into
// the screenshots in docs/images/examples and the "Examples" section of the README.
const T = "custom:graphwerk-card";
const temps = [
  { entity: "sensor.temperature_living", name: "Living room" },
  { entity: "sensor.temperature_bedroom", name: "Bedroom" },
  { entity: "sensor.temperature_office", name: "Office" },
];
const price = { entity: "sensor.electricity_price", unit: "ct/kWh", float_precision: 1 };

export const groups = [
  {
    title: "Lines, areas and columns",
    examples: [
      {
        id: "lines",
        title: "Lines with current values",
        text: "The simplest card: one line per sensor, the current values on top.",
        config: { type: T, graph_span: "48h", header: { show: true, title: "Temperatures", show_states: true, colorize_states: true }, all_series_config: { curve: "smooth" }, series: temps },
      },
      {
        id: "two-axes",
        title: "Area, line and a second axis",
        text: "Sensors with very different values (kW and %) each get their own axis.",
        config: {
          type: T,
          graph_span: "24h",
          span: { start: "day" },
          now: { show: true },
          header: { show: true, title: "Solar and battery", show_states: true, colorize_states: true },
          yaxis: [{ id: "power", min: 0 }, { id: "level", min: 0, max: 100, opposite: true }],
          series: [
            { entity: "sensor.pv_power", name: "Solar", type: "area", color: "#f59e0b", yaxis_id: "power", extend_to: "now" },
            { entity: "sensor.battery_soc", name: "Battery", color: "#22c55e", curve: "smooth", yaxis_id: "level", extend_to: "now" },
          ],
        },
      },
      {
        id: "prices",
        title: "Prices today and tomorrow, coloured by value",
        text: "Future values come straight from an attribute list (`data_path`), no JavaScript needed. Colours change at the thresholds, a limit line marks the personal price limit.",
        config: {
          type: T,
          graph_span: "48h",
          span: { start: "day" },
          now: { show: true, label: "now" },
          header: { show: true, title: "Electricity price", show_states: true },
          lines: [{ value: 30, label: "limit 30 ct", color: "#ef4444" }],
          series: [
            {
              ...price,
              name: "Price",
              type: "column",
              color: "#22c55e",
              color_threshold: [{ value: 26, color: "#f59e0b" }, { value: 30, color: "#ef4444" }],
              data_path: { attribute: "prices", multiply: 100 },
              group_by: { func: "avg", duration: "1h" },
              show: { in_header: "before_now" },
            },
          ],
        },
      },
      {
        id: "stacked",
        title: "Stacked",
        text: "`stacked: true` puts the series on top of each other, so the upper edge is the total.",
        config: {
          type: T,
          stacked: true,
          graph_span: "24h",
          header: { show: true, title: "Who uses the power" },
          all_series_config: { type: "column", group_by: { func: "avg", duration: "1h" } },
          series: [
            { entity: "sensor.house_power", name: "House" },
            { entity: "sensor.heating_power", name: "Heat pump" },
            { entity: "sensor.wallbox_power", name: "Wallbox" },
          ],
        },
      },
      {
        id: "mirror",
        title: "Mirrored",
        text: "`chart_type: mirror` draws one series above the zero line and the other below, e.g. grid import and export.",
        config: {
          type: T,
          chart_type: "mirror",
          graph_span: "48h",
          header: { show: true, title: "Grid: import above, export below" },
          all_series_config: { type: "column", group_by: { func: "avg", duration: "30min" } },
          series: [
            { entity: "sensor.grid_import", name: "Import", side: "top", color: "#ef4444" },
            { entity: "sensor.grid_export", name: "Export", side: "bottom", color: "#22c55e" },
          ],
        },
      },
      {
        id: "daily",
        title: "One value per day",
        text: "`group_by` summarises many readings into one value per period, here the highest and lowest temperature of each day.",
        config: {
          type: T,
          graph_span: "14d",
          span: { end: "day" },
          header: { show: true, title: "Outside: highest and lowest per day" },
          series: [
            { entity: "sensor.temperature_outside", name: "Highest", type: "column", color: "#f97316", group_by: { func: "max", duration: "1d" } },
            { entity: "sensor.temperature_outside", name: "Lowest", type: "column", color: "#3b82f6", group_by: { func: "min", duration: "1d" } },
          ],
        },
      },
    ],
  },
  {
    title: "Energy flow",
    examples: [
      {
        id: "flow-details",
        title: "Energy distribution with today's totals",
        text: "`flow_extra` puts more values into a circle, below the live value: today's energy, the battery level, import and export. With `flow_threshold` a few watts of standby do not count as a flow, so nothing moves when nothing really flows.",
        height: 380,
        config: {
          type: T,
          chart_type: "flow",
          flow_style: "circles",
          flow_hub: "Total",
          flow_threshold: 0.02,
          height: 330,
          header: { show: true, title: "Energy distribution" },
          all_series_config: { float_precision: 1 },
          series: [
            { entity: "sensor.pv_power", name: "Solar", flow: "in", color: "#f59e0b", flow_extra: ["sensor.pv_energy_today"] },
            { entity: "sensor.grid_power", name: "Grid", color: "#ef4444", flow_extra: [{ entity: "sensor.grid_import_today", label: "←" }, { entity: "sensor.grid_export_today", label: "→" }] },
            { entity: "sensor.battery_power", name: "Battery", color: "#22c55e", flow_extra: ["sensor.battery_soc"] },
            { entity: "sensor.house_power", name: "House", flow: "out", color: "#3b82f6", flow_extra: ["sensor.house_energy_today"] },
            { entity: "sensor.wallbox_power", name: "Wallbox", flow: "out", color: "#a855f7" },
          ],
        },
      },
      {
        id: "flow-circles",
        title: "Energy distribution as circles",
        text: "Sources on the left, consumers on the right, the total in the middle. Dots travel in the direction of the flow; more power means a thicker line and faster dots. Sensors that change sign (grid, battery) switch sides on their own.",
        height: 300,
        config: {
          type: T,
          chart_type: "flow",
          flow_style: "circles",
          flow_hub: "Total",
          height: 250,
          header: { show: true, title: "Energy distribution" },
          all_series_config: { float_precision: 1 },
          series: [
            { entity: "sensor.pv_power", name: "Solar", flow: "in", color: "#f59e0b" },
            { entity: "sensor.grid_power", name: "Grid", color: "#ef4444" },
            { entity: "sensor.battery_power", name: "Battery", color: "#22c55e" },
            { entity: "sensor.house_power", name: "House", flow: "out", color: "#3b82f6" },
            { entity: "sensor.heating_power", name: "Heat pump", flow: "out", color: "#14b8a6" },
            { entity: "sensor.wallbox_power", name: "Wallbox", flow: "out", color: "#a855f7" },
          ],
        },
      },
      {
        id: "flow-bands",
        title: "Energy flow as bands",
        text: "The same data as bands: the width shows the share.",
        config: {
          type: T,
          chart_type: "flow",
          flow_rest: "Other",
          header: { show: true, title: "Energy flow" },
          all_series_config: { float_precision: 1 },
          series: [
            { entity: "sensor.pv_power", name: "Solar", flow: "in", color: "#f59e0b" },
            { entity: "sensor.grid_power", name: "Grid", color: "#ef4444" },
            { entity: "sensor.battery_power", name: "Battery", color: "#22c55e" },
            { entity: "sensor.house_power", name: "House", flow: "out", color: "#3b82f6" },
            { entity: "sensor.heating_power", name: "Heat pump", flow: "out", color: "#14b8a6" },
            { entity: "sensor.wallbox_power", name: "Wallbox", flow: "out", color: "#a855f7" },
          ],
        },
      },
      {
        id: "donut",
        title: "Donut and pie",
        text: "Shares right now. `chart_type: pie` is the filled variant.",
        config: {
          type: T,
          chart_type: "donut",
          style: "energy",
          header: { show: true, title: "Where the power goes" },
          series: [
            { entity: "sensor.house_power", name: "House" },
            { entity: "sensor.heating_power", name: "Heat pump" },
            { entity: "sensor.wallbox_power", name: "Wallbox" },
            { entity: "sensor.battery_charge", name: "Battery" },
          ],
        },
      },
    ],
  },
  {
    title: "Current values",
    examples: [
      {
        id: "gauge",
        title: "Gauge",
        text: "One value as a ring. Colour thresholds work here too.",
        config: {
          type: T,
          chart_type: "gauge",
          header: { show: true, title: "Battery" },
          series: [{ entity: "sensor.battery_soc", name: "Battery", color: "#22c55e", color_threshold: [{ value: 0, color: "#ef4444" }, { value: 20, color: "#f59e0b" }, { value: 50, color: "#22c55e" }] }],
        },
      },
      {
        id: "rings",
        title: "Rings",
        text: "Several series in a gauge become rings inside each other.",
        config: {
          type: T,
          chart_type: "gauge",
          header: { show: true, title: "Humidity" },
          series: [
            { entity: "sensor.humidity_living", name: "Living room" },
            { entity: "sensor.humidity_bedroom", name: "Bedroom" },
            { entity: "sensor.humidity_bath", name: "Bathroom" },
          ],
        },
      },
      {
        id: "ranking",
        title: "Ranking",
        text: "Current values as sorted bars.",
        config: {
          type: T,
          chart_type: "ranking",
          header: { show: true, title: "Warmest room" },
          series: [...temps, { entity: "sensor.temperature_bath", name: "Bathroom" }, { entity: "sensor.temperature_outside", name: "Outside" }],
        },
      },
    ],
  },
  {
    title: "Patterns and relations",
    examples: [
      {
        id: "heatmap",
        title: "Heatmap",
        text: "Days side by side, hours top to bottom. Sunny and cloudy days are visible at a glance.",
        config: { type: T, chart_type: "heatmap", graph_span: "14d", span: { end: "day" }, header: { show: true, title: "Solar power by hour" }, series: [{ entity: "sensor.pv_power", name: "Solar", color: "#f59e0b" }] },
      },
      {
        id: "histogram",
        title: "Histogram",
        text: "How long a value stayed in which range, in percent of the time.",
        config: {
          type: T,
          chart_type: "histogram",
          graph_span: "7d",
          header: { show: true, title: "How warm for how long" },
          series: [
            { entity: "sensor.temperature_living", name: "Living room" },
            { entity: "sensor.temperature_bedroom", name: "Bedroom" },
          ],
        },
      },
      {
        id: "xy",
        title: "Scatter with distribution and density",
        text: "One sensor against another: the first series is horizontal. `xy_histograms` adds the distribution at the edges, `xy_density` colours the areas where most dots are.",
        height: 360,
        config: {
          type: T,
          chart_type: "xy",
          graph_span: "14d",
          height: 300,
          xy_histograms: true,
          xy_density: true,
          header: { show: true, title: "Heat pump against outside temperature" },
          series: [
            { entity: "sensor.temperature_outside", name: "Outside" },
            { entity: "sensor.heating_power", name: "Heat pump", color: "#ef4444" },
          ],
        },
      },
      {
        id: "panels",
        title: "Several charts, one time axis",
        text: "`panel: 2` puts a series into its own chart area below. Zoom, pointer and tooltip move together.",
        height: 440,
        config: {
          type: T,
          graph_span: "48h",
          height: 360,
          zoom: true,
          now: { show: true },
          header: { show: true, title: "Bathroom" },
          series: [
            { entity: "sensor.temperature_bath", name: "Temperature", panel: 1, color: "#ef4444" },
            { entity: "sensor.humidity_bath", name: "Humidity", type: "area", panel: 2, color: "#06b6d4" },
            { entity: "sensor.heating_power", name: "Heat pump", type: "column", panel: 3, color: "#f59e0b", group_by: { func: "avg", duration: "1h" } },
          ],
        },
      },
    ],
  },
  {
    title: "Calculations without code",
    examples: [
      {
        id: "band",
        title: "Band from lowest to highest",
        text: "`band: true` shows the range of each time step behind the average line.",
        config: { type: T, graph_span: "7d", header: { show: true, title: "Outside temperature" }, series: [{ entity: "sensor.temperature_outside", name: "Outside", band: true, curve: "smooth", group_by: { func: "avg", duration: "6h" } }] },
      },
      {
        id: "moving-average",
        title: "Moving average",
        text: "Calms a noisy curve. Show both by adding the sensor twice.",
        config: {
          type: T,
          graph_span: "24h",
          header: { show: true, title: "House power" },
          series: [
            { entity: "sensor.house_power", name: "House", opacity: 0.5 },
            { entity: "sensor.house_power", name: "Average over 2 h", calc: { type: "moving_average", window: "2h" }, stroke_width: 3, color: "#f59e0b" },
          ],
        },
      },
      {
        id: "change",
        title: "Change per hour",
        text: "`calc: change` shows how fast a value rises or falls. The unit becomes °C/h.",
        config: {
          type: T,
          graph_span: "24h",
          header: { show: true, title: "How fast the bedroom cools down", show_states: true },
          lines: [{ value: 0 }],
          series: [{ entity: "sensor.temperature_bedroom", name: "Bedroom", type: "area", group_by: { func: "avg", duration: "30min" }, calc: "change" }],
        },
      },
      {
        id: "integral",
        title: "From power to energy",
        text: "`calc: integral` adds up the area under the curve: kW becomes kWh.",
        config: {
          type: T,
          graph_span: "24h",
          header: { show: true, title: "Solar, last 24 hours", show_states: true },
          yaxis: [{ id: "left" }, { id: "right", opposite: true }],
          series: [
            { entity: "sensor.pv_power", name: "Power", type: "area", color: "#f59e0b" },
            { entity: "sensor.pv_power", name: "Energy", calc: "integral", yaxis_id: "right", color: "#8b5cf6" },
          ],
        },
      },
      {
        id: "trend",
        title: "Trend line",
        text: "The straight line that fits the values best.",
        config: {
          type: T,
          graph_span: "7d",
          header: { show: true, title: "Outside temperature, 7 days" },
          series: [
            { entity: "sensor.temperature_outside", name: "Outside", group_by: { func: "avg", duration: "1h" } },
            { entity: "sensor.temperature_outside", name: "Trend", calc: "trend", line_style: "dashed", extend_to: false },
          ],
        },
      },
    ],
  },
  {
    title: "Marks, comparison and controls",
    examples: [
      {
        id: "marks",
        title: "Highest, lowest, average and yesterday",
        text: "`show.extremas` marks the highest and lowest value, `show.average` draws the mean, `compare: 1d` shows the day before pale behind it.",
        config: {
          type: T,
          graph_span: "24h",
          header: { show: true, title: "Living room", show_states: true },
          series: [{ entity: "sensor.temperature_living", name: "Living room", curve: "smooth", compare: "1d", show: { extremas: true, average: true } }],
        },
      },
      {
        id: "controls",
        title: "Time range buttons and toolbar",
        text: "`range_buttons` adds arrows to page to earlier periods and a quick choice of the range. `toolbar: true` adds zoom in, zoom out, reset and save as image.",
        config: {
          type: T,
          graph_span: "7d",
          toolbar: true,
          range_buttons: ["24h", "7d", "30d"],
          header: { show: true, title: "Solar power" },
          series: [{ entity: "sensor.pv_power", name: "Solar", type: "area", color: "#f59e0b" }],
        },
      },
      {
        id: "jumps",
        title: "Sudden jumps",
        text: "A window is opened and the temperature drops at once: Graphwerk draws the jump as a jump instead of a slow slope.",
        config: { type: T, graph_span: "24h", header: { show: true, title: "Bathroom, window opened at 10:00" }, series: [{ entity: "sensor.temperature_bath", name: "Bathroom", color: "#06b6d4" }] },
      },
    ],
  },
  {
    title: "Looks",
    examples: [
      {
        id: "line-styles",
        title: "Line styles and palettes",
        text: "`line_style` tells several lines apart. `palette` picks a ready-made colour set: modern, energy, muted, ocean, sunset, forest, pastel or accessible.",
        config: {
          type: T,
          graph_span: "48h",
          palette: "sunset",
          header: { show: true, title: "Palette sunset" },
          all_series_config: { curve: "smooth" },
          series: [
            { entity: "sensor.temperature_living", name: "Solid" },
            { entity: "sensor.temperature_office", name: "Dashed", line_style: "dashed" },
            { entity: "sensor.temperature_bedroom", name: "Dotted", line_style: "dotted" },
          ],
        },
      },
      {
        id: "style-minimal",
        title: "Style minimal",
        text: "`style` changes the overall look: `modern` (default), `minimal` or `energy`.",
        config: { type: T, style: "minimal", graph_span: "48h", header: { show: true, title: "Style minimal" }, series: temps },
      },
      {
        id: "style-energy",
        title: "Style energy",
        text: "Warm colours and filled areas for energy dashboards.",
        config: {
          type: T,
          style: "energy",
          graph_span: "24h",
          header: { show: true, title: "Style energy" },
          series: [
            { entity: "sensor.pv_power", name: "Solar", type: "area" },
            { entity: "sensor.house_power", name: "House", type: "area" },
          ],
        },
      },
    ],
  },
];

export const examples = groups.flatMap((g) => g.examples);
const only = new URLSearchParams(globalThis.location?.search ?? "").get("only");
export default examples.filter((e) => !only || only.split(",").includes(e.id)).map((e) => e.config);
