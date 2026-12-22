import type { RowModelConfig, RowModelResult } from "./types.js";
/**
 * Build the ordered row model of one result: stable identities in result
 * order, addressable by identity.
 *
 * Passing the current model as `previous` carries every entry whose identity
 * and record are both unchanged — reordering and paging keep their objects —
 * and returns `previous` itself when the whole model is unchanged, so an
 * unrelated republication recreates nothing.
 *
 * Empty, duplicate and non-string identities reject the build rather than
 * throwing: an ambiguous row identity would silently key selection, focus and
 * actions to the wrong record, and the caller that asked for the model is the
 * one that can report it — the provider fails the completion the rows came in.
 */
export default function createRowModel<TRow extends object>(config: RowModelConfig<TRow>): RowModelResult<TRow>;
