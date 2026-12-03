/**
 * A hold on every part loaded after hydration.
 *
 * @experimental Its shape may change.
 */
export type DeferredPartsHold = {
  /** Lets every load through and loads every part; settles once they have. */
  readonly release: () => Promise<void>;
};
