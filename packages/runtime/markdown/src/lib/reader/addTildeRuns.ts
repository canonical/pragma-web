import type { MarkdownIt, StateInline } from "markdown-it";

/**
 * Keep a run of three or more `~` as text, as GFM does: only `~~` opens or
 * closes strikethrough, so `~~~a~~~` is not struck.
 */
export default function addTildeRuns(parser: MarkdownIt): void {
  parser.inline.ruler.before(
    "strikethrough",
    "tilde_run",
    (state: StateInline, silent: boolean) => {
      let end = state.pos;
      while (state.src.charCodeAt(end) === 126) {
        end += 1;
      }
      if (end - state.pos < 3) {
        return false;
      }
      if (!silent) {
        state.pending += state.src.slice(state.pos, end);
      }
      state.pos = end;
      return true;
    },
  );
}
