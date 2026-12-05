export interface WarmQueryOptions {
  /** Stops the fetch: a route's `warm` passes the navigation's signal. */
  readonly signal?: AbortSignal;
}
