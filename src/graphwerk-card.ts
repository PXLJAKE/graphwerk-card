import { LitElement, css, html, nothing } from "lit";
import { normalizeConfig, type GraphwerkConfig } from "./config";
import type { ECharts } from "./chart/engine";

const VERSION = "__VERSION__";

// Minimal subset of the Home Assistant frontend object we use.
interface HomeAssistant {
  states: Record<string, { state: string; attributes: Record<string, unknown> }>;
}

export class GraphwerkCard extends LitElement {
  static properties = {
    hass: { attribute: false },
    _config: { state: true },
  };

  hass?: HomeAssistant;
  private _config?: GraphwerkConfig;
  private _chart?: ECharts;
  private _resize?: ResizeObserver;

  static getStubConfig(): Record<string, unknown> {
    return { graph_span: "24h", series: [{ entity: "sun.sun", attribute: "elevation" }] };
  }

  setConfig(config: unknown): void {
    this._config = normalizeConfig(config);
  }

  getCardSize(): number {
    return 4;
  }

  getGridOptions(): Record<string, number> {
    return { rows: 4, columns: 12, min_rows: 3, min_columns: 6 };
  }

  protected render() {
    if (!this._config) return nothing;
    const title = this._config.header?.show === false ? undefined : this._config.header?.title;
    return html`<ha-card>
      ${title ? html`<h1 class="title">${title}</h1>` : nothing}
      <div class="chart"></div>
    </ha-card>`;
  }

  protected firstUpdated(): void {
    void this._initChart();
  }

  private async _initChart(): Promise<void> {
    const el = this.renderRoot.querySelector<HTMLElement>(".chart");
    if (!el) return;
    // ECharts is only downloaded once a card is actually rendered.
    const { createChart } = await import("./chart/engine");
    // The card may have been removed or initialised again while the chunk was loading.
    if (!this.isConnected || this._chart) return;
    this._chart = createChart(el);
    this._chart.setOption({
      grid: { left: 40, right: 16, top: 16, bottom: 28 },
      xAxis: { type: "time" },
      yAxis: { type: "value" },
      series: [],
    });
    this._resize = new ResizeObserver(() => this._chart?.resize());
    this._resize.observe(el);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._resize?.disconnect();
    this._chart?.dispose();
    this._chart = undefined;
  }

  connectedCallback(): void {
    super.connectedCallback();
    // Re-create the chart after the card was moved in the DOM (e.g. view switch).
    if (this.hasUpdated && !this._chart) void this._initChart();
  }

  static styles = css`
    ha-card {
      height: 100%;
      display: flex;
      flex-direction: column;
      padding: 12px 12px 4px;
      box-sizing: border-box;
    }
    .title {
      margin: 0 4px 8px;
      font-size: 1.1rem;
      font-weight: 500;
      color: var(--primary-text-color);
    }
    .chart {
      flex: 1;
      min-height: 180px;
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
  console.info(`%c GRAPHWERK %c ${VERSION} `, "background:#3b6df0;color:#fff;border-radius:3px 0 0 3px", "background:#e8edfb;color:#3b6df0;border-radius:0 3px 3px 0");
}
