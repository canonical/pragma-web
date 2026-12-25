import showConsumerCode from "../machines/showConsumerCode.js";
import { BAR_COLUMN_DECLARATIONS } from "./constants.js";

/** What one query bar story shows of itself, beside what every one shows. */
type BarCode = Partial<
  Omit<Parameters<typeof showConsumerCode>[0], "render">
> & {
  /** The bar, as JSX source text; without props by default. */
  readonly bar?: string | undefined;
  /** What stands above the bar, as JSX source text. */
  readonly above?: string | undefined;
  /** The width the bar stands at. */
  readonly inlineSize?: string | undefined;
  /** The table's rows can be selected. */
  readonly selectable?: boolean | undefined;
  /** The table follows the bar; the server's stories draw the bar alone. */
  readonly withTable?: boolean | undefined;
};

/** The bar machines' columns, as source text written from their declarations. */
const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
${BAR_COLUMN_DECLARATIONS.map(
  ({ field, header }) =>
    `    { field: ${JSON.stringify(field)}, header: ${JSON.stringify(header)} },`,
).join("\n")}
  ],
});`;

// Spelled relative to the `source:` line it follows, as the default is.
const barSource = `createArraySource({
  rows: machines,
  collection: machineCollection,
  searchFields: ["hostname"],
})`;

const indent = (text: string): string => text.replace(/^(?=.)/gm, "  ");

/**
 * The story parameters that show a query bar story's consumer code: the
 * root over the machines, the bar, and the table it narrows. Story-only.
 */
export default function showBarCode({
  bar = "<DataViewsQueryBar />",
  above,
  inlineSize,
  selectable = false,
  withTable = true,
  parts = [],
  declarations,
  ...code
}: BarCode = {}) {
  const sized =
    inlineSize === undefined
      ? bar
      : `<div style={{ inlineSize: ${JSON.stringify(inlineSize)} }}>
${indent(bar)}
</div>`;
  const table = `<DataViewsTable columns={columns} label="Machines"${selectable ? " selectable" : ""} />`;
  return showConsumerCode({
    source: barSource,
    ...(withTable ? { facets: ["status", "tags"] } : {}),
    ...code,
    parts: ["DataViews", ...(withTable ? ["createColumns"] : []), ...parts],
    declarations:
      [withTable ? columnsCode : undefined, declarations]
        .filter((block) => block !== undefined)
        .join("\n\n") || undefined,
    render: `<DataViews provider={provider}>
${[above, sized, withTable ? table : undefined]
  .filter((block) => block !== undefined)
  .map(indent)
  .join("\n")}
</DataViews>`,
  });
}
