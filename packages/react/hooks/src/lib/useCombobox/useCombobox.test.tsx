import type { ListOption } from "@canonical/ds-utils";
import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import {
  type ComponentProps,
  createRef,
  memo,
  type ReactElement,
  StrictMode,
} from "react";
import { createPortal } from "react-dom";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ComboboxListProps, UseComboboxProps } from "./types.js";
import useCombobox from "./useCombobox.js";

type Option = ListOption & { readonly group?: string };

type ProbeProps = {
  options?: readonly Option[];
  onChoose?: (option: Option) => void;
  config?: UseComboboxProps<Option>[2];
  inputProps?: ComponentProps<"input">;
  listProps?: Partial<ComboboxListProps>;
};

/** Options whose ids are their places, those named being disabled. */
const createOptions = (
  length: number,
  disabled: readonly number[] = [],
): Option[] =>
  Array.from({ length }, (_, index) => ({
    id: `${index}`,
    disabled: disabled.includes(index),
  }));

const threeOptions = createOptions(3);

/** How often each row was drawn. */
const rowDraws = new Map<string, number>();

const Row = memo(function Row(props: ComponentProps<"li">): ReactElement {
  const name = String(props.children);
  rowDraws.set(name, (rowDraws.get(name) ?? 0) + 1);
  return (
    <li {...props}>
      <span>{name}</span>
    </li>
  );
});

function Probe({
  options = threeOptions,
  onChoose = () => {},
  config,
  inputProps,
  listProps,
}: ProbeProps): ReactElement {
  const combobox = useCombobox(options, onChoose, config);
  const active = combobox.activeOption?.id ?? "none";
  return (
    <>
      <input {...combobox.getInputProps(inputProps)} />
      <button type="button" onClick={combobox.open}>
        Open
      </button>
      <button type="button" onClick={combobox.close}>
        Close
      </button>
      <output>{`${combobox.isOpen ? "open" : "closed"}, ${active}`}</output>
      <ul {...combobox.getListProps({ "aria-label": "Options", ...listProps })}>
        <li role="presentation">Heading</li>
        {options.map((option) => (
          <Row key={option.id} {...combobox.getOptionProps(option)}>
            {`Option ${option.id}`}
          </Row>
        ))}
      </ul>
    </>
  );
}

const getField = (): HTMLInputElement => screen.getByRole("combobox");
const getOption = (id: string): HTMLElement =>
  screen.getByRole("option", { name: `Option ${id}` });
const readState = (): string | null => screen.getByRole("status").textContent;

/** Press a key in the field. Returns whether the browser is left to act. */
const press = (key: string, members: KeyboardEventInit = {}): boolean =>
  fireEvent.keyDown(getField(), { key, ...members });

const scrollIntoView = vi.fn(function (this: Element) {
  return this.textContent;
});

beforeEach(() => {
  rowDraws.clear();
  scrollIntoView.mockClear();
  // jsdom performs no layout and ships no scrollIntoView.
  Element.prototype.scrollIntoView = scrollIntoView;
});

describe("useCombobox", () => {
  describe("keys", () => {
    it.each([0, 1, 9, 10, 11, 25])("move through a list of %i", (length) => {
      render(<Probe options={createOptions(length)} />);
      const last = length - 1;
      const name = (at: number) => `open, ${length === 0 ? "none" : at}`;

      expect(press("ArrowDown")).toBe(false);
      expect(readState()).toBe(name(0));
      press("ArrowUp");
      expect(readState()).toBe(name(last));
      press("ArrowDown");
      expect(readState()).toBe(name(0));
      press("PageDown");
      expect(readState()).toBe(name(Math.min(10, last)));
      press("PageUp");
      expect(readState()).toBe(name(0));
    });

    it("choose the active option, and close the list", () => {
      const onChoose = vi.fn();
      render(<Probe onChoose={onChoose} />);

      expect(press("Enter")).toBe(true);
      press("ArrowDown");
      expect(press("Enter")).toBe(false);

      expect(onChoose.mock.calls).toEqual([[threeOptions.at(0)]]);
      expect(readState()).toBe("closed, none");
      press("ArrowDown");
      expect(press("Escape")).toBe(false);
      expect(readState()).toBe("closed, none");
      expect(press("Escape")).toBe(true);
    });

    it("leave the caret's keys and Tab to the browser", () => {
      render(<Probe />);
      press("ArrowDown");
      expect(press("Tab")).toBe(true);
      expect(readState()).toBe("open, 0");
      expect(press("Home")).toBe(true);
      expect(readState()).toBe("open, none");
    });

    it.each([{ isComposing: true }, { keyCode: 229 }])(
      "are left to an input method that composes: %o",
      (members) => {
        const onChoose = vi.fn();
        render(<Probe onChoose={onChoose} />);
        press("ArrowDown");
        for (const key of ["ArrowDown", "Enter", "Escape"]) {
          expect(press(key, members)).toBe(true);
        }
        expect(readState()).toBe("open, 0");
        expect(onChoose).not.toHaveBeenCalled();
      },
    );

    it("pass over disabled options", () => {
      render(<Probe options={createOptions(4, [0, 3])} />);
      press("ArrowDown");
      expect(readState()).toBe("open, 1");
      press("ArrowUp");
      expect(readState()).toBe("open, 2");
    });

    it("count when two come before a render", () => {
      const onChoose = vi.fn();
      render(<Probe onChoose={onChoose} />);
      act(() => {
        press("ArrowDown");
        press("ArrowDown");
        press("Enter");
        press("Enter");
      });
      expect(onChoose.mock.calls).toEqual([[threeOptions.at(1)]]);
      expect(readState()).toBe("closed, none");
    });
  });

  describe("text and pointer", () => {
    it("opens on a click and on an edit", () => {
      render(<Probe />);
      fireEvent.click(getField());
      expect(readState()).toBe("open, none");
      press("Escape");
      fireEvent.change(getField(), { target: { value: "a" } });
      expect(readState()).toBe("open, none");
    });

    it("lets go of the active option on a click in the text", () => {
      const onChoose = vi.fn();
      render(<Probe onChoose={onChoose} />);
      press("ArrowDown");
      fireEvent.click(getField());
      expect(readState()).toBe("open, none");
      expect(press("Enter")).toBe(true);
      expect(onChoose).not.toHaveBeenCalled();
    });

    it("opens and closes on demand", () => {
      render(<Probe />);
      fireEvent.click(screen.getByRole("button", { name: "Open" }));
      expect(readState()).toBe("open, none");
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      expect(readState()).toBe("closed, none");
    });

    it("stays open when the field loses focus", () => {
      render(<Probe />);
      press("ArrowDown");
      fireEvent.blur(getField());
      expect(readState()).toBe("open, 0");
    });

    it("points at the option under the pointer, until it leaves", () => {
      render(<Probe options={createOptions(3, [2])} />);
      press("ArrowDown");
      fireEvent.mouseMove(getOption("1"));
      expect(readState()).toBe("open, 1");
      fireEvent.mouseMove(getOption("2"));
      expect(readState()).toBe("open, none");
      fireEvent.mouseMove(getOption("1"));
      fireEvent.mouseMove(screen.getByText("Heading"));
      expect(readState()).toBe("open, none");
      fireEvent.mouseMove(getOption("1"));
      fireEvent.mouseLeave(screen.getByRole("listbox"));
      expect(readState()).toBe("open, none");
    });

    it("chooses the option clicked, and nothing beside one", () => {
      const onChoose = vi.fn();
      render(<Probe options={createOptions(3, [2])} onChoose={onChoose} />);
      fireEvent.click(getField());
      fireEvent.click(getOption("2"));
      fireEvent.click(screen.getByText("Heading"));
      expect(onChoose).not.toHaveBeenCalled();
      fireEvent.click(getOption("1"));
      expect(onChoose).toHaveBeenCalledOnce();
      expect(readState()).toBe("closed, none");
    });

    it("points at and chooses an option by an element inside it", () => {
      const onChoose = vi.fn();
      render(<Probe onChoose={onChoose} />);
      fireEvent.click(getField());
      fireEvent.mouseMove(screen.getByText("Option 1"));
      expect(readState()).toBe("open, 1");
      fireEvent.click(screen.getByText("Option 1"));
      expect(onChoose.mock.calls).toEqual([[threeOptions.at(1)]]);
    });

    it("keeps focus in the field on a press in the list", () => {
      render(<Probe />);
      expect(fireEvent.mouseDown(getOption("1"))).toBe(false);
    });

    it("draws only the rows whose attributes change", () => {
      render(<Probe options={createOptions(25)} />);
      press("ArrowDown");
      rowDraws.clear();
      press("ArrowDown");
      expect([...rowDraws]).toEqual([
        ["Option 0", 1],
        ["Option 1", 1],
      ]);
    });
  });

  describe("scrolling", () => {
    it("follows the keys, and never the pointer", () => {
      render(<Probe />);
      press("ArrowDown");
      expect(scrollIntoView.mock.contexts).toEqual([getOption("0")]);
      expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
      scrollIntoView.mockClear();

      press("Shift");
      press("a");
      fireEvent.mouseMove(getOption("1"));
      expect(scrollIntoView).not.toHaveBeenCalled();
      act(() => {
        press("ArrowDown");
        press("ArrowUp");
      });
      scrollIntoView.mockClear();
      fireEvent.mouseMove(getOption("2"));
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it("moves the active option where nothing can scroll", () => {
      Reflect.deleteProperty(Element.prototype, "scrollIntoView");
      render(<Probe />);
      press("ArrowDown");
      expect(readState()).toBe("open, 0");
    });
  });

  describe("a field that cannot change", () => {
    it.each(["readOnly", "disabled"])("ignores its keys: %s", (name) => {
      const onChoose = vi.fn();
      render(<Probe inputProps={{ [name]: true }} onChoose={onChoose} />);
      for (const key of ["ArrowDown", "Enter", "Tab"]) {
        expect(press(key)).toBe(true);
      }
      fireEvent.click(getField());
      expect(readState()).toBe("closed, none");
    });

    it("ignores them in a disabled fieldset", () => {
      render(
        <fieldset disabled>
          <Probe />
        </fieldset>,
      );
      fireEvent.click(getField());
      expect(press("ArrowDown")).toBe(true);
      expect(readState()).toBe("closed, none");
    });

    it("ignores a click in a list that was open already", () => {
      const onChoose = vi.fn();
      const { rerender } = render(<Probe onChoose={onChoose} />);
      press("ArrowDown");
      rerender(<Probe onChoose={onChoose} inputProps={{ readOnly: true }} />);
      fireEvent.click(getOption("1"));
      expect(onChoose).not.toHaveBeenCalled();
    });
  });

  describe("the caller's own props", () => {
    it("run first, and can stop the hook", () => {
      const calls: string[] = [];
      render(
        <Probe
          onChoose={() => calls.push("choose")}
          inputProps={{
            onKeyDown: (event) => {
              calls.push(event.key);
              if (event.key === "ArrowUp") event.preventDefault();
            },
          }}
          listProps={{ onClick: () => calls.push("click") }}
        />,
      );
      press("ArrowUp");
      expect(readState()).toBe("closed, none");
      press("ArrowDown");
      fireEvent.click(getOption("0"));
      expect(calls).toEqual(["ArrowUp", "ArrowDown", "click", "choose"]);
    });

    it.each([
      ["onClick", (field: HTMLElement) => createEvent.click(field)],
      [
        "onChange",
        (field: HTMLElement) =>
          createEvent.input(field, { target: { value: "a" } }),
      ],
    ])("stop the field's %s", (name, create) => {
      render(
        <Probe
          inputProps={{
            [name]: (event: Event) => event.preventDefault(),
          }}
        />,
      );
      fireEvent(getField(), create(getField()));
      expect(readState()).toBe("closed, none");
    });

    it("stay on the elements", () => {
      const ref = createRef<HTMLInputElement>();
      render(
        <Probe
          inputProps={{ ref, name: "city", "aria-describedby": "help" }}
          listProps={{ className: "cities" }}
        />,
      );
      expect(ref.current).toBe(getField());
      expect(getField()).toHaveAttribute("name", "city");
      expect(getField()).toHaveAttribute("aria-describedby", "help");
      expect(getField()).toHaveAttribute("autocomplete", "off");
      expect(screen.getByRole("listbox")).toHaveClass("cities");
    });
  });

  describe("attributes", () => {
    it("win over the caller's, but for autocomplete", () => {
      render(
        <Probe
          inputProps={{
            role: "searchbox",
            "aria-expanded": true,
            autoComplete: "country",
          }}
          listProps={{ "aria-multiselectable": true }}
        />,
      );
      expect(getField()).toHaveAttribute("aria-expanded", "false");
      expect(getField()).toHaveAttribute("autocomplete", "country");
      expect(screen.getByRole("listbox")).not.toHaveAttribute(
        "aria-multiselectable",
      );
    });

    it("tie the field to the list and to the active option", () => {
      render(<Probe />);
      expect(getField()).toHaveAttribute("aria-expanded", "false");
      expect(getField()).not.toHaveAttribute("aria-controls");
      press("ArrowDown");
      const list = screen.getByRole("listbox", { name: "Options" });
      expect(getField()).toHaveAttribute("aria-expanded", "true");
      expect(getField()).toHaveAttribute("aria-controls", list.id);
      expect(getField()).toHaveAttribute(
        "aria-activedescendant",
        getOption("0").id,
      );
      expect(getOption("0")).toHaveAttribute("aria-selected", "true");
    });

    it("work on a div as on a list", () => {
      function DivProbe(): ReactElement {
        const combobox = useCombobox(threeOptions, () => {});
        const ref = createRef<HTMLDivElement>();
        return (
          <>
            <span id="label">Cities</span>
            <input {...combobox.getInputProps()} />
            <div
              ref={ref}
              {...combobox.getListProps({ "aria-labelledby": "label" })}
            >
              {threeOptions.map((option) => (
                <div key={option.id} {...combobox.getOptionProps(option)}>
                  {option.id}
                </div>
              ))}
            </div>
          </>
        );
      }
      render(<DivProbe />);
      press("ArrowDown");
      expect(screen.getByRole("listbox", { name: "Cities" })).toHaveAttribute(
        "id",
        getField().getAttribute("aria-controls"),
      );
    });
  });

  describe("several choices", () => {
    it("keeps the list open, and leaves the selection to the caller", () => {
      const onChoose = vi.fn();
      const config = { isMultiple: true, selected: new Set(["2"]) };
      render(<Probe onChoose={onChoose} config={config} />);
      press("ArrowDown");
      press("Enter");
      fireEvent.click(getOption("2"));
      expect(onChoose.mock.calls).toEqual([
        [threeOptions.at(0)],
        [threeOptions.at(2)],
      ]);
      expect(readState()).toBe("open, 2");
      expect(screen.getByRole("listbox")).toHaveAttribute(
        "aria-multiselectable",
        "true",
      );
      expect(getOption("0")).toHaveAttribute("aria-selected", "false");
      expect(getOption("2")).toHaveAttribute("aria-selected", "true");
    });
  });

  describe("options that change", () => {
    it("keeps the active option when others arrive above it", () => {
      const { rerender } = render(<Probe />);
      press("ArrowDown");
      rerender(<Probe options={[{ id: "new" }, ...threeOptions]} />);
      expect(readState()).toBe("open, 0");
      press("ArrowUp");
      expect(readState()).toBe("open, new");
    });

    it("has no active option once that one is disabled or gone", () => {
      const { rerender } = render(<Probe />);
      press("ArrowDown");
      for (const options of [createOptions(3, [0]), [{ id: "other" }], []]) {
        rerender(<Probe options={options} />);
        expect(readState()).toBe("open, none");
        expect(getField()).not.toHaveAttribute("aria-activedescendant");
      }
      expect(getField()).toHaveAttribute("aria-expanded", "false");
    });
  });

  describe("groups", () => {
    it("moves from one group into the next", () => {
      const groups = [
        { label: "Berries", fruits: [{ id: "Blueberry" }] },
        { label: "Citrus", fruits: [{ id: "Lemon" }] },
      ];
      const fruits = groups.flatMap((group) => group.fruits);
      function GroupsProbe(): ReactElement {
        const combobox = useCombobox(fruits, () => {});
        return (
          <>
            <input {...combobox.getInputProps()} />
            <div {...combobox.getListProps({ "aria-label": "Fruits" })}>
              {groups.map((group) => (
                // biome-ignore lint/a11y/useSemanticElements: a fieldset cannot stand in a listbox
                <div key={group.label} role="group" aria-label={group.label}>
                  {group.fruits.map((fruit) => (
                    <div key={fruit.id} {...combobox.getOptionProps(fruit)}>
                      {fruit.id}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </>
        );
      }
      render(<GroupsProbe />);
      press("ArrowDown");
      press("ArrowDown");
      const citrus = screen.getByRole("group", { name: "Citrus" });
      expect(getField()).toHaveAttribute(
        "aria-activedescendant",
        within(citrus).getByRole("option", { name: "Lemon" }).id,
      );
    });
  });

  describe("actions", () => {
    it("are passed over at first, and leave the list open when chosen", () => {
      const onChoose = vi.fn();
      const fold: Option = { id: "fold", isAction: true };
      render(<Probe options={[fold, ...threeOptions]} onChoose={onChoose} />);
      press("ArrowDown");
      expect(readState()).toBe("open, 0");
      press("ArrowUp");
      expect(readState()).toBe("open, fold");
      press("Enter");
      expect(onChoose).toHaveBeenLastCalledWith(fold);
      expect(readState()).toBe("open, fold");
      fireEvent.click(getOption("fold"));
      expect(readState()).toBe("open, fold");
      fireEvent.click(getOption("0"));
      expect(readState()).toMatch(/^closed/);
    });
  });

  describe("where it is drawn", () => {
    it("works in StrictMode", () => {
      const onChoose = vi.fn();
      render(<Probe onChoose={onChoose} />, { wrapper: StrictMode });
      press("ArrowDown");
      press("ArrowDown");
      press("Enter");
      expect(onChoose.mock.calls).toEqual([[threeOptions.at(1)]]);
    });

    it("scrolls and chooses in a shadow root", () => {
      const host = document.createElement("div");
      document.body.append(host);
      const root = host.attachShadow({ mode: "open" });
      const onChoose = vi.fn();
      render(createPortal(<Probe onChoose={onChoose} />, root));
      const field = root.querySelector("input") as HTMLInputElement;
      fireEvent.keyDown(field, { key: "ArrowDown" });
      const option = root.querySelector('[role="option"]') as HTMLElement;
      expect(scrollIntoView.mock.contexts).toEqual([option]);
      fireEvent.click(option);
      expect(onChoose.mock.calls).toEqual([[threeOptions.at(0)]]);
      host.remove();
    });

    it("becomes a combobox once hydrated, without a mismatch", async () => {
      const container = document.createElement("div");
      document.body.append(container);
      container.innerHTML = renderToString(<Probe />);
      expect(within(container).queryByRole("combobox")).toBeNull();
      expect(within(container).queryByRole("option")).toBeNull();

      const onRecoverableError = vi.fn();
      const root = await act(async () =>
        hydrateRoot(container, <Probe />, { onRecoverableError }),
      );
      expect(onRecoverableError).not.toHaveBeenCalled();
      press("ArrowDown");
      expect(readState()).toBe("open, 0");
      act(() => root.unmount());
      container.remove();
    });
  });
});
