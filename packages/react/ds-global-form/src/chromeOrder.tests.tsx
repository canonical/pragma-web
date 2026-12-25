import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Choices } from "./lib/component/ChoicesField/Choices.js";
import { RangeControl } from "./lib/component/RangeField/common/RangeControl/index.js";
import { CheckboxInput } from "./lib/subcomponent/CheckboxInput/index.js";
import { DateInput } from "./lib/subcomponent/DateInput/index.js";
import { NumberInput } from "./lib/subcomponent/NumberInput/index.js";
import { PasswordInput } from "./lib/subcomponent/PasswordInput/index.js";
import { PhoneInput } from "./lib/subcomponent/PhoneInput/index.js";
import { SelectInput } from "./lib/subcomponent/SelectInput/index.js";
import { TextInput } from "./lib/subcomponent/TextInput/index.js";

const require = createRequire(import.meta.url);
const readSharedCss = (path: string): string =>
  readFileSync(
    require.resolve(`@canonical/styles-ds-global-form/${path}`),
    "utf8",
  );

const densityCss = readSharedCss("density.css");
const sharedChromeCss = readSharedCss("frame.css").replace(
  '@import url("./density.css");',
  densityCss,
);

/** jsdom matches no forced colours, so their rules are made to apply. */
const forceColours = (css: string): string =>
  css.replaceAll("@media (forced-colors: active)", "@media all");

const componentCss = [
  readSharedCss("subcomponent/TextInput/styles.css"),
  readSharedCss("subcomponent/NumberInput/styles.css"),
  readSharedCss("subcomponent/PasswordInput/styles.css"),
  readSharedCss("subcomponent/PhoneInput/styles.css"),
  readSharedCss("subcomponent/SelectInput/styles.css"),
  readSharedCss("subcomponent/DateInput/styles.css"),
  forceColours(readSharedCss("subcomponent/CheckboxInput/styles.css")),
  readSharedCss("component/ChoicesField/styles.css"),
  readSharedCss("component/RangeField/common/RangeControl/styles.css"),
].join("\n");

const tokenProbeCss = `
  :root {
    --form-input-padding-block: 8px;
    --form-input-color: rgb(10, 20, 30);
    --form-input-color-mask: rgb(110, 120, 130);
    --form-input-color-disabled: rgb(200, 210, 220);
    --form-range-number-width: 5rem;
    --dimension-stroke-thickness-large: 2px;
  }
`;

const mountedStyles: HTMLStyleElement[] = [];

function mountStyles(order: "shared-first" | "shared-last"): void {
  const sheets =
    order === "shared-first"
      ? [sharedChromeCss, componentCss, tokenProbeCss]
      : [componentCss, sharedChromeCss, tokenProbeCss];

  for (const css of sheets) {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
    mountedStyles.push(style);
  }
}

function requireElement(container: HTMLElement, selector: string): HTMLElement {
  const el = container.querySelector<HTMLElement>(selector);
  if (!el) {
    throw new Error(`Expected element matching ${selector}`);
  }
  return el;
}

afterEach(() => {
  while (mountedStyles.length > 0) {
    mountedStyles.pop()?.remove();
  }
});

describe.each(["shared-first", "shared-last"] as const)(
  "shared input chrome stylesheet order (%s)",
  (order) => {
    it("preserves composite input flex layout and zero wrapper padding", () => {
      mountStyles(order);

      const { container } = render(
        <>
          <TextInput suffix="px" />
          <NumberInput suffix="kg" />
          <PasswordInput />
          <PhoneInput />
        </>,
      );

      for (const kind of ["text", "number", "password", "phone"]) {
        const wrapper = requireElement(container, `.ds.input.${kind}.chrome`);
        const styles = getComputedStyle(wrapper);
        expect(styles.display).toBe("flex");
        expect(styles.paddingTop).toBe("0px");
        expect(styles.boxSizing).toBe("border-box");
      }
    });

    it("preserves SelectInput inline-grid layout and zero wrapper padding", () => {
      mountStyles(order);

      const { container } = render(
        <SelectInput options={[{ value: "a", label: "A" }]} />,
      );

      const wrapper = requireElement(container, ".ds.input.select.chrome");
      const styles = getComputedStyle(wrapper);
      expect(styles.display).toBe("inline-grid");
      expect(styles.paddingTop).toBe("0px");
      expect(styles.boxSizing).toBe("border-box");
    });

    it("preserves DateInput mask colour when empty/required and disabled colour when disabled", () => {
      mountStyles(order);

      const { container } = render(
        <>
          <DateInput data-testid="resting" required />
          <DateInput data-testid="disabled" disabled />
        </>,
      );

      const resting = requireElement(container, '[data-testid="resting"]');
      const disabled = requireElement(container, '[data-testid="disabled"]');
      expect(getComputedStyle(resting).color).toBe("rgb(110, 120, 130)");
      expect(getComputedStyle(disabled).color).toBe("rgb(200, 210, 220)");
    });

    it("preserves RangeControl number input width over shared chrome width", () => {
      mountStyles(order);

      const { container } = render(<RangeControl name="r" min={0} max={100} />);
      const numberWrapper = requireElement(
        container,
        ".ds.range-control > .range-number",
      );
      expect(getComputedStyle(numberWrapper).width).toBe("80px");
    });

    it("draws a choice's checkbox as a checkbox alone, focused in forced colours too", () => {
      mountStyles(order);

      render(
        <>
          <CheckboxInput aria-label="Alone" />
          <Choices
            name="c"
            isMultiple
            options={[{ value: "a", label: "Choice" }]}
          />
        </>,
      );
      const readFocused = (name: string) => {
        const box = screen.getByRole("checkbox", { name });
        box.focus();
        const { outlineStyle, outlineColor } = getComputedStyle(box);
        return { outlineStyle, outlineColor };
      };
      const alone = readFocused("Alone");
      expect(alone.outlineStyle).toBe("solid");
      expect(readFocused("Choice")).toEqual(alone);
    });
  },
);
