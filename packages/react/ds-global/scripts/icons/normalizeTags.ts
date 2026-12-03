/** Spells every tag of an SVG source on one line, with double-quoted attributes. */
export default function normalizeTags(svg: string): string {
  return svg.replace(/<[^>]+>/g, (tag) =>
    tag
      .replace(/\s+/g, " ")
      .replace(/(\s[\w:-]+)='([^']*)'/g, '$1="$2"')
      .replace(/\s+(\/?>)$/, "$1"),
  );
}
