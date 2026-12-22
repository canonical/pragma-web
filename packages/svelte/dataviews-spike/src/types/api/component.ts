import type {
  Component,
  ComponentConstructorOptions,
  SvelteComponent,
} from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** An element's own attributes, less the ones the component keeps. */
export type NativeProps<
  TElement extends keyof SvelteHTMLElements,
  TKept extends PropertyKey = never,
> = Omit<SvelteHTMLElements[TElement], TKept | "children">;

// biome-ignore lint/suspicious/noExplicitAny: Svelte's own constraint on props
type AnyProps = Record<string, any>;

/** One instance of a generic component, as the compiler types it. */
export type Mounted<TProps extends AnyProps> = SvelteComponent<
  TProps,
  Record<string, never>
>;

export type Options<TProps extends AnyProps> =
  ComponentConstructorOptions<TProps>;

/** A component with no generic: its props, and the props a caller may bind. */
export type Part<
  TProps extends AnyProps,
  TBindings extends string = "",
> = Component<TProps, Record<string, never>, TBindings>;
