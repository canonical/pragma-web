import type { ReactiveElement } from "lit";
import NearestController from "./NearestController.js";
import rootContext from "./rootContext.js";
import type { RootValue } from "./types.js";

const ROOT = "ds-data-views";

/**
 * What the nearest root shares, for one element: undefined outside every
 * root, and in a root that has no provider yet. An element in no root says
 * so, and throws on a server.
 */
export default class RootController extends NearestController<RootValue> {
  /**
   * @param host - The element that asks, updated when the answer changes.
   * @param isProvided - Whether the host does without a root now, as an
   * element with a provider of its own does: it is then no fault to be in
   * none.
   */
  constructor(host: ReactiveElement, isProvided: () => boolean = () => false) {
    super(host, {
      context: rootContext,
      provider: ROOT,
      describe: ({ localName }) =>
        `<${localName}> has no provider: it is in no <${ROOT}> and was given none. It draws nothing until it has one.`,
      isProvided,
    });
  }
}
