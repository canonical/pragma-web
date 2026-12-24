import { isServer, LitElement, nothing, unsafeCSS } from "lit";
import { property, state } from "lit/decorators.js";
import {
  ASSISTIVE_TEXT,
  BADGE,
  BASE,
  BUTTON,
  CONDITION_MARK,
  FILTER_BUTTON,
  FILTER_OPTIONS,
  ICON,
  LAYERS,
  QUERY_CHIP,
  QUERY_CHIPS,
  QUERY_INPUT,
  SPINNER,
} from "../../lib/common/styles/constants.js";
import hostSheet from "./styles.css?inline";

/** What a story's block is drawn from. */
export type BlockContext = {
  /** Whether scripts run the host: false where a server draws it. */
  readonly scripted: boolean;
  /** What the story keeps between drawings, as a host element would. */
  readonly state: Readonly<Record<string, unknown>>;
  /** Keep these, and draw again. */
  readonly set: (next: Readonly<Record<string, unknown>>) => void;
};

/**
 * The host a story draws one of the query bar's blocks in. A block is a
 * private template with no tag, drawn by the element that holds it, so its
 * story stands it in a shadow root with the blocks' own stylesheets, as the
 * query bar does. Story-only: nothing ships or exports it, and
 * `renderBlock`, the one module that draws it, registers it.
 */
export default class StoryBlocks extends LitElement {
  static override readonly styles = [
    LAYERS,
    ...BASE,
    BADGE,
    BUTTON,
    ICON,
    SPINNER,
    FILTER_BUTTON,
    ...FILTER_OPTIONS,
    ...QUERY_CHIP,
    QUERY_CHIPS,
    ...QUERY_INPUT,
    ASSISTIVE_TEXT,
    CONDITION_MARK,
    unsafeCSS(hostSheet),
  ];

  /** Draws the block, from what the host keeps for it. */
  @property({ attribute: false })
  draw: ((context: BlockContext) => unknown) | undefined;

  @state()
  private kept: Readonly<Record<string, unknown>> = {};

  protected override render(): unknown {
    return (
      this.draw?.({
        scripted: !isServer,
        state: this.kept,
        set: (next) => {
          this.kept = { ...this.kept, ...next };
        },
      }) ?? nothing
    );
  }
}
