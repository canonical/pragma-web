import { mdxJsxFromMarkdown } from "mdast-util-mdx-jsx";
import { mdxJsx } from "micromark-extension-mdx-jsx";
import type { Processor } from "unified";
import type { PipelineData } from "../pipeline/types.js";

/**
 * Teach the Markdown parser tags, `<Callout title="Note">…</Callout>`, with
 * the tag part of the MDX parser only: no expressions and no imports, which
 * it has no notion of. Raw HTML is switched off, as in MDX, so `<` before a
 * letter always starts a tag.
 */
export default function remarkTagSyntax(this: Processor): void {
  const data = this.data() as PipelineData;
  data.micromarkExtensions = [
    ...(data.micromarkExtensions ?? []),
    mdxJsx(),
    { disable: { null: ["htmlFlow", "htmlText"] } },
  ];
  data.fromMarkdownExtensions = [
    ...(data.fromMarkdownExtensions ?? []),
    mdxJsxFromMarkdown(),
  ];
}
