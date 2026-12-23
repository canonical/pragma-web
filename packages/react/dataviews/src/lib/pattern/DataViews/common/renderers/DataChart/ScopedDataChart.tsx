import type {
  DataViewsMessages,
  DisplayStatus,
  Facet,
  RecordNoun,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import {
  areDisplayStatusesEqual,
  describeStatus,
  resolveDisplayStatus,
} from "@canonical/dataviews-core/bindings";
import {
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useState,
} from "react";
import {
  DataLabelsContext,
  MessagesContext,
  StatusItem,
} from "../../../../../common/index.js";
import {
  useAnsweredFacets,
  useDataViewsValue,
  useStableValue,
} from "../../../../../hooks/index.js";
import { isSameFacet } from "../../../../../utils/index.js";
import { BarDrawing, RangeDrawing } from "./common/index.js";
import type { ScopedDataChartProps } from "./types.js";
import { resolveChartStatus } from "./utils/index.js";
import "./styles.css";

const componentCssClassName = "ds data-chart";

/** A chart's status in the words it is given; a denial as the rows say it. */
const describeChartStatus = (
  status: DisplayStatus,
  messages: DataViewsMessages,
  noun: RecordNoun | undefined,
): string => {
  switch (status.status) {
    case "pending":
      return messages.chartPending;
    case "failed":
      return messages.chartFailed({ reason: status.reason });
    case "refresh-failed":
      return messages.chartRefreshFailed({ reason: status.reason });
    default:
      return describeStatus(status, messages, { noun });
  }
};

/**
 * The chart's body within its UI scope, with its words and names supplied
 * resolved: what DataChart renders, and what the connected chart renders
 * with its root's. Never exported from the package.
 *
 * @note Impure: observes the provider while mounted.
 */
export default function ScopedDataChart<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>({
  provider,
  type,
  field,
  label: given,
  renderStatus,
  messages: words,
  names,
  className,
  ...rest
}: ScopedDataChartProps<TFields, TRow>): ReactElement {
  // The declared number field a range is drawn against; a bar chart reads
  // no declaration, since the source's values are what it draws.
  const declared = provider.collection.schema.fields.find(
    (definition) => definition.field === field,
  );
  const bounds = declared?.kind === "number" ? declared : undefined;
  if (type === "range" && bounds === undefined) {
    throw new Error(
      `DataChart of type "range" draws a number field, and "${field}" is not one`,
    );
  }
  if (!provider.capabilities.facets.includes(field)) {
    throw new Error(
      `DataChart names "${field}", which the source does not facet`,
    );
  }
  // The caption: the caller's, or the field's label.
  const label = given ?? names.readFieldLabel(field);
  useEffect(() => provider.observe(), [provider]);
  const answered = useAnsweredFacets(provider);
  const query = useDataViewsValue(provider.store.query.state);
  const result = useDataViewsValue(provider.store.result.state);
  const pending = result.pendingRequestId !== null;
  const shown = useStableValue(
    resolveDisplayStatus(query, result),
    areDisplayStatusesEqual,
  );
  const status = resolveChartStatus(shown, answered !== null, pending);
  const captionId = useId();
  // Held at one reference while it claims the same, so a result that moved
  // another field's facet redraws nothing here: the source mints a fresh
  // facet for every request, and the provider keeps the whole record only
  // while every field's facet is unchanged.
  const facet = useStableValue(
    answered === null ? null : answered[field],
    isSameFacet,
  );
  // The last facet drawn, kept under a pending status so the figure keeps
  // its height.
  const [kept, keep] = useState<Facet | null | undefined>(facet);
  if (facet !== null && facet !== kept) {
    keep(facet);
  }
  // Under a failure nothing is drawn, and while pending the last drawing.
  const drawn =
    status?.status === "failed"
      ? null
      : status?.status === "pending"
        ? kept
        : facet;
  if (type === "bar" && facet?.kind === "range") {
    throw new Error(
      `DataChart of type "bar" draws values, and "${field}" is a range`,
    );
  }
  if (type === "range" && facet?.kind === "values") {
    throw new Error(
      `DataChart of type "range" draws a range, and "${field}" holds values`,
    );
  }
  // Three states, read apart: null, nothing to draw; undefined where a
  // result answered without this field's facet, which is said rather than
  // thrown, since the answer carries it and no mounting check could have
  // caught it; and a facet of its own, which may list no value, or have no
  // ends, at all.
  const hidden = status?.status === "pending" ? true : undefined;
  // The words' own text for the status, unless the caller renders its own.
  const showStatus =
    renderStatus ??
    ((shown: DisplayStatus) => describeChartStatus(shown, words, names.noun));
  let drawing: ReactNode = null;
  if (drawn === undefined) {
    drawing = (
      <p aria-hidden={hidden}>
        {type === "bar" ? words.facetCountsAbsent : words.facetRangeAbsent}
      </p>
    );
  } else if (drawn?.kind === "values") {
    drawing =
      drawn.values.length === 0 ? (
        <p aria-hidden={hidden}>{words.facetValuesNone}</p>
      ) : (
        <BarDrawing
          label={label}
          field={field}
          values={drawn.values}
          aria-hidden={hidden}
        />
      );
  } else if (drawn?.kind === "range") {
    // Ends that are numbers and finite: a range of NaN or of infinities has
    // no length to scale against, so it says what a range of nothing says
    // rather than drawing an axis no coordinate lands on.
    const { min, max } = drawn;
    drawing =
      typeof min === "number" &&
      typeof max === "number" &&
      Number.isFinite(min) &&
      Number.isFinite(max) ? (
        <RangeDrawing
          label={label}
          min={min}
          max={max}
          lowerBound={bounds?.min}
          upperBound={bounds?.max}
          aria-hidden={hidden}
        />
      ) : (
        <p aria-hidden={hidden}>{words.facetValuesNone}</p>
      );
  }
  return (
    <MessagesContext value={words}>
      <DataLabelsContext value={names}>
        <figure
          {...rest}
          className={[componentCssClassName, className]
            .filter(Boolean)
            .join(" ")}
          aria-labelledby={captionId}
          aria-busy={pending}
        >
          <figcaption id={captionId}>{label}</figcaption>
          {status === null ? null : (
            <StatusItem status={status} renderStatus={showStatus} />
          )}
          {drawing}
        </figure>
      </DataLabelsContext>
    </MessagesContext>
  );
}
