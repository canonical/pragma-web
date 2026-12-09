import { useCallback, useSyncExternalStore } from "react";
import type { Tier } from "./types.js";

/** Pragma's three product contexts, as the Storybook `context` global names them. */
export const TIERS: readonly {
  readonly value: Tier;
  readonly label: string;
}[] = [
  { value: "site", label: "Sites" },
  { value: "docs", label: "Documentation" },
  { value: "app", label: "Applications" },
];

/** The documentation site reads in the Documentation context. */
export const DEFAULT_TIER: Tier = "docs";

const COOKIE = "prism-context";
const COOKIE_VALUE = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]*)`);
const listeners = new Set<() => void>();

const isTier = (value: string | undefined): value is Tier =>
  TIERS.some((tier) => tier.value === value);

function readTier(): Tier {
  const stored = document.cookie.match(COOKIE_VALUE)?.[1];
  return isTier(stored) ? stored : DEFAULT_TIER;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * The reader's product context and its setter. The server, and the first
 * render in the browser, use the default; a stored choice follows straight
 * after hydration, so the two renders never disagree.
 */
export function useTier(): readonly [Tier, (tier: Tier) => void] {
  const tier = useSyncExternalStore(subscribe, readTier, () => DEFAULT_TIER);
  const setTier = useCallback((next: Tier) => {
    // biome-ignore lint/suspicious/noDocumentCookie: the preference is a cookie, as the theme's is
    document.cookie = `${COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    for (const listener of listeners) listener();
  }, []);
  return [tier, setTier];
}

const subscribeNothing = (): (() => void) => () => undefined;

/** False on the server and while hydrating, true afterwards. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
}
