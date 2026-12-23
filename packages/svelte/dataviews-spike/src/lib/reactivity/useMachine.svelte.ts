import type {
  BindingContext,
  Machine,
} from "@canonical/dataviews-core/bindings";
import { untrack } from "svelte";
import { type DataViewsRoot, getRoot } from "../DataViews/context.js";
import readChannel from "./readChannel.js";

/** A machine for the component's life, and its state as the markup reads it. */
export type HeldMachine<TState, TMachine> = {
  readonly state: TState;
  /** The commands. Read where one is called: another provider brings others. */
  readonly machine: TMachine;
};

/**
 * One of the core's machines over the enclosing root: created once for each
 * provider, observed while mounted, and given the root's words and the
 * part's config as they change.
 *
 * @param create - The core's own `createX`.
 * @param getConfig - The machine's config, read as it changes.
 * @param root - The root's value, for a part that speaks elsewhere.
 */
export default function useMachine<
  TState,
  TConfig extends object,
  TMachine extends Machine<TState, TConfig>,
>(
  create: (
    context: BindingContext,
    config: TConfig,
  ) => TMachine & {
    // Infers the state: `TMachine` alone leaves it unknown.
    readonly state: { readonly get: () => TState };
  },
  getConfig: () => TConfig,
  root: DataViewsRoot = getRoot(),
): HeldMachine<TState, TMachine> {
  const readWords = () => ({
    messages: root.messages,
    names: root.names,
    announcer: root.announcer,
  });
  let isMounted = false;
  const machine = $derived.by((): TMachine => {
    const { provider } = root;
    return untrack(() => {
      const made = create({ provider, ...readWords() }, getConfig());
      // One that replaces another is never drawn as before scripts ran.
      if (isMounted) made.observe()();
      return made;
    });
  });
  // Hands the machine the root's words and the part's config before the
  // markup is drawn with them, whenever either changes.
  $effect.pre(() => {
    const next = { ...readWords(), ...getConfig() };
    const { update } = machine;
    untrack(() => update(next));
  });
  // Has the machine follow the store while mounted; only another provider's
  // machine starts it again.
  $effect(() => {
    isMounted = true;
    const { observe } = machine;
    return untrack(observe);
  });
  return {
    get state() {
      return readChannel(machine.state);
    },
    get machine() {
      return machine;
    },
  };
}
