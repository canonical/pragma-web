import type { ReactElement } from "react";
import type { MarkdownElementProps } from "../../types.js";
import "@canonical/styles-markdown/elements/MarkdownTable/styles.css";

const componentCssClassName = "ds markdown-table";

/**
 * Render a GitHub-flavoured Markdown table with the design system's cell
 * spacing and row dividers. A cell's alignment comes from its own `align`
 * attribute, which the stylesheet reads. It takes its class and content by
 * name and passes nothing else on.
 */
export default function MarkdownTable({
  className,
  children,
}: MarkdownElementProps<"table">): ReactElement {
  return (
    <table
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {children}
    </table>
  );
}
