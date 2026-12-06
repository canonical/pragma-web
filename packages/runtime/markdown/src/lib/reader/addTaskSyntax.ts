import type { MarkdownIt, StateCore } from "markdown-it";
import { TASK_CHECK } from "./constants.js";

/**
 * Teach a parser GFM task list items: a list item whose first block is a
 * paragraph starting with `[ ]` or `[x]` (`TASK_CHECK`) is checked or not,
 * recorded as `meta.checked` on its opening token, and the check and the
 * whitespace after it are taken out of the paragraph before its text is
 * read, so `[x]` never reads as a link.
 */
export default function addTaskSyntax(parser: MarkdownIt): void {
  parser.core.ruler.before("inline", "task_check", (state: StateCore) => {
    const { tokens } = state;
    for (let index = 0; index + 2 < tokens.length; index += 1) {
      const item = tokens[index];
      const inline = tokens[index + 2];
      if (
        item?.type !== "list_item_open" ||
        tokens[index + 1]?.type !== "paragraph_open" ||
        inline?.type !== "inline"
      ) {
        continue;
      }
      const check = TASK_CHECK.exec(inline.content);
      if (check !== null) {
        item.meta = { checked: check[1] === "x" || check[1] === "X" };
        inline.content = inline.content.slice(4);
      }
    }
  });
}
