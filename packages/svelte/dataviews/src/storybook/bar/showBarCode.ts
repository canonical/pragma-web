import showConsumerCode from "../showConsumerCode.js";
import { BAR_COLUMN_DECLARATIONS } from "./constants.js";

/** What one query bar story shows of itself, beside what every one shows. */
type BarCode = Partial<
  Omit<Parameters<typeof showConsumerCode>[0], "columns" | "markup" | "source">
> & {
  /** The bar, as the application places it; without props by default. */
  readonly bar?: string | undefined;
  /** What stands above the bar, as markup. */
  readonly above?: string | undefined;
  /** The width the bar stands at. */
  readonly inlineSize?: string | undefined;
  /** The table's rows can be selected. */
  readonly selectable?: boolean | undefined;
  /** The table follows the bar; the server's stories draw the bar alone. */
  readonly withTable?: boolean | undefined;
};

/** The bar machines' columns, as source text written from their declarations. */
const COLUMNS_CODE = `export const columns = createColumns({
  collection: machineCollection,
  columns: [
${BAR_COLUMN_DECLARATIONS.map(
  ({ field, header }) =>
    `    { field: ${JSON.stringify(field)}, header: ${JSON.stringify(header)} },`,
).join("\n")}
  ],
});`;

const indent = (text: string): string => text.replace(/^(?=.)/gm, "  ");

/**
 * Spell a query bar story's code as an application would write it: the root
 * over the machines, the bar, and the table it narrows.
 *
 * @param code - What the story has of its own.
 * @returns The story's `parameters`, with the sample.
 */
export default function showBarCode({
  bar = "<DataViewsQueryBar />",
  above,
  inlineSize,
  selectable = false,
  withTable = true,
  parts = [],
  ...code
}: BarCode = {}) {
  const placed = [
    above,
    inlineSize === undefined
      ? bar
      : `<div style="inline-size: ${inlineSize}">\n${indent(bar)}\n</div>`,
    withTable
      ? `<DataViewsTable {columns} label="Machines"${selectable ? " selectable" : ""} />`
      : undefined,
  ].filter((block) => block !== undefined);
  return showConsumerCode({
    ...(withTable ? { columns: COLUMNS_CODE, facets: ["status", "tags"] } : {}),
    ...code,
    parts,
    source: `createArraySource({
    rows: machines,
    collection: machineCollection,
    searchFields: ["hostname"],
  })`,
    markup: `<DataViews {provider}>\n${placed.map(indent).join("\n")}\n</DataViews>`,
  });
}
