import type { ReadonlyChannel } from "@canonical/dataviews-core";
import type { BindingContext } from "@canonical/dataviews-core/bindings";
import { untrack } from "svelte";
import readChannel from "./readChannel.js";
import type { HeldMachine, MachineScope, ObservedMachine } from "./types.js";

/**
 * Hold one of the core's machines for a component: created once for each
 * provider, observed while mounted, and given the words and the part's
 * configuration as they change.
 *
 * A machine created for the first drawing is observed only after it, so that
 * drawing shows what a server drew. One created later is observed before it
 * is drawn, since it has no server's page to match.
 *
 * @param create - The core's own `createX`.
 * @param scope - The provider and words the part works with, as getters.
 * @param getConfig - The machine's configuration, read as it changes.
 * @returns The machine and its state, both read where they are used.
 */
export default function useMachine<
  TState,
  TConfig extends object,
  TMachine extends ObservedMachine<TConfig>,
>(
  create: (
    context: BindingContext,
    config: TConfig,
  ) => TMachine & { readonly state: ReadonlyChannel<TState> },
  scope: MachineScope,
  getConfig: () => TConfig,
): HeldMachine<TState, TMachine> {
  const readWords = () => ({
    messages: scope.messages,
    names: scope.names,
    announcer: scope.announcer,
  });
  const machine = $derived.by(() => {
    const { provider } = scope;
    return untrack(() => {
      const made = create({ provider, ...readWords() }, getConfig());
      // Observed and let go at once: the machine then knows that scripts run,
      // and spells no link in its first drawing.
      if (scope.scripted) made.observe()();
      return made;
    });
  });
  // Hands the machine the words and the configuration whenever either
  // changes, before the markup is drawn with them: `update` can publish, which
  // a drawing under way must not hear.
  $effect.pre(() => {
    const next = { ...readWords(), ...getConfig() };
    const { update } = machine;
    untrack(() => update(next));
  });
  // Has the machine follow its provider while the part is mounted. Only a
  // machine made for another provider starts it again. It runs after the
  // first drawing, which shows the links a server drew.
  $effect(() => {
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
