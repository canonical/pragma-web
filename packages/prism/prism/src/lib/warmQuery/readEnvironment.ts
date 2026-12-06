import { Environment } from "relay-runtime";

/**
 * The Relay environment a route's `warm` receives in the router's context,
 * as `context.environment`. Throws when the site's router was created
 * without one, since no lens can fetch without it.
 */
export default function readEnvironment(context: unknown): Environment {
  const environment =
    typeof context === "object" && context !== null && "environment" in context
      ? context.environment
      : undefined;

  if (!(environment instanceof Environment)) {
    throw new Error(
      "A lens route was warmed without a Relay environment: create the router with `context: { environment }`.",
    );
  }

  return environment;
}
