import { LitElementRenderer } from "@lit-labs/ssr";
import type { LitElement } from "lit";

/**
 * Give an element the shadow root it has in a browser, and answer nothing, so
 * the options after this one still run. A request for a root climbs through
 * each element's shadow root, and Lit makes that root only as an element
 * connects, which none does on a server. `createRenderRoot` is left alone: an
 * application's override of it may need a browser.
 */
const attachRoot = (element: LitElement): undefined => {
  if (element.shadowRoot === null) {
    const { shadowRootOptions } = element.constructor as typeof LitElement;
    element.attachShadow(shadowRootOptions);
  }
};

/**
 * Let every element find its root while the server renders, an application's
 * own and plain layouts included. Called once, at start-up; calling it again
 * does nothing.
 *
 * @note Impure: it gives each Lit element the shadow root it has in a browser,
 * and connects none, so no `connectedCallback` runs.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default function connectDataViews(): void {
  const { renderOptions } = LitElementRenderer;
  if (!renderOptions.includes(attachRoot)) {
    // In front: Lit stops at the first option that answers, and this one
    // never does.
    renderOptions.unshift(attachRoot);
  }
}
