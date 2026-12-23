import { describe, expect, it } from "vitest";
import createMachineContext from "../../../testing/createMachineContext.js";
import { CLOSED_WALK } from "./constants.js";
import presentWalk from "./presentWalk.js";
import type { FilterWalkState, WalkOption } from "./types.js";

describe("presentWalk", () => {
  const { messages, names, provider } = createMachineContext().context;
  const present = (
    walk: Partial<FilterWalkState>,
    {
      options = [],
      isTyped = false,
      isLoading = false,
    }: {
      readonly options?: readonly WalkOption[];
      readonly isTyped?: boolean;
      readonly isLoading?: boolean;
    } = {},
  ) =>
    presentWalk(
      { ...CLOSED_WALK, ...walk },
      {
        messages,
        names,
        definition: provider.collection.schema.findField("cores"),
        options,
        label: "The step",
        tabStop: "stop",
        isTyped,
        isLoading,
      },
    );

  it("is the button's id alone while it is closed", () => {
    expect(present({})).toEqual({ step: "closed", id: "add-filter" });
  });

  it("names each option by its label and its hint", () => {
    const choice = { kind: "field", field: "cores" } as const;
    const walk = present(
      { step: "field" },
      {
        options: [
          {
            id: "one",
            selected: true,
            option: { id: "cores", choice, label: "Cores", hint: "2 items" },
          },
          {
            id: "two",
            selected: false,
            option: { id: "name", choice, label: "Name" },
          },
        ],
      },
    );
    expect(walk).toEqual({
      step: "field",
      kind: "list",
      id: "add-filter:list",
      label: "The step",
      fault: null,
      multiple: false,
      loading: false,
      emptyText: null,
      tabStop: "stop",
      options: [
        {
          id: "one",
          label: "Cores",
          hint: "2 items",
          name: "Cores, 2 items",
          selected: true,
        },
        { id: "two", label: "Name", hint: null, name: "Name", selected: false },
      ],
    });
  });

  it("says why a list is empty: its options are on their way, or none match", () => {
    expect(present({ step: "value" }, { isLoading: true })).toMatchObject({
      multiple: true,
      loading: true,
      emptyText: "Loading suggestions",
    });
    expect(present({ step: "value" })).toMatchObject({
      loading: false,
      emptyText: "No matches",
    });
  });

  it("shows a typed value as it stands, and why it cannot apply", () => {
    expect(
      present(
        { step: "value", typed: "lots", invalid: "Not a number" },
        { isTyped: true },
      ),
    ).toEqual({
      step: "value",
      kind: "input",
      id: "add-filter:input",
      label: "The step",
      inputLabel: "Value for cores",
      value: "lots",
      format: "Number",
      template: null,
      fault: "Not a number",
    });
  });
});
