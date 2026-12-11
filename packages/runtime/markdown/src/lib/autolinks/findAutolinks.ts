import findParsedLinks from "./findParsedLinks.js";
import findTextEmails from "./findTextEmails.js";
import findTextUrls from "./findTextUrls.js";
import type { AutolinkPiece } from "./types.js";

/**
 * Split a run of text into the pieces GitHub-flavoured Markdown reads in
 * it: plain text, and literal autolinks (`www.example.com`,
 * `https://example.com`, `someone@example.com`) with where they lead.
 *
 * GFM finds them in two steps, and so does this: the links its parser
 * reads, with the rules of the GFM specification for where a link may
 * start and how its trail is left out; then, in each piece of text left
 * between them, the URLs and then the e-mail addresses its tree builder
 * finds with looser rules for where they start. Every step runs in linear
 * time.
 */
export default function findAutolinks(text: string): AutolinkPiece[] {
  const pieces: AutolinkPiece[] = [];
  let start = 0;
  for (const link of findParsedLinks(text)) {
    if (link.start > start) {
      pieces.push({ text: text.slice(start, link.start) });
    }
    pieces.push({ text: text.slice(link.start, link.end), href: link.href });
    start = link.end;
  }
  if (start < text.length) {
    pieces.push({ text: text.slice(start) });
  }
  return pieces
    .flatMap((piece) =>
      piece.href === undefined ? findTextUrls(piece.text) : [piece],
    )
    .flatMap((piece) =>
      piece.href === undefined ? findTextEmails(piece.text) : [piece],
    );
}
