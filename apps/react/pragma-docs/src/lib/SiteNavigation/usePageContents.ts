import { useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { ReactRelayContext } from "react-relay";
import { createOperationDescriptor } from "relay-runtime";
import type { PageContents, PageSection } from "./types.js";

const none: readonly PageSection[] = [];

/**
 * The current page's in-page index, read synchronously from the Relay store
 * the page renders from, and kept up to date as that data arrives. The
 * route's data is in the store before the page renders, on the server and
 * in the browser alike, so both draw the same rows.
 */
export default function usePageContents(
  contents: PageContents | undefined,
  params: Readonly<Record<string, unknown>>,
): readonly PageSection[] {
  // Read without a provider too, as a frame rendered on its own has none.
  const environment = useContext(ReactRelayContext)?.environment;
  const variables = contents?.variables(params);
  const key = JSON.stringify(variables ?? null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the variables are compared by value, through their key.
  const operation = useMemo(
    () =>
      contents && variables
        ? createOperationDescriptor(contents.query, variables)
        : undefined,
    [contents, key],
  );

  const read = (): string => {
    if (!contents || !operation || !environment) return "[]";
    const { data } = environment.lookup(operation.fragment);
    return JSON.stringify(contents.sections(data));
  };
  const subscribe = useCallback(
    (notify: () => void): (() => void) => {
      if (!operation || !environment) return () => undefined;
      const subscription = environment.subscribe(
        environment.lookup(operation.fragment),
        notify,
      );
      return () => subscription.dispose();
    },
    [environment, operation],
  );

  // A string snapshot compares by value, so an unchanged index never
  // re-renders the navigation.
  const snapshot = useSyncExternalStore(subscribe, read, read);
  return useMemo(
    () => (snapshot === "[]" ? none : (JSON.parse(snapshot) as PageSection[])),
    [snapshot],
  );
}
