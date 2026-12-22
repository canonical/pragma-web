/**
 * Compile a reader of one field, by name or dot path, over own properties;
 * an absent segment reads undefined.
 */
export default function compileFieldReader(field: string): (row: object) => unknown;
