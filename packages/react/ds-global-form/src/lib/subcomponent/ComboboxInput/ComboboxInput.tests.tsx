import { act, fireEvent, render, screen } from "@testing-library/react";
import { cloneElement, createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import type { ComboboxItem } from "../ComboboxPopover/index.js";
import Component from "./ComboboxInput.js";

const fruits: ComboboxItem[] = [
  { value: "apple", label: "Apple", count: 5 },
  { value: "banana", label: "Banana", count: 12 },
  { value: "cherry", label: "Cherry", count: 8 },
  { value: "fig", label: "Fig", disabled: true },
];

const groupedOptions: ComboboxItem[] = [
  {
    id: "citrus",
    label: "Citrus",
    options: [
      { value: "lemon", label: "Lemon", count: 4 },
      { value: "orange", label: "Orange", count: 9 },
    ],
  },
  {
    id: "berries",
    label: "Berries",
    defaultExpanded: false,
    options: [{ value: "strawberry", label: "Strawberry", count: 15 }],
  },
];

describe("ComboboxInput", () => {
  describe("single-select behavior", () => {
    it("opens on click, filters options as the user types, and commits a selection", () => {
      const onChange = vi.fn();
      const { container } = render(
        <Component
          aria-label="Fruit"
          name="fruit"
          options={fruits}
          placeholder="Select a fruit"
          onChange={onChange}
        />,
      );

      const input = screen.getByRole("combobox", { name: "Fruit" });
      expect(input).toHaveAttribute("aria-expanded", "false");
      expect(container.querySelector(".suffix use")).toHaveAttribute(
        "href",
        "/icons/chevron-down.svg#chevron-down",
      );

      fireEvent.click(input);
      expect(input).toHaveAttribute("aria-expanded", "true");
      expect(container.querySelector(".suffix use")).toHaveAttribute(
        "href",
        "/icons/chevron-up.svg#chevron-up",
      );

      fireEvent.change(input, { target: { value: "ban" } });
      expect(screen.getAllByRole("option", { hidden: true })).toHaveLength(1);

      fireEvent.click(
        screen.getByRole("option", { name: /Banana/, hidden: true }),
      );
      expect(onChange).toHaveBeenCalledWith("banana");
      expect(input).toHaveValue("Banana");
      expect(input).toHaveAttribute("aria-expanded", "false");

      const hidden = container.querySelector(
        'input[type="hidden"][name="fruit"]',
      ) as HTMLInputElement;
      expect(hidden).not.toBeNull();
      expect(hidden.value).toBe("banana");
    });

    it("restores the selected label when blurring after typing an uncommitted query", () => {
      render(
        <Component
          aria-label="Fruit"
          options={fruits}
          value="apple"
          onChange={vi.fn()}
        />,
      );
      const input = screen.getByRole("combobox", { name: "Fruit" });
      expect(input).toHaveValue("Apple");

      fireEvent.change(input, { target: { value: "partial" } });
      expect(input).toHaveValue("partial");

      fireEvent.blur(input);
      expect(input).toHaveValue("Apple");
      expect(input).toHaveAttribute("aria-expanded", "false");
    });

    it("closes when clicking outside and toggles when clicking the trigger suffix", () => {
      const { container } = render(
        <div>
          <Component aria-label="Fruit" options={fruits} />
          <button type="button">Outside</button>
        </div>,
      );
      const input = screen.getByRole("combobox", { name: "Fruit" });
      const trigger = container.querySelector(".trigger") as HTMLElement;

      fireEvent.mouseDown(trigger);
      expect(input).toHaveAttribute("aria-expanded", "true");

      fireEvent.mouseDown(trigger);
      expect(input).toHaveAttribute("aria-expanded", "false");

      fireEvent.mouseDown(trigger);
      expect(input).toHaveAttribute("aria-expanded", "true");

      fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
      expect(input).toHaveAttribute("aria-expanded", "false");
    });

    it("forwards object and callback refs to the native input and supports resolveOptionLabel", () => {
      const objRef = createRef<HTMLInputElement>();
      render(
        <Component
          ref={objRef}
          aria-label="Fruit"
          options={fruits}
          value="custom-id"
          resolveOptionLabel={(val) => `Resolved: ${val}`}
        />,
      );
      expect(objRef.current).toBe(screen.getByRole("combobox"));
      expect(objRef.current).toHaveValue("Resolved: custom-id");

      const cbRef = vi.fn();
      render(<Component ref={cbRef} aria-label="Second" options={fruits} />);
      expect(cbRef).toHaveBeenCalledWith(expect.any(HTMLInputElement));
    });
  });

  describe("multi-select behavior", () => {
    it("renders inline chips, shows a count badge suffix, posts hidden inputs, and supports footer actions", () => {
      const onChange = vi.fn();
      const onReset = vi.fn();
      const { container } = render(
        <Component
          aria-label="Fruits"
          name="fruits"
          multiple
          showFooter
          options={fruits}
          defaultValue={["apple"]}
          initialSelectedValues={["apple"]}
          onChange={onChange}
          onReset={onReset}
        />,
      );

      expect(
        screen.getByRole("button", { name: "Remove Apple" }),
      ).toBeInTheDocument();
      expect(container.querySelector(".suffix .ds.badge")).toHaveTextContent(
        "1",
      );

      const input = screen.getByRole("combobox", { name: "Fruits" });
      fireEvent.click(input);
      fireEvent.click(
        screen.getByRole("option", { name: /Banana/, hidden: true }),
      );
      expect(onChange).toHaveBeenLastCalledWith(["apple", "banana"]);
      expect(container.querySelector(".suffix .ds.badge")).toHaveTextContent(
        "2",
      );

      const hiddenValues = [
        ...container.querySelectorAll<HTMLInputElement>(
          'input[type="hidden"][name="fruits"]',
        ),
      ].map((el) => el.value);
      expect(hiddenValues).toEqual(["apple", "banana"]);

      // Select all enabled options via footer.
      fireEvent.click(
        screen.getByRole("button", { name: "Select all", hidden: true }),
      );
      expect(onChange).toHaveBeenLastCalledWith(["apple", "banana", "cherry"]);

      // Reset restores initialSelectedValues.
      fireEvent.click(
        screen.getByRole("button", { name: "Reset", hidden: true }),
      );
      expect(onChange).toHaveBeenLastCalledWith(["apple"]);
      expect(onReset).toHaveBeenCalledTimes(1);

      // Clear removes all selectable selections and reverts suffix to chevron.
      fireEvent.click(
        screen.getByRole("button", { name: "Clear", hidden: true }),
      );
      expect(onChange).toHaveBeenLastCalledWith([]);
      expect(container.querySelector(".suffix .ds.badge")).toBeNull();
    });

    it("removes the last chip when Backspace is pressed on an empty input", () => {
      const onChange = vi.fn();
      render(
        <Component
          aria-label="Fruits"
          multiple
          options={fruits}
          value={["apple", "banana"]}
          onChange={onChange}
        />,
      );

      const input = screen.getByRole("combobox", { name: "Fruits" });
      fireEvent.keyDown(input, { key: "Backspace" });
      expect(onChange).toHaveBeenCalledWith(["apple"]);
    });

    it("supports grouped options with group count badges and Escape from inside the popover", () => {
      const onChange = vi.fn();
      render(
        <Component
          aria-label="Produce"
          multiple
          showGroupCounts
          showFooter
          options={groupedOptions}
          value={["lemon"]}
          onChange={onChange}
        />,
      );

      const input = screen.getByRole("combobox", { name: "Produce" });
      fireEvent.click(input);
      expect(input).toHaveAttribute("aria-expanded", "true");

      fireEvent.click(
        screen.getByRole("option", {
          name: "Select all in Citrus, 1 of 2 selected",
          hidden: true,
        }),
      );
      expect(onChange).toHaveBeenCalledWith(["lemon", "orange"]);

      // Escape pressed while focus is on a popover button closes popover and restores focus to input.
      const selectAll = screen.getByRole("button", {
        name: "Select all",
        hidden: true,
      });
      act(() => {
        selectAll.focus();
      });
      fireEvent.keyDown(selectAll, { key: "Escape" });
      expect(input).toHaveAttribute("aria-expanded", "false");
      expect(document.activeElement).toBe(input);
    });
  });

  describe("typing and keys", () => {
    it.each(["Select all", "Clear", "Reset"])(
      "returns focus to the text after %s in the footer",
      (name) => {
        render(
          <>
            {/* jsdom shows no popover, and cannot focus what is not drawn. */}
            <style>{"[popover] { display: block; }"}</style>
            <Component
              aria-label="Fruits"
              multiple
              showFooter
              options={fruits}
              defaultValue={["apple"]}
              initialSelectedValues={[]}
            />
          </>,
        );
        const input = screen.getByRole("combobox");
        fireEvent.click(input);
        const button = screen.getByRole("button", { name, hidden: true });
        act(() => button.focus());
        fireEvent.click(button);
        expect(button).toBeDisabled();
        expect(input).toHaveFocus();
        expect(input).toHaveAttribute("aria-expanded", "true");
      },
    );

    it("chooses nothing on Enter after a click back in the text", () => {
      const onChange = vi.fn();
      render(
        <Component aria-label="Fruit" options={fruits} onChange={onChange} />,
      );
      const input = screen.getByRole("combobox");
      fireEvent.keyDown(input, { key: "ArrowDown" });
      expect(input).toHaveAttribute("aria-activedescendant");
      fireEvent.click(input);
      fireEvent.keyDown(input, { key: "Enter" });
      expect(onChange).not.toHaveBeenCalled();
    });

    it.each([
      { name: "a single value", multiple: false, key: "Escape" },
      { name: "the last chip", multiple: true, key: "Backspace" },
    ])("keeps $name while an input method composes", ({ multiple, key }) => {
      const onChange = vi.fn();
      render(
        <Component
          aria-label="Fruit"
          multiple={multiple}
          options={fruits}
          defaultValue="apple"
          onChange={onChange}
        />,
      );
      const input = screen.getByRole("combobox");
      fireEvent.keyDown(input, { key, isComposing: true });
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.keyDown(input, { key });
      expect(onChange).toHaveBeenCalledTimes(1);
    });
  });

  describe("text that is no choice", () => {
    /** Send the form of a field, and tell what it sends. */
    const sendForm = (input: HTMLInputElement): string[] => {
      const { form } = input;
      if (!form) throw new Error("The field is in no form.");
      const sent: string[] = [];
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        sent.push(...new FormData(form).getAll("fruit").map(String));
      });
      act(() => form.requestSubmit());
      return sent;
    };

    it.each([
      ["the selected option", "banana", "Banana", ["banana"]],
      ["nothing", undefined, "", []],
    ])(
      "gives way to %s when the form is sent",
      (_, defaultValue, label, sent) => {
        const onChange = vi.fn();
        render(
          <form>
            <Component
              aria-label="Fruit"
              name="fruit"
              options={fruits}
              defaultValue={defaultValue}
              onChange={onChange}
            />
          </form>,
        );
        const input = screen.getByRole<HTMLInputElement>("combobox");
        fireEvent.change(input, { target: { value: "orang" } });
        // Enter with no active option is left to the form.
        expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(true);

        expect(sendForm(input)).toEqual(sent);
        expect(input).toHaveValue(label);
        expect(input).toHaveAttribute("aria-expanded", "false");
        expect(onChange).not.toHaveBeenCalled();
      },
    );

    it("stays in a field of several values when the form is sent", () => {
      render(
        <form>
          <Component
            aria-label="Fruit"
            name="fruit"
            multiple
            options={fruits}
            defaultValue={["banana"]}
          />
        </form>,
      );
      const input = screen.getByRole<HTMLInputElement>("combobox");
      fireEvent.change(input, { target: { value: "orang" } });
      expect(sendForm(input)).toEqual(["banana"]);
      expect(input).toHaveValue("orang");
      expect(input.closest(".combobox-input")).toHaveAttribute("data-open");
    });

    it("clears when focus leaves with nothing selected", () => {
      render(<Component aria-label="Fruit" options={fruits} />);
      const input = screen.getByRole("combobox");
      fireEvent.change(input, { target: { value: "orang" } });
      fireEvent.blur(input);
      expect(input).toHaveValue("");
    });
  });

  describe("groups", () => {
    /** Press Down until the list goes round, and tell what it passed. */
    const readOptionsInTurn = (input: HTMLElement): string[] => {
      const names: string[] = [];
      for (;;) {
        fireEvent.keyDown(input, { key: "ArrowDown" });
        const id = input.getAttribute("aria-activedescendant") ?? "";
        const option = document.getElementById(id);
        const name =
          option?.getAttribute("aria-label") ??
          option?.querySelector(".label")?.textContent;
        if (name === names.at(0) || !name) return names;
        names.push(name);
      }
    };

    it("enters at an option, and goes on to every header and unfolded option", () => {
      render(
        <Component
          aria-label="Produce"
          multiple
          options={groupedOptions}
          defaultValue={["lemon"]}
        />,
      );
      const input = screen.getByRole("combobox");
      expect(readOptionsInTurn(input)).toEqual([
        "Lemon",
        "Orange",
        "Expand Berries",
        "Select all in Berries",
        "Collapse Citrus",
        "Select all in Citrus, 1 of 2 selected",
      ]);
      // Folded or not, an option matches.
      expect(screen.getByRole("status")).toHaveTextContent("3 options");
    });

    it("tells whether several options can be chosen, and closes when only one can", () => {
      const { rerender } = render(
        <Component aria-label="Produce" options={groupedOptions} />,
      );
      const input = screen.getByRole("combobox");
      const list = screen.getByRole("listbox", { hidden: true });
      expect(list).not.toHaveAttribute("aria-multiselectable");
      fireEvent.click(input);
      fireEvent.click(
        screen.getByRole("option", { name: /Lemon/, hidden: true }),
      );
      expect(input).toHaveAttribute("aria-expanded", "false");
      expect(input).toHaveValue("Lemon");

      rerender(
        <Component aria-label="Produce" multiple options={groupedOptions} />,
      );
      expect(list).toHaveAttribute("aria-multiselectable", "true");
    });

    it("offers no whole group while text filters its options", () => {
      render(
        <Component aria-label="Produce" multiple options={groupedOptions} />,
      );
      const input = screen.getByRole("combobox");
      fireEvent.change(input, { target: { value: "an" } });
      expect(readOptionsInTurn(input)).toEqual(["Orange"]);
      fireEvent.change(input, { target: { value: "" } });
      expect(readOptionsInTurn(input)).toContain("Select all in Citrus");
    });

    it("shows a match in a folded group first, and folds the group again after", () => {
      const onChange = vi.fn();
      render(
        <Component
          aria-label="Produce"
          options={groupedOptions}
          onChange={onChange}
        />,
      );
      const input = screen.getByRole("combobox");
      fireEvent.change(input, { target: { value: "straw" } });
      expect(readOptionsInTurn(input)).toEqual(["Strawberry"]);
      fireEvent.keyDown(input, { key: "Enter" });
      expect(onChange).toHaveBeenLastCalledWith("strawberry");
      expect(readOptionsInTurn(input)).toContain("Expand Berries");
    });
  });

  describe("status", () => {
    it("tells how many options match, outside the popover", () => {
      const { container } = render(
        <Component aria-label="Fruit" options={fruits} />,
      );
      const input = screen.getByRole("combobox");
      const status = screen.getByRole("status");
      expect(status).toBeEmptyDOMElement();
      expect(container.querySelector("[popover]")).not.toContainElement(status);

      fireEvent.click(input);
      expect(status).toHaveTextContent("4 options");
      fireEvent.change(input, { target: { value: "ban" } });
      expect(status).toHaveTextContent("1 option");
      fireEvent.change(input, { target: { value: "zzz" } });
      expect(status).toHaveTextContent("No matching options");
      fireEvent.keyDown(input, { key: "Escape" });
      expect(status).toBeEmptyDOMElement();
      expect(screen.getByRole("status")).toBe(status);
    });

    it.each([true, "true"] as const)(
      "tells that options load while the list is open: aria-busy %o",
      (isBusy) => {
        render(
          <Component
            aria-label="Fruit"
            aria-busy={isBusy}
            options={fruits}
            messages={{ loading: "Un instant" }}
          />,
        );
        const input = screen.getByRole("combobox");
        const status = screen.getByRole("status");
        expect(status).toBeEmptyDOMElement();
        fireEvent.click(input);
        expect(status).toHaveTextContent("Un instant");
        fireEvent.keyDown(input, { key: "Escape" });
        expect(status).toBeEmptyDOMElement();
      },
    );

    it("says a text given as the empty state, not other content", () => {
      const field = (
        <Component aria-label="Fruit" options={[]} emptyState="No fruit" />
      );
      const { rerender } = render(field);
      fireEvent.click(screen.getByRole("combobox"));
      expect(screen.getByRole("status")).toHaveTextContent("No fruit");
      rerender(cloneElement(field, { emptyState: <a href="/new">Add</a> }));
      expect(screen.getByRole("status")).toHaveTextContent(
        "No matching options",
      );
    });
  });

  describe("readOnly and disabled states", () => {
    it.each([{ readOnly: true }, { disabled: true }])(
      "closes and keeps its value once locked: %o",
      (lock) => {
        const onChange = vi.fn();
        const field = (
          <Component
            aria-label="Fruit"
            options={fruits}
            showFooter
            defaultValue="apple"
            onChange={onChange}
          />
        );
        const { rerender } = render(field);
        const input = screen.getByRole("combobox");
        fireEvent.click(input);
        rerender(cloneElement(field, lock));
        expect(input).toHaveAttribute("aria-expanded", "false");

        fireEvent.keyDown(input, { key: "Escape" });
        fireEvent.click(
          screen.getByRole("option", { name: /Banana/, hidden: true }),
        );
        fireEvent.click(
          screen.getByRole("button", { name: "Clear", hidden: true }),
        );
        expect(onChange).not.toHaveBeenCalled();
      },
    );

    it("stays closed in a disabled fieldset", () => {
      const { container } = render(
        <fieldset disabled>
          <Component aria-label="Fruit" options={fruits} />
        </fieldset>,
      );
      fireEvent.mouseDown(container.querySelector(".trigger") as HTMLElement);
      expect(screen.getByRole("combobox")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    });

    it("renders a lock icon suffix and non-removable static chips when readOnly", () => {
      const onChange = vi.fn();
      const { container } = render(
        <Component
          aria-label="Locked"
          name="locked"
          multiple
          readOnly
          options={fruits}
          value={["apple", "banana"]}
          onChange={onChange}
        />,
      );

      const input = screen.getByRole("combobox", { name: "Locked" });
      expect(input).toHaveAttribute("readonly");
      expect(container.querySelector(".suffix use")).toHaveAttribute(
        "href",
        "/icons/locked.svg#locked",
      );
      expect(screen.queryByRole("button", { name: /Remove/ })).toBeNull();
      expect(container.querySelectorAll("span.ds.chip")).toHaveLength(2);

      fireEvent.mouseDown(container.querySelector(".trigger") as HTMLElement);
      fireEvent.click(input);
      fireEvent.keyDown(input, { key: "ArrowDown" });
      expect(input).toHaveAttribute("aria-expanded", "false");
      expect(onChange).not.toHaveBeenCalled();
    });

    it("blocks interaction and disables chips when disabled", () => {
      const onChange = vi.fn();
      const { container } = render(
        <Component
          aria-label="Disabled"
          multiple
          disabled
          options={fruits}
          value={["apple"]}
          onChange={onChange}
        />,
      );

      const input = screen.getByRole("combobox", { name: "Disabled" });
      expect(input).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Remove Apple" }),
      ).toBeDisabled();

      fireEvent.mouseDown(container.querySelector(".trigger") as HTMLElement);
      fireEvent.click(input);
      expect(input).toHaveAttribute("aria-expanded", "false");
      expect(onChange).not.toHaveBeenCalled();
    });

    it("omits disabled hidden inputs from FormData", () => {
      const { container } = render(
        <form>
          <Component
            aria-label="Disabled form combobox"
            name="fruits"
            multiple
            disabled
            options={fruits}
            value={["apple", "banana"]}
          />
        </form>,
      );

      const form = container.querySelector("form") as HTMLFormElement;
      const hiddenInputs = form.querySelectorAll<HTMLInputElement>(
        'input[type="hidden"][name="fruits"]',
      );
      expect(hiddenInputs).toHaveLength(2);
      expect([...hiddenInputs].every((input) => input.disabled)).toBe(true);
      expect(new FormData(form).getAll("fruits")).toEqual([]);
    });
  });

  describe("controlled edge cases and deduplication", () => {
    it("does not resurrect stale values when a controlled combobox starts at undefined, selects, and clears back to undefined", () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <Component
          aria-label="Fruit"
          options={fruits}
          value={undefined}
          onChange={onChange}
        />,
      );

      const input = screen.getByRole("combobox", { name: "Fruit" });
      expect(input).toHaveValue("");

      fireEvent.click(input);
      fireEvent.click(
        screen.getByRole("option", { name: /Apple/, hidden: true }),
      );
      expect(onChange).toHaveBeenCalledWith("apple");
      // Still controlled at undefined -> input stays empty rather than writing uncontrolled state.
      expect(input).toHaveValue("");

      rerender(
        <Component
          aria-label="Fruit"
          options={fruits}
          value="apple"
          onChange={onChange}
        />,
      );
      expect(input).toHaveValue("Apple");

      rerender(
        <Component
          aria-label="Fruit"
          options={fruits}
          value={undefined}
          onChange={onChange}
        />,
      );
      expect(input).toHaveValue("");
    });

    it("deduplicates repeated values in multiple mode and composes consumer onClick", () => {
      const onClick = vi.fn();
      const { container } = render(
        <Component
          aria-label="Fruits"
          name="fruits"
          multiple
          options={fruits}
          value={["apple", "apple", "banana", "apple"]}
          onClick={onClick}
        />,
      );

      expect(container.querySelectorAll(".ds.chip")).toHaveLength(2);
      expect(
        container.querySelectorAll('input[type="hidden"][name="fruits"]'),
      ).toHaveLength(2);

      const input = screen.getByRole("combobox", { name: "Fruits" });
      fireEvent.click(input);
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(input).toHaveAttribute("aria-expanded", "true");
    });
  });
});
