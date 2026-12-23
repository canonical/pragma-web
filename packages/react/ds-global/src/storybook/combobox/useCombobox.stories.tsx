import { useCombobox } from "@canonical/react-hooks";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, useEffect, useState } from "react";
import { expect, userEvent } from "storybook/test";
import { type Fruit, fruitGroups, fruits } from "./fixtures.js";
import "./styles.css";

const filterFruits = (
  candidates: readonly Fruit[],
  text: string,
): readonly Fruit[] =>
  candidates.filter(({ name }) =>
    name.toLowerCase().includes(text.toLowerCase()),
  );

/** Tell how many options there are, for the status line. */
const formatCount = (count: number): string => {
  if (count === 0) return "No fruit matches";
  return count === 1 ? "1 fruit" : `${count} fruits`;
};

function OneChoice(): ReactElement {
  const [text, setText] = useState("");
  const matches = filterFruits(fruits, text);
  const combobox = useCombobox(matches, (fruit) => setText(fruit.name));

  return (
    <div className="combobox-story">
      <label htmlFor="one-choice">Fruit</label>
      <input
        {...combobox.getInputProps({
          id: "one-choice",
          value: text,
          onChange: (event) => setText(event.target.value),
          onBlur: combobox.close,
        })}
      />
      <p role="status">{combobox.isOpen && formatCount(matches.length)}</p>
      <ul
        {...combobox.getListProps({
          "aria-label": "Fruits",
          className: "options",
          hidden: !combobox.isOpen || matches.length === 0,
        })}
      >
        {matches.map((fruit) => (
          <li
            key={fruit.id}
            {...combobox.getOptionProps(fruit)}
            className={fruit === combobox.activeOption ? "active" : undefined}
          >
            {fruit.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SeveralChoices(): ReactElement {
  const [text, setText] = useState("");
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    new Set(["lemon"]),
  );
  const matches = filterFruits(fruits, text);
  const combobox = useCombobox(
    matches,
    ({ id }) => {
      const next = new Set(selected);
      if (!next.delete(id)) next.add(id);
      setSelected(next);
    },
    { selected, isMultiple: true },
  );

  return (
    <div className="combobox-story">
      <label htmlFor="several-choices">Fruits</label>
      <input
        {...combobox.getInputProps({
          id: "several-choices",
          value: text,
          onChange: (event) => setText(event.target.value),
          onBlur: combobox.close,
        })}
      />
      <p role="status">
        {combobox.isOpen &&
          `${formatCount(matches.length)}, ${selected.size} selected`}
      </p>
      <ul
        {...combobox.getListProps({
          "aria-label": "Fruits",
          className: "options",
          hidden: !combobox.isOpen || matches.length === 0,
        })}
      >
        {matches.map((fruit) => (
          <li
            key={fruit.id}
            {...combobox.getOptionProps(fruit)}
            className={fruit === combobox.activeOption ? "active" : undefined}
          >
            {fruit.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

function GroupedOptions(): ReactElement {
  const [text, setText] = useState("");
  const groups = fruitGroups
    .map((group) => ({ ...group, fruits: filterFruits(group.fruits, text) }))
    .filter((group) => group.fruits.length > 0);
  const matches = groups.flatMap((group) => group.fruits);
  const combobox = useCombobox(matches, (fruit) => setText(fruit.name));

  return (
    <div className="combobox-story">
      <label htmlFor="grouped-options">Fruit</label>
      <input
        {...combobox.getInputProps({
          id: "grouped-options",
          value: text,
          onChange: (event) => setText(event.target.value),
          onBlur: combobox.close,
        })}
      />
      <p role="status">{combobox.isOpen && formatCount(matches.length)}</p>
      <div
        {...combobox.getListProps({
          "aria-label": "Fruits",
          className: "options",
          hidden: !combobox.isOpen || matches.length === 0,
        })}
      >
        {groups.map((group) => (
          // biome-ignore lint/a11y/useSemanticElements: a listbox takes options and groups, not a fieldset
          <div key={group.label} role="group" aria-label={group.label}>
            <div className="group-label" aria-hidden="true">
              {group.label}
            </div>
            {group.fruits.map((fruit) => (
              <div
                key={fruit.id}
                {...combobox.getOptionProps(fruit)}
                className={
                  fruit === combobox.activeOption ? "active" : undefined
                }
              >
                {fruit.name}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function LoadedOptions(): ReactElement {
  const [text, setText] = useState("");
  // The answer to the last text asked for. Another text is still loading.
  const [answer, setAnswer] = useState<{
    readonly text: string;
    readonly matches: readonly Fruit[];
  }>();
  const isLoading = answer?.text !== text;
  const matches = isLoading ? [] : answer.matches;
  const combobox = useCombobox(matches, (fruit) => setText(fruit.name));

  // Stands for a request to a server.
  useEffect(() => {
    const timeout = setTimeout(
      () => setAnswer({ text, matches: filterFruits(fruits, text) }),
      500,
    );
    return () => clearTimeout(timeout);
  }, [text]);

  return (
    <div className="combobox-story">
      <label htmlFor="loaded-options">Fruit</label>
      <input
        {...combobox.getInputProps({
          id: "loaded-options",
          value: text,
          onChange: (event) => setText(event.target.value),
          onBlur: combobox.close,
        })}
      />
      <p role="status">
        {combobox.isOpen &&
          (isLoading ? "Loading fruits" : formatCount(matches.length))}
      </p>
      <ul
        {...combobox.getListProps({
          "aria-label": "Fruits",
          className: "options",
          hidden: !combobox.isOpen || matches.length === 0,
        })}
      >
        {matches.map((fruit) => (
          <li
            key={fruit.id}
            {...combobox.getOptionProps(fruit)}
            className={fruit === combobox.activeOption ? "active" : undefined}
          >
            {fruit.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

const meta = {
  title: "utils/useCombobox",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Choosing an option closes the list. The status line stands outside the list
 * and is always there, so that a screen reader announces each change of it.
 */
export const One: Story = {
  render: () => <OneChoice />,
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("combobox"), "berry{ArrowDown}");
    await expect(canvas.getByRole("status")).toHaveTextContent("3 fruits");
    await expect(
      canvas.getByRole("option", { name: "Blackberry" }),
    ).toHaveAttribute("aria-selected", "true");
  },
};

/** Choosing an option adds or removes it, and the list stays open. */
export const Several: Story = {
  render: () => <SeveralChoices />,
  play: async ({ canvas }) => {
    await userEvent.type(
      canvas.getByRole("combobox"),
      "{ArrowDown}{ArrowDown}{Enter}",
    );
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "6 fruits, 2 selected",
    );
  },
};

/** The keys move through the options of every group as through one list. */
export const Grouped: Story = {
  render: () => <GroupedOptions />,
  play: async ({ canvas }) => {
    const field = canvas.getByRole("combobox");
    await userEvent.type(field, "{ArrowUp}{ArrowUp}");
    await expect(field).toHaveAttribute(
      "aria-activedescendant",
      canvas.getByRole("option", { name: "Lemon" }).id,
    );
  },
};

/** The options arrive a moment after the text. The status line says so. */
export const Loaded: Story = {
  render: () => <LoadedOptions />,
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("combobox"), "an");
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Loading fruits",
    );
    await canvas.findByRole("option", { name: "Orange" });
    await expect(canvas.getByRole("status")).toHaveTextContent("1 fruit");
  },
};
