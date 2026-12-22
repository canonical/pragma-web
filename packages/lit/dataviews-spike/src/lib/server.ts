import { LitElementRenderer } from "@lit-labs/ssr";
import type { LitElement } from "lit";

/**
 * Gives an element the shadow root it has in a browser. An event on the
 * server climbs through each element's shadow root, and Lit makes that root
 * only on connection, so one plain layout in the way would end the path.
 * `createRenderRoot` is not called: an override of it may need a browser.
 */
const giveShadowRoot = (element: LitElement): undefined => {
  if (element.shadowRoot === null) {
    const { shadowRootOptions } = element.constructor as typeof LitElement;
    element.attachShadow(shadowRootOptions);
  }
};

/**
 * Lets every element find its root while the server renders. It connects no
 * element, so no `connectedCallback` runs. Call it once, at start-up.
 */
export default function connectDataViews(): void {
  const { renderOptions } = LitElementRenderer;
  if (!renderOptions.includes(giveShadowRoot)) {
    // First: Lit stops at the first option that answers, and this never does.
    renderOptions.unshift(giveShadowRoot);
  }
}
