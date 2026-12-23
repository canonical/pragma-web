import keepContent from "./keepContent.js";
import type { MachineCore, MachineCoreConfig } from "./types.js";

/**
 * Create what a machine is built on: one state read from the store and the
 * machine's own edit, whose unchanged content keeps its identity, commands
 * that publish once, and shared subscriptions that read before they follow.
 *
 * @note Impure: holds the state published last, its listeners and how many
 * observe it.
 *
 * @param config - What the state is read from, and what it follows.
 * @returns The state, the observation and the command maker.
 */
export default function createMachine<TState>({
  read,
  follow,
  catchUp,
  rest,
  keep = keepContent,
}: MachineCoreConfig<TState>): MachineCore<TState> {
  const listeners = new Set<() => void>();
  /** The state published last; none before anyone read it. */
  let current: { readonly state: TState } | null = null;
  let commands = 0;
  let observers = 0;
  let wasObserved = false;
  /** What the last observer stops: what is followed, then the machine. */
  let stops: readonly (() => void)[] = [];

  const readState = (): TState => {
    current ??= { state: read() };
    return current.state;
  };
  const publish = (): void => {
    if (commands > 0) return;
    const before = readState();
    const state = keep(before, read());
    if (Object.is(state, before)) return;
    current = { state };
    for (const listener of [...listeners]) listener();
  };
  const command: MachineCore<TState>["command"] =
    (run) =>
    (...args) => {
      // Read first, so a command nobody read the state before still publishes.
      readState();
      commands += 1;
      try {
        return run(...args);
      } finally {
        commands -= 1;
        publish();
      }
    };

  return {
    state: {
      get: readState,
      subscribe: (listener) => {
        // Its own function, so one listener given twice is heard twice.
        const hear = (): void => listener();
        listeners.add(hear);
        return () => {
          listeners.delete(hear);
        };
      },
    },
    publish,
    command,
    isCommanding: () => commands > 0,
    wasObserved: () => wasObserved,
    observe: () => {
      // Counted once it follows: where that throws, the next one tries again.
      if (observers === 0) stops = [follow(), rest];
      observers += 1;
      if (observers === 1) {
        command(() => {
          wasObserved = true;
          catchUp();
        })();
      }
      let isObserving = true;
      return () => {
        if (!isObserving) return;
        isObserving = false;
        observers -= 1;
        if (observers > 0) return;
        for (const stop of stops) stop();
      };
    },
  };
}
