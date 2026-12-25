import showCode from "../showCode.js";
import { BAR_COLUMN_DECLARATIONS } from "./constants.js";

/** What one query bar story shows of itself, beside what every one shows. */
type BarCode = Partial<
  Omit<Parameters<typeof showCode>[0], "elements" | "provider" | "render">
> & {
  /** The bar, as the source of a template; without properties by default. */
  readonly bar?: string;
  /** What stands above the bar, as the source of a template. */
  readonly above?: string;
  /** The width the bar stands at. */
  readonly inlineSize?: string;
  /** The table's rows can be selected, and the action bar acts on them. */
  readonly selectable?: boolean;
  /** The table follows the bar: a page without scripts holds the bar alone. */
  readonly withTable?: boolean;
};

/** The bar machines' columns, as source text written from their declarations. */
const COLUMNS_CODE = `const columns = createColumns({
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
 * Spell a query bar story's consumer code: the root over the machines, the
 * bar, and the table it narrows. Story-only.
 *
 * @param code - What the story has of its own.
 * @returns The story's `parameters`, which set its "Show code" text.
 */
export default function showBarCode({
  bar = "<ds-data-views-query-bar></ds-data-views-query-bar>",
  above,
  inlineSize,
  selectable = false,
  withTable = true,
  names = [],
  declarations,
  ...code
}: BarCode = {}): ReturnType<typeof showCode> {
  const placed = [
    above,
    inlineSize === undefined
      ? bar
      : `<div style="inline-size: ${inlineSize}">\n${indent(bar)}\n</div>`,
    withTable
      ? `<ds-data-views-table
  label="Machines"${selectable ? "\n  selectable" : ""}
  .columns=\${columns}
></ds-data-views-table>`
      : undefined,
  ].filter((block) => block !== undefined);
  return showCode({
    ...(withTable ? { facets: ["status", "tags"] } : {}),
    ...code,
    names: [...(withTable ? ["createColumns"] : []), ...names],
    elements: [
      "DataViews",
      ...(selectable ? ["DataViewsActionBar"] : []),
      "DataViewsQueryBar",
      ...(withTable ? ["DataViewsTable"] : []),
    ],
    declarations:
      [withTable ? COLUMNS_CODE : undefined, declarations]
        .filter((block) => block !== undefined)
        .join("\n\n") || undefined,
    provider: `source: createArraySource({
    rows: machines,
    collection: machineCollection,
    searchFields: ["hostname"],
  }),`,
    render: `<ds-data-views .provider=\${provider}>
${placed.map(indent).join("\n")}
</ds-data-views>`,
  });
}
