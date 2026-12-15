import { readInstant } from "@canonical/dataviews-core/bindings";
import type {
  DateTimeMode,
  FormattedDateTime,
  TimelineDateTimeFormats,
} from "../types.js";
import formatAbsolute from "./formatAbsolute.js";
import formatRelative from "./formatRelative.js";

/**
 * One date written in the form every event shows, with the other form as its
 * alternate. A relative form that writes nothing falls back to the absolute one.
 *
 * @param value - The record's date value.
 * @param mode - The form shown.
 * @param formats - The timeline's date formats.
 * @param now - The instant a relative date is counted from.
 * @returns The date as shown, and its alternate.
 */
export default function writeDateTime(
  value: string,
  mode: DateTimeMode,
  {
    locale = "en",
    timeZone,
    formatAbsolute: writeAbsolute,
    formatRelative: writeRelative,
  }: TimelineDateTimeFormats,
  now: number,
): FormattedDateTime {
  const absolute =
    writeAbsolute === undefined
      ? formatAbsolute(value, locale, timeZone)
      : writeAbsolute(value, locale);
  let relative: string;
  if (writeRelative === undefined) {
    const at = readInstant(value);
    relative = at === null ? "" : formatRelative(at, now, locale);
  } else {
    relative = writeRelative(value, now, locale);
  }
  if (mode === "relative" && relative !== "") {
    return { display: relative, alternate: absolute };
  }
  return {
    display: absolute,
    alternate: relative === "" ? absolute : relative,
  };
}
