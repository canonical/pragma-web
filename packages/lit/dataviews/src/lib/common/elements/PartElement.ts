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
  /**
   * Made by `createDataViewsProvider`, over any collection: anything else
   * throws when it draws. It wins over the enclosing root's; left undefined,
   * the root's is read. Property only.
   */
  @property({ attribute: false })
  provider: AnyDataViewsProvider | undefined;

  /**
   * The words the part says: any of them, over the English record. Read only
   * with `provider`: given without one they are ignored, and the part says so
   * once. Hold the record at module scope: one written inline is new at every
   * drawing, and draws the part again. Property only.
   */
  @property({ attribute: false })
  messages: Partial<DataViewsMessages> | undefined;

  /**
   * The names of the collection's data, in the reader's language: the records'
   * noun, each field's label and each option's. Read only with `provider`, as
   * `messages`. An element knows no collection, so a field it lacks is not
   * refused here: annotate the object with `DataViewsLabels`. Property only.
   */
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
