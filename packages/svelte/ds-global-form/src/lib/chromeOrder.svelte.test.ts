import { describe, expect, it, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";
import sharedChromeCss from "./index.css?inline";
import { DateInput } from "./subcomponent/DateInput/index.js";
import { NumberInput } from "./subcomponent/NumberInput/index.js";
import { PasswordInput } from "./subcomponent/PasswordInput/index.js";
import { PhoneInput } from "./subcomponent/PhoneInput/index.js";
import { TextInput } from "./subcomponent/TextInput/index.js";

const countries = [
  { code: "US", name: "United States", dialCode: "+1" },
  { code: "GB", name: "United Kingdom", dialCode: "+44" },
];

function appendSharedChromeLast(): void {
  const style = document.createElement("style");
  style.textContent = sharedChromeCss;
  document.head.appendChild(style);
  onTestFinished(() => {
    style.remove();
  });
}

function requireElement(container: HTMLElement, selector: string): HTMLElement {
  const el = container.querySelector<HTMLElement>(selector);
  if (!el) {
    throw new Error(`Expected element matching ${selector}`);
  }
  return el;
}

function expectBeside(first: HTMLElement, second: HTMLElement): void {
  const firstRect = first.getBoundingClientRect();
  const secondRect = second.getBoundingClientRect();
  expect(secondRect.left).toBeGreaterThanOrEqual(firstRect.right - 1);
  expect(secondRect.top).toBeLessThan(firstRect.bottom);
  expect(secondRect.bottom).toBeGreaterThan(firstRect.top);
}

describe("shared input chrome loaded after component styles", () => {
  it("keeps NumberInput unit beside its input", async () => {
    const page = await render(NumberInput, { suffix: "kg", value: 42 });
    appendSharedChromeLast();

    const wrapper = requireElement(page.container, ".ds.input.number.chrome");
    const styles = getComputedStyle(wrapper);
    expect(styles.display).toBe("flex");
    expect(styles.paddingTop).toBe("0px");
    expect(styles.boxSizing).toBe("border-box");

    expectBeside(
      requireElement(wrapper, "input"),
      requireElement(wrapper, ".suffix"),
    );
  });

  it("keeps PasswordInput reveal button beside its input", async () => {
    const page = await render(PasswordInput, { value: "secret" });
    appendSharedChromeLast();

    const wrapper = requireElement(page.container, ".ds.input.password.chrome");
    const styles = getComputedStyle(wrapper);
    expect(styles.display).toBe("flex");
    expect(styles.paddingTop).toBe("0px");

    expectBeside(
      requireElement(wrapper, "input"),
      requireElement(wrapper, ".reveal-toggle"),
    );
  });

  it("keeps PhoneInput number beside its country selector", async () => {
    const page = await render(PhoneInput, { countries, value: "+15551234" });
    appendSharedChromeLast();

    const wrapper = requireElement(page.container, ".ds.input.phone.chrome");
    const styles = getComputedStyle(wrapper);
    expect(styles.display).toBe("flex");
    expect(styles.paddingTop).toBe("0px");

    expectBeside(
      requireElement(wrapper, ".country-select"),
      requireElement(wrapper, ".number-input"),
    );
  });

  it("keeps TextInput suffix beside its input", async () => {
    const page = await render(TextInput, { suffix: "px", value: "16" });
    appendSharedChromeLast();

    const wrapper = requireElement(page.container, ".ds.input.text.chrome");
    const styles = getComputedStyle(wrapper);
    expect(styles.display).toBe("flex");
    expect(styles.paddingTop).toBe("0px");

    expectBeside(
      requireElement(wrapper, "input"),
      requireElement(wrapper, ".suffix"),
    );
  });

  it("keeps disabled DateInput text colour over date mask colour", async () => {
    const page = await render(DateInput, { disabled: true });
    appendSharedChromeLast();

    document.documentElement.style.setProperty(
      "--form-input-color-mask",
      "rgb(110, 120, 130)",
    );
    document.documentElement.style.setProperty(
      "--form-input-color-disabled",
      "rgb(200, 210, 220)",
    );
    onTestFinished(() => {
      document.documentElement.style.removeProperty("--form-input-color-mask");
      document.documentElement.style.removeProperty(
        "--form-input-color-disabled",
      );
    });

    const input = requireElement(page.container, ".ds.input.date.chrome");
    expect(getComputedStyle(input).color).toBe("rgb(200, 210, 220)");
  });
});
