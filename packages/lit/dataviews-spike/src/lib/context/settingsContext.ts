import { createContext } from "@lit/context";

/** What a table offers to the settings menu it draws. */
export type TableSettings = {
  readonly table: string;
  readonly columns: readonly string[];
};

const settingsContext = createContext<TableSettings | undefined>(
  Symbol.for("@canonical/dataviews-lit/settings"),
);

export default settingsContext;
