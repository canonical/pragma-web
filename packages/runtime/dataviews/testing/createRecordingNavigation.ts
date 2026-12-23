import {
  createMemoryNavigation,
  type NavigationAdapter,
  resolveUrl,
  spellPath,
} from "../src/lib/navigation/index.js";
import type {
  RecordingNavigation,
  RecordingNavigationConfig,
} from "./types.js";

/**
 * Create a memory navigation adapter that records each navigation with its
 * history mode and each notification, and counts reads and subscriptions;
 * given `href`, it stands on that URL and spells hrefs against its path.
 *
 * @note Impure: records into the lists it returns.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createRecordingNavigation(
  config: RecordingNavigationConfig = {},
): RecordingNavigation {
  const at = config.href === undefined ? null : resolveUrl(config.href);
  const memory = createMemoryNavigation({
    params: config.params ?? at?.search,
  });
  const writes: RecordingNavigation["writes"] = [];
  const notifications: string[] = [];
  let reads = 0;
  let subscriptions = 0;
  const navigation: NavigationAdapter = {
    read() {
      reads += 1;
      return memory.read();
    },
    navigate(params, options) {
      writes.push([params.toString(), options.history]);
      memory.navigate(params, options);
    },
    subscribe(listener) {
      subscriptions += 1;
      return memory.subscribe(() => {
        notifications.push(memory.read().toString());
        listener();
      });
    },
    ...(at === null
      ? {}
      : {
          spellHref: (params: URLSearchParams) =>
            spellPath(at.pathname, params),
        }),
  };
  return {
    navigation,
    writes,
    notifications,
    countReads: () => reads,
    countSubscriptions: () => subscriptions,
    move(params: string): void {
      memory.navigate(new URLSearchParams(params), {
        history: "replace",
        keepsQuery: false,
      });
    },
    back: () => memory.back(),
    forward: () => memory.forward(),
  };
}
