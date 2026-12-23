import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import useCombobox from "./useCombobox.js";

const cities = [{ id: "paris" }, { id: "rome", disabled: true }];

function Probe(): ReactElement {
  const combobox = useCombobox(cities, () => {}, { isMultiple: true });
  return (
    <>
      <input {...combobox.getInputProps({ name: "city" })} />
      <ul {...combobox.getListProps({ "aria-label": "Cities", hidden: true })}>
        {cities.map((city) => (
          <li key={city.id} {...combobox.getOptionProps(city)}>
            {city.id}
          </li>
        ))}
      </ul>
    </>
  );
}

describe("useCombobox SSR", () => {
  it("draws the caller's own markup, with no role or state added", () => {
    expect(renderToString(<Probe />)).toBe(
      '<input name="city"/>' +
        '<ul aria-label="Cities" hidden="">' +
        "<li>paris</li><li>rome</li></ul>",
    );
  });
});
