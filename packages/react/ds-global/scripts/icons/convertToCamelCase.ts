/** Spells an SVG attribute or CSS property the React way: `"fill-rule"` → `"fillRule"`. */
export default function convertToCamelCase(name: string): string {
  return name.replace(/[-:]([a-z])/g, (_, letter: string) =>
    letter.toUpperCase(),
  );
}
