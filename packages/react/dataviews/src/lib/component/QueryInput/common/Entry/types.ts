import type { ComponentProps } from "react";
import type { QueryEntryInputProps } from "../../../../common/QueryEntry/index.js";

/** The entry's props: its input's own, and how the combobox reaches it. */
export type EntryProps = ComponentProps<"input"> & {
  /** Whether scripts have run. */
  isMounted: boolean;
  /** The entry's id among the toolbar's controls. */
  control: string;
  /** Merges the combobox props into the input's own. */
  getEntryProps: (props: QueryEntryInputProps) => QueryEntryInputProps;
};
