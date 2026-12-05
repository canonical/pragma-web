import type { ComponentType, ReactElement, ReactNode } from "react";

/** One part's load, as the registry holds it. */
export type DeferredPartRecord = {
  /** Starts the load, or answers the one under way. */
  load: () => Promise<void>;
  /** Forgets the load, so the next render or `load` starts again. */
  reset: () => void;
};

/** Every part loaded after hydration, and the gate their loads wait on. */
export type PartRegistry = {
  /** The parts defined so far. */
  readonly parts: Set<DeferredPartRecord>;
  /** A promise every load starting now waits for, or null. */
  gate: Promise<void> | null;
};

/** The options of {@link deferPart}. */
export type DeferPartOptions<TProps extends object> = {
  /** The part's name, which the developer tools show as `Deferred(name)`. */
  name: string;
  /**
   * What stands in the part's place until its code loads, or if it fails;
   * a function draws it from the part's props.
   */
  fallback?: ReactNode | ((props: TProps) => ReactNode);
};

/**
 * A part whose code loads after hydration: drawn as its fallback until
 * then.
 */
export type DeferredPart<TProps extends object> = ((
  props: TProps,
) => ReactElement) & {
  /** `Deferred(name)`, for the developer tools. */
  readonly displayName: string;
  /** Starts the load, and settles once it has loaded or failed. */
  readonly load: () => Promise<void>;
  /** Whether the load has settled. */
  readonly isLoaded: () => boolean;
};

/** What a part's load resolves to. */
export type PartLoader<TProps extends object> = () => Promise<
  ComponentType<TProps>
>;
