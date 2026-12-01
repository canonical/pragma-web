import { KEY_SIGNS } from "./constants.js";

/**
 * Writes a key the way the history in a strip of keystrokes shows it: by the sign keyboards print on it, or by
 * its name when it has none.
 *
 * @param name - The key's name, as a cast gives it.
 * @returns The sign, such as `⌫` for Backspace, or the name.
 */
export default function formatKeySign(name: string): string {
  return KEY_SIGNS[name.toLowerCase()] ?? name;
}
