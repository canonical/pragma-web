/**
 * The core as proposed, patched for this trial alone: each move of the address
 * says whether it keeps the query the address already carries.
 */
const EDITS = {
  "provider/syncLocation.ts": [
    [
      "      navigation.navigate(next, { history });",
      `      const from = decodeAt(new URLSearchParams(awaited.at(-2) ?? before));
      const to = decodeAt(next);
      navigation.navigate(next, {
        history,
        keepsQuery:
          isSameQuery(from, to) &&
          areQueryIssuesEqual(listNarrowing(from), listNarrowing(to)),
      });`,
    ],
  ],
  "navigation/createWindowNavigation.ts": [
    [
      `replace: options.history === "replace",`,
      `replace: options.history === "replace", keepsQuery: options.keepsQuery,`,
    ],
  ],
};

export default {
  name: "name-kept-queries",
  enforce: "pre",
  transform(code, id) {
    const file = Object.keys(EDITS).find((name) => id.endsWith(name));
    if (file === undefined || process.env.CORE === "asis") return null;
    return EDITS[file].reduce((text, [from, to]) => {
      if (!text.includes(from)) throw new Error(`${file} changed`);
      return text.replace(from, to);
    }, code);
  },
};
