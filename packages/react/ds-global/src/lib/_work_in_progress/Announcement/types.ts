import type { ModifierFamily } from "@canonical/ds-types";
import type { ComponentProps, ReactNode } from "react";

type OwnProps = {
  /**
   * Severity modifier — the type of announcement. Drives the icon,
   * side-bar colour, background, and text treatment via the severity
   * modifier family. Defaults to `"information"`.
   * - `"information"`: neutral, informative (default)
   * - `"warning"`: cautionary status
   * - `"error"`: negative status
   */
  severity?: ModifierFamily<"severity">;

  /** Optional heading — the subject of the announcement, as plain text. */
  heading?: string;

  /**
   * The announcement body. Use plain text or direct paragraphs; paragraphs
   * inside neutral wrappers are unsupported. Place actions after the message
   * in a separate block with the `actions` class.
   */
  children: ReactNode;
};

/**
 * Props for the `Announcement` component.
 */
export type AnnouncementProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps>;
