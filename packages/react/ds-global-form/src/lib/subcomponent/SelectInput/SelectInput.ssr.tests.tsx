import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SelectInput } from "./SelectInput.js";

const options = [
  { label: "Red", value: "red" },
  { label: "Blue", value: "blue" },
  { label: "Green", value: "green" },
];

// Proves the presentational input renders to static HTML with no client
// runtime / form context — the server-rendered floor for progressive
// enhancement.
describe("SelectInput (SSR)", () => {
  it("renders to static HTML without a form context", () => {
    const html = renderToString(<SelectInput name="color" options={options} />);
    expect(html).toContain("<select");
    expect(html).toContain('name="color"');
    expect(html).toContain("ds input select chrome");
  });

  it("includes the options in the SSR output", () => {
    const html = renderToString(<SelectInput name="color" options={options} />);
    expect(html).toContain('value="red"');
    expect(html).toContain("Red");
    expect(html).toContain('value="blue"');
    expect(html).toContain("Blue");
    expect(html).toContain('value="green"');
    expect(html).toContain("Green");
  });

  it("renders optgroups and disabled optgroups in SSR output", () => {
    const html = renderToString(
      <SelectInput
        name="fruit"
        options={[
          { value: "", label: "Any" },
          {
            label: "Citrus",
            options: [{ value: "lemon", label: "Lemon" }],
          },
          {
            label: "Out of season",
            disabled: true,
            options: [{ value: "fig", label: "Fig" }],
          },
        ]}
      />,
    );
    expect(html).toContain('<option value="">Any</option>');
    expect(html).toContain('<optgroup label="Citrus">');
    expect(html).toContain('<optgroup label="Out of season" disabled="">');
    expect(html).toContain('<option value="lemon">Lemon</option>');
  });

  it("renders custom children in SSR output", () => {
    const html = renderToString(
      <SelectInput name="fruit">
        <optgroup label="Tropical">
          <option value="mango">Mango</option>
        </optgroup>
      </SelectInput>,
    );
    expect(html).toContain('<optgroup label="Tropical">');
    expect(html).toContain('<option value="mango">Mango</option>');
  });
});
