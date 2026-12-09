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

/**
 * Pragma Docs reads in the Sites context. The Documentation context belongs
 * to a separate documentation team and stays a preview choice only.
 */
export const DEFAULT_TIER: Tier = "site";

/** Versioned so that choices stored while Documentation was the default reset. */
export const TIER_COOKIE = "prism-context-v2";
const COOKIE_VALUE = new RegExp(`(?:^|;\\s*)${TIER_COOKIE}=([^;]*)`);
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
    document.cookie = `${TIER_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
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
