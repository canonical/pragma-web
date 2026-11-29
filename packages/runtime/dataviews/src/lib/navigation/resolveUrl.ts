/** The parsing base for relative hrefs; never surfaced through the port. */
const LOCAL_BASE = "http://localhost/";

/**
 * A platform's or a request's address as a URL of its own: a copy of a URL
 * instance, an absolute string as it reads, or a path against a local base
 * whose host never reaches the port.
 */
export default function resolveUrl(input: string | URL): URL {
  return new URL(input instanceof URL ? input.href : input, LOCAL_BASE);
}
