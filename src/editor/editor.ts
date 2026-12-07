import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { findSeriesAttributes } from "../data/attribute";
import { normalizeCalc } from "../data/calc";
import type { HassLike } from "../data/types";
import type { ReportItem } from "../apex/translate";
import { texts, type EditorTexts } from "./i18n";
import { addSeries, clean, currentReport, getPath, importApex, moveSeries, removeSeries, setPath, updateSeries, type RawConfig } from "./model";

interface Hass extends HassLike {
  locale?: { language?: string };
  language?: string;
}

type Schema = Array<Record<string, unknown>>;
type Tab = "data" | "chart" | "time" | "look";

const select = (options: Array<[string, string]>, custom = false) => ({
  select: { mode: "dropdown", custom_value: custom, options: options.map(([value, label]) => ({ value, label })) },
});

/**
 * Visual editor in four tabs. It edits the same YAML keys as the card reads, so the
 * YAML view of Home Assistant and this editor are always two views of one config.
 */
export class GraphwerkCardEditor extends LitElement {
  static properties = {
    hass: { attribute: false },
    _config: { state: true },
    _tab: { state: true },
    _open: { state: true },
    _importing: { state: true },
    _importText: { state: true },
    _importReport: { state: true },
    _importError: { state: true },
  };

  hass?: Hass;
  private _config: RawConfig = {};
  private _tab: Tab = "data";
  private _open = 0;
  private _importing = false;
  private _importText = "";
  private _importReport?: ReportItem[];
  private _importError?: string;

  setConfig(config: RawConfig): void {
    this._config = config;
  }

  private get t(): EditorTexts {
    return texts(this.hass?.locale?.language ?? this.hass?.language);
  }

  private _emit(config: RawConfig): void {
    this._config = config;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }

  private _label = (s: { name: string }) => this.t.f[s.name as keyof EditorTexts["f"]]?.[0] ?? s.name;
  private _helper = (s: { name: string }) => this.t.f[s.name as keyof EditorTexts["f"]]?.[1];

  private _form(schema: Schema, data: Record<string, unknown>, onChange: (value: Record<string, unknown>) => void): TemplateResult {
    return html`<ha-form
      .hass=${this.hass}
      .data=${data}
      .schema=${schema}
      .computeLabel=${this._label}
      .computeHelper=${this._helper}
      @value-changed=${(ev: CustomEvent) => {
        ev.stopPropagation();
        onChange(ev.detail.value);
      }}
    ></ha-form>`;
  }

  // ---------- Data tab ----------

  private _axisOptions(): Array<[string, string]> {
    const ids = (this._config.yaxis as Array<{ id?: string }> | undefined)?.map((y) => y.id).filter((id): id is string => !!id);
    if (ids && ids.length) return ids.map((id) => [id, id]);
    return [
      ["left", this.t.o.left],
      ["right", this.t.o.right],
    ];
  }

  private _seriesData(s: Record<string, unknown>): Record<string, unknown> {
    const group = (s.group_by ?? {}) as Record<string, unknown>;
    const path = (s.data_path ?? {}) as Record<string, unknown>;
    const show = (s.show ?? {}) as Record<string, unknown>;
    return {
      entity: s.entity,
      name: s.name,
      type: s.type ?? "line",
      curve: s.curve ?? "straight",
      color: s.color,
      unit: s.unit,
      attribute: s.attribute,
      yaxis_id: s.yaxis_id ?? this._axisOptions()[0][0],
      group_func: group.func ?? "raw",
      group_duration: group.duration,
      statistics: !!s.statistics,
      data_path_attribute: path.attribute,
      data_path_multiply: path.multiply,
      hidden: !!show.hidden_by_default,
      in_header: show.in_header !== false,
      line_style: s.line_style ?? (s.stroke_dash ? "dashed" : "solid"),
      extremas: !show.extremas ? "none" : typeof show.extremas === "string" && !show.extremas.includes("min") ? "max" : typeof show.extremas === "string" && !show.extremas.includes("max") ? "min" : "both",
      average: !!show.average,
      band: !!s.band,
      panel: String(s.panel ?? 1),
      compare: s.compare ?? "none",
      min: s.min,
      max: s.max,
      flow: s.flow ?? "auto",
      flow_extra: (Array.isArray(s.flow_extra) ? (s.flow_extra as unknown[]) : []).map((x) => (typeof x === "string" ? x : (x as { entity: string }).entity)),
      calc: normalizeCalc(s.calc)[0]?.type ?? "none",
      calc_window: normalizeCalc(s.calc)[0]?.window,
    };
  }

  private _seriesSchema(s: Record<string, unknown>): Schema {
    const o = this.t.o;
    const entity = typeof s.entity === "string" ? s.entity : "";
    const listAttrs = findSeriesAttributes(this.hass?.states[entity]);
    const grouped = ((s.group_by as Record<string, unknown> | undefined)?.func ?? "raw") !== "raw";
    const chart = (this._config.chart_type as string) ?? "line";
    // Chart types that show one current value per series need only a few fields.
    if (chart === "gauge" || chart === "flow" || chart === "ranking") {
      const number = { number: { mode: "box", step: "any" } };
      return [
        { name: "entity", required: true, selector: { entity: {} } },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "name", selector: { text: {} } },
            { name: "color", selector: { text: {} } },
            { name: "unit", selector: { text: {} } },
            ...(chart === "flow" ? [{ name: "flow", selector: select([["auto", o.flow_auto], ["in", o.flow_in], ["out", o.flow_out]]) }] : []),
            ...(chart === "gauge" ? [{ name: "min", selector: number }, { name: "max", selector: number }] : []),
          ],
        },
        ...(chart === "flow" && this._config.flow_style === "circles" ? [{ name: "flow_extra", selector: { entity: { multiple: true } } }] : []),
        { name: "attribute", selector: { attribute: { entity_id: entity } } },
      ];
    }
    return [
      { name: "entity", required: true, selector: { entity: {} } },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "type", selector: select([["line", o.line], ["area", o.area], ["column", o.column]]) },
          { name: "curve", selector: select([["straight", o.straight], ["smooth", o.smooth], ["stepline", o.stepline]]) },
          { name: "name", selector: { text: {} } },
          { name: "color", selector: { text: {} } },
          { name: "unit", selector: { text: {} } },
          { name: "yaxis_id", selector: select(this._axisOptions()) },
        ],
      },
      ...(listAttrs.length || s.data_path
        ? [
            {
              type: "grid",
              name: "",
              schema: [
                { name: "data_path_attribute", selector: select(listAttrs.map((a) => [a, a]), true) },
                { name: "data_path_multiply", selector: { number: { mode: "box", step: "any" } } },
              ],
            },
          ]
        : [{ name: "attribute", selector: { attribute: { entity_id: entity } } }]),
      {
        type: "grid",
        name: "",
        schema: [
          {
            name: "group_func",
            selector: select([["raw", o.raw], ["avg", o.avg], ["min", o.min], ["max", o.max], ["sum", o.sum], ["last", o.last], ["delta", o.delta], ["diff", o.diff]]),
          },
          ...(grouped ? [{ name: "group_duration", selector: select([["5min", "5min"], ["15min", "15min"], ["1h", "1h"], ["1d", "1d"], ["1w", "1w"]], true) }] : []),
        ],
      },
      ...(s.type === "column"
        ? []
        : [
            {
              type: "grid",
              name: "",
              schema: [
                { name: "line_style", selector: select([["solid", o.solid], ["dashed", o.dashed], ["dotted", o.dotted]]) },
                { name: "compare", selector: select([["none", o.compare_none], ["1d", o.compare_1d], ["7d", o.compare_7d], ["30d", o.compare_30d], ["365d", o.compare_365d]], true) },
              ],
            },
          ]),
      {
        type: "grid",
        name: "",
        schema: [
          {
            name: "calc",
            selector: select([["none", o.calc_none], ["moving_average", o.calc_moving_average], ["change", o.calc_change], ["sum", o.calc_sum], ["integral", o.calc_integral], ["delta", o.calc_delta], ["trend", o.calc_trend]]),
          },
          ...(normalizeCalc(s.calc)[0]?.type === "moving_average" ? [{ name: "calc_window", selector: select([["15min", "15min"], ["30min", "30min"], ["1h", "1h"], ["3h", "3h"], ["6h", "6h"], ["24h", "24h"]], true) }] : []),
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "extremas", selector: select([["none", o.ext_none], ["both", o.ext_both], ["max", o.ext_max], ["min", o.ext_min]]) },
          { name: "average", selector: { boolean: {} } },
        ],
      },
      ...(chart === "line"
        ? [
            {
              type: "grid",
              name: "",
              schema: [
                ...(s.type === "column" ? [] : [{ name: "band", selector: { boolean: {} } }]),
                { name: "panel", selector: select([["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"]]) },
              ],
            },
          ]
        : []),
      {
        type: "grid",
        name: "",
        schema: [
          { name: "in_header", selector: { boolean: {} } },
          { name: "hidden", selector: { boolean: {} } },
          { name: "statistics", selector: { boolean: {} } },
        ],
      },
    ];
  }

  /** Keeps labels and units written in YAML for entities that are still selected. */
  private _mergeExtras(old: unknown, ids: string[]): unknown[] | undefined {
    const before = Array.isArray(old) ? old : [];
    const list = ids.map((id) => before.find((x) => typeof x === "object" && x !== null && (x as { entity?: string }).entity === id) ?? id);
    return list.length ? list : undefined;
  }

  private _changeSeries(index: number, v: Record<string, unknown>): void {
    const s = (this._config.series ?? [])[index] ?? {};
    const chart = (this._config.chart_type as string) ?? "line";
    if (chart === "gauge" || chart === "flow" || chart === "ranking") {
      const num = (x: unknown): number | undefined => (typeof x === "number" && Number.isFinite(x) ? x : undefined);
      this._emit(
        updateSeries(this._config, index, {
          entity: v.entity,
          name: v.name || undefined,
          color: v.color || undefined,
          unit: v.unit || undefined,
          attribute: v.attribute || undefined,
          ...(chart === "gauge" ? { min: num(v.min), max: num(v.max) } : {}),
          ...(chart === "flow" ? { flow: v.flow === "in" || v.flow === "out" ? v.flow : undefined } : {}),
          ...(chart === "flow" && Array.isArray(v.flow_extra) ? { flow_extra: this._mergeExtras(s.flow_extra, v.flow_extra as string[]) } : {}),
        }),
      );
      return;
    }
    const show = { ...((s.show as Record<string, unknown>) ?? {}) };
    show.in_header = v.in_header === false ? false : undefined;
    show.hidden_by_default = v.hidden ? true : undefined;
    show.extremas = v.extremas === "both" ? true : v.extremas === "max" || v.extremas === "min" ? v.extremas : undefined;
    show.average = v.average ? true : undefined;
    const patch: Record<string, unknown> = {
      line_style: !v.line_style || v.line_style === "solid" ? undefined : v.line_style,
      // The simple line style replaces a dash length taken over from apexcharts-card.
      ...(v.line_style && v.line_style !== (s.line_style ?? (s.stroke_dash ? "dashed" : "solid")) ? { stroke_dash: undefined } : {}),
      compare: !v.compare || v.compare === "none" ? undefined : v.compare,
      band: v.band ? true : undefined,
      panel: v.panel && v.panel !== "1" ? Number(v.panel) : undefined,
      // Several steps written in YAML are kept as long as the first one stays the same.
      ...(v.calc === (normalizeCalc(s.calc)[0]?.type ?? "none") && v.calc_window === normalizeCalc(s.calc)[0]?.window
        ? {}
        : { calc: !v.calc || v.calc === "none" ? undefined : v.calc === "moving_average" && v.calc_window && v.calc_window !== "1h" ? { type: v.calc, window: v.calc_window } : v.calc }),
      entity: v.entity,
      name: v.name || undefined,
      type: v.type === "line" && !s.type ? undefined : v.type,
      curve: v.curve === "straight" && !s.curve ? undefined : v.curve,
      color: v.color || undefined,
      unit: v.unit || undefined,
      attribute: v.attribute || undefined,
      yaxis_id: v.yaxis_id === this._axisOptions()[0][0] && !s.yaxis_id ? undefined : v.yaxis_id,
      group_by: v.group_func === "raw" ? undefined : { ...((s.group_by as object) ?? {}), func: v.group_func, duration: v.group_duration ?? "1h" },
      statistics: v.statistics ? ((s.statistics as object) ?? { type: "mean", period: "hour" }) : undefined,
      data_path: v.data_path_attribute ? { ...((s.data_path as object) ?? {}), attribute: v.data_path_attribute, multiply: v.data_path_multiply ?? undefined } : undefined,
      show,
    };
    let config = updateSeries(this._config, index, patch);
    // A series on the right axis needs a second y axis.
    if (patch.yaxis_id === "right" && !(config.yaxis as unknown[] | undefined)?.length) {
      config = { ...config, yaxis: [{ id: "left" }, { id: "right", opposite: true }] };
    }
    this._emit(config);
  }

  private _expertForm(index: number, s: Record<string, unknown>): TemplateResult {
    return html`<details class="expert" ?open=${!!(s.data_generator || s.transform)}>
      <summary>${this.t.expert}</summary>
      <p class="hint">${this.t.expert_hint}</p>
      ${this._form(
        [
          { name: "transform", selector: { text: { multiline: true } } },
          { name: "data_generator", selector: { text: { multiline: true } } },
        ],
        { transform: s.transform, data_generator: s.data_generator },
        (v) => this._emit(updateSeries(this._config, index, { transform: v.transform || undefined, data_generator: v.data_generator || undefined })),
      )}
    </details>`;
  }

  private _renderData(): TemplateResult {
    const series = this._config.series ?? [];
    return html`
      ${series.map((s, i) => {
        const entity = typeof s.entity === "string" ? s.entity : "";
        const friendly = this.hass?.states[entity]?.attributes.friendly_name;
        const title = (s.name as string) || (typeof friendly === "string" ? friendly : entity) || `${this.t.series} ${i + 1}`;
        const future = !s.data_path && !s.data_generator ? findSeriesAttributes(this.hass?.states[entity]) : [];
        return html`<div class="series ${this._open === i ? "open" : ""}">
          <div class="series-head" @click=${() => (this._open = this._open === i ? -1 : i)}>
            <span class="dot" style=${s.color ? `background:${s.color}` : ""}></span>
            <span class="series-title">${title}</span>
            <button class="icon" title=${this.t.move_up} ?disabled=${i === 0} @click=${(e: Event) => this._stop(e, () => this._emit(moveSeries(this._config, i, -1)))}>▲</button>
            <button class="icon" title=${this.t.move_down} ?disabled=${i === series.length - 1} @click=${(e: Event) => this._stop(e, () => this._emit(moveSeries(this._config, i, 1)))}>▼</button>
            <button class="icon" title=${this.t.remove} @click=${(e: Event) => this._stop(e, () => this._emit(removeSeries(this._config, i)))}>✕</button>
          </div>
          ${this._open === i
            ? html`<div class="series-body">
                ${future.length
                  ? html`<div class="tip">
                      ${this.t.future_found}
                      <button class="text" @click=${() => this._emit(updateSeries(this._config, i, { data_path: { attribute: future[0] } }))}>${this.t.future_use}</button>
                    </div>`
                  : nothing}
                ${this._form(this._seriesSchema(s), this._seriesData(s), (v) => this._changeSeries(i, v))} ${this._expertForm(i, s)}
              </div>`
            : nothing}
        </div>`;
      })}
      <button
        class="add"
        @click=${() => {
          this._open = series.length;
          this._emit(addSeries(this._config));
        }}
      >
        + ${this.t.add_series}
      </button>
    `;
  }

  private _stop(e: Event, fn: () => void): void {
    e.stopPropagation();
    fn();
  }

  // ---------- Chart tab ----------

  private _renderChart(): TemplateResult {
    const current = (this._config.chart_type as string) ?? "line";
    const types: Array<[string, readonly string[], string]> = [
      ["line", this.t.chart_line, "M3 17l5-6 4 3 6-8 3 3"],
      ["donut", this.t.chart_donut, "M12 3a9 9 0 1 0 9 9h-5a4 4 0 1 1-4-4z"],
      ["pie", this.t.chart_pie, "M12 3a9 9 0 1 0 9 9h-9z"],
      ["mirror", this.t.chart_mirror, "M5 12V5M9 12V8M13 12V4M5 12v4M9 12v6M13 12v3M17 12V7M17 12v5M3 12h18"],
      ["flow", this.t.chart_flow, "M3 6h4c5 0 5 5 10 5h4M3 18h4c5 0 5-7 10-7M3 12h18"],
      ["gauge", this.t.chart_gauge, "M5 18a9 9 0 1 1 14 0M12 13l4-5"],
      ["heatmap", this.t.chart_heatmap, "M4 4h5v5H4zM10 4h5v5h-5zM16 4h4v5h-4zM4 10h5v5H4zM10 10h5v5h-5zM16 10h4v5h-4zM4 16h5v4H4zM10 16h5v4h-5z"],
      ["histogram", this.t.chart_histogram, "M4 20V14M8 20V9M12 20V5M16 20V10M20 20v-4M3 20h18"],
      ["ranking", this.t.chart_ranking, "M4 6h15M4 12h10M4 18h6"],
      ["xy", this.t.chart_xy, "M4 4v16h16M8 15h.01M11 12h.01M13 14h.01M15 9h.01M18 7h.01M9 11h.01"],
    ];
    return html`<div class="gallery">
        ${types.map(
          ([type, [label, help], icon]) => html`<button
            class="tile ${current === type ? "active" : ""}"
            @click=${() => this._emit(setPath(this._config, "chart_type", type === "line" ? undefined : type))}
          >
            <svg viewBox="0 0 24 24"><path d=${icon} /></svg>
            <strong>${label}</strong>
            <span>${help}</span>
          </button>`,
        )}
      </div>
      ${current === "line" || current === "mirror"
        ? this._form([{ name: "stacked", selector: { boolean: {} } }], { stacked: !!this._config.stacked }, (v) =>
            this._emit(setPath(this._config, "stacked", v.stacked ? true : undefined)),
          )
        : nothing}
      ${current === "flow"
        ? this._form(
            [
              { name: "flow_style", selector: select([["bands", this.t.o.flow_bands], ["circles", this.t.o.flow_circles]]) },
              { type: "grid", name: "", schema: [{ name: "flow_hub", selector: { text: {} } }, ...(this._config.flow_style === "circles" ? [{ name: "flow_animation", selector: { boolean: {} } }] : [{ name: "flow_rest", selector: { text: {} } }])] },
              { name: "flow_threshold", selector: { number: { mode: "box", min: 0, step: "any" } } },
            ],
            { flow_style: this._config.flow_style ?? "bands", flow_hub: this._config.flow_hub, flow_rest: this._config.flow_rest, flow_animation: this._config.flow_animation !== false, flow_threshold: this._config.flow_threshold },
            (v) => {
              let c = setPath(this._config, "flow_style", v.flow_style === "circles" ? "circles" : undefined);
              c = setPath(c, "flow_hub", v.flow_hub || undefined);
              c = setPath(c, "flow_rest", v.flow_rest || undefined);
              c = setPath(c, "flow_animation", v.flow_animation === false ? false : undefined);
              c = setPath(c, "flow_threshold", typeof v.flow_threshold === "number" && v.flow_threshold > 0 ? v.flow_threshold : undefined);
              this._emit(c);
            },
          )
        : nothing}
      ${current === "xy"
        ? this._form(
            [{ type: "grid", name: "", schema: [{ name: "xy_histograms", selector: { boolean: {} } }, { name: "xy_density", selector: { boolean: {} } }] }],
            { xy_histograms: !!this._config.xy_histograms, xy_density: !!this._config.xy_density },
            (v) => this._emit(setPath(setPath(this._config, "xy_histograms", v.xy_histograms || undefined), "xy_density", v.xy_density || undefined)),
          )
        : nothing}`;
  }

  // ---------- Time tab ----------

  private _renderTime(): TemplateResult {
    const o = this.t.o;
    const data = {
      graph_span: this._config.graph_span ?? "24h",
      span_start: getPath(this._config, "span.start") ?? "none",
      offset: getPath(this._config, "span.offset"),
      update_interval: this._config.update_interval,
      range_buttons: Array.isArray(this._config.range_buttons) ? "quick" : this._config.range_buttons ? "arrows" : "none",
    };
    return this._form(
      [
        {
          name: "graph_span",
          selector: select([["1h", "1h"], ["6h", "6h"], ["12h", "12h"], ["24h", "24h"], ["48h", "48h"], ["7d", "7d"], ["30d", "30d"], ["365d", "365d"]], true),
        },
        { name: "span_start", selector: select([["none", o.none], ["day", o.day], ["week", o.week], ["month", o.month]]) },
        { type: "grid", name: "", schema: [{ name: "offset", selector: { text: {} } }, { name: "update_interval", selector: { text: {} } }] },
        { name: "range_buttons", selector: select([["none", o.range_none], ["arrows", o.range_arrows], ["quick", o.range_quick]]) },
      ],
      data,
      (v) => {
        let c = setPath(this._config, "graph_span", v.graph_span === "24h" && !this._config.graph_span ? undefined : v.graph_span);
        c = setPath(c, "span.start", v.span_start === "none" ? undefined : v.span_start);
        c = setPath(c, "span.offset", v.offset || undefined);
        c = setPath(c, "update_interval", v.update_interval || undefined);
        const had = Array.isArray(this._config.range_buttons) ? "quick" : this._config.range_buttons ? "arrows" : "none";
        if (v.range_buttons !== had) c = setPath(c, "range_buttons", v.range_buttons === "quick" ? ["24h", "7d", "30d"] : v.range_buttons === "arrows" ? true : undefined);
        this._emit(c);
      },
    );
  }

  // ---------- Look tab ----------

  private _renderLook(): TemplateResult {
    const o = this.t.o;
    const legend = getPath(this._config, "legend.show");
    const data = {
      style: this._config.style ?? "modern",
      title: getPath(this._config, "header.title"),
      show_states: !!getPath(this._config, "header.show_states"),
      colorize_states: !!getPath(this._config, "header.colorize_states"),
      legend: legend === undefined ? "auto" : legend ? "show" : "hide",
      now_show: !!getPath(this._config, "now.show"),
      now_label: getPath(this._config, "now.label"),
      height: this._config.height,
      palette: this._config.palette ?? "style",
      zoom: !!this._config.zoom,
      toolbar: !!this._config.toolbar,
    };
    const palettes = ["modern", "energy", "muted", "ocean", "sunset", "forest", "pastel", "accessible"] as const;
    return html`${this._form(
      [
        { name: "style", selector: select([["modern", o.modern], ["minimal", o.minimal], ["energy", o.energy]]) },
        { name: "palette", selector: select([["style", o.pal_style], ...palettes.map((p): [string, string] => [p, o[`pal_${p}`]])]) },
        { name: "title", selector: { text: {} } },
        { type: "grid", name: "", schema: [{ name: "show_states", selector: { boolean: {} } }, { name: "colorize_states", selector: { boolean: {} } }] },
        { type: "grid", name: "", schema: [{ name: "legend", selector: select([["auto", o.auto], ["show", o.show], ["hide", o.hide]]) }, { name: "height", selector: { number: { mode: "box", min: 80, max: 1000, unit_of_measurement: "px" } } }] },
        { type: "grid", name: "", schema: [{ name: "now_show", selector: { boolean: {} } }, ...(data.now_show ? [{ name: "now_label", selector: { text: {} } }] : [])] },
        { type: "grid", name: "", schema: [{ name: "zoom", selector: { boolean: {} } }, { name: "toolbar", selector: { boolean: {} } }] },
      ],
      data,
      (v) => {
        let c = setPath(this._config, "style", v.style === "modern" && !this._config.style ? undefined : v.style);
        c = setPath(c, "header.title", v.title || undefined);
        c = setPath(c, "header.show_states", v.show_states || undefined);
        c = setPath(c, "header.colorize_states", v.colorize_states || undefined);
        c = setPath(c, "legend.show", v.legend === "auto" ? undefined : v.legend === "show");
        c = setPath(c, "now.show", v.now_show || undefined);
        c = setPath(c, "now.label", v.now_show ? v.now_label || undefined : undefined);
        c = setPath(c, "height", v.height || undefined);
        c = setPath(c, "palette", !v.palette || v.palette === "style" ? undefined : v.palette);
        c = setPath(c, "zoom", v.zoom || undefined);
        c = setPath(c, "toolbar", v.toolbar || undefined);
        this._emit(c);
      },
    )}
    ${this._renderLines()}`;
  }

  /** Horizontal limit lines, e.g. a price limit. */
  private _renderLines(): TemplateResult {
    const lines = Array.isArray(this._config.lines) ? (this._config.lines as Array<Record<string, unknown>>) : [];
    const set = (next: Array<Record<string, unknown>>) => this._emit(setPath(this._config, "lines", next.length ? next : undefined));
    return html`<h4>${this.t.lines_title}</h4>
      <p class="hint">${this.t.lines_hint}</p>
      ${lines.map(
        (line, i) =>
          html`<div class="line-row">
            ${this._form(
              [
                {
                  type: "grid",
                  name: "",
                  schema: [
                    { name: "line_value", selector: { number: { mode: "box", step: "any" } } },
                    { name: "line_label", selector: { text: {} } },
                    { name: "color", selector: { text: {} } },
                  ],
                },
              ],
              { line_value: line.value, line_label: line.label, color: line.color },
              (v) => set(lines.map((l, k) => (k === i ? clean({ ...l, value: v.line_value ?? 0, label: v.line_label || undefined, color: v.color || undefined }) : l))),
            )}
            <button class="icon" title=${this.t.remove} @click=${() => set(lines.filter((_, k) => k !== i))}>✕</button>
          </div>`,
      )}
      <button class="add" @click=${() => set([...lines, { value: 0 }])}>+ ${this.t.lines_add}</button>`;
  }

  // ---------- Import and report ----------

  private _renderReport(items: ReportItem[]): TemplateResult | typeof nothing {
    if (!items.length) return nothing;
    const label = { ok: this.t.status_ok, adapted: this.t.status_adapted, unsupported: this.t.status_unsupported };
    return html`<details class="report" ?open=${!!this._importReport}>
      <summary>${this.t.report_title} (${items.length})</summary>
      <ul>
        ${items.map((r) => html`<li class=${r.status}><span class="badge">${label[r.status]}</span><code>${r.path}</code>${r.note ? html` – ${r.note}` : nothing}</li>`)}
      </ul>
    </details>`;
  }

  private _renderImport(): TemplateResult {
    if (!this._importing) {
      return html`<button class="text import" @click=${() => (this._importing = true)}>⇪ ${this.t.import}</button>`;
    }
    return html`<div class="import-box">
      <p class="hint">${this.t.import_hint}</p>
      <textarea
        rows="8"
        spellcheck="false"
        .value=${this._importText}
        @input=${(e: Event) => (this._importText = (e.target as HTMLTextAreaElement).value)}
      ></textarea>
      ${this._importError ? html`<p class="error">${this._importError}</p>` : nothing}
      <div class="row">
        <button class="text" @click=${() => (this._importing = false)}>${this.t.cancel}</button>
        <button
          class="primary"
          @click=${() => {
            const result = importApex(this._importText);
            this._importError = result.error;
            if (!result.config) return;
            this._importReport = result.report.filter((r) => r.status !== "ok" || r.note);
            this._importing = false;
            this._importText = "";
            this._open = 0;
            this._emit(clean(result.config));
          }}
        >
          ${this.t.import_apply}
        </button>
      </div>
    </div>`;
  }

  protected render() {
    const t = this.t;
    const tabs: Array<[Tab, string]> = [
      ["data", t.tab_data],
      ["chart", t.tab_chart],
      ["time", t.tab_time],
      ["look", t.tab_look],
    ];
    const report = this._importReport ?? currentReport(this._config);
    return html`
      ${this._renderImport()} ${this._renderReport(report)}
      <nav>
        ${tabs.map(([id, label]) => html`<button class=${this._tab === id ? "active" : ""} @click=${() => (this._tab = id)}>${label}</button>`)}
      </nav>
      <section>
        ${this._tab === "data" ? this._renderData() : this._tab === "chart" ? this._renderChart() : this._tab === "time" ? this._renderTime() : this._renderLook()}
      </section>
    `;
  }

  static styles = css`
    :host {
      display: block;
    }
    nav {
      display: flex;
      gap: 4px;
      border-bottom: 1px solid var(--divider-color);
      margin: 12px 0 16px;
    }
    nav button {
      flex: 1;
      background: none;
      border: none;
      border-bottom: 2px solid transparent;
      padding: 10px 4px;
      font: inherit;
      color: var(--secondary-text-color);
      cursor: pointer;
    }
    nav button.active {
      color: var(--primary-color);
      border-bottom-color: var(--primary-color);
      font-weight: 500;
    }
    .series {
      border: 1px solid var(--divider-color);
      border-radius: 12px;
      margin-bottom: 8px;
      overflow: hidden;
    }
    .series-head {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      cursor: pointer;
    }
    .series.open .series-head {
      border-bottom: 1px solid var(--divider-color);
    }
    .series-title {
      flex: 1;
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--primary-color);
      flex: none;
    }
    .series-body {
      padding: 12px;
    }
    button.icon {
      background: none;
      border: none;
      color: var(--secondary-text-color);
      cursor: pointer;
      font-size: 0.8rem;
      padding: 4px 6px;
      border-radius: 6px;
    }
    button.icon:hover:not([disabled]) {
      background: var(--secondary-background-color);
    }
    button.icon[disabled] {
      opacity: 0.3;
      cursor: default;
    }
    h4 {
      margin: 20px 0 4px;
      font-size: 14px;
      font-weight: 500;
    }
    .line-row {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .line-row > :first-child {
      flex: 1;
      min-width: 0;
    }
    button.add,
    button.text,
    button.primary {
      font: inherit;
      cursor: pointer;
      border-radius: 10px;
      padding: 8px 14px;
    }
    button.add {
      width: 100%;
      background: none;
      border: 1px dashed var(--divider-color);
      color: var(--primary-color);
    }
    button.text {
      background: none;
      border: none;
      color: var(--primary-color);
    }
    button.primary {
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      border: none;
    }
    button.import {
      padding-left: 0;
    }
    .tip {
      background: color-mix(in srgb, var(--primary-color) 10%, transparent);
      border-radius: 10px;
      padding: 10px 12px;
      margin-bottom: 12px;
      font-size: 0.9rem;
    }
    .hint {
      color: var(--secondary-text-color);
      font-size: 0.9rem;
      margin: 4px 0 8px;
    }
    .expert {
      margin-top: 12px;
    }
    summary {
      cursor: pointer;
      color: var(--secondary-text-color);
    }
    .gallery {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 8px;
      margin-bottom: 16px;
    }
    .tile {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
      text-align: left;
      font: inherit;
      background: none;
      color: var(--primary-text-color);
      border: 1px solid var(--divider-color);
      border-radius: 12px;
      padding: 12px;
      cursor: pointer;
    }
    .tile.active {
      border-color: var(--primary-color);
      box-shadow: 0 0 0 1px var(--primary-color);
    }
    .tile svg {
      width: 28px;
      height: 28px;
      fill: none;
      stroke: var(--primary-color);
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .tile span {
      font-size: 0.8rem;
      color: var(--secondary-text-color);
    }
    .import-box textarea {
      width: 100%;
      box-sizing: border-box;
      font-family: var(--code-font-family, monospace);
      font-size: 0.85rem;
      border-radius: 10px;
      border: 1px solid var(--divider-color);
      background: var(--card-background-color);
      color: var(--primary-text-color);
      padding: 8px;
    }
    .row {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 8px;
    }
    .error {
      color: var(--error-color, #db4437);
    }
    .report {
      border: 1px solid var(--divider-color);
      border-radius: 10px;
      padding: 8px 12px;
      margin-top: 8px;
      font-size: 0.9rem;
    }
    .report ul {
      padding-left: 0;
      list-style: none;
      margin: 8px 0 0;
    }
    .report li {
      margin-bottom: 6px;
    }
    .badge {
      display: inline-block;
      font-size: 0.75rem;
      border-radius: 6px;
      padding: 1px 6px;
      margin-right: 6px;
      background: var(--secondary-background-color);
    }
    .report li.adapted .badge {
      background: color-mix(in srgb, var(--warning-color, #f59e0b) 20%, transparent);
    }
    .report li.unsupported .badge {
      background: color-mix(in srgb, var(--error-color, #ef4444) 18%, transparent);
    }
    code {
      font-size: 0.8rem;
    }
  `;
}

if (!customElements.get("graphwerk-card-editor")) customElements.define("graphwerk-card-editor", GraphwerkCardEditor);
