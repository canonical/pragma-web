import {
  createFilterInputs,
  type FilterInputs,
  readProviderHost,
} from "@canonical/dataviews-core/bindings";
import {
  isServer,
  type ReactiveController,
  type ReactiveControllerHost,
} from "lit";
import type { AnyProvider } from "../context/rootContext.js";

// biome-ignore lint/suspicious/noExplicitAny: the element is not generic at run time
type AnyInputs = FilterInputs<any>;

/** The filter records of one element, following the provider's query. */
export default class FilterInputsController implements ReactiveController {
  private provider: AnyProvider | undefined;
  private inputs: AnyInputs | undefined;
  private release: (() => void) | undefined;
  private connected = false;

  constructor(host: ReactiveControllerHost) {
    host.addController(this);
  }

  read(provider: AnyProvider): AnyInputs {
    if (this.inputs === undefined || provider !== this.provider) {
      this.release?.();
      this.provider = provider;
      this.inputs = createFilterInputs({ host: readProviderHost(provider) });
      this.release = this.connected ? this.inputs.observe() : undefined;
    }
    return this.inputs;
  }

  hostConnected(): void {
    if (isServer) {
      return;
    }
    this.connected = true;
    this.release ??= this.inputs?.observe();
  }

  hostDisconnected(): void {
    this.connected = false;
    this.release?.();
    this.release = undefined;
  }
}
