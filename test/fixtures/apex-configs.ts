// Typical apexcharts-card configurations as they are shared in the Home Assistant community.
// Example entities only, no real home data.
export const tibberPrices = {
  type: "custom:apexcharts-card",
  graph_span: "48h",
  span: { start: "day" },
  now: { show: true, label: "Now" },
  header: { show: true, title: "Electricity price", show_states: true },
  apex_config: { chart: { height: "250px" }, legend: { show: false }, yaxis: { min: 0 } },
  series: [
    {
      entity: "sensor.electricity_price",
      type: "column",
      float_precision: 3,
      data_generator: `return entity.attributes.today.map((start, index) => {
        return [new Date(start["startsAt"]).getTime(), entity.attributes.today[index]["total"]];
      });`,
    },
  ],
};

export const nordpool = {
  type: "custom:apexcharts-card",
  graph_span: "24h",
  span: { start: "day" },
  series: [
    {
      entity: "sensor.nordpool_kwh_de",
      type: "line",
      curve: "stepline",
      data_generator: "return entity.attributes.raw_today.map((entry) => [new Date(entry.start), entry.value]);",
    },
  ],
};

export const solcast = {
  type: "custom:apexcharts-card",
  graph_span: "1d",
  span: { start: "day" },
  series: [
    {
      entity: "sensor.solcast_pv_forecast_forecast_today",
      type: "area",
      name: "Forecast",
      data_generator: "return entity.attributes.detailedForecast.map((e) => [new Date(e.period_start).getTime(), e.pv_estimate]);",
    },
    { entity: "sensor.pv_power", type: "line", name: "Actual", group_by: { func: "avg", duration: "30min" } },
  ],
};

export const dailyEnergy = {
  type: "custom:apexcharts-card",
  graph_span: "7d",
  span: { end: "day" },
  update_delay: "3s",
  apex_config: { chart: { height: 250, toolbar: { show: false } }, dataLabels: { enabled: true } },
  series: [{ entity: "sensor.energy_import", type: "column", group_by: { func: "diff", duration: "1d" }, show: { datalabels: true } }],
};

export const temperatures = {
  type: "custom:apexcharts-card",
  experimental: { color_threshold: true },
  yaxis: [{ id: "temp", min: "~15", max: "~25", decimals: 0 }],
  series: [
    {
      entity: "sensor.living_temperature",
      yaxis_id: "temp",
      color_threshold: [
        { value: 22, color: "red" },
        { value: 18, color: "blue" },
      ],
      show: { extremas: true },
    },
    { entity: "binary_sensor.window", transform: "return x === 'on' ? 1 : 0;", yaxis_id: "temp", time_delta: "+1h" },
  ],
};

// Patterns seen in real dashboards: colours without "#", units with a leading space,
// stacked areas via apex_config, a dashed forecast line via stroke.dashArray.
export const pvDashboard = {
  type: "custom:apexcharts-card",
  graph_span: "24h",
  span: { start: "day" },
  now: { show: true, color: "9E9E9E" },
  all_series_config: { curve: "smooth", type: "area", unit: " W", group_by: { duration: "5min", func: "avg" } },
  apex_config: { chart: { height: 200, stacked: true }, stroke: { dashArray: [0, 6] } },
  series: [
    { entity: "sensor.string_1_power", color: "FDB813", color_threshold: [{ value: 10, color: "4DD0E1" }] },
    { entity: "sensor.pv_forecast", type: "line" },
  ],
};
