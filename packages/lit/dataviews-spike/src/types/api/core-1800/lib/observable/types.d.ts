/**
 * One observation channel: the smallest observable unit a binding
 * subscribes to, with the read side a projection hands out kept apart
 * from the write side its publisher keeps.
 */
/**
 * Configuration of one channel.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ChannelConfig<T> = {
    /** Equality guard: a set that equals the current value notifies nobody. */
    readonly equals?: (a: T, b: T) => boolean;
    /**
     * The commit this channel belongs to: a set inside one of its moves is
     * readable at once and heard once the outermost move ends. Left out, a
     * set notifies at once.
     */
    readonly batch?: Batch;
};
/**
 * One commit over several channels: what lets a move set each of them and
 * have every value readable before any listener hears.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type Batch = {
    /**
     * Run a move as one commit, or as part of the one already running, and
     * answer what it answers. The held notifications run once the outermost
     * move ends, even when it throws.
     */
    readonly run: <T>(move: () => T) => T;
    /**
     * Hold a channel's notification until the outermost move ends, once
     * however often it is held; false, holding nothing, while no move runs.
     */
    readonly hold: (notify: () => void) => boolean;
};
/**
 * The read side of one channel: what a projection hands out. Read-only row
 * and cell scopes are projections, not another place to write from, so they
 * publish this rather than the whole handle.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ReadonlyChannel<T> = {
    /** The current snapshot; referentially stable between sets. Values are
     * caller-owned: pass immutable snapshots, since the same reference is
     * handed back out. */
    readonly get: () => T;
    /** Subscribe to later publications; the return value unsubscribes. The
     * subscription set is a set: subscribing one function twice registers it
     * once, and either unsubscribe removes the sole registration. */
    readonly subscribe: (listener: () => void) => () => void;
};
/**
 * Handle of one observation channel: its read side plus publication.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type Channel<T> = ReadonlyChannel<T> & {
    /**
     * Publish the next snapshot. Returns false and notifies nobody when the
     * equality guard says the value did not change; the current reference is
     * kept in that case. Listeners are invoked over a snapshot of the
     * subscription set, in subscription order, after the new value is
     * readable; a listener that throws aborts the remaining publication and
     * the exception propagates to the publisher.
     */
    readonly set: (next: T) => boolean;
};
