import normalizeTags from "./normalizeTags.js";

/**
 * Returns the markup inside the root `<svg>` element of an icon file, on one
 * line and without comments. Throws when the file has no `<svg>` root, uses
 * another viewBox than `0 0 16 16`, or holds text between its elements.
 */
export default function extractContent(
  iconName: string,
  source: string,
): string {
  const svg = normalizeTags(source);
  const match = svg.match(/<svg\b[^>]*>([\s\S]*)<\/svg>/);
  if (!match) throw new Error(`${iconName}.svg has no <svg> root.`);
  const viewBox = svg.match(/<svg\b[^>]*\bviewBox="([^"]*)"/)?.at(1);
  if (viewBox !== "0 0 16 16") {
    throw new Error(`${iconName}.svg must use a 0 0 16 16 viewBox.`);
  }
  const content = (match.at(1) ?? "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/>\s+</g, "><")
    .trim();
  if (/>[^<]+</.test(content)) {
    throw new Error(`${iconName}.svg holds text between its elements.`);
  }
  return content;
}
