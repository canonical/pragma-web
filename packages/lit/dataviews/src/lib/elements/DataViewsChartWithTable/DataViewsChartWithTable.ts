import { ContextProvider } from "@lit/context";
import {
  html,
  nothing,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import { property } from "lit/decorators.js";
import rootContext from "../../common/context/rootContext.js";
import PartElement from "../../common/elements/PartElement.js";
import { ANNOUNCER, LAYERS } from "../../common/styles/constants.js";
import renderAnnouncer from "../../common/templates/renderAnnouncer.js";
import DataViewsValueController from "../../controllers/DataViewsValueController.js";
import "../DataViewsChart/index.js";
import "../DataViewsTable/index.js";
import "../RendererSwitch/index.js";
import type { RendererChoice } from "../RendererSwitch/index.js";
import hostSheet from "./styles.css?inline";
import type { DataViewsChartWithTableProps } from "./types.js";

/**
 * A chart and the table of its records behind one switch, inside a root or
 * over a provider of their own: the chart shows first, and the table is a
 * press away. Both read one provider, so choosing asks the source for
 * nothing, and a selection made in the table holds while the chart shows.
 *
 * The switch is the renderer switch: a "Chart" and a "Table" button after
 * the drawing, the chosen one pressed. Before scripts run the chart is drawn
 * alone, with no choice to make. Over a provider of its own the part is the
 * root of the three: one provider, one set of words and one live region.
 *
 * A prototype: no entry of the package exports it, and it may change or be
 * withdrawn. A story or a test imports it from
 * `src/lib/elements/DataViewsChartWithTable`.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export default class DataViewsChartWithTable
  extends PartElement
  implements DataViewsChartWithTableProps
{
  static override readonly styles = [LAYERS, ANNOUNCER, unsafeCSS(hostSheet)];

  /**
   * The chart's own properties, less the provider and the words, which it takes
   * from here. Undefined until the page has them: the part waits, and leaves a
   * server's markup as it is. Property only.
   */
  @property({ attribute: false })
  chartProps: DataViewsChartWithTableProps["chartProps"];

  /**
   * The table's own properties, less the provider and the words, which it takes
   * from here, and the `id` its settings are kept under, where it has settings.
   * Undefined until the page has them, as `chartProps`. Property only.
   */
  @property({ attribute: false })
  tableProps: DataViewsChartWithTableProps["tableProps"];

  /**
   * The switch's accessible name, and its choice's; the messages' `renderer`
   * when left out. Attribute `label`.
   */
  @property()
  label: string | undefined;

  /**
   * The part is the root of what it draws: the switch, the chart and the
   * table read the provider it draws from, never one further out.
   */
  private readonly shared = new ContextProvider(this, { context: rootContext });
  /** Over its own provider the part speaks through a region of its own. */
  private readonly said = new DataViewsValueController(this, () =>
    this.isOwnRoot ? this.scope?.announcer.state : undefined,
  );
  /** The two renderers, the same list while what they draw from stands. */
  private offered:
    | {
        readonly read: readonly unknown[];
        readonly renderers: readonly RendererChoice[];
      }
    | undefined;

  /** Until the page has handed over both parts' properties the part waits. */
  protected override shouldUpdate(changed: PropertyValues): boolean {
    return (
      super.shouldUpdate(changed) &&
      ((this.chartProps !== undefined && this.tableProps !== undefined) ||
        this.hasUpdated)
    );
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    this.shared.setValue(this.scope);
  }

  protected override render(): TemplateResult | typeof nothing {
    const { scope } = this;
    const renderers = this.readRenderers();
    if (scope === undefined || renderers === undefined) {
      return nothing;
    }
    return html`<ds-renderer-switch
        label=${this.label ?? nothing}
        .renderers=${renderers}
      ></ds-renderer-switch
      >${this.isOwnRoot ? renderAnnouncer(this.said.value ?? []) : nothing}`;
  }

  /** The chart, then its table, each named in the root's words. */
  private readRenderers(): readonly RendererChoice[] | undefined {
    const { chartProps: chart, scope, tableProps: table } = this;
    if (scope === undefined || chart === undefined || table === undefined) {
      return undefined;
    }
    const { chartRenderer, tableRenderer } = scope.messages;
    const read = [chart, table, chartRenderer, tableRenderer];
    if (!this.offered?.read.every((one, at) => one === read[at])) {
      this.offered = {
        read,
        renderers: [
          {
            id: "chart",
            label: chartRenderer,
            content: html`<ds-data-views-chart
              type=${chart.type ?? nothing}
              field=${chart.field}
              label=${chart.label ?? nothing}
              .renderStatus=${chart.renderStatus}
            ></ds-data-views-chart>`,
          },
          {
            id: "table",
            label: tableRenderer,
            content: html`<ds-data-views-table
              id=${table.id ?? nothing}
              label=${table.label}
              ?selectable=${table.selectable === true}
              ?settings=${table.settings === true}
              .columns=${table.columns}
              .getRowLabel=${table.getRowLabel}
              .renderStatus=${table.renderStatus}
              .virtualization=${table.virtualization}
            ></ds-data-views-table>`,
          },
        ],
      };
    }
    return this.offered.renderers;
  }
}

customElements.define(
  "ds-data-views-chart-with-table",
  DataViewsChartWithTable,
);
