import { describe, expect, it, onTestFinished } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Bound from "../../../testing/Bound.fixtures.svelte";
import readBound from "../../../testing/readBound.js";
import "../../index.css";
import { PhoneInput } from "./index.js";

const countries = [
  {
    code: "US",
    name: "United States",
    dialCode: "+1",
    format: "(###) ###-####",
  },
  { code: "CA", name: "Canada", dialCode: "+1" },
  {
    code: "GB",
    name: "United Kingdom",
    dialCode: "+44",
    format: "#### ######",
  },
];

const numberInput = (container: HTMLElement) =>
  container.querySelector(".number-input") as HTMLInputElement;
const countrySelect = (container: HTMLElement) =>
  container.querySelector(".country-select") as HTMLSelectElement;

/** Replaces the number as a single input event of the given type. */
function input(
  node: HTMLInputElement,
  value: string,
  caret: number,
  inputType: string,
) {
  node.value = value;
  node.setSelectionRange(caret, caret);
  node.dispatchEvent(new InputEvent("input", { bubbles: true, inputType }));
}

describe("PhoneInput", () => {
  it("emits an E.164 value as digits are typed, grouped by the mask", async () => {
    const page = await render(Bound, {
      of: PhoneInput,
      countries,
      mask: true,
      name: "phone",
    });
    const number = numberInput(page.container);
    await userEvent.type(number, "5551234567");
    expect(number.value).toBe("(555) 123-4567");
    await expect.poll(() => readBound(page.container)).toBe("+15551234567");
    await userEvent.clear(number);
    await expect.poll(() => readBound(page.container)).toBe("");
  });

  it("re-emits the number with the chosen country", async () => {
    const page = await render(Bound, {
      of: PhoneInput,
      countries,
      value: "+15551234",
    });
    await userEvent.selectOptions(countrySelect(page.container), "GB");
    await expect.poll(() => readBound(page.container)).toBe("+445551234");
    await userEvent.selectOptions(countrySelect(page.container), "CA");
    await expect.poll(() => readBound(page.container)).toBe("+15551234");
    expect(countrySelect(page.container).value).toBe("CA");
  });

  it("keeps an empty number empty when the country changes", async () => {
    const page = await render(Bound, { of: PhoneInput, countries, value: "" });
    await userEvent.selectOptions(countrySelect(page.container), "GB");
    await expect.poll(() => readBound(page.container)).toBe("");
    expect(countrySelect(page.container).value).toBe("GB");
  });

  it("emits a structured value and follows its country", async () => {
    const page = await render(Bound, {
      of: PhoneInput,
      countries,
      valueFormat: "structured",
      value: { countryCode: "GB", number: "" },
    });
    expect(countrySelect(page.container).value).toBe("GB");
    await userEvent.type(numberInput(page.container), "7700");
    await expect
      .poll(() => readBound(page.container))
      .toEqual({ countryCode: "GB", number: "7700" });
    await userEvent.selectOptions(countrySelect(page.container), "US");
    await expect
      .poll(() => readBound(page.container))
      .toEqual({ countryCode: "US", number: "7700" });
  });

  it("falls back to the first country for an unknown structured country", async () => {
    const page = await render(PhoneInput, {
      countries,
      valueFormat: "structured",
      value: { countryCode: "XX", number: "1" },
    });
    expect(countrySelect(page.container).value).toBe("US");
    expect(countrySelect(page.container).hasAttribute("name")).toBe(false);
  });

  it("puts the id and field wiring on the number input", async () => {
    const page = await render(PhoneInput, {
      countries,
      id: "tel",
      "aria-labelledby": "tel-label",
      "aria-describedby": "tel-error",
    });
    const number = numberInput(page.container);
    expect(number.id).toBe("tel");
    expect(number.getAttribute("aria-labelledby")).toBe("tel-label");
    expect(number.getAttribute("aria-describedby")).toBe("tel-error");
    expect(number.hasAttribute("aria-label")).toBe(false);
    expect(page.container.querySelector(".ds.input.phone")?.id).toBe("");
  });

  it("deletes the digit next to a deleted separator", async () => {
    const page = await render(Bound, {
      of: PhoneInput,
      countries,
      mask: true,
      value: "+15551234567",
    });
    const number = numberInput(page.container);
    number.focus();
    expect(number.value).toBe("(555) 123-4567");
    input(number, "(555) 1234567", 9, "deleteContentBackward");
    await expect.poll(() => readBound(page.container)).toBe("+1555124567");
    input(number, "(555) 124567", 9, "deleteContentForward");
    await expect.poll(() => readBound(page.container)).toBe("+155512467");
    input(number, "555) 124-67", 0, "deleteContentBackward");
    await expect.poll(() => readBound(page.container)).toBe("+155512467");
  });

  it("waits for a composition to end before formatting", async () => {
    const page = await render(Bound, { of: PhoneInput, countries, value: "" });
    const number = numberInput(page.container);
    number.dispatchEvent(new CompositionEvent("compositionstart"));
    input(number, "12", 2, "insertCompositionText");
    await expect.poll(() => readBound(page.container)).toBe("");
    number.dispatchEvent(new CompositionEvent("compositionend"));
    await expect.poll(() => readBound(page.container)).toBe("+112");
  });

  it("labels countries by code, name or flag and orders them", async () => {
    const page = await render(PhoneInput, {
      countries,
      countryDisplay: "flag",
      preferredCountries: ["GB"],
      name: "tel",
      countryLabel: "Country",
      numberLabel: "Number",
    });
    const select = countrySelect(page.container);
    expect([...select.options].map((option) => option.textContent)).toEqual([
      "+44 🇬🇧",
      "+1 🇨🇦",
      "+1 🇺🇸",
    ]);
    expect(select.name).toBe("tel-country");
    expect(numberInput(page.container).name).toBe("tel-national");
    expect(select.getAttribute("aria-label")).toBe("Country");
    expect(numberInput(page.container).getAttribute("aria-label")).toBe(
      "Number",
    );
  });

  it("posts the E.164 number as its name once it runs in the browser", async () => {
    const form = document.body.appendChild(document.createElement("form"));
    onTestFinished(() => form.remove());
    const page = await render(Bound, {
      target: form,
      props: { of: PhoneInput, countries, name: "tel", value: "" },
    });
    await userEvent.selectOptions(countrySelect(page.container), "CA");
    await userEvent.type(numberInput(page.container), "4165550123");
    await expect.poll(() => readBound(page.container)).toBe("+14165550123");
    expect(Object.fromEntries(new FormData(form))).toEqual({
      "tel-country": "CA",
      "tel-national": "4165550123",
      tel: "+14165550123",
    });
  });

  it("posts nothing while disabled or unnamed", async () => {
    const form = document.body.appendChild(document.createElement("form"));
    onTestFinished(() => form.remove());
    await render(PhoneInput, {
      target: form,
      props: { countries, name: "tel", value: "+15551234", disabled: true },
    });
    await render(PhoneInput, {
      target: form,
      props: { countries, value: "+15551234" },
    });
    await expect
      .poll(() => form.querySelectorAll('input[type="hidden"]').length)
      .toBe(1);
    expect([...new FormData(form).keys()]).toEqual([]);
  });

  it("uses the bundled country dataset by default", async () => {
    const page = await render(PhoneInput, { countryDisplay: "name" });
    expect(countrySelect(page.container).options.length).toBeGreaterThan(100);
    expect(countrySelect(page.container).value).toBe("US");
  });

  it("updates its controls without losing the country", async () => {
    const page = await render(PhoneInput, { countries, value: "+447700" });
    await page.rerender({
      countries,
      value: "+447700",
      disabled: true,
      countryLabel: "Land",
    });
    expect(countrySelect(page.container).value).toBe("GB");
    expect(countrySelect(page.container).disabled).toBe(true);
  });

  it("refuses an empty country list", async () => {
    await expect(render(PhoneInput, { countries: [] })).rejects.toThrow(
      "non-empty `countries`",
    );
  });

  it("shows the focus ring on the chrome while the number has focus", {
    timeout: 20000,
  }, async () => {
    const page = await render(PhoneInput, { countries });
    document.documentElement.style.setProperty(
      "--color-focus-ring",
      "rgb(10, 70, 180)",
    );
    onTestFinished(() => {
      document.documentElement.style.removeProperty("--color-focus-ring");
    });
    const chrome = page.container.querySelector(
      ".ds.input.phone.chrome",
    ) as HTMLElement;
    expect(getComputedStyle(chrome).boxShadow).not.toContain(
      "rgb(10, 70, 180)",
    );
    // A real click, not element.focus(): :focus-within matches only while the
    // test document itself has focus, which a script call never gives.
    // Firefox shares one window focus between the pages of test files running
    // in parallel, so another file's click can take it away: the number stays
    // the active element, but :focus-within stops matching. Each poll clicks
    // again whenever the document has lost focus, and reads the style only
    // while it has it, right after the click that gave it.
    const number = numberInput(page.container);
    await expect
      .poll(
        async () => {
          if (!document.hasFocus() || document.activeElement !== number) {
            await userEvent.click(number);
          }
          return document.hasFocus() ? getComputedStyle(chrome).boxShadow : "";
        },
        { timeout: 10000, interval: 10 },
      )
      .toContain("rgb(10, 70, 180)");
    expect(document.activeElement).toBe(number);
  });
});
