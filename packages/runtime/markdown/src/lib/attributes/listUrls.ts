import { SRCSET_NAME, URL_LIST_NAME } from "./constants.js";

/**
 * List the URLs an attribute's value holds: every candidate's URL in a
 * `srcSet` list, every URL in a `ping` list, and the value itself for any
 * other attribute.
 */
export default function listUrls(name: string, value: string): string[] {
  if (SRCSET_NAME.test(name)) {
    return value
      .split(",")
      .map((candidate) => candidate.trim().replace(/\s.*$/s, ""));
  }
  if (URL_LIST_NAME.test(name)) {
    return value.split(/\s+/).filter((url) => url !== "");
  }
  return [value];
}
