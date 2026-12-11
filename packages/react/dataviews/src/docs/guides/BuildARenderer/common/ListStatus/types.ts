import type {
  DataViewsMessages,
  DisplayStatus,
  RecordNoun,
} from "@canonical/dataviews-core";
import type { ComponentProps } from "react";

type OwnProps = {
  /** The status the core resolved from the query and the answer. */
  readonly status: DisplayStatus;
  /** The words the status is said in. */
  readonly messages: DataViewsMessages;
  /** What the records are called; left out, the messages' own word. */
  readonly noun?: RecordNoun | undefined;
};

/**
 * Props of a list's status line: its own, and the native props of the `p`
 * it renders as its root, less the role and contents it derives.
 */
export type ListStatusProps = OwnProps &
  Omit<ComponentProps<"p">, keyof OwnProps | "children" | "role">;
