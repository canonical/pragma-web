import { isAdmonitionKind } from "@canonical/markdown-core/draw";
import { Announcement } from "@canonical/react-ds-global";
import type { ReactElement } from "react";
import type { MarkdownElementProps } from "../../types.js";
import { ADMONITION_PRESENTATION } from "./constants.js";

/**
 * Render a Markdown blockquote. An admonition (`> [!NOTE]`, `> [!WARNING]`, …)
 * becomes a design-system announcement whose criticality and heading follow
 * its kind; any other quote stays a `<blockquote>`. It takes its content and
 * admonition kind by name and passes nothing else on: the reader gives a
 * quote no other attribute.
 */
export default function MarkdownBlockquote({
  children,
  "data-admonition": admonition,
}: MarkdownElementProps<"blockquote"> & {
  readonly "data-admonition"?: unknown;
}): ReactElement {
  if (!isAdmonitionKind(admonition)) {
    return <blockquote>{children}</blockquote>;
  }

  const { criticality, label } = ADMONITION_PRESENTATION[admonition];

  return (
    <Announcement criticality={criticality} heading={label}>
      {children}
    </Announcement>
  );
}
