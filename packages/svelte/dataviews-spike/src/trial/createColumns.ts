import type { CreateColumns, DeclaredColumns } from "../types/api/columns.js";

/** Declare the columns over a collection. */
const createColumns: CreateColumns = ({ columns }) =>
  Object.freeze(
    columns.map((column) =>
      Object.freeze({ ...column, id: column.id ?? column.field }),
    ),
    // biome-ignore lint/suspicious/noExplicitAny: the brand is type-only
  ) as unknown as DeclaredColumns<any, any>;

export default createColumns;
