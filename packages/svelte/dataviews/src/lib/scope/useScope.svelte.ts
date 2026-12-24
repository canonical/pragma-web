import type {
  AnyDataViewsProvider,
  DataViewsLabels,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import {
  assertInvariant,
  createAnnouncer,
  isDataViewsProvider,
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import { untrack } from "svelte";
import type { DataViewsRoot, GivenScope, PartScope } from "./types.js";

/**
 * Work out what a root or a part works with. Given a provider, it is its own
 * root: that provider, words and names of its own, and an announcer whose
 * region it draws. Left out, all of it is the enclosing root's.
 *
 * @param part - The part's name, for its errors.
 * @param read - Reads the provider, messages and labels it was given.
 * @param root - The enclosing root's value, where there is one.
 * @returns The scope, each member read as it changes.
 * @throws Over a provider `createDataViewsProvider` did not build, and with
 * neither a provider nor a root.
 */
export default function useScope(
  part: string,
  read: () => GivenScope,
  root: DataViewsRoot | undefined,
): PartScope {
  const readProvider = (): AnyDataViewsProvider | undefined => {
    const { provider } = read();
    if (provider === undefined && root !== undefined) return undefined;
    if (provider === undefined) {
      throw new Error(
        `${part} must be used inside a DataViews root, or given a provider`,
      );
    }
    if (!isDataViewsProvider(provider)) {
      throw new Error(
        `${part} requires a provider created by createDataViewsProvider. One held in $state is a copy: keep it a constant, or in $state.raw`,
      );
    }
    return provider as AnyDataViewsProvider;
  };
  // Checked while the part initialises, so a wrong provider fails the mount.
  readProvider();
  const own = $derived(readProvider());
  const messages = $derived(resolveMessages(read().messages));
  const names = $derived(
    own === undefined
      ? undefined
      : resolveLabels(
          own.collection,
          read().labels as
            | DataViewsLabels<readonly SchemaFieldDefinition[]>
            | undefined,
        ),
  );
  const announcer = createAnnouncer();
  // A part created inside a root that scripts already run has no server's
  // page to match.
  let scripted = $state(root?.scripted ?? false);
  const readOuter = (): DataViewsRoot =>
    assertInvariant(root, "a part given no provider has a root around it");

  // Starts the announcer where the part speaks for itself, and stops it as
  // the part leaves. It runs before any effect of a child, since Svelte runs
  // the children's effects before their parent's: what a part says as it
  // mounts is then heard.
  $effect.pre(() => {
    if (own === undefined) return;
    return untrack(announcer.observe);
  });
  // Has the provider run its ports while this part is mounted, where the part
  // is its own root. Only another provider starts it again. A provider counts
  // its observers, so one that a root observes too costs nothing.
  $effect(() => {
    if (own === undefined) return;
    const { observe } = own;
    return untrack(observe);
  });
  // Says, once, that scripts have taken over. It runs after the first
  // drawing, which shows what a server drew: links, and no control that only
  // a script makes work.
  $effect(() => {
    scripted = true;
  });

  return {
    get provider() {
      return own ?? readOuter().provider;
    },
    get messages() {
      return own === undefined ? readOuter().messages : messages;
    },
    get names() {
      return names ?? readOuter().names;
    },
    get announcer() {
      return own === undefined ? readOuter().announcer : announcer;
    },
    get scripted() {
      return own === undefined ? readOuter().scripted : scripted;
    },
    get region() {
      return own === undefined ? null : announcer;
    },
  };
}
