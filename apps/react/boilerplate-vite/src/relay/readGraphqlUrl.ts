/**
 * The GraphQL endpoint set in `VITE_GRAPHQL_URL` at build time, or
 * `undefined` when it is unset or empty, in which case operations run
 * against the mock schema (`fetchLocally`).
 */
export default function readGraphqlUrl(): string | undefined {
  const configured: unknown = import.meta.env.VITE_GRAPHQL_URL;

  return typeof configured === "string" && configured.length > 0
    ? configured
    : undefined;
}
