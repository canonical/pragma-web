import type { FilterInput, FilterInputConfig } from "./types.js";
/**
 * Create the record for one filter address: it owns the text input and its
 * feedback, applies a valid predicate through the host's predicate
 * commands, and mirrors the applied value. It never owns the applied
 * query — the provider does — so the query moving under it arrives
 * through `setApplied`.
 *
 * A valid edit the source refuses applies nothing: the predicate already
 * in force stays, and the feedback carries the coded refusals.
 *
 * @note Impure by design: the record holds the input a person is still
 * typing and publishes its channels; the host commands it calls move the
 * provider's query.
 */
export default function createFilterInput(config: FilterInputConfig): FilterInput;
