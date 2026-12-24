import { LitElement } from "lit";

/**
 * What every element of the binding is: a Lit element whose update can be run
 * at once. A test that drives a page draws each step before it returns, and
 * runs the update of every element that waits, the nested ones too.
 */
export default class DataViewsElement extends LitElement {
  /** Lit's own, offered: it draws now what a microtask would draw later. */
  override performUpdate(): void {
    super.performUpdate();
  }
}
