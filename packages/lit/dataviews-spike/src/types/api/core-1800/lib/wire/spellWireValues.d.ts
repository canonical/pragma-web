import { type Predicate } from "../query/index.js";
/**
 * The values one conjunct's key repeats on the wire, in its operands'
 * order: a set's options by their own string form, as an option is matched,
 * and a bound, a text or `isSet`'s `true` or `false` in the plain form the
 * input grammar reads. What a hidden form control carrying the
 * conjunct holds. Pure.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function spellWireValues(predicate: Predicate): readonly string[];
