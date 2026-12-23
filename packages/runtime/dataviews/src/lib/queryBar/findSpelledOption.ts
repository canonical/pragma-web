import type { QueryBarOption } from "../clauses/index.js";

/**
 * The option typed text spells whole, in any case: by its label first, then
 * by its value, so a value typed exactly is never lost to its label. Pure.
 *
 * @param options - The options to look among.
 * @param typed - What is typed.
 * @returns The option, or undefined.
 */
export default function findSpelledOption(
  options: readonly QueryBarOption[],
  typed: string,
): QueryBarOption | undefined {
  const wanted = typed.trim().toLocaleLowerCase();
  return (
    options.find(({ label }) => label.toLocaleLowerCase() === wanted) ??
    options.find(
      ({ choice }) =>
        choice.kind === "value" &&
        String(choice.operand).toLocaleLowerCase() === wanted,
    )
  );
}
