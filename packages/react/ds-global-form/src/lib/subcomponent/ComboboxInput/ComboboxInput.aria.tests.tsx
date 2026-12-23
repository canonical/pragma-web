import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithForm } from "../../../testing/renderWithForm.js";
import { ComboboxField } from "../../component/ComboboxField/index.js";
import type { Option } from "../types.js";
import { ComboboxInput } from "./ComboboxInput.js";

const fruits: Option[] = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana" },
  { value: "cherry", label: "Cherry" },
];

const manyFruits: Option[] = Array.from({ length: 25 }, (_, index) => ({
  value: `fruit-${index}`,
  label: `Fruit ${index}`,
}));

const getInput = () => screen.getByRole("combobox") as HTMLInputElement;
const getList = () => screen.getByRole("listbox", { hidden: true });
const getOptions = () => screen.getAllByRole("option", { hidden: true });

const readActiveIndex = () =>
  getOptions().findIndex(
    (option) => option.id === getInput().getAttribute("aria-activedescendant"),
  );

const readSelected = () =>
  getOptions().map((option) => option.getAttribute("aria-selected"));

const press = (key: string, target: Element = getInput()) =>
  fireEvent.keyDown(target, { key });

const readFocusedName = () =>
  document.activeElement?.getAttribute("aria-label");

describe("ComboboxInput roles and states", () => {
  it("is a list-autocomplete combobox that controls its listbox", () => {
    render(<ComboboxInput aria-label="Fruit" options={fruits} />);
    const input = getInput();
    expect(input).toHaveAttribute("aria-autocomplete", "list");
    expect(input).not.toHaveAttribute("aria-controls");
    press("ArrowDown");
    expect(input).toHaveAttribute("aria-controls", getList().id);
    expect(getOptions()).toHaveLength(3);
  });

  it("says whether the list is expanded", () => {
    render(<ComboboxInput aria-label="Fruit" options={fruits} />);
    expect(getInput()).toHaveAttribute("aria-expanded", "false");
    press("ArrowDown");
    expect(getInput()).toHaveAttribute("aria-expanded", "true");
    press("Escape");
    expect(getInput()).toHaveAttribute("aria-expanded", "false");
  });

  it("points aria-activedescendant at the highlight only while open", () => {
    const { container } = render(
      <ComboboxInput aria-label="Fruit" options={fruits} />,
    );
    expect(getInput()).not.toHaveAttribute("aria-activedescendant");
    press("ArrowDown");
    expect(readActiveIndex()).toBe(0);
    press("ArrowDown");
    expect(readActiveIndex()).toBe(1);
    expect([...container.querySelectorAll(".highlighted")]).toEqual([
      getOptions().at(1),
    ]);
    press("Escape");
    expect(getInput()).not.toHaveAttribute("aria-activedescendant");
  });

  it("marks the chosen option selected in a single combobox and tracks highlight separately", () => {
    render(
      <ComboboxInput aria-label="Fruit" options={fruits} value="banana" />,
    );
    expect(getList()).not.toHaveAttribute("aria-multiselectable");
    expect(readSelected()).toEqual(["false", "true", "false"]);
    press("ArrowDown");
    expect(readActiveIndex()).toBe(0);
    expect(readSelected()).toEqual(["false", "true", "false"]);
  });

  it("marks the chosen options selected in a multiple combobox", () => {
    render(
      <ComboboxInput
        aria-label="Fruits"
        multiple
        options={fruits}
        value={["cherry"]}
      />,
    );
    expect(getList()).toHaveAttribute("aria-multiselectable", "true");
    expect(readSelected()).toEqual(["false", "false", "true"]);
    press("ArrowDown");
    expect(readActiveIndex()).toBe(0);
    expect(readSelected()).toEqual(["false", "false", "true"]);
  });
});

describe("ComboboxInput names", () => {
  it("names the input and the list by the field label", () => {
    const { container } = renderWithForm(
      <ComboboxField name="fruit" label="Fruit" options={fruits} />,
    );
    expect(screen.getByRole("combobox", { name: "Fruit" })).toBeInTheDocument();
    const label = container.querySelector("label") as HTMLLabelElement;
    expect(label.htmlFor).toBe(getInput().id);
    expect(getList()).toHaveAttribute("aria-labelledby", label.id);
  });

  it("names the input and the list by aria-label when standalone", () => {
    render(<ComboboxInput aria-label="Fruit" options={fruits} />);
    expect(screen.getByRole("combobox", { name: "Fruit" })).toBeInTheDocument();
    expect(getInput()).not.toHaveAttribute("aria-labelledby");
    expect(getList()).toHaveAttribute("aria-label", "Fruit");
    expect(getList()).not.toHaveAttribute("aria-labelledby");
  });

  it("names the input and the list by aria-labelledby when standalone", () => {
    render(<ComboboxInput aria-labelledby="fruit-heading" options={fruits} />);
    expect(getInput()).toHaveAttribute("aria-labelledby", "fruit-heading");
    expect(getList()).toHaveAttribute("aria-labelledby", "fruit-heading");
  });

  it("describes the input by the field description and error without setting native required", () => {
    renderWithForm(
      <ComboboxField
        name="fruit"
        label="Fruit"
        description="Seasonal only"
        options={fruits}
      />,
      {
        formProps: {
          errors: { fruit: { type: "manual", message: "Pick a fruit" } },
        },
      },
    );
    const input = getInput();
    expect(input).toHaveAccessibleDescription("Seasonal only Pick a fruit");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-errormessage")).toMatch(/-error$/);
    expect(input).toHaveAttribute("aria-required", "true");
    expect(input.required).toBe(false);
  });

  it("tells that a standalone input is required, without native required", () => {
    render(<ComboboxInput aria-label="Fruit" required options={fruits} />);
    expect(getInput()).toHaveAttribute("aria-required", "true");
    expect(getInput().required).toBe(false);
  });

  it("names each chip by the removal it performs and keeps suffix decorative", () => {
    const { container } = render(
      <ComboboxInput
        aria-label="Fruits"
        multiple
        options={fruits}
        value={["apple", "banana"]}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Remove Apple" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove Banana" }),
    ).toBeInTheDocument();
    expect(container.querySelector(".suffix")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });
});

describe("ComboboxInput chip focus order", () => {
  it("keeps chips out of the tab order until reached with ArrowLeft", () => {
    const { container } = render(
      <ComboboxInput
        aria-label="Fruits"
        multiple
        options={fruits}
        defaultValue={["apple", "banana"]}
      />,
    );
    const chips = [...container.querySelectorAll(".ds.chip")];
    expect(chips.map((chip) => chip.getAttribute("tabindex"))).toEqual([
      "-1",
      "-1",
    ]);
    act(() => getInput().focus());
    press("ArrowLeft");
    expect(readFocusedName()).toBe("Remove Banana");
    expect(chips.map((chip) => chip.getAttribute("tabindex"))).toEqual([
      "-1",
      "0",
    ]);

    press("ArrowRight", document.activeElement as Element);
    expect(document.activeElement).toBe(getInput());
  });

  const arrowToChip = (steps: number) => {
    act(() => getInput().focus());
    for (let step = 0; step < steps; step++) {
      press("ArrowLeft", document.activeElement as Element);
    }
  };

  const focusChip = (name: string) =>
    act(() => screen.getByRole("button", { name }).focus());

  const removeFocused = (key: string) => {
    const chip = document.activeElement as HTMLElement;
    if (key === "Enter") fireEvent.click(chip);
    else press(key, chip);
  };

  it.each([
    {
      name: "a middle chip with Delete moves focus to the chip after it",
      reach: () => arrowToChip(2),
      key: "Delete",
      focused: "Remove Cherry",
    },
    {
      name: "the last chip with Backspace moves focus to the chip before it",
      reach: () => arrowToChip(1),
      key: "Backspace",
      focused: "Remove Banana",
    },
    {
      name: "a focused middle chip with Enter moves focus to the chip after it",
      reach: () => focusChip("Remove Banana"),
      key: "Enter",
      focused: "Remove Cherry",
    },
    {
      name: "a focused last chip with Enter moves focus to the chip before it",
      reach: () => focusChip("Remove Cherry"),
      key: "Enter",
      focused: "Remove Banana",
    },
  ])("removing $name", ({ reach, key, focused }) => {
    const { container } = render(
      <ComboboxInput
        aria-label="Fruits"
        multiple
        options={fruits}
        defaultValue={["apple", "banana", "cherry"]}
      />,
    );
    reach();
    removeFocused(key);
    expect(container.querySelectorAll(".ds.chip")).toHaveLength(2);
    expect(readFocusedName()).toBe(focused);
  });

  it.each([
    { name: "with Backspace", reach: () => arrowToChip(1), key: "Backspace" },
    {
      name: "focused, with Enter",
      reach: () => focusChip("Remove Apple"),
      key: "Enter",
    },
  ])(
    "removing the only chip $name moves focus to the input",
    ({ reach, key }) => {
      render(
        <ComboboxInput
          aria-label="Fruits"
          multiple
          options={fruits}
          defaultValue={["apple"]}
        />,
      );
      reach();
      expect(readFocusedName()).toBe("Remove Apple");
      removeFocused(key);
      expect(document.activeElement).toBe(getInput());
    },
  );

  it("leaves focus on the input when an unfocused chip is clicked", () => {
    const { container } = render(
      <ComboboxInput
        aria-label="Fruits"
        multiple
        options={fruits}
        defaultValue={["apple", "banana"]}
      />,
    );
    act(() => getInput().focus());
    fireEvent.click(screen.getByRole("button", { name: "Remove Apple" }));
    expect(container.querySelectorAll(".ds.chip")).toHaveLength(1);
    expect(document.activeElement).toBe(getInput());
  });
});

const listKeys: {
  name: string;
  keys: string[];
  highlight: number;
  open: boolean;
}[] = [
  {
    name: "End moves the caret and highlights nothing",
    keys: ["End"],
    highlight: -1,
    open: true,
  },
  {
    name: "Home moves the caret and highlights nothing",
    keys: ["Home"],
    highlight: -1,
    open: true,
  },
  {
    name: "PageDown moves ten options down",
    keys: ["PageDown"],
    highlight: 10,
    open: true,
  },
  {
    name: "PageUp moves ten options up",
    keys: ["PageDown", "PageDown", "PageUp"],
    highlight: 10,
    open: true,
  },
  {
    name: "PageDown stops at the last option",
    keys: ["ArrowUp", "ArrowUp", "PageDown"],
    highlight: 24,
    open: true,
  },
  {
    name: "PageUp stops at the first option",
    keys: ["ArrowDown", "PageUp"],
    highlight: 0,
    open: true,
  },
  {
    name: "Escape closes the list",
    keys: ["Escape"],
    highlight: -1,
    open: false,
  },
];

describe.each([
  { mode: "single", multiple: false },
  { mode: "multiple", multiple: true },
])("ComboboxInput list keys ($mode)", ({ multiple }) => {
  it.each(listKeys)("$name", ({ keys, highlight, open }) => {
    render(
      <ComboboxInput
        aria-label="Fruit"
        multiple={multiple}
        options={manyFruits}
        defaultValue={multiple ? [] : undefined}
      />,
    );
    press("ArrowDown");
    for (const key of keys) press(key);
    expect(readActiveIndex()).toBe(highlight);
    expect(getInput()).toHaveAttribute("aria-expanded", String(open));
  });

  it("opens on ArrowUp highlighting the last option and wraps on ArrowUp/ArrowDown", () => {
    render(
      <ComboboxInput
        aria-label="Fruit"
        multiple={multiple}
        options={fruits}
        defaultValue={multiple ? [] : undefined}
      />,
    );
    press("ArrowUp");
    expect(readActiveIndex()).toBe(2);
    press("ArrowDown");
    expect(readActiveIndex()).toBe(0);
    press("ArrowUp");
    expect(readActiveIndex()).toBe(2);
    press("Enter");
    expect(getInput()).toHaveAttribute("aria-expanded", String(multiple));
  });

  it("Home, End, PageUp, and PageDown leave a closed list closed", () => {
    render(
      <ComboboxInput
        aria-label="Fruit"
        multiple={multiple}
        options={manyFruits}
      />,
    );
    for (const key of ["Home", "End", "PageUp", "PageDown"]) press(key);
    expect(getInput()).toHaveAttribute("aria-expanded", "false");
  });

  it("Escape on a closed list clears typed text", () => {
    render(
      <ComboboxInput
        aria-label="Fruit"
        multiple={multiple}
        options={manyFruits}
      />,
    );
    fireEvent.change(getInput(), { target: { value: "Fruit 1" } });
    press("Escape");
    press("Escape");
    expect(getInput()).toHaveValue("");
  });
});

describe("ComboboxInput Escape with a selection", () => {
  it("keeps a single selection when the key ends a composition", () => {
    render(
      <ComboboxInput
        aria-label="Fruit"
        options={fruits}
        defaultValue="banana"
      />,
    );
    // Safari reports it as not composing, with this code.
    fireEvent.keyDown(getInput(), { key: "Escape", keyCode: 229 });
    expect(getInput()).toHaveValue("Banana");
  });

  it("leaves the key to the page in a read-only field", () => {
    render(
      <ComboboxInput
        aria-label="Fruit"
        readOnly
        options={fruits}
        defaultValue="banana"
      />,
    );
    // fireEvent returns false once a handler prevents the event.
    expect(press("Escape")).toBe(true);
  });

  it("clears a single selection on a closed list", () => {
    render(
      <ComboboxInput
        aria-label="Fruit"
        options={fruits}
        defaultValue="banana"
      />,
    );
    press("Escape");
    expect(getInput()).toHaveValue("");
  });

  it("keeps the chips of a multiple combobox", () => {
    const { container } = render(
      <ComboboxInput
        aria-label="Fruits"
        multiple
        options={fruits}
        defaultValue={["banana"]}
      />,
    );
    press("Escape");
    expect(container.querySelectorAll(".ds.chip")).toHaveLength(1);
  });
});
