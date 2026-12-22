const dropNoise = (value: number) => Number.parseFloat(value.toPrecision(12));

/**
 * Computes the value a range field holds when it is given none. A numeric
 * `defaultValue` wins. Otherwise, as the native range input does, it is the
 * midpoint of `min` and `max` (`min` when `max` is below it), moved to the
 * nearest step from `min`, the higher one on a tie. A step no larger than the
 * range never moves the midpoint past `max`.
 * A `step` of "any" keeps the midpoint; a missing or invalid one counts as 1.
 * @note Pure.
 */
export default function computeRangeDefault(
  min: number,
  max: number,
  step?: unknown,
  defaultValue?: unknown,
): number {
  const given =
    typeof defaultValue === "string" && defaultValue.trim() !== ""
      ? Number(defaultValue)
      : defaultValue;
  if (typeof given === "number" && Number.isFinite(given)) return given;
  const midpoint = max < min ? min : min + (max - min) / 2;
  if (step === "any") return midpoint;
  const size = Number(step) > 0 ? Number(step) : 1;
  // Rounding to 12 significant digits drops the floating-point noise of a
  // fractional step, such as 0.35 / 0.1 = 3.4999999999999996.
  const steps = Math.round(dropNoise((midpoint - min) / size));
  return dropNoise(min + steps * size);
}
