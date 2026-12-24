import { LitElement } from "lit";
import createTakeOver from "./createTakeOver.js";

/**
 * What every element of the binding is: a Lit element whose update can be run
 * at once. A test that drives a page draws each step before it returns, and
 * runs the update of every element that waits, the nested ones too.
 */
export default class DataViewsElement extends LitElement {
  /**
   * The server's drawings about to be taken over, on the whole page: what
   * observes a provider waits here for the last of them.
   */
  protected static readonly takeOver = createTakeOver();

  /** Lit's own, offered: it draws now what a microtask would draw later. */
  override performUpdate(): void {
    super.performUpdate();
  }
}
