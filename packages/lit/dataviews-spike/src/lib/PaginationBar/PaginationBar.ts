import { moveFocus } from "@canonical/dataviews-core/focus";
import { customElement, property } from "lit/decorators.js";
import ProviderElement from "../ProviderElement.js";
import renderPagination from "../templates/renderPagination.js";
import styles from "./styles.css";

/** The pagination bar, in a root of its own. */
@customElement("ds-pagination-bar")
export default class PaginationBar extends ProviderElement {
  static override styles = styles;

  /** The page sizes to offer; the core's when left out. */
  @property({ attribute: false })
  sizes?: readonly number[];

  private hadFocus = false;

  override render(): unknown {
    const { scope } = this;
    return scope === undefined ? undefined : renderPagination(scope, this.sizes);
  }

  protected override update(changed: Map<PropertyKey, unknown>): void {
    this.hadFocus =
      this.shadowRoot?.activeElement?.closest(".navigation") != null;
    super.update(changed);
  }

  /** The move a reader pressed can be the last one that way. */
  protected override updated(): void {
    super.updated();
    const active = this.shadowRoot?.activeElement;
    if (this.hadFocus && (active == null || active.matches(":disabled"))) {
      moveFocus(this, { kind: "control", id: "page" });
    }
  }
}
