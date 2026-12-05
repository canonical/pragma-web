/**
 * A value a property may take: that exact string, number or boolean, or any
 * string a regular expression matches.
 */
export type AllowedValue = string | number | boolean | RegExp;

/**
 * What an HTML element's property may hold: `true` for any plain string,
 * number or boolean; `"url"` for a URL, kept when it is relative or uses a
 * safe protocol and emptied otherwise; or the list of values allowed, every
 * item of a list value having to be one of them.
 */
export type PropertyRule = true | "url" | readonly AllowedValue[];

/** The properties each HTML element may carry, by tag name. */
export type ElementProperties = {
  readonly [tagName: string]: { readonly [property: string]: PropertyRule };
};
