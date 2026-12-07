// Fake Home Assistant object for local previews and screenshots. Example data only, no real home data.
const H = 3_600_000;
const now = Date.now();
const dayStart = new Date(new Date().setHours(0, 0, 0, 0)).getTime();

function wave(base, amp, period, phase = 0) {
  return (t) => base + amp * Math.sin(((t / H) * 2 * Math.PI) / period + phase);
}

const generators = {
  "sensor.temperature_living": wave(21, 1.2, 24, -1.5),
  "sensor.temperature_outside": wave(4, 4, 24, -2),
  "sensor.pv_power": (t) => {
    const h = new Date(t).getHours() + new Date(t).getMinutes() / 60;
    return h < 8 || h > 16.5 ? 0 : Math.max(0, 6.5 * Math.sin(((h - 8) / 8.5) * Math.PI) + (Math.sin(t / 900000) * 0.6));
  },
  // Bathroom: window opened at 14:00, temperature drops 9 degrees at once and recovers slowly.
  "sensor.temperature_bath": (t) => {
    const h = (t - dayStart) / H;
    const drop = h >= 14 ? 9 * Math.exp(-(h - 14) / 1.2) : 0;
    return Math.round((22 - h * 0.03 - drop + 0.06 * Math.sin(t / 1500000)) * 10) / 10;
  },
  // Signed power sensors for the flow diagram: positive = feeding in, negative = drawing out.
  "sensor.grid_power": (t) => 0.9 + 0.5 * Math.sin(t / 2400000),
  "sensor.battery_power": (t) => -1.2 + 0.4 * Math.sin(t / 1800000),
  "sensor.house_power": (t) => 1.1 + 0.3 * Math.sin(t / 2000000),
  "sensor.wallbox_power": () => 0.7,
  "sensor.heating_power": (t) => Math.max(0, 6 - 0.45 * (4 + 4 * Math.sin((((t / H) * 2 * Math.PI) / 24) - 2)) + 0.5 * Math.sin(t / 500000)),
  "sensor.humidity_bath": (t) => 55 + 12 * Math.sin(t / 9000000),
  "sensor.battery_soc": (t) => 35 + 50 * Math.max(0, Math.min(1, (new Date(t).getHours() - 9) / 6)),
};

const prices = [];
for (let i = 0; i < 48; i++) {
  const t = dayStart + i * H;
  const h = i % 24;
  const total = 0.24 + 0.08 * Math.sin(((h - 6) / 24) * 2 * Math.PI) + (h >= 17 && h <= 20 ? 0.06 : 0) - (h >= 11 && h <= 14 ? 0.05 : 0);
  prices.push({ startsAt: new Date(t).toISOString(), total: Math.round(total * 1000) / 1000 });
}

function state(entity, value, attrs = {}) {
  return { entity_id: entity, state: String(value), attributes: attrs, last_updated: new Date(now).toISOString() };
}

export const hass = {
  language: "de",
  locale: { language: "de" },
  themes: { darkMode: false },
  states: {
    "sensor.temperature_living": state("sensor.temperature_living", 21.4, { friendly_name: "Wohnzimmer", unit_of_measurement: "°C" }),
    "sensor.temperature_outside": state("sensor.temperature_outside", 3.2, { friendly_name: "Außen", unit_of_measurement: "°C" }),
    "sensor.temperature_bath": state("sensor.temperature_bath", 21.8, { friendly_name: "Bad", unit_of_measurement: "°C" }),
    "sensor.grid_power": state("sensor.grid_power", 0.9, { friendly_name: "Netz", unit_of_measurement: "kW" }),
    "sensor.battery_power": state("sensor.battery_power", -1.2, { friendly_name: "Akku", unit_of_measurement: "kW" }),
    "sensor.house_power": state("sensor.house_power", 1.1, { friendly_name: "Haus", unit_of_measurement: "kW" }),
    "sensor.wallbox_power": state("sensor.wallbox_power", 0.7, { friendly_name: "Wallbox", unit_of_measurement: "kW" }),
    "sensor.heating_power": state("sensor.heating_power", 4.2, { friendly_name: "Heizleistung", unit_of_measurement: "kW" }),
    "sensor.humidity_bath": state("sensor.humidity_bath", 58, { friendly_name: "Luftfeuchte Bad", unit_of_measurement: "%" }),
    "sensor.pv_power": state("sensor.pv_power", 2.1, { friendly_name: "PV-Leistung", unit_of_measurement: "kW" }),
    "sensor.battery_soc": state("sensor.battery_soc", 78, { friendly_name: "Akku", unit_of_measurement: "%" }),
    "sensor.electricity_price": state("sensor.electricity_price", 0.27, { friendly_name: "Strompreis", unit_of_measurement: "EUR/kWh", today: prices.slice(0, 24), tomorrow: prices.slice(24) }),
  },
  async callWS(msg) {
    if (msg.type === "history/history_during_period") {
      const out = {};
      const start = Date.parse(msg.start_time);
      const end = Math.min(Date.parse(msg.end_time), now);
      for (const id of msg.entity_ids) {
        const gen = generators[id];
        if (!gen) continue;
        const rows = [];
        // Like the real recorder: a row only when the value changes (sparse, uneven spacing).
        const sparse = id === "sensor.temperature_bath";
        let last;
        for (let t = start; t <= end; t += (sparse ? 1 : 5) * 60_000) {
          const v = gen(t).toFixed(2);
          if (sparse && v === last) continue;
          rows.push({ s: v, lu: t / 1000 });
          last = v;
        }
        out[id] = rows;
      }
      return out;
    }
    return {};
  },
};
