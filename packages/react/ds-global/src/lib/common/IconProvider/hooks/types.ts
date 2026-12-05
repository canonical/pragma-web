import type { IconRegistry } from "../types.js";

/**
 * The arguments of `useProviderState`: none, since the provider's only prop
 * is `children`, which it renders itself.
 */
export type UseProviderStateProps = [];

/** The result of `useProviderState`: the value the icon context carries. */
export type UseProviderStateResult = IconRegistry;

/** The arguments of `useIconRegistry`: none. */
export type UseIconRegistryProps = [];

/**
 * The result of `useIconRegistry`: the registry of the enclosing
 * `IconProvider`, or `null` outside one.
 */
export type UseIconRegistryResult = IconRegistry | null;
