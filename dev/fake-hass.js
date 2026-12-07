// Fake Home Assistant object for local previews and screenshots. Example data only, no real home data.
// Everything is computed from the time with fixed pseudo-random noise, so two runs draw the same curves.
const H = 3_600_000;
const DAY = 24 * H;
const now = Date.now();
const lang = new URLSearchParams(globalThis.location?.search ?? "").get("lang") ?? "de";
const en = lang.startsWith("en");

/** Fixed pseudo-random number between 0 and 1 for a whole number. */
function rand(n, seed = 0) {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
}
/** Smooth noise between -1 and 1 that changes about once per `period`. */
function noise(t, period, seed = 0) {
  const x = t / period;
  const i = Math.floor(x);
  const f = x - i;
  const s = f * f * (3 - 2 * f);
  return (rand(i, seed) * (1 - s) + rand(i + 1, seed) * s) * 2 - 1;
}
const hourOf = (t) => {
  const d = new Date(t);
  return d.getHours() + d.getMinutes() / 60;
};
const dayOf = (t) => Math.floor((t - new Date(t).getTimezoneOffset() * 60_000) / DAY);
const bump = (h, centre, width) => Math.exp(-(((h - centre) / width) ** 2));

// Weather: every day has its own share of sun and its own temperature level.
const sunShare = (t) => 0.25 + 0.75 * rand(dayOf(t), 1);
const outside = (t) => 3 + 5 * noise(t, 4 * DAY, 2) + (2 + 3 * sunShare(t)) * Math.sin(((hourOf(t) - 9) / 24) * 2 * Math.PI) + 0.4 * noise(t, 40 * 60_000, 3);

function pv(t) {
  const h = hourOf(t);
  if (h < 8.2 || h > 16.4) return 0;
  const clear = 7.2 * Math.sin(((h - 8.2) / 8.2) * Math.PI) ** 1.3;
  // Passing clouds: deep, short dips on cloudy days, hardly any on clear days.
  const clouds = 1 - (1 - sunShare(t)) * (0.55 + 0.45 * noise(t, 25 * 60_000, 4)) - 0.08 * Math.abs(noise(t, 6 * 60_000, 5));
  return Math.max(0, clear * Math.max(0.06, clouds));
}

function house(t) {
  const h = hourOf(t);
  const d = dayOf(t);
  const base = 0.28 + 0.05 * noise(t, 20 * 60_000, 6);
  const fridge = 0.09 * (Math.sin(t / (11 * 60_000)) > 0.3 ? 1 : 0);
  const morning = 0.9 * bump(h, 7.2 + rand(d, 7) * 0.6, 0.7);
  const lunch = (rand(d, 8) > 0.4 ? 1.6 : 0.3) * bump(h, 12.4, 0.45);
  const evening = 1.3 * bump(h, 18.8 + rand(d, 9), 1.3);
  // Washing machine or dryer on some days.
  const appliance = rand(d, 10) > 0.5 ? 1.9 * bump(h, 14 + rand(d, 11) * 4, 0.5) : 0;
  return base + fridge + morning + lunch + evening + appliance;
}

const wallbox = (t) => (rand(dayOf(t), 12) > 0.55 && hourOf(t) > 11.5 && hourOf(t) < 14.5 && pv(t) > 2 ? Math.min(3.7, pv(t) - 1) : 0);
const heatpump = (t) => Math.max(0, 0.35 + 0.085 * (16 - outside(t)) + 0.12 * noise(t, 90 * 60_000, 13)) * (Math.sin(t / (37 * 60_000)) > -0.5 ? 1 : 0.15);
const demand = (t) => house(t) + wallbox(t) + heatpump(t);

// Battery: charges from surplus by day, feeds the house in the evening and early night. Positive = discharging.
function battery(t) {
  const h = hourOf(t);
  const surplus = pv(t) - demand(t);
  if (surplus > 0.1) return -Math.min(surplus, 3.5) * (soc(t) < 97 ? 1 : 0);
  if ((h >= 16 || h < 1.5) && soc(t) > 12) return Math.min(-surplus, 3);
  return 0;
}
// Charge level as a plausible daily curve (not a real integration of the power).
function soc(t) {
  const h = hourOf(t);
  const top = 35 + 62 * sunShare(t);
  const low = 10 + 8 * rand(dayOf(t) - 1, 1);
  if (h < 8.5) return Math.max(low, low + (1.5 - h) * 6 * (h < 1.5 ? 1 : 0));
  if (h < 14.5) return low + (top - low) * ((h - 8.5) / 6) ** 0.9;
  if (h < 16.5) return top;
  return top - (top - low - 9) * ((h - 16.5) / 7.5);
}
// Positive = import, negative = export.
const grid = (t) => demand(t) - pv(t) - battery(t);

// Rooms: slow to follow, with a night setback and airing in the morning.
function room(target, setback, seed, airing = 0) {
  return (t) => {
    const h = hourOf(t);
    // Cools down slowly after 22:30 and warms up again from 5:30.
    const cooled = (hours) => setback * (1 - Math.exp(-hours / 3));
    const night = h >= 22.5 ? cooled(h - 22.5) : h < 5.5 ? cooled(h + 1.5) : h < 8.5 ? cooled(7) * (1 - (h - 5.5) / 3) : 0;
    const air = airing * bump(h, 7.6 + rand(dayOf(t), seed) * 0.5, 0.25);
    const sun = 1.1 * sunShare(t) * bump(h, 14, 2.5);
    return target - night - air + sun + 0.25 * noise(t, 50 * 60_000, seed) + 0.03 * (outside(t) - 4);
  };
}
const livingTemp = room(21.6, 1.6, 20);
const bedroomTemp = room(18.4, 1.4, 21, 2.8);
const officeTemp = room(20.8, 2.4, 22);
// Bathroom: the window is opened at 10:00 every day, the temperature drops at once and recovers slowly.
const bathTemp = (t) => {
  const since = hourOf(t) - 10;
  return room(22.4, 1.2, 23)(t) - (since >= 0 && since < 8 ? (6 + 3 * rand(dayOf(t), 24)) * Math.exp(-since / 1.1) : 0);
};
const humidity = (base, seed, shower = 0) => (t) => base + 6 * noise(t, 5 * H, seed) - 0.5 * (outside(t) - 4) * 0.4 + shower * bump(hourOf(t), 6.9 + rand(dayOf(t), seed) * 0.4, 0.35) + 0.6 * noise(t, 15 * 60_000, seed + 1);

const round = (digits) => (fn) => (t) => Number(fn(t).toFixed(digits));
// Energy since midnight in kWh: the power curve added up in 10-minute steps.
const today = (power) => (t) => {
  const start = new Date(t).setHours(0, 0, 0, 0);
  let sum = 0;
  for (let x = start; x < t; x += 600_000) sum += power(x) / 6;
  return sum;
};

const generators = {
  "sensor.temperature_living": round(1)(livingTemp),
  "sensor.temperature_bedroom": round(1)(bedroomTemp),
  "sensor.temperature_office": round(1)(officeTemp),
  "sensor.temperature_bath": round(1)(bathTemp),
  "sensor.temperature_outside": round(1)(outside),
  "sensor.humidity_living": round(0)(humidity(46, 30)),
  "sensor.humidity_bedroom": round(0)(humidity(54, 31)),
  "sensor.humidity_bath": round(0)(humidity(57, 32, 28)),
  "sensor.pv_power": round(2)(pv),
  "sensor.house_power": round(2)(house),
  "sensor.wallbox_power": round(2)(wallbox),
  "sensor.heating_power": round(2)(heatpump),
  "sensor.grid_power": round(2)(grid),
  "sensor.grid_import": round(2)((t) => Math.max(0, grid(t))),
  "sensor.grid_export": round(2)((t) => Math.max(0, -grid(t))),
  "sensor.battery_power": round(2)(battery),
  "sensor.battery_charge": round(2)((t) => Math.max(0, -battery(t))),
  "sensor.battery_discharge": round(2)((t) => Math.max(0, battery(t))),
  "sensor.battery_soc": round(0)(soc),
  "sensor.pv_energy_today": round(1)(today(pv)),
  "sensor.house_energy_today": round(1)(today(demand)),
  "sensor.grid_import_today": round(1)(today((t) => Math.max(0, grid(t)))),
  "sensor.grid_export_today": round(1)(today((t) => Math.max(0, -grid(t)))),
};

// Quarter-hourly prices in EUR/kWh for today and tomorrow: cheap at night and around noon, dear in the evening.
const dayStart = new Date(new Date().setHours(0, 0, 0, 0)).getTime();
const prices = [];
for (let i = 0; i < 192; i++) {
  const t = dayStart + i * 15 * 60_000;
  const h = hourOf(t);
  const total = 0.262 + 0.05 * bump(h, 7.5, 1.6) + 0.085 * bump(h, 18.5, 1.9) - 0.06 * bump(h, 13, 2.2) * sunShare(t) - 0.035 * bump(h, 3, 2.5) + 0.012 * noise(t, 45 * 60_000, 40);
  prices.push({ startsAt: new Date(t).toISOString(), total: Math.round(total * 10000) / 10000 });
}

const NAMES = {
  "sensor.temperature_living": ["Wohnzimmer", "Living room", "°C"],
  "sensor.temperature_bedroom": ["Schlafzimmer", "Bedroom", "°C"],
  "sensor.temperature_office": ["Büro", "Office", "°C"],
  "sensor.temperature_bath": ["Bad", "Bathroom", "°C"],
  "sensor.temperature_outside": ["Außen", "Outside", "°C"],
  "sensor.humidity_living": ["Luftfeuchte Wohnzimmer", "Humidity living room", "%"],
  "sensor.humidity_bedroom": ["Luftfeuchte Schlafzimmer", "Humidity bedroom", "%"],
  "sensor.humidity_bath": ["Luftfeuchte Bad", "Humidity bathroom", "%"],
  "sensor.pv_power": ["PV-Leistung", "Solar power", "kW"],
  "sensor.house_power": ["Haus", "House", "kW"],
  "sensor.wallbox_power": ["Wallbox", "Wallbox", "kW"],
  "sensor.heating_power": ["Wärmepumpe", "Heat pump", "kW"],
  "sensor.grid_power": ["Netz", "Grid", "kW"],
  "sensor.grid_import": ["Netzbezug", "Grid import", "kW"],
  "sensor.grid_export": ["Einspeisung", "Grid export", "kW"],
  "sensor.battery_power": ["Akku", "Battery", "kW"],
  "sensor.battery_charge": ["Akku laden", "Battery charging", "kW"],
  "sensor.battery_discharge": ["Akku entladen", "Battery discharging", "kW"],
  "sensor.battery_soc": ["Akku", "Battery", "%"],
  "sensor.pv_energy_today": ["PV heute", "Solar today", "kWh"],
  "sensor.house_energy_today": ["Verbrauch heute", "Consumption today", "kWh"],
  "sensor.grid_import_today": ["Netzbezug heute", "Grid import today", "kWh"],
  "sensor.grid_export_today": ["Einspeisung heute", "Grid export today", "kWh"],
};

function state(entity, value, attrs = {}) {
  return { entity_id: entity, state: String(value), attributes: attrs, last_updated: new Date(now).toISOString() };
}

const states = {};
for (const [id, [de, english, unit]] of Object.entries(NAMES)) {
  states[id] = state(id, generators[id](now), { friendly_name: en ? english : de, unit_of_measurement: unit });
}
const price = prices.findLast((p) => Date.parse(p.startsAt) <= now)?.total ?? 0.27;
states["sensor.electricity_price"] = state("sensor.electricity_price", price, {
  friendly_name: en ? "Electricity price" : "Strompreis",
  unit_of_measurement: "EUR/kWh",
  // Both days in one list, as some integrations provide it.
  prices,
  today: prices.slice(0, 96),
  tomorrow: prices.slice(96),
});

export const hass = {
  language: lang,
  locale: { language: lang },
  themes: { darkMode: false },
  states,
  async callWS(msg) {
    if (msg.type === "history/history_during_period") {
      const out = {};
      const start = Date.parse(msg.start_time);
      const end = Math.min(Date.parse(msg.end_time), now);
      // Long windows get coarser steps, like long-term data.
      const step = (end - start > 20 * DAY ? 30 : end - start > 3 * DAY ? 10 : 3) * 60_000;
      for (const id of msg.entity_ids) {
        const gen = generators[id];
        if (!gen) continue;
        const rows = [];
        // Like the real recorder: a row only when the value changes (sparse, uneven spacing).
        let last;
        for (let t = Math.ceil(start / step) * step; t <= end; t += step) {
          const v = String(gen(t));
          if (v === last) continue;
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
