import { LitElement, css, html, nothing } from "lit";
import { ConfigError, normalizeConfig, type GraphwerkConfig, type SeriesConfig } from "./config";
import type { ECharts } from "./chart/engine";
import { loadChartModule, moduleKey } from "./chart/modules";
import { buildOption, DEFAULT_PALETTE, formatNumber, valueAt, type SeriesInput, type Theme } from "./chart/build";
import { calcUnit } from "./data/calc";
import { parseDuration } from "./data/duration";
import { appendLive, currentValue, loadSeries } from "./data/series";
import { computeWindow } from "./data/span";
import type { HassEntity, HassLike, Point } from "./data/types";

const VERSION = "__VERSION__";
const RENDER_THROTTLE_MS = 1000;
const TICK_MS = 60_000;
const DEFAULT_RELOAD = "10min";
// Chart types with a time axis; only these can be moved to an earlier period.
const TIME_CHARTS: readonly string[] = ["line", "mirror", "heatmap", "histogram", "xy"];

interface HomeAssistant extends HassLike {
  locale?: { language?: string };
  language?: string;
  themes?: { darkMode?: boolean };
}

export class GraphwerkCard extends LitElement {
  static properties = {
    _config: { state: true },
    _error: { state: true },
    _loading: { state: true },
    _shift: { state: true },
    _span: { state: true },
  };

  private _hass?: HomeAssistant;
  private _config?: GraphwerkConfig;
  private _error?: string;
  private _loading = false;
  private _points: Point[][] = [];
  private _compare: Array<Point[] | undefined> = [];
  private _bands: Array<{ min: Point[]; max: Point[] } | undefined> = [];
  private _zoom?: [number, number];
  private _range: [number, number] = [0, 0];
  /** Range buttons: how many windows back (0 = the configured window) and a chosen window length. */
  private _shift = 0;
  private _span?: string;
  private _chart?: ECharts;
  private _resize?: ResizeObserver;
  private _visibility?: IntersectionObserver;
  private _visible = false;
  private _dirty = false;
  private _renderTimer?: number;
  private _tick?: number;
  private _lastReload = 0;
  private _loadToken = 0;
  private _moduleFor = "line";

  static async getConfigElement(): Promise<HTMLElement> {
    // The editor (and its YAML parser for the import) is only downloaded when someone edits a card.
    await import("./editor/editor");
    return document.createElement("graphwerk-card-editor");
  }

  static getStubConfig(hass?: HomeAssistant): Record<string, unknown> {
    // Start with a sensor that has a unit (temperature first), so the preview shows a real chart.
    const states = hass ? Object.values(hass.states) : [];
    const numeric = states.filter((s) => s.entity_id?.startsWith("sensor.") && typeof s.attributes.unit_of_measurement === "string" && !Number.isNaN(Number(s.state)));
    const pick = numeric.find((s) => s.attributes.device_class === "temperature") ?? numeric[0];
    if (pick?.entity_id) return { header: { show_states: true }, graph_span: "24h", series: [{ entity: pick.entity_id, type: "area" }] };
    return { graph_span: "24h", series: [{ entity: "sun.sun", attribute: "elevation", name: "Sonnenhöhe", unit: "°", type: "area" }] };
  }

  setConfig(config: unknown): void {
    try {
      this._config = normalizeConfig(config);
      this._error = undefined;
    } catch (e) {
      if (e instanceof ConfigError) throw e;
      throw new ConfigError(String(e));
    }
    this._points = [];
    this._shift = 0;
    this._span = undefined;
    if (this._hass) void this._reload();
  }

  set hass(hass: HomeAssistant) {
    const old = this._hass;
    this._hass = hass;
    if (!this._config) return;
    if (!old) {
      void this._reload();
      return;
    }
    // Only react when one of our own entities changed: Home Assistant sets hass on every state change in the house.
    let changed = false;
    this._config.series.forEach((s, i) => {
      for (const e of s.flow_extra ?? []) {
        const id = typeof e === "string" ? e : e.entity;
        if (hass.states[id] !== old.states[id]) changed = true;
      }
      if (hass.states[s.entity] === old.states[s.entity]) return;
      changed = true;
      if (this._points[i] && !this._shift) this._points[i] = appendLive(this._points[i], hass, s);
    });
    if (changed) {
      this.requestUpdate(); // header states
      this._scheduleChart();
    }
  }

  get hass(): HomeAssistant | undefined {
    return this._hass;
  }

  getCardSize(): number {
    const height = this._config?.height;
    return height ? Math.ceil((height + 80) / 50) : 4;
  }

  getGridOptions(): Record<string, number> {
    // With a fixed chart height (e.g. taken over from apex_config.chart.height) the card
    // must grow with its content; a fixed row count would cut the chart off.
    if (this._config?.height) return { columns: 12, min_rows: 3, min_columns: 6 };
    return { rows: 4, columns: 12, min_rows: 3, min_columns: 6 };
  }

  connectedCallback(): void {
    super.connectedCallback();
    this._tick = window.setInterval(() => this._onTick(), TICK_MS);
    if (this.hasUpdated) this._observe();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    window.clearInterval(this._tick);
    window.clearTimeout(this._renderTimer);
    this._resize?.disconnect();
    this._visibility?.disconnect();
    this._chart?.dispose();
    this._chart = undefined;
  }

  protected firstUpdated(): void {
    this._observe();
  }

  private _observe(): void {
    const el = this.renderRoot.querySelector<HTMLElement>(".chart");
    if (!el) return;
    this._visibility?.disconnect();
    // Charts outside the screen (other view, collapsed section) are not drawn at all.
    this._visibility = new IntersectionObserver((entries) => {
      this._visible = entries.some((e) => e.isIntersecting);
      // Moving dots would keep animating off screen; such a chart is rebuilt when it comes back.
      if (!this._visible && this._chart && this._moduleFor === "flow-circles") {
        this._chart.dispose();
        this._chart = undefined;
      }
      if (this._visible && (this._dirty || !this._chart)) this._scheduleChart(true);
    });
    this._visibility.observe(el);
    this._resize?.disconnect();
    this._resize = new ResizeObserver(() => this._chart?.resize());
    this._resize.observe(el);
  }

  private _onTick(): void {
    if (!this._config) return;
    const every = parseDuration(this._config.update_interval ?? DEFAULT_RELOAD) ?? 600_000;
    if (Date.now() - this._lastReload >= every) void this._reload();
    else this._scheduleChart(); // moves the time window and the "now" line
  }

  private async _reload(): Promise<void> {
    const hass = this._hass;
    const config = this._config;
    if (!hass || !config) return;
    const token = ++this._loadToken;
    this._lastReload = Date.now();
    this._loading = this._points.length === 0;
    const [start, end] = this._window();
    const live = !this._shift;
    try {
      const [points, compare, bands] = await Promise.all([
        Promise.all(config.series.map((s) => loadSeries(hass, this._dataConfig(config, s), start, end))),
        Promise.all(config.series.map((s) => this._loadCompare(hass, s, start, end))),
        Promise.all(config.series.map((s) => this._loadBand(hass, config, s, start, end))),
      ]);
      if (token !== this._loadToken) return; // a newer config or reload won
      this._compare = compare;
      this._bands = bands;
      this._points = live ? points.map((p, i) => appendLive(p, this._hass ?? hass, this._dataConfig(config, config.series[i]))) : points;
      this._error = undefined;
      this.requestUpdate(); // header values of attribute series
    } catch (e) {
      if (token !== this._loadToken) return;
      this._error = `Daten konnten nicht geladen werden: ${(e as { message?: string })?.message ?? e}`;
    }
    this._loading = false;
    this._scheduleChart(true);
  }

  /** The visible time window, including the choice made with the range buttons. */
  private _window(now = Date.now()): [number, number] {
    const config = this._config!;
    let span = config.span;
    // A chosen length ends where the configured window ends (end of today, of this week, …).
    if (this._span && span?.start) span = { ...span, start: undefined, end: span.start };
    const [start, end] = computeWindow(this._span ?? config.graph_span, span, now);
    const shift = this._shift * (end - start);
    return [start + shift, end + shift];
  }

  private _move(step: number): void {
    this._shift = Math.min(0, this._shift + step);
    this._zoom = undefined;
    void this._reload();
  }

  /** Toolbar: zooms around the middle of what is visible. factor < 1 zooms in. */
  private _zoomBy(factor: number): void {
    const [start, end] = this._range;
    const [from, to] = this._zoom ?? this._range;
    const middle = (from + to) / 2;
    const half = Math.max(60_000, ((to - from) / 2) * factor);
    const next: [number, number] = [Math.max(start, middle - half), Math.min(end, middle + half)];
    this._zoom = next[0] <= start && next[1] >= end ? undefined : next;
    this._scheduleChart(true);
  }

  private _resetZoom(): void {
    this._zoom = undefined;
    this._scheduleChart(true);
  }

  /** Toolbar: saves the chart as a PNG image. */
  private _saveImage(): void {
    if (!this._chart) return;
    const link = document.createElement("a");
    link.href = this._chart.getDataURL({ type: "png", pixelRatio: 2, backgroundColor: this._theme().background });
    link.download = `${(this._config?.header?.title ?? "graphwerk").replace(/[^\w\- äöüÄÖÜß]+/g, "").trim() || "graphwerk"}.png`;
    link.click();
  }

  private _pickSpan(span: string): void {
    this._span = span === this._config?.graph_span ? undefined : span;
    this._shift = 0;
    this._zoom = undefined;
    void this._reload();
  }

  /** A heatmap needs exactly one value per hour, whatever the series says. */
  private _dataConfig(config: GraphwerkConfig, s: SeriesConfig): SeriesConfig {
    if (config.chart_type !== "heatmap") return s;
    const func = s.group_by?.func && s.group_by.func !== "raw" ? s.group_by.func : "avg";
    // Home Assistant stores a value only when it changes, so an hour without rows keeps the last value
    // (e.g. solar power stays 0 all night).
    return { ...s, group_by: { func, duration: "1h", fill: "last" } };
  }

  /** Loads the lowest and highest value per time step for `band: true`. */
  private async _loadBand(hass: HomeAssistant, config: GraphwerkConfig, s: SeriesConfig, start: number, end: number): Promise<{ min: Point[]; max: Point[] } | undefined> {
    if (!s.band || (config.chart_type ?? "line") !== "line" || s.type === "column" || s.data_path || s.data_generator || s.calc) return undefined;
    // Without an own step size the window is cut into about 48 steps of a round length.
    const auto = [5, 10, 15, 30, 60, 120, 180, 360, 720, 1440].find((m) => (end - start) / (m * 60_000) <= 48) ?? 1440;
    const load = (kind: "min" | "max") =>
      loadSeries(hass, s.statistics ? { ...s, statistics: { ...s.statistics, type: kind } } : { ...s, group_by: { ...s.group_by, func: kind, duration: s.group_by?.duration ?? `${auto}min` } }, start, end);
    try {
      const [min, max] = await Promise.all([load("min"), load("max")]);
      return { min, max };
    } catch {
      return undefined; // the band is decoration, the line still works without it
    }
  }

  /** Loads the same series from an earlier period ("compare: 1d"), shifted into the current window. */
  private async _loadCompare(hass: HomeAssistant, s: SeriesConfig, start: number, end: number): Promise<Point[] | undefined> {
    const back = Math.abs(parseDuration(s.compare) ?? 0);
    if (!back || s.type === "column" || s.data_path || s.data_generator) return undefined;
    const own = parseDuration(s.offset) ?? 0;
    try {
      return await loadSeries(hass, { ...s, offset: `${own - back}ms` }, start, end);
    } catch {
      return undefined; // the comparison is optional, the chart still works without it
    }
  }

  private _scheduleChart(immediate = false): void {
    if (!this._visible) {
      this._dirty = true;
      return;
    }
    if (this._renderTimer !== undefined) {
      if (!immediate) return;
      window.clearTimeout(this._renderTimer);
    }
    this._renderTimer = window.setTimeout(
      () => {
        this._renderTimer = undefined;
        void this._drawChart();
      },
      immediate ? 0 : RENDER_THROTTLE_MS,
    );
  }

  private async _drawChart(): Promise<void> {
    const config = this._config;
    const hass = this._hass;
    const el = this.renderRoot.querySelector<HTMLElement>(".chart");
    if (!config || !hass || !el || this._points.length !== config.series.length) return;
    // Optional chart types must be registered before the chart instance is created,
    // otherwise ECharts does not run their layout. A chart created without them is rebuilt.
    const chartType = moduleKey(config);
    if (this._moduleFor !== chartType) {
      await loadChartModule(chartType);
      if (this._config !== config) return; // the config changed while loading
      this._moduleFor = chartType;
      this._chart?.dispose();
      this._chart = undefined;
    }
    if (!this._chart) {
      // ECharts is only downloaded once a chart is actually visible.
      const { createChart } = await import("./chart/engine");
      if (!this.isConnected || this._chart) return;
      this._chart = createChart(el);
      // Remember the zoomed range, because every redraw rebuilds the chart option.
      this._chart.on("datazoom", () => {
        const zoom = (this._chart?.getOption() as { dataZoom?: Array<{ startValue?: number; endValue?: number; start?: number; end?: number }> }).dataZoom?.[0];
        if (!zoom || typeof zoom.startValue !== "number" || typeof zoom.endValue !== "number") return;
        this._zoom = (zoom.start ?? 0) <= 0.01 && (zoom.end ?? 100) >= 99.99 ? undefined : [zoom.startValue, zoom.endValue];
      });
      this._chart.getZr().on("dblclick", () => {
        if (!this._zoom) return;
        this._zoom = undefined;
        this._scheduleChart(true);
      });
    }
    this._dirty = false;
    const now = Date.now();
    const [start, end] = this._window(now);
    const inputs: SeriesInput[] = config.series.map((s, i) => ({
      cfg: s,
      name: this._seriesName(s),
      unit: this._seriesUnit(s),
      points: this._points[i].filter((p) => p[0] >= start - 86_400_000 && p[0] <= end + 86_400_000),
      compare: this._compare[i],
      band: this._bands[i],
      extras: config.chart_type === "flow" ? this._flowExtras(s) : undefined,
    }));
    // The toolbar needs zooming, so it turns it on.
    const drawn = config.toolbar && !config.zoom ? { ...config, zoom: true } : config;
    const zoom = drawn.zoom ? this._zoom : undefined;
    const motion = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    this._range = [start, end];
    const option = buildOption(drawn, inputs, { start, end, now, theme: this._theme(), locale: this._locale(), zoom, height: el.clientHeight, motion });
    this._chart.setOption(option, { notMerge: true, lazyUpdate: true });
  }

  private _entity(s: SeriesConfig): HassEntity | undefined {
    return this._hass?.states[s.entity];
  }

  private _seriesName(s: SeriesConfig): string {
    const friendly = this._entity(s)?.attributes.friendly_name;
    return s.name ?? (typeof friendly === "string" ? friendly : s.entity);
  }

  private _seriesUnit(s: SeriesConfig): string {
    if (s.unit !== undefined) return s.unit;
    const unit = this._entity(s)?.attributes.unit_of_measurement;
    const own = !s.attribute && typeof unit === "string" ? unit : "";
    return s.calc ? calcUnit(own, s.calc) : own;
  }

  private _locale(): string {
    return this._config?.locale ?? this._hass?.locale?.language ?? this._hass?.language ?? navigator.language;
  }

  private _theme(): Theme {
    // Canvas cannot read CSS variables, so the theme colours are resolved here.
    const style = getComputedStyle(this);
    const v = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
    return {
      text: v("--primary-text-color", "#212121"),
      secondaryText: v("--secondary-text-color", "#727272"),
      divider: v("--divider-color", "rgba(127,127,127,.25)"),
      background: v("--card-background-color", v("--ha-card-background", "#fff")),
      palette: DEFAULT_PALETTE,
      fontFamily: style.fontFamily || undefined,
    };
  }

  private _headerStates() {
    const config = this._config!;
    if (!config.header?.show_states) return nothing;
    const shown = config.series
      .map((s, i) => ({ s, i }))
      .filter(({ s }) => s.show?.in_header !== false);
    return html`<div class="states">
      ${shown.map(({ s, i }) => {
        // Series from an attribute list (prices, forecasts) show the value that is valid right now.
        const value = s.data_path || s.data_generator || s.calc
          ? valueAt(this._points[i] ?? [], Date.now())
          : currentValue(this._hass!, s);
        const shownValue = value === null ? "–" : formatNumber(value, s.float_precision ?? 1, this._locale());
        const palette = config.color_list?.length ? config.color_list : DEFAULT_PALETTE;
        const color = config.header?.colorize_states ? (s.color ?? palette[i % palette.length]) : undefined;
        return html`<div class="state">
          <span class="value" style=${color ? `color:${color}` : ""}>${shownValue}<small>${this._seriesUnit(s)}</small></span>
          ${s.show?.name_in_header === false ? nothing : html`<span class="name">${this._seriesName(s)}</span>`}
        </div>`;
      })}
    </div>`;
  }

  /** Texts of the extra values of a flow circle, e.g. "↓ 4,2 kWh" or "62 %". */
  private _flowExtras(s: SeriesConfig): string[] {
    return (s.flow_extra ?? []).map((e) => {
      const extra = typeof e === "string" ? { entity: e } : e;
      const entity = this._hass?.states[extra.entity];
      const raw = entity ? (extra.attribute ? entity.attributes[extra.attribute] : entity.state) : undefined;
      const value = Number(raw);
      const unit = extra.unit ?? (extra.attribute ? "" : String(entity?.attributes.unit_of_measurement ?? ""));
      const shown = raw === undefined || raw === null || raw === "" || Number.isNaN(value) ? "–" : formatNumber(value, extra.float_precision ?? 1, this._locale());
      return `${extra.label ? `${extra.label} ` : ""}${shown}${unit ? ` ${unit}` : ""}`;
    });
  }

  private _rangeLabel(): string {
    const [start, end] = this._window();
    const locale = this._locale();
    const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });
    const last = end - 1;
    if (new Date(start).toDateString() === new Date(last).toDateString()) {
      if (end - start >= 86_400_000) return day.format(start);
      const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
      return `${day.format(start)}, ${time.format(start)} – ${time.format(end)}`;
    }
    return `${day.format(start)} – ${day.format(last)}`;
  }

  private _nav() {
    const config = this._config!;
    const timed = TIME_CHARTS.includes(config.chart_type ?? "line");
    const range = !!config.range_buttons && timed;
    if (!range && !config.toolbar) return nothing;
    const de = this._locale().startsWith("de");
    const zoomable = (config.chart_type ?? "line") === "line" || config.chart_type === "mirror";
    const tools = config.toolbar
      ? html`${zoomable
            ? html`<button title=${de ? "Vergrößern" : "Zoom in"} @click=${() => this._zoomBy(0.5)}>+</button>
                <button title=${de ? "Verkleinern" : "Zoom out"} @click=${() => this._zoomBy(2)}>−</button>
                <button title=${de ? "Zoom zurücksetzen" : "Reset zoom"} @click=${() => this._resetZoom()}>⟲</button>`
            : nothing}
          <button title=${de ? "Als Bild speichern" : "Save as image"} @click=${() => this._saveImage()}>⤓</button>`
      : nothing;
    if (!range) return html`<div class="nav"><span class="spacer"></span>${tools}</div>`;
    const ranges = Array.isArray(config.range_buttons) ? config.range_buttons.filter((r) => parseDuration(r)) : [];
    const active = this._span ?? config.graph_span;
    return html`<div class="nav">
      <button title=${de ? "Früher" : "Earlier"} @click=${() => this._move(-1)}>‹</button>
      <button title=${de ? "Später" : "Later"} ?disabled=${this._shift >= 0} @click=${() => this._move(1)}>›</button>
      ${this._shift
        ? html`<span class="range">${this._rangeLabel()}</span>
            <button class="chip" @click=${() => this._move(-this._shift)}>${de ? "Jetzt" : "Now"}</button>`
        : nothing}
      <span class="spacer"></span>
      ${ranges.map((r) => html`<button class="chip ${r === active ? "active" : ""}" @click=${() => this._pickSpan(r)}>${r}</button>`)}
      ${config.toolbar ? html`<span class="sep"></span>${tools}` : nothing}
    </div>`;
  }

  protected render() {
    if (!this._config) return nothing;
    const header = this._config.header;
    const showHeader = header?.show !== false && (header?.title || header?.show_states);
    const height = this._config.height;
    return html`<ha-card>
      ${showHeader
        ? html`<div class="header">${header?.title ? html`<h1 class="title">${header.title}</h1>` : nothing}${this._headerStates()}</div>`
        : nothing}
      ${this._nav()}
      ${this._error ? html`<div class="error">${this._error}</div>` : nothing}
      <div class="chart ${this._loading ? "loading" : ""}" style=${height ? `height:${height}px;flex:none` : ""}></div>
    </ha-card>`;
  }

  static styles = css`
    ha-card {
      height: 100%;
      display: flex;
      flex-direction: column;
      padding: 12px 12px 8px;
      box-sizing: border-box;
      overflow: hidden;
    }
    .header {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 4px 16px;
      margin: 0 4px 8px;
    }
    .title {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 500;
      line-height: 1.4;
      color: var(--primary-text-color);
    }
    .states {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;
    }
    .state {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
    }
    .value {
      font-size: 1.4rem;
      font-weight: 600;
      color: var(--primary-text-color);
    }
    .value small {
      font-size: 0.8rem;
      font-weight: 400;
      margin-left: 2px;
      color: var(--secondary-text-color);
    }
    .name {
      font-size: 0.8rem;
      color: var(--secondary-text-color);
    }
    .nav {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
      margin: 0 4px 6px;
      font-size: 0.8rem;
      color: var(--secondary-text-color);
    }
    .nav .spacer {
      flex: 1;
    }
    .nav .sep {
      width: 6px;
    }
    .nav .range {
      white-space: nowrap;
      margin: 0 4px;
    }
    .nav button {
      flex: none;
      min-width: 28px;
      height: 28px;
      padding: 0 8px;
      border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.3));
      border-radius: 14px;
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      line-height: 1;
      cursor: pointer;
    }
    .nav button:hover:not(:disabled) {
      background: var(--secondary-background-color, rgba(127, 127, 127, 0.12));
    }
    .nav button:disabled {
      opacity: 0.35;
      cursor: default;
    }
    .nav button.active {
      border-color: var(--primary-color, #3b82f6);
      color: var(--primary-color, #3b82f6);
    }
    .chart {
      flex: 1;
      min-height: 160px;
    }
    .chart.loading {
      border-radius: 8px;
      background: linear-gradient(90deg, transparent, var(--divider-color, rgba(127, 127, 127, 0.15)), transparent);
      background-size: 200% 100%;
      animation: shimmer 1.4s infinite linear;
    }
    @keyframes shimmer {
      from {
        background-position: 200% 0;
      }
      to {
        background-position: -200% 0;
      }
    }
    .error {
      margin: 0 4px 8px;
      color: var(--error-color, #db4437);
      font-size: 0.9rem;
    }
  `;
}

if (!customElements.get("graphwerk-card")) {
  customElements.define("graphwerk-card", GraphwerkCard);
  const w = window as unknown as { customCards?: Array<Record<string, unknown>> };
  w.customCards = w.customCards ?? [];
  w.customCards.push({
    type: "graphwerk-card",
    name: "Graphwerk",
    description: "Moderne Diagramme auf Apache ECharts, kompatibel mit apexcharts-card.",
    preview: true,
    documentationURL: "https://github.com/PXLJAKE/graphwerk-card",
  });
  console.info(`%c GRAPHWERK %c ${VERSION} `, "background:#3b82f6;color:#fff;border-radius:3px 0 0 3px", "background:#e8effd;color:#3b82f6;border-radius:0 3px 3px 0");
}
