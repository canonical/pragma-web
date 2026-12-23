import {
  createMemoryNavigation,
  type NavigationAdapter,
} from "@canonical/dataviews-core";

/**
 * A memory adapter that spells hrefs as the browser's would, at
 * `/machines`, so a story shows its links and forms without moving
 * this page's own address. Story-only.
 */
export default function createAddressedNavigation(): NavigationAdapter {
  const memory = createMemoryNavigation();
  return {
    read: memory.read,
    navigate: memory.navigate,
    subscribe: memory.subscribe,
    spellHref(params) {
      const search = params.toString();
      return search === "" ? "/machines" : `/machines?${search}`;
    },
  };
}
