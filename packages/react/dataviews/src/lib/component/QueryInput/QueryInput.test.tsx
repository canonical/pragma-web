import { installPopoverStandIn } from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { createRef, useState } from "react";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { useQueryEntry } from "../../common/QueryEntry/index.js";
import { useRovingItem } from "../../common/Roving/index.js";
import QueryInput from "./QueryInput.js";
import type { QueryInputOption, QueryInputProps } from "./types.js";

let uninstall: () => void;
beforeAll(() => {
  uninstall = installPopoverStandIn();
});
afterAll(() => uninstall());
afterEach(() => vi.restoreAllMocks());

const OPTIONS: QueryInputOption[] = [
  { id: "status", label: "status", group: "fields" },
  { id: "owner", label: "owner", disabled: true, group: "fields" },
  { id: "pool", label: "pool", current: true, group: "fields" },
  { id: "deployed", label: "deployed", hint: "12 machines", group: "values" },
  {
    id: "gte",
    label: "≥",
    name: "at least",
    hint: "operator",
    group: "values",
  },
];

const DEPLOYED = /^deployed,\s?12 machines$/;

/** One of the toolbar's controls standing for a chip, as QueryChip draws one. */
const ChipItem = ({ id }: { id: string }): ReactElement => (
  <button type="button" {...useRovingItem(id)}>
    {id}
  </button>
);

/** A chip's entry, which borrows QueryInput's combobox, as QueryChip.Entry does. */
const ChipEntry = (): ReactElement => {
  const combobox = useQueryEntry();
  const [value, setValue] = useState("");
  const props = {
    "aria-label": "Value for status",
    value,
    onChange: (event: { target: { value: string } }) =>
      setValue(event.target.value),
  };
  return <input {...(combobox ? combobox.getInputProps(props) : props)} />;
};

/** A chips' list, as QueryChips renders it. */
const Chips = ({ children }: { children: ReactNode }): ReactElement => (
  // biome-ignore lint/a11y/noRedundantRoles: QueryChips sets the list role explicitly
  <ul role="list" aria-label="Filters">
    {children}
  </ul>
);

/** A chips' list holding one chip item for each id. */
const renderChips = (ids: string[]): ReactElement => (
  <Chips>
    {ids.map((id) => (
      <li key={id}>
        <span className="ds query-chip">
          <ChipItem id={id} />
        </span>
      </li>
    ))}
  </Chips>
);

const base = {
  label: "Filter machines",
  value: "",
  onValueChange: () => {},
  hiddenLabel: (count: number) => `+${count} more`,
};

const setup = (props: Partial<QueryInputProps> = {}) => {
  const onValueChange = vi.fn();
  const view = render(
    <QueryInput
      {...base}
      onValueChange={onValueChange}
      {...(props as Record<string, unknown>)}
    />,
  );
  const entry = screen.getByRole("combobox", { name: "Filter machines" });
  const popover = view.container.querySelector(
    ".query-input-suggestions",
  ) as HTMLElement;
  return { ...view, entry, popover, onValueChange };
};

const findOption = (name: string | RegExp) =>
  screen.getByRole("option", { hidden: true, name });

describe("QueryInput", () => {
  describe("the entry", () => {
    it("calls onValueChange as text is typed, and keeps its name", () => {
      const { entry, onValueChange } = setup({ name: "q" });
      fireEvent.change(entry, { target: { value: "stat" } });
      expect(onValueChange).toHaveBeenCalledWith("stat");
      expect(entry).toHaveAttribute("type", "text");
      expect(entry).toHaveAttribute("name", "q");
    });

    it("passes the root props to the root and the rest to the input", () => {
      const { container, entry } = setup({
        id: "query",
        className: "extra",
        style: { color: "red" },
        placeholder: "Search",
        "aria-describedby": "hint",
      });
      const root = container.firstElementChild as HTMLElement;
      expect(root).toHaveAttribute("id", "query");
      expect(root).toHaveClass("ds", "query-input", "extra");
      expect(root.style.color).toBe("red");
      expect(entry).toHaveAttribute("placeholder", "Search");
      expect(entry).toHaveAttribute("aria-describedby", "hint");
    });

    it("hides the placeholder while a chip is held", () => {
      render(
        <QueryInput {...base} placeholder="Search">
          {renderChips(["status"])}
        </QueryInput>,
      );
      expect(screen.getByRole("combobox")).not.toHaveAttribute("placeholder");
    });

    it("refuses chips without words for the hidden ones", () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      expect(() =>
        render(
          <QueryInput label="Filter machines" value="" onValueChange={() => {}}>
            {renderChips(["status"])}
          </QueryInput>,
        ),
      ).toThrow("`hiddenLabel` is required with chips.");
    });

    it("counts no chips in a list whose children are empty", () => {
      render(
        <QueryInput
          label="Filter machines"
          value=""
          onValueChange={() => {}}
          placeholder="Search"
        >
          <Chips>
            {false}
            {null}
          </Chips>
        </QueryInput>,
      );
      expect(screen.getByRole("combobox")).toHaveAttribute(
        "placeholder",
        "Search",
      );
    });

    it("calls the host's focus and click handlers", () => {
      const onFocus = vi.fn();
      const onClick = vi.fn();
      const { entry } = setup({ onFocus, onClick });
      fireEvent.focus(entry);
      fireEvent.click(entry);
      expect(onFocus).toHaveBeenCalledOnce();
      expect(onClick).toHaveBeenCalledOnce();
    });

    it("disables the field", () => {
      const { container, entry } = setup({ disabled: true });
      expect(entry).toBeDisabled();
      expect(container.firstElementChild).toHaveAttribute("data-disabled");
    });
  });

  describe("the toolbar", () => {
    it("is named by the label and described by the description", () => {
      setup({ description: "Use the arrow keys to move between chips." });
      const toolbar = screen.getByRole("toolbar", { name: "Filter machines" });
      expect(toolbar).toHaveAccessibleDescription(
        "Use the arrow keys to move between chips.",
      );
    });

    it("has no description when none is given", () => {
      setup();
      expect(screen.getByRole("toolbar")).not.toHaveAttribute(
        "aria-describedby",
      );
    });

    it("gives the tab stop to the entry unless the host names another control", () => {
      const { rerender } = render(
        <QueryInput {...base}>
          <ChipItem id="status" />
        </QueryInput>,
      );
      const entry = screen.getByRole("combobox");
      const chip = screen.getByRole("button", { name: "status" });
      expect(entry).toHaveAttribute("tabindex", "0");
      expect(entry).toHaveAttribute("data-control", "entry");
      expect(chip).toHaveAttribute("tabindex", "-1");
      rerender(
        <QueryInput {...base} activeItem="status">
          <ChipItem id="status" />
        </QueryInput>,
      );
      expect(entry).toHaveAttribute("tabindex", "-1");
      expect(chip).toHaveAttribute("tabindex", "0");
    });
  });

  describe("the suggestions", () => {
    it("show while the host opens them, controlled by the entry", () => {
      const { entry, popover, rerender } = setup({ options: OPTIONS });
      expect(entry).toHaveAttribute("aria-expanded", "false");
      expect(entry).not.toHaveAttribute("aria-controls");
      expect(popover.matches(":popover-open")).toBe(false);
      rerender(<QueryInput {...base} options={OPTIONS} open />);
      expect(entry).toHaveAttribute("aria-expanded", "true");
      expect(popover.matches(":popover-open")).toBe(true);
      const listbox = screen.getByRole("listbox", {
        hidden: true,
        name: "Filter machines",
      });
      expect(entry).toHaveAttribute("aria-controls", listbox.id);
      expect(entry.style.getPropertyValue("anchor-name")).toMatch(
        /^--query-input-/,
      );
      rerender(<QueryInput {...base} options={OPTIONS} />);
      expect(entry).toHaveAttribute("aria-expanded", "false");
      expect(popover.matches(":popover-open")).toBe(false);
    });

    it("close while the field is disabled", () => {
      const { entry, popover } = setup({
        options: OPTIONS,
        open: true,
        disabled: true,
      });
      expect(entry).toHaveAttribute("aria-expanded", "false");
      expect(popover.matches(":popover-open")).toBe(false);
    });

    it("leave every key to the host", () => {
      const onKeyDown = vi.fn();
      const { entry } = setup({ options: OPTIONS, open: true, onKeyDown });
      for (const key of ["ArrowDown", "Enter", "Escape", "Home"]) {
        expect(fireEvent.keyDown(entry, { key })).toBe(true);
      }
      expect(onKeyDown).toHaveBeenCalledTimes(4);
    });

    it("name options by label and hint, or by name", () => {
      setup({ options: OPTIONS });
      expect(findOption(DEPLOYED)).toBeInTheDocument();
      expect(findOption("at least, operator")).toBeInTheDocument();
    });

    it("mark disabled and current options, and divide groups", () => {
      setup({ options: OPTIONS });
      expect(findOption("owner")).toHaveAttribute("aria-disabled", "true");
      expect(findOption("pool")).toHaveAttribute("aria-disabled", "true");
      expect(findOption("pool")).toHaveAttribute("data-current");
      expect(findOption("status")).not.toHaveAttribute("data-group-start");
      expect(findOption(DEPLOYED)).toHaveAttribute("data-group-start");
    });

    it("name each option after its id", () => {
      setup({ options: [{ id: "a b", label: "a b" }] });
      expect(findOption("a b").id).toMatch(/-option-a%20b$/);
    });

    it("point the entry at the option highlighted", () => {
      const { entry } = setup({
        options: OPTIONS,
        open: true,
        highlighted: "deployed",
      });
      expect(entry).toHaveAttribute(
        "aria-activedescendant",
        findOption(DEPLOYED).id,
      );
      expect(findOption(DEPLOYED)).toHaveAttribute("aria-selected", "true");
      expect(findOption("status")).toHaveAttribute("aria-selected", "false");
    });

    it("tell the host of the option under the pointer, and of a press, keeping focus in the entry", () => {
      const onOptionSelect = vi.fn();
      const onHighlightChange = vi.fn();
      const { entry } = setup({
        options: OPTIONS,
        open: true,
        onOptionSelect,
        onHighlightChange,
      });
      entry.focus();
      fireEvent.mouseMove(findOption("status"));
      expect(onHighlightChange).toHaveBeenLastCalledWith("status");
      expect(fireEvent.mouseDown(findOption("status"))).toBe(false);
      fireEvent.click(findOption("status"));
      expect(onOptionSelect).toHaveBeenCalledWith("status");
      expect(entry).toHaveFocus();
      fireEvent.mouseLeave(screen.getByRole("listbox", { hidden: true }));
      expect(onHighlightChange).toHaveBeenLastCalledWith(undefined);
    });

    it("tell the host nothing is highlighted on a click in the entry", () => {
      const onHighlightChange = vi.fn();
      const { entry } = setup({
        options: OPTIONS,
        open: true,
        highlighted: "status",
        onHighlightChange,
      });
      fireEvent.click(entry);
      expect(onHighlightChange).toHaveBeenLastCalledWith(undefined);
    });

    it("never offer a disabled or current option to the pointer", () => {
      const onOptionSelect = vi.fn();
      const onHighlightChange = vi.fn();
      setup({
        options: OPTIONS,
        open: true,
        onOptionSelect,
        onHighlightChange,
      });
      for (const name of ["owner", "pool"]) {
        fireEvent.mouseMove(findOption(name));
        fireEvent.click(findOption(name));
        expect(onHighlightChange).toHaveBeenLastCalledWith(undefined);
      }
      expect(onOptionSelect).not.toHaveBeenCalled();
    });

    it("scroll the option the keys highlight into view, and not the pointer's", () => {
      const { rerender } = setup({ options: OPTIONS, open: true });
      const listbox = screen.getByRole("listbox", { hidden: true });
      const place = (element: Element, top: number, bottom: number) =>
        vi
          .spyOn(element, "getBoundingClientRect")
          .mockReturnValue({ top, bottom } as DOMRect);
      place(listbox, 0, 100);
      place(findOption(DEPLOYED), 120, 144);
      place(findOption("status"), -30, -6);
      const highlight = (highlighted: string) =>
        rerender(
          <QueryInput
            {...base}
            options={OPTIONS}
            open
            highlighted={highlighted}
          />,
        );
      highlight("deployed");
      expect(listbox.scrollTop).toBe(44);
      highlight("status");
      expect(listbox.scrollTop).toBe(14);
      fireEvent.mouseMove(findOption(DEPLOYED));
      highlight("deployed");
      expect(listbox.scrollTop).toBe(14);
    });

    it("keep focus on the entry when the list itself is pressed", () => {
      const { entry, container } = setup({
        open: true,
        emptyText: "No matches",
        footer: "Separate values with commas",
      });
      entry.focus();
      for (const selector of [
        ".empty",
        ".footer",
        ".query-input-suggestions",
      ]) {
        const target = container.querySelector(selector) as Element;
        expect(fireEvent.mouseDown(target)).toBe(false);
      }
      expect(entry).toHaveFocus();
    });

    it("describe the entry with the footer while open", () => {
      const footer = "Separate values with commas";
      const { entry, rerender } = setup({ options: OPTIONS, footer });
      expect(entry).not.toHaveAccessibleDescription(footer);
      rerender(<QueryInput {...base} options={OPTIONS} footer={footer} open />);
      expect(entry).toHaveAccessibleDescription(footer);
    });

    it("show the spinner and tell the status region while loading", () => {
      const loading = {
        loading: true,
        loadingLabel: "Loading suggestions",
      } as const;
      const { container, rerender } = setup(loading);
      const status = screen.getByRole("status");
      expect(status).toBeEmptyDOMElement();
      rerender(<QueryInput {...base} {...loading} open />);
      expect(status).toHaveTextContent("Loading suggestions");
      expect(container.querySelector(".loading")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    });

    it("show the empty text and tell the status region when nothing matches", () => {
      const { container } = setup({ emptyText: "No matches", open: true });
      expect(screen.getByRole("status")).toHaveTextContent("No matches");
      expect(container.querySelector(".empty")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      expect(
        screen.getByRole("listbox", { hidden: true }),
      ).toBeEmptyDOMElement();
    });

    it("say nothing in the status region while options show", () => {
      setup({ options: OPTIONS, emptyText: "No matches", open: true });
      expect(screen.getByRole("status")).toBeEmptyDOMElement();
    });

    it("hang under a chip's entry, saying nothing new, while the stop is there", () => {
      const renderField = (activeItem: string) => (
        <QueryInput
          {...base}
          emptyText="No matches"
          open
          activeItem={activeItem}
        >
          <ChipEntry />
        </QueryInput>
      );
      const { container, rerender } = render(renderField("entry"));
      const popover = container.querySelector(
        ".query-input-suggestions",
      ) as HTMLElement;
      const hide = vi.spyOn(popover, "hidePopover");
      const own = screen.getByRole("combobox", { name: "Filter machines" });
      const chip = screen.getByRole("combobox", { name: "Value for status" });
      expect(chip).toHaveAttribute("aria-expanded", "false");
      rerender(renderField("status:entry"));
      expect(chip).toHaveAttribute("aria-expanded", "true");
      expect(chip).toHaveAttribute("aria-controls");
      expect(own).toHaveAttribute("aria-expanded", "false");
      expect(own).not.toHaveAttribute("aria-controls");
      expect(hide).not.toHaveBeenCalled();
      expect(screen.getByRole("status")).toHaveTextContent("No matches");
    });
  });

  describe("the hidden chips", () => {
    /** Lays out a 100 px row whose chips are each 60 px wide. */
    const layOut = () =>
      vi
        .spyOn(Element.prototype, "getBoundingClientRect")
        .mockImplementation(function (this: Element) {
          const index = this.parentElement
            ? [...this.parentElement.children].indexOf(this)
            : 0;
          const isChip = this.tagName === "LI";
          const left = isChip ? index * 60 : 0;
          const right = isChip ? left + 60 : 100;
          return { left, right, top: 0, bottom: 24 } as DOMRect;
        });

    it("show the host's words for the chips past the line, and fade it", () => {
      layOut();
      const hiddenLabel = vi.fn((count: number) => `+${count} more`);
      const { container } = render(
        <QueryInput {...base} hiddenLabel={hiddenLabel}>
          {renderChips(["status", "pool", "owner"])}
        </QueryInput>,
      );
      expect(screen.getByText("+2 more")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      expect(hiddenLabel).toHaveBeenLastCalledWith(2);
      expect(container.firstElementChild).toHaveAttribute("data-overflowing");
    });

    it("show nothing while every chip fits", () => {
      layOut();
      const { container } = render(
        <QueryInput {...base} hiddenLabel={(count) => `+${count} more`}>
          {renderChips(["status"])}
        </QueryInput>,
      );
      expect(container.querySelector(".hidden-count")).toBeNull();
      expect(container.firstElementChild).not.toHaveAttribute(
        "data-overflowing",
      );
      expect(container.querySelector("li")).not.toHaveAttribute("data-clipped");
    });
  });

  describe("a press on the field", () => {
    it("focuses the entry from the icon, the padding or the hidden count", () => {
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
        function (this: Element) {
          const index = this.parentElement
            ? [...this.parentElement.children].indexOf(this)
            : 0;
          const left = this.tagName === "LI" ? index * 60 : 0;
          return {
            left,
            right: this.tagName === "LI" ? left + 60 : 100,
            top: 0,
          } as DOMRect;
        },
      );
      const { container } = render(
        <QueryInput {...base} hiddenLabel={(count) => `+${count} more`}>
          {renderChips(["status", "pool", "owner"])}
        </QueryInput>,
      );
      const entry = screen.getByRole("combobox");
      for (const selector of [".search-icon", ".field", ".hidden-count"]) {
        (document.activeElement as HTMLElement | null)?.blur();
        const target = container.querySelector(selector) as Element;
        expect(fireEvent.mouseDown(target)).toBe(false);
        expect(entry).toHaveFocus();
      }
    });

    it("focuses the entry from a gap in the chips' list", () => {
      render(<QueryInput {...base}>{renderChips(["status"])}</QueryInput>);
      expect(fireEvent.mouseDown(screen.getByRole("list"))).toBe(false);
      expect(screen.getByRole("combobox")).toHaveFocus();
    });

    it("leaves a press on the entry alone, and on a chip or the clear control gives it focus", () => {
      render(
        <QueryInput
          {...base}
          onClear={() => {}}
          clearLabel="Clear filters and search"
        >
          {renderChips(["status"])}
        </QueryInput>,
      );
      expect(fireEvent.mouseDown(screen.getByRole("combobox"))).toBe(true);
      for (const element of [
        screen.getByRole("button", { name: "status" }),
        screen.getByRole("button", { name: "Clear filters and search" }),
      ]) {
        expect(fireEvent.mouseDown(element)).toBe(false);
        expect(element).toHaveFocus();
      }
    });

    it("keeps focus where it is on a press on a chip's text or gaps", () => {
      const { container } = render(
        <QueryInput {...base}>
          <Chips>
            <li>
              <span className="ds query-chip">
                <span className="body">status</span>
                <ChipItem id="status" />
              </span>
            </li>
          </Chips>
        </QueryInput>,
      );
      const body = container.querySelector(".body") as Element;
      expect(fireEvent.mouseDown(body)).toBe(false);
      expect(document.body).toHaveFocus();
    });

    it("gives a pressed button or link focus itself, and leaves an input's press alone", () => {
      const { container } = render(
        <QueryInput {...base} onClear={() => {}} clearLabel="Clear">
          <Chips>
            <li>
              <span className="ds query-chip">
                <ChipItem id="status" />
                <input aria-label="Part" />
              </span>
            </li>
          </Chips>
        </QueryInput>,
      );
      const chip = screen.getByRole("button", { name: "status" });
      expect(fireEvent.mouseDown(chip)).toBe(false);
      expect(chip).toHaveFocus();
      const clear = container.querySelector(".clear") as HTMLElement;
      expect(fireEvent.mouseDown(clear)).toBe(false);
      expect(clear).toHaveFocus();
      expect(
        fireEvent.mouseDown(screen.getByRole("textbox", { name: "Part" })),
      ).toBe(true);
    });

    it("does nothing while the field is disabled", () => {
      const { container } = setup({ disabled: true });
      expect(
        fireEvent.mouseDown(container.querySelector(".search-icon") as Element),
      ).toBe(true);
    });

    it("reaches the host's ref to the entry", () => {
      const ref = createRef<HTMLInputElement>();
      setup({ ref });
      expect(ref.current).toBe(screen.getByRole("combobox"));
    });
  });

  describe("the clear control", () => {
    it("is absent without a label", () => {
      setup();
      expect(screen.queryByRole("button")).toBeNull();
      expect(screen.queryByRole("link")).toBeNull();
    });

    it("is a button that calls onClear", () => {
      const onClear = vi.fn();
      setup({ onClear, clearLabel: "Clear filters and search" });
      fireEvent.click(
        screen.getByRole("button", { name: "Clear filters and search" }),
      );
      expect(onClear).toHaveBeenCalledOnce();
    });

    it("is a link with clearHref, whose click still calls onClear", () => {
      const onClear = vi.fn();
      setup({
        onClear,
        clearHref: "?",
        clearLabel: "Clear filters and search",
      });
      const link = screen.getByRole("link", {
        name: "Clear filters and search",
      });
      expect(link).toHaveAttribute("href", "?");
      link.addEventListener("click", (event) => event.preventDefault());
      fireEvent.click(link);
      expect(onClear).toHaveBeenCalledWith(
        expect.objectContaining({ type: "click" }),
      );
      expect(onClear).toHaveBeenCalledOnce();
    });

    it("lets onClear keep the link from navigating", () => {
      setup({
        onClear: (event) => event.preventDefault(),
        clearHref: "?",
        clearLabel: "Clear filters and search",
      });
      expect(
        fireEvent.click(
          screen.getByRole("link", { name: "Clear filters and search" }),
        ),
      ).toBe(false);
    });

    it("is a disabled button while the field is disabled", () => {
      setup({
        clearHref: "?",
        clearLabel: "Clear filters and search",
        disabled: true,
      });
      expect(
        screen.getByRole("button", { name: "Clear filters and search" }),
      ).toBeDisabled();
    });
  });
});
