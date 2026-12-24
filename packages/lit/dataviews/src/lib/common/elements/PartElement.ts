import type {
  AnyDataViewsProvider,
  DataViewsLabels,
  DataViewsMessages,
} from "@canonical/dataviews-core";
import { isDataViewsProvider } from "@canonical/dataviews-core/bindings";
import type { PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import type { ProvidedProps } from "../../types.js";
import createRootValue from "../context/createRootValue.js";
import type { RootValue } from "../context/types.js";
import RootedElement from "./RootedElement.js";

/**
 * A part that can stand alone: its records are its own provider's, which wins
 * and makes it the root of what it draws, or else the nearest root's. With
 * neither it waits, as any part outside a root does.
 */
export default class PartElement
  extends RootedElement
  implements ProvidedProps
{
  @property({ attribute: false })
  provider: AnyDataViewsProvider | undefined;

  @property({ attribute: false })
  messages: Partial<DataViewsMessages> | undefined;

  @property({ attribute: false })
  labels: DataViewsLabels | undefined;

  private own:
    | {
        readonly given: readonly unknown[];
        readonly value: RootValue;
      }
    | undefined;
  private wordsReported = false;

  /**
   * What the part draws from: its own root's value under a provider of its
   * own, else the nearest root's; undefined while it has neither.
   *
   * @throws When the provider given is not one `createDataViewsProvider` made.
   */
  protected override get scope(): RootValue | undefined {
    const { provider, messages, labels } = this;
    if (provider === undefined) {
      return super.scope;
    }
    if (!isDataViewsProvider(provider)) {
      throw new Error(
        `<${this.localName}> requires a provider created by createDataViewsProvider`,
      );
    }
    const given = [provider, messages, labels];
    if (!this.own?.given.every((one, at) => one === given[at])) {
      this.own = {
        given,
        value: createRootValue(provider, { messages, labels }, this.own?.value),
      };
    }
    return this.own.value;
  }

  protected override get isOwnRoot(): boolean {
    return this.provider !== undefined;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (
      this.provider === undefined &&
      !this.wordsReported &&
      (this.messages !== undefined || this.labels !== undefined)
    ) {
      this.wordsReported = true;
      console.warn(
        `<${this.localName}> was given messages or labels and no provider: they are ignored, and the words are those of the root around it.`,
      );
    }
  }
}
