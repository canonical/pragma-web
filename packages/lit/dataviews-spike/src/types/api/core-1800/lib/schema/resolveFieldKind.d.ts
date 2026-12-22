import type { FieldKind, FieldKindRules } from "./types.js";
/**
 * Resolve everything one field kind decides. The rules are typed against
 * the widest definition, because every caller holds a definition it has
 * already narrowed by the same kind; the table's own rows are typed
 * against theirs.
 */
export default function resolveFieldKind(kind: FieldKind): FieldKindRules;
