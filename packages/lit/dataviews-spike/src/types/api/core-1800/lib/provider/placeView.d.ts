/**
 * A location's parameters with the open view placed: first when one is open,
 * gone when none is, and every other parameter kept in its order. The given
 * parameters are copied, never changed.
 */
export default function placeView(params: URLSearchParams, view: string | null): URLSearchParams;
