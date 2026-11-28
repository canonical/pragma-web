import type { ComponentProps } from "react";

type OwnProps = {
  /** The words, said once the status is on the page. */
  readonly children: string;
};

/**
 * Props of the pending status: the words it says, and the native props of
 * the paragraph it renders as its root. The status owns its role, so that
 * is not taken.
 */
export type PendingStatusProps = OwnProps &
  Omit<ComponentProps<"p">, keyof OwnProps | "role">;
