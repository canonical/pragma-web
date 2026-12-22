import { customElement, property } from "lit/decorators.js";
import ProviderElement from "../ProviderElement.js";
import renderPagination from "../templates/renderPagination.js";
import styles from "./styles.css";

/** The pagination bar, in a root of its own. */
@customElement("ds-pagination-bar")
export default class PaginationBar extends ProviderElement {
  static override styles = styles;

  @property({ attribute: false })
  sizes: readonly number[] = [25, 50, 100];

  override render(): unknown {
    const provider = this.source;
    return provider === undefined
      ? undefined
      : renderPagination({
          provider,
          state: provider.state.get(),
          sizes: this.sizes,
          messages: this.messages,
        });
  }
}
