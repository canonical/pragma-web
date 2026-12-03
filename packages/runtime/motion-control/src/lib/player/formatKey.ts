import formatKeySign from "./formatKeySign.js";

/**
 * Writes the name of a key the way a strip of keystrokes shows the key being pressed: with the sign keyboards
 * print on it, when it has one, before its name.
 *
 * @param name - The key's name, as a cast gives it: `Enter`, `Backspace`, `Escape`, or a letter.
 * @returns The sign and the name, such as `⏎ Enter`, or the name alone.
 */
export default function formatKey(name: string): string {
  const sign = formatKeySign(name);
  return sign === name ? name : `${sign} ${name}`;
}
