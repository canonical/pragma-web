import type { ReactElement } from "react";
import type { MarkdownElementProps } from "../../types.js";
import "@canonical/styles-markdown/elements/MarkdownCodeBlock/styles.css";

const componentCssClassName = "ds markdown-code-block";

/**
 * Render a fenced Markdown code block: a scrollable, monospace `<pre>` on the
 * code surface, around the block's `<code>`. It takes its class and content
 * by name and passes nothing else on.
 */
export default function MarkdownCodeBlock({
  className,
  children,
}: MarkdownElementProps<"pre">): ReactElement {
  return (
    <pre
      className={[componentCssClassName, "p", "code", className]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </pre>
  );
}
