import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";
import type { Processor } from "unified";
import type { PipelineData } from "../pipeline/types.js";

/**
 * Teach the Markdown parser GitHub-flavoured Markdown: tables, task lists,
 * strikethrough, autolink literals and footnotes.
 *
 * `remark-gfm` registers the same syntax and its tree builders, and also the
 * extensions a Markdown serialiser needs to write GFM back out. Nothing here
 * writes Markdown, so only the reading halves are registered, which keeps the
 * serialiser out of every bundle that reads.
 */
export default function remarkGfmSyntax(this: Processor): void {
  const data = this.data() as PipelineData;
  data.micromarkExtensions = [...(data.micromarkExtensions ?? []), gfm()];
  data.fromMarkdownExtensions = [
    ...(data.fromMarkdownExtensions ?? []),
    gfmFromMarkdown(),
  ];
}
