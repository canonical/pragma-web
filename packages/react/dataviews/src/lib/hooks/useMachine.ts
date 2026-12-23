import type { SchemaFieldDefinition } from "@canonical/dataviews-core";
import type { Machine } from "@canonical/dataviews-core/bindings";
import { type ReactNode, useEffect, useLayoutEffect, useState } from "react";
import type { UseMachineProps, UseMachineResult } from "./types.js";

/**
 * One of the core's machines, held for the mount: created once for each
 * provider, observed while mounted, and given the root's words and the
 * part's config as they change. A component reads its state with
 * `useDataViewsValue`, whole or by the part it draws.
 *
 * A machine follows nothing until it is observed, so a render React discards
 * leaves nothing listening and a server render starts nothing. A `create`
 * that observes the machine it returns must release it before it returns.
 *
 * @note Impure: observes the machine in an effect, and updates it in a layout
 * effect, so new words show before the browser paints.
 */
export default function useMachine<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TConfig extends object,
  TMachine extends Pick<
    Machine<unknown, TConfig, ReactNode>,
    "observe" | "update"
  >,
>(
  ...[create, { provider, messages, names, announce }, config]: UseMachineProps<
    TFields,
    TRow,
    TConfig,
    TMachine
  >
): UseMachineResult<TMachine> {
  const build = () => ({
    provider,
    machine: create(
      { provider, messages, names, announcer: { announce } },
      config,
    ),
  });
  const [held, setHeld] = useState(build);
  let current = held;
  if (held.provider !== provider) {
    current = build();
    setHeld(current);
  }
  const { machine } = current;
  useLayoutEffect(() => {
    machine.update({ messages, names, announcer: { announce }, ...config });
  }, [machine, messages, names, announce, config]);
  useEffect(() => machine.observe(), [machine]);
  return machine;
}
