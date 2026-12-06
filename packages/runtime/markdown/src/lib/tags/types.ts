/**
 * The tags a text may use, or a drawer draws besides the HTML elements: a
 * list of names, or a components map keyed by name, in which an entry with
 * no component (`undefined` or `null`) names no tag.
 */
export type TagList = Iterable<string> | { readonly [name: string]: unknown };
