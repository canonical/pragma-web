import { createEnvironment } from "#relay";

/**
 * The router context for tests and stories: its environment answers
 * nothing, so a route's `warm` never reaches a graph server. The page under
 * test reads its own environment, from its `RelayEnvironmentProvider`.
 */
const offlineContext = {
  environment: createEnvironment({
    fetchFn: () => Promise.reject(new Error("this router has no network")),
  }),
} as const;

export default offlineContext;
