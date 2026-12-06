import type { MarkdownIt, StateInline } from "markdown-it";

/**
 * The delimiter marker a single tilde is recorded with: not `~` itself, so
 * markdown-it pairs a single tilde only with another single one, never
 * with a pair.
 */
const SINGLE_TILDE = 0x1007e;

/** A delimiter of markdown-it's inline state, as its pairing reads it. */
type Delimiter = StateInline["delimiters"][number];

/** Turn the paired single tildes of a list of delimiters into strikethrough. */
function strike(state: StateInline, delimiters: readonly Delimiter[]): void {
  for (const opener of delimiters) {
    const closer = opener.end === -1 ? undefined : delimiters.at(opener.end);
    if (opener.marker === SINGLE_TILDE && closer !== undefined) {
      for (const [delimiter, nesting] of [
        [opener, 1],
        [closer, -1],
      ] as const) {
        const token = state.tokens.at(delimiter.token);
        /* v8 ignore next 3 -- markdown-it gives every delimiter its token */
        if (token === undefined) {
          continue;
        }
        token.type = nesting === 1 ? "s_open" : "s_close";
        token.tag = "s";
        token.nesting = nesting;
        token.markup = "~";
        token.content = "";
      }
    }
  }
}

/**
 * Teach a parser GFM's single-tilde strikethrough (GFM 6.5): a run of one
 * tilde opens or closes strikethrough as a run of two does, by the same
 * flanking rules, and pairs only with another run of one; markdown-it reads
 * runs of two, and `addTildeRuns` keeps runs of three or more as text. Each
 * run is read once, and markdown-it's own pairing pairs them, in linear
 * time.
 */
export default function addSingleTildes(parser: MarkdownIt): void {
  parser.inline.ruler.before(
    "strikethrough",
    "single_tilde",
    (state: StateInline, silent: boolean) => {
      const start = state.pos;
      if (
        silent ||
        state.src.charCodeAt(start) !== 0x7e ||
        state.src.charCodeAt(start + 1) === 0x7e
      ) {
        return false;
      }
      const scanned = state.scanDelims(start, true);
      const token = state.push("text", "", 0);
      token.content = "~";
      state.delimiters.push({
        marker: SINGLE_TILDE,
        length: 0,
        token: state.tokens.length - 1,
        end: -1,
        open: scanned.can_open,
        close: scanned.can_close,
      });
      state.pos += 1;
      return true;
    },
  );
  parser.inline.ruler2.before("strikethrough", "single_tilde", (state) => {
    strike(state, state.delimiters);
    for (const meta of state.tokens_meta) {
      if (meta?.delimiters) {
        strike(state, meta.delimiters);
      }
    }
    return false;
  });
}
