import type { ProviderHost } from "@canonical/dataviews-core/bindings";

/** The members of a provider's host a destination is spelled from beside the query. */
type DestinationInputs = Pick<ProviderHost, "view" | "navigation">;

/**
 * Subscribe one listener to what a destination is spelled from beside the
 * query: the saved view open beside it and the navigation adapter. The
 * release stops both, and an adapter that refuses the subscription leaves
 * nothing subscribed.
 *
 * @note Impure by design: it registers the listener on the view channel and
 * the navigation adapter; the returned release removes both.
 */
export default function subscribeToDestinationInputs(
  inputs: DestinationInputs,
  listener: () => void,
): () => void {
  const stopView = inputs.view.subscribe(listener);
  let stopNavigation: () => void;
  try {
    stopNavigation = inputs.navigation.subscribe(listener);
  } catch (error) {
    // Nothing is left subscribed by a subscription that failed.
    stopView();
    throw error;
  }
  return () => {
    stopView();
    stopNavigation();
  };
}
