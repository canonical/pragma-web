/** What the readers of the core's channels and machines work with. */

import type {
  AnyDataViewsProvider,
  DataViewsMessages,
} from "@canonical/dataviews-core";
import type {
  Announcer,
  Machine,
  ResolvedLabels,
} from "@canonical/dataviews-core/bindings";

/**
 * What a machine is built from, read as it changes: the provider, the words,
 * who speaks, and whether scripts run.
 */
export type MachineScope = {
  readonly provider: AnyDataViewsProvider;
  readonly messages: DataViewsMessages;
  readonly names: ResolvedLabels;
  readonly announcer: Pick<Announcer, "announce">;
  /**
   * Whether scripts have taken over: false on a server and in the first
   * drawing in a browser, which must match the server's.
   */
  readonly scripted: boolean;
};

/** What `useMachine` asks of a machine. */
export type ObservedMachine<TConfig extends object> = Pick<
  Machine<unknown, TConfig>,
  "observe" | "update"
>;

/** A machine held for a component, and its state as the markup reads it. */
export type HeldMachine<TState, TMachine> = {
  readonly state: TState;
  /** Read where a command is called: another provider brings another. */
  readonly machine: TMachine;
};
