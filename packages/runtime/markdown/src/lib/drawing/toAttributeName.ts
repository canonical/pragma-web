import { ATTRIBUTE_NAMES } from "./constants.js";

/**
 * Spell a hast property name as the HTML attribute it is drawn as:
 * `className` as `class`, `htmlFor` as `for`, `dataFootnoteRef` as
 * `data-footnote-ref`, `ariaDescribedBy` as `aria-describedby`; any other
 * name as it is (HTML attribute names ignore case).
 */
export default function toAttributeName(name: string): string {
  if (/^data[A-Z]/.test(name)) {
    return `data${name.slice(4).replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
  }
  if (/^aria[A-Z]/.test(name)) {
    return `aria-${name.slice(4).toLowerCase()}`;
  }
  return Object.hasOwn(ATTRIBUTE_NAMES, name)
    ? (ATTRIBUTE_NAMES[name] as string)
    : name;
}
