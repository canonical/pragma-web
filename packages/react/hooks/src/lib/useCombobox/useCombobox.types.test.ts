import type { HTMLAttributes } from "react";
import { describe, expectTypeOf, it } from "vitest";
import type { ComboboxListProps } from "./types.js";

describe("ComboboxListProps", () => {
  it("requires a label", () => {
    expectTypeOf<{ "aria-label": string }>().toExtend<ComboboxListProps>();
    expectTypeOf<{ "aria-labelledby": string }>().toExtend<ComboboxListProps>();
    expectTypeOf<
      HTMLAttributes<HTMLElement>
    >().not.toExtend<ComboboxListProps>();
  });

  it("leaves the id and the role to the hook", () => {
    expectTypeOf<ComboboxListProps>().not.toHaveProperty("id");
    expectTypeOf<ComboboxListProps>().not.toHaveProperty("role");
  });
});
