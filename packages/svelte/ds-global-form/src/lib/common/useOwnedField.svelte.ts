import { untrack } from "svelte";
import { getFormOwnerContext, readOwnerValue } from "../utils/index.js";
import splitChromeProps from "./splitChromeProps.js";

/**
 * Connects a field component to the enclosing `Form`'s owner (when one is in
 * context).
 *
 * - Value: reads and writes the owner at `name` unless the caller supplied a
 *   bound value of its own (`isBound` returns `true`).
 * - Error: falls back to `owner.getError?.(name)` when no explicit `error`
 *   prop is passed.
 * - Blur: notifies `owner.blur?.(name)` after any caller-provided `onblur`.
 *
 * @note Impure: reads component context; call during component initialisation.
 */
export default function useOwnedField<V>(
  readName: () => string,
  readValue: () => V,
  writeValue: (next: V) => void,
  isBound: () => boolean = () => readValue() !== undefined,
) {
  const readOwner = getFormOwnerContext();
  const owner = $derived(readOwner());
  const valueOwner = $derived(isBound() ? undefined : owner);

  const getValue = (): V =>
    valueOwner ? (readOwnerValue(valueOwner, readName()) as V) : readValue();

  const setValue = (next: V): void => {
    if (Object.is(next, untrack(getValue))) return;
    if (valueOwner) valueOwner.setValue(readName(), next);
    else writeValue(next);
  };

  const clear = (): void => {
    setValue(undefined as V);
  };

  /**
   * Adds the owner's `error` (when none is passed) and `blur` to a field's
   * props, preserving any caller `onblur` and symbol attachment keys.
   */
  const withOwner = <T extends object>(rest: T): T => {
    if (!owner) return rest;
    const ownerOf = owner;
    const name = readName();
    const record = rest as {
      error?: unknown;
      onblur?: ((event: FocusEvent) => void) | null;
    };
    const onblur = record.onblur;
    return {
      ...rest,
      error: record.error ?? ownerOf.getError?.(name),
      onblur: (event: FocusEvent) => {
        onblur?.(event);
        ownerOf.blur?.(name);
      },
    };
  };

  /** Splits props into chrome and control after applying any owner wiring. */
  const split = <P extends { name: string }>(props: P) =>
    splitChromeProps(withOwner(props));

  return {
    get valueOwner() {
      return valueOwner;
    },
    getValue,
    setValue,
    clear,
    withOwner,
    split,
  };
}
