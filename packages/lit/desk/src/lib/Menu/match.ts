/** Keep case until we know which letters the author or reader capitalized. */
function clean(text: string) {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function field(text: string) {
  const cleanText = clean(text);
  const words = cleanText
    .replace(/(\p{Ll}|\p{N})(\p{Lu})/gu, "$1 $2")
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2")
    .split(" ");
  return { text: cleanText.toLowerCase(), words };
}

type Field = ReturnType<typeof field>;

function term(value: string) {
  return {
    lower: value.toLowerCase(),
    parts: value.split(/(?=\p{Lu})/u),
    capitals: /\p{Lu}/u.test(value),
  };
}

type Term = ReturnType<typeof term>;

/** A single substitution, insertion, deletion or adjacent transposition. */
function oneEdit(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return (
    a.slice(i + 1) === b.slice(i) ||
    a.slice(i) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}

/** Each explicit capital can start a distinct word, including a camelCase boundary. */
function initialRank({ parts }: Term, words: string[]) {
  let index = 0,
    folded = false;
  for (const part of parts) {
    const prefix = part.toLowerCase();
    while (
      index < words.length &&
      !words[index].toLowerCase().startsWith(prefix)
    )
      index++;
    if (index === words.length) return Infinity;
    if (words[index][0] !== part[0] && /\p{Lu}/u.test(part[0])) folded = true;
    index++;
  }
  return folded ? 2 : 1;
}

function rank(word: Term, { text, words }: Field) {
  const { lower, capitals } = word;
  if (!text) return Infinity;
  if (text === lower) return 0;
  if (capitals && words.includes(lower.toUpperCase())) return 1;
  if (capitals) {
    const initials = initialRank(word, words);
    if (Number.isFinite(initials)) return initials;
  }
  if (text.startsWith(lower)) return 3;
  const tokens = words.map((w) => w.toLowerCase());
  if (tokens.some((w) => w.startsWith(lower))) return 4;
  // One letter only searches word starts. Digits never receive typo corrections.
  if (lower.length === 1) return Infinity;
  if (text.includes(lower)) return 5;
  if (/\p{N}/u.test(lower)) return Infinity;
  if (lower.length >= 4 && oneEdit(text, lower)) return 6;
  if (lower.length >= 4 && tokens.some((w) => oneEdit(w, lower))) return 6.5;
  const initials = tokens.map((token) => token[0]).join("");
  if (initials.includes(lower)) return 7;
  if (lower.length < 3) return Infinity;
  // Compact subsequences are useful abbreviations. Bound gaps to avoid noise in long labels.
  let best = Infinity;
  for (
    let start = text.indexOf(lower[0]);
    start !== -1;
    start = text.indexOf(lower[0], start + 1)
  ) {
    let i = start;
    for (const char of lower) {
      i = text.indexOf(char, i);
      if (i < 0) break;
      i++;
    }
    if (i < 0) break;
    const run = text.slice(start, i);
    if (run.includes(" ") && start > 0 && text[start - 1] !== " ") continue;
    const span = run.replaceAll(" ", "").length;
    if (span <= lower.length * 2.5)
      best = Math.min(best, 7 + (span - lower.length) / span);
  }
  return best;
}

/** Lower scores rank first. At least one term must identify the page itself. */
export function matcher(query: string) {
  const cleanQuery = clean(query);
  const q = cleanQuery.toLowerCase();
  const terms = cleanQuery.split(" ").map(term);
  return (label: string, key: string, ancestors: string[]) => {
    if (!q) return Infinity;
    const name = field(label),
      id = field(key);
    if (
      id.text === q ||
      name.text === q ||
      (/^\p{L}*\d+$/u.test(q) && name.text.startsWith(`${q} `))
    )
      return 0;
    const path = terms.length === 1 ? [] : ancestors.map(field);
    let own = false,
      worst = 0,
      total = 0;
    for (const word of terms) {
      const here = Math.min(rank(word, name), rank(word, id));
      const score = path.reduce(
        (best, parent) => Math.min(best, rank(word, parent)),
        here,
      );
      if (!Number.isFinite(score)) return Infinity;
      if (score === here) own = true;
      worst = Math.max(worst, score);
      total += score;
    }
    // The weakest term determines the tier. Prefer stronger remaining terms within it.
    return own ? 1 + worst + total / (10 * terms.length) : Infinity;
  };
}
