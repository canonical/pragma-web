import { isInaccessible } from "@testing-library/dom";

/**
 * List a page's own tree and every shadow root inside it, each root after
 * the tree that holds it: what a query has to look through one by one, since
 * none crosses into a shadow root. A hidden element's root is left out with it.
 */
export default function listRoots(
  root: HTMLElement | ShadowRoot,
): readonly (HTMLElement | ShadowRoot)[] {
  const nested = Array.from(root.querySelectorAll("*")).flatMap((host) =>
    host.shadowRoot === null || isInaccessible(host)
      ? []
      : listRoots(host.shadowRoot),
  );
  return [root, ...nested];
}
