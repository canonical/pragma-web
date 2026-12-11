import { InlineCode } from "@canonical/react-ds-global";
import type { ReactElement } from "react";
import type { MarkdownElementProps } from "../../types.js";

/**
 * Render Markdown code as the design-system inline code. A fenced block's
 * `language-*` class is merged into the element's classes. It takes its
 * class and content by name and passes nothing else on.
 */
export default function MarkdownCode({
  className,
  children,
}: MarkdownElementProps<"code">): ReactElement {
  return <InlineCode className={className}>{children}</InlineCode>;
}
