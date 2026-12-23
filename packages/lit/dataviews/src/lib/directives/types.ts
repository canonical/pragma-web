import type { DirectiveResult } from "lit/directive.js";

/** The brand of a place `observe` binds; never exported. */
declare const observed: unique symbol;

/** What `observe` returns: one place in a template, bound to a channel. */
export type Observed = DirectiveResult & { readonly [observed]: true };
