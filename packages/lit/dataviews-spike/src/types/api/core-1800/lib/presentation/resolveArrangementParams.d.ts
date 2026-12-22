import { type ArrangementParams } from "../wire/index.js";
import type { ColumnCommandConfig } from "./types.js";
/**
 * The order and hidden columns a link carries for one table.
 */
export default function resolveArrangementParams({ table, columns, presentation, }: Pick<ColumnCommandConfig, "table" | "columns" | "presentation">): ArrangementParams;
