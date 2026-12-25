import type {
  DataViewsMessages,
  DisplayStatus,
  Facet,
} from "@canonical/dataviews-core";
import {
  areDisplayStatusesEqual,
  describeStatus,
  type ResolvedLabels,
  resolveDisplayStatus,
} from "@canonical/dataviews-core/bindings";
import {
  html,
  nothing,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import { property } from "lit/decorators.js";
import PartElement from "../../common/elements/PartElement.js";
import { BASE, LAYERS } from "../../common/styles/constants.js";
import renderStatusItem from "../../common/templates/renderStatusItem.js";
import DataViewsValueController from "../../controllers/DataViewsValueController.js";
import type { Renderable } from "../../types.js";
import isSameFacet from "./common/isSameFacet.js";
import readAnsweredFacets from "./common/readAnsweredFacets.js";
import renderBarDrawing from "./common/renderBarDrawing.js";
import renderRangeDrawing from "./common/renderRangeDrawing.js";
import resolveChartStatus from "./common/resolveChartStatus.js";
import provisionalSheet from "./provisional.css?inline";
import hostSheet from "./styles.css?inline";
import type { DataViewsChartProps, DataViewsChartType } from "./types.js";

const componentCssClassName = "ds data-chart";

const TAG = "ds-data-views-chart";

/** The chart's status in its own words; a denial as the rows say it. */
const describeChartStatus = (
  status: DisplayStatus,
  messages: DataViewsMessages,
  names: ResolvedLabels,
): string => {
  switch (status.status) {
    case "pending":
      return messages.chartPending;
    case "failed":
      return messages.chartFailed({ reason: status.reason });
    case "refresh-failed":
      return messages.chartRefreshFailed({ reason: status.reason });
    default:
      return describeStatus(status, messages, names);
  }
};

/**
 * A chart of one field's facet, inside a root or over a provider of its own:
 * the field's values as bars, each as long as its count, or a number field's
 * range as a band on an axis, with the same numbers in a table beneath. Its
 * status is its own facet's, not its rows': it says that it is loading above
 * its last drawing, which it keeps in view and hides from assistive
 * technology until the next arrives.
 *
 * A prototype: no entry of the package exports it, and it may change or be
 * withdrawn. A story or a test imports it from
 * `src/lib/elements/DataViewsChart`.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export default class DataViewsChart
  extends PartElement
  implements DataViewsChartProps
{
  static override readonly styles = [
    LAYERS,
    ...BASE,
    unsafeCSS(provisionalSheet),
    unsafeCSS(hostSheet),
  ];

  /**
   * What the chart draws, and so what it needs of the field. "bar" needs a
   * field the source facets as values, a choices or a presence field; "range"
   * needs a number field the source facets as a range, and its axis reaches the
   * bounds the schema declares. Undefined until the page says which: the chart
   * waits, so that no field is drawn as bars by accident. Attribute `type`.
   */
  @property()
  type: DataViewsChartType | undefined;

  /**
   * The field the chart draws, one the provider asks the source to facet.
   * Attribute `field`.
   */
  @property()
  field = "";

  /**
   * The chart's caption, and the stem of its drawing's name; the field's label
   * when left out. Attribute `label`.
   */
  @property()
  label: string | undefined;

  /** What the chart's status says, in place of its message. Property only. */
  @property({ attribute: false })
  renderStatus: ((status: DisplayStatus) => Renderable) | undefined;

  private readonly query = new DataViewsValueController(
    this,
    () => this.scope?.provider.store.query.state,
  );
  private readonly result = new DataViewsValueController(
    this,
    () => this.scope?.provider.store.result.state,
  );
  private status: DisplayStatus | null = null;
  /**
   * The field's facet, held at one reference while it claims the same: null
   * while no result answers the query, undefined where one answered without
   * this field.
   */
  private facet: Facet | null | undefined = null;
  /** The last facet answered, kept in view while the next is on its way. */
  private kept: Facet | null | undefined = null;

  /** Until the page says what it draws the chart waits, as it does for a root. */
  protected override shouldUpdate(changed: PropertyValues): boolean {
    return (
      super.shouldUpdate(changed) &&
      (this.type !== undefined || this.hasUpdated)
    );
  }

  /**
   * No template checks a property, so the chart does as it draws, on a
   * server too.
   *
   * @throws With a type that is neither "bar" nor "range"; as a range over a
   * field that is no number; and over a field the source does not facet.
   */
  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const { field, scope, type } = this;
    if (scope === undefined) {
      return;
    }
    if (type !== "bar" && type !== "range") {
      throw new Error(`<${TAG}> requires a type, "bar" or "range"`);
    }
    if (type === "range" && this.readBounds() === undefined) {
      throw new Error(
        `<${TAG}> of type "range" draws a number field, and "${field}" is not one`,
      );
    }
    if (!scope.provider.capabilities.facets.includes(field)) {
      throw new Error(
        `<${TAG}> names "${field}", which the source does not facet`,
      );
    }
  }

  /**
   * @throws As bars over a range, and as a range over values.
   */
  protected override render(): TemplateResult | typeof nothing {
    const { field, scope, type } = this;
    const query = this.query.value;
    const result = this.result.value;
    if (
      scope === undefined ||
      type === undefined ||
      query === undefined ||
      result === undefined
    ) {
      return nothing;
    }
    const { messages, names } = scope;
    const pending = result.pendingRequestId !== null;
    const answered = readAnsweredFacets(query, result);
    const next = answered === null ? null : answered[field];
    if (!isSameFacet(this.facet, next)) {
      this.facet = next;
    }
    const { facet } = this;
    if (facet !== null) {
      this.kept = facet;
    }
    if (type === "bar" && facet?.kind === "range") {
      throw new Error(
        `<${TAG}> of type "bar" draws values, and "${field}" is a range`,
      );
    }
    if (type === "range" && facet?.kind === "values") {
      throw new Error(
        `<${TAG}> of type "range" draws a range, and "${field}" holds values`,
      );
    }
    // The core's answer for the rows, at one reference while it says the same.
    const shown = resolveDisplayStatus(query, result);
    const status = resolveChartStatus(shown, answered !== null, pending);
    this.status =
      status !== null &&
      this.status !== null &&
      areDisplayStatusesEqual(this.status, status)
        ? this.status
        : status;
    const label = this.label ?? names.readFieldLabel(field);
    return html`<figure
      class=${componentCssClassName}
      aria-labelledby="caption"
      aria-busy=${String(pending)}
    >
      <figcaption id="caption">${label}</figcaption>
      ${
        this.status === null
          ? nothing
          : renderStatusItem(
              this.status,
              this.renderStatus === undefined
                ? describeChartStatus(this.status, messages, names)
                : this.renderStatus(this.status),
            )
      }${this.renderDrawing(label, type)}
    </figure>`;
  }

  /**
   * The number field a range is drawn against, whose declared bounds its
   * axis reaches. A bar chart reads no declaration: the source's values are
   * what it draws.
   */
  private readBounds():
    | { readonly min?: number | undefined; readonly max?: number | undefined }
    | undefined {
    const declared = this.scope?.provider.collection.schema.fields.find(
      (definition) => definition.field === this.field,
    );
    return declared?.kind === "number" ? declared : undefined;
  }

  /**
   * What the facet draws. Under a failure nothing is drawn, and while
   * pending the last drawing, out of date and hidden from assistive
   * technology, so the figure keeps its height.
   */
  private renderDrawing(
    label: string,
    type: DataViewsChartType,
  ): TemplateResult | typeof nothing {
    const { scope, status } = this;
    if (scope === undefined || status?.status === "failed") {
      return nothing;
    }
    const { messages, names } = scope;
    const hidden = status?.status === "pending";
    const drawn = hidden ? this.kept : this.facet;
    const say = (text: string): TemplateResult =>
      html`<p aria-hidden=${hidden ? "true" : nothing}>${text}</p>`;
    if (drawn === null) {
      return nothing;
    }
    if (drawn === undefined) {
      return say(
        type === "bar" ? messages.facetCountsAbsent : messages.facetRangeAbsent,
      );
    }
    if (drawn.kind === "values") {
      return drawn.values.length === 0
        ? say(messages.facetValuesNone)
        : renderBarDrawing({
            label,
            field: this.field,
            values: drawn.values,
            hidden,
            messages,
            names,
          });
    }
    const { min, max } = drawn;
    const bounds = this.readBounds();
    // Ends that are numbers and finite: a range of NaN or of infinities has
    // no length to scale against, so it says what a range of nothing says.
    return typeof min === "number" &&
      typeof max === "number" &&
      Number.isFinite(min) &&
      Number.isFinite(max)
      ? renderRangeDrawing({
          label,
          min,
          max,
          lowerBound: bounds?.min,
          upperBound: bounds?.max,
          hidden,
          messages,
        })
      : say(messages.facetValuesNone);
  }
}

customElements.define(TAG, DataViewsChart);
