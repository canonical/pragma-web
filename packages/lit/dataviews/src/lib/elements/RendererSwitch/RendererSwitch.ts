import type { DataViewsMessages } from "@canonical/dataviews-core";
import { resolveMessages } from "@canonical/dataviews-core/bindings";
import {
  html,
  isServer,
  nothing,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import { property } from "lit/decorators.js";
import { keyed } from "lit/directives/keyed.js";
import type { RootValue } from "../../common/context/types.js";
import RootedElement from "../../common/elements/RootedElement.js";
import { BASE, BUTTON, LAYERS } from "../../common/styles/constants.js";
import provisionalSheet from "./provisional.css?inline";
import hostSheet from "./styles.css?inline";
import type { RendererChoice, RendererSwitchProps } from "./types.js";

const componentCssClassName = "ds renderer-switch";

const TAG = "ds-renderer-switch";

/**
 * Shows one collection through the renderer the reader chooses: a table,
 * cards or any other the application places. The choice is the switch's
 * alone, held while it is in the page, and reaches neither the provider, the
 * address nor a saved view: every renderer reads the same query, rows and
 * selection, and choosing asks the source for nothing.
 *
 * It draws the chosen renderer alone, in its shadow root, in a region named
 * for it: the first before scripts run, and until another is chosen. Once
 * scripts run the renderers are offered after it, one button each, the chosen
 * one pressed, in a group named by `label` or the words' `renderer`.
 *
 * It speaks the words of the root around it, or the `messages` it is given,
 * with which it needs no root. With neither it waits, as a part outside a
 * root does, and on a server it throws.
 *
 * No entry of the package exports it: a story or a test imports it from
 * `src/lib/elements/RendererSwitch`.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export default class RendererSwitch
  extends RootedElement
  implements RendererSwitchProps
{
  static override readonly styles = [
    LAYERS,
    ...BASE,
    BUTTON,
    unsafeCSS(provisionalSheet),
    unsafeCSS(hostSheet),
  ];

  /**
   * The switch's accessible name, and its choice's; the messages' `renderer`
   * when left out. Attribute `label`.
   */
  @property()
  label: string | undefined;

  /**
   * The renderers offered, in order; the first shows until another is chosen.
   * Undefined until the page has them: the switch waits, and leaves a server's
   * markup as it is. Property only.
   */
  @property({ attribute: false })
  renderers: readonly RendererChoice[] | undefined;

  /**
   * Any of the messages, over the English record: with them the switch speaks
   * for itself, and needs no root around it. Left out, it speaks the words of
   * the enclosing root, and waits outside one. Property only.
   */
  @property({ attribute: false })
  messages: Partial<DataViewsMessages> | undefined;

  /** The renderer the reader chose; null until one is. */
  private chosen: string | null = null;
  private own:
    | {
        readonly given: Partial<DataViewsMessages>;
        readonly words: DataViewsMessages;
      }
    | undefined;

  /**
   * Given words of its own, the switch reads no root: words are all it
   * takes from one.
   */
  protected override get scope(): RootValue | undefined {
    return this.messages === undefined ? super.scope : undefined;
  }

  /** With its own words the switch stands alone, and is in no root's debt. */
  protected override get isOwnRoot(): boolean {
    return this.messages !== undefined;
  }

  /** The words the switch speaks: its own, else the root's; undefined in none. */
  private get words(): DataViewsMessages | undefined {
    const { messages } = this;
    if (messages === undefined) {
      return this.scope?.messages;
    }
    if (this.own?.given !== messages) {
      this.own = { given: messages, words: resolveMessages(messages) };
    }
    return this.own.words;
  }

  /**
   * Until it has words and the page has handed it its renderers the switch
   * waits, and leaves a server's markup as it is.
   */
  protected override shouldUpdate(changed: PropertyValues): boolean {
    return (
      (this.isOwnRoot || super.shouldUpdate(changed)) &&
      (this.renderers !== undefined || this.hasUpdated)
    );
  }

  /**
   * No template checks a property, so the switch does as it draws, on a
   * server too, where no renderer comes later.
   *
   * @throws With no renderer, and with two renderers of one id.
   */
  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const { renderers } = this;
    if (renderers === undefined && !isServer) {
      return;
    }
    const ids = new Set(renderers?.map(({ id }) => id));
    if (ids.size === 0) {
      throw new Error(`<${TAG}> requires at least one renderer`);
    }
    if (ids.size !== renderers?.length) {
      throw new Error(`<${TAG}> requires a distinct id for each renderer`);
    }
    // A choice the application stopped offering is forgotten, so that it is
    // not chosen again should the renderer come back.
    if (this.chosen !== null && !ids.has(this.chosen)) {
      this.chosen = null;
    }
  }

  protected override render(): TemplateResult | typeof nothing {
    const { renderers = [], words } = this;
    // The chosen renderer, or the first: before scripts, and until a choice
    // is made.
    const active =
      renderers.find(({ id }) => id === this.chosen) ?? renderers.at(0);
    if (words === undefined || active === undefined) {
      return nothing;
    }
    const name = this.label ?? words.renderer;
    return html`<section class=${componentCssClassName} aria-label=${name}>
      ${keyed(
        active.id,
        html`<section data-renderer=${active.id} aria-label=${active.label}
          >${active.content}</section
        >`,
      )}${
        this.scripted
          ? html`<div class="choice" role="group" aria-label=${name}>${renderers.map(
              ({ id, label }) =>
                // The switch's own toggle, in the shared button's classes:
                // the button every element draws has no pressed state.
                html`<button
                  type="button"
                  class="ds button ${id === active.id ? "primary" : "secondary"}"
                  aria-pressed=${String(id === active.id)}
                  @click=${() => {
                    this.chosen = id;
                    this.requestUpdate();
                  }}
                  ><span class="label">${label}</span></button
                >`,
            )}</div>`
          : nothing
      }
    </section>`;
  }
}

customElements.define(TAG, RendererSwitch);
