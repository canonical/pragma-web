import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { RovingProvider } from "../../../common/Roving/index.js";
import { Entry } from "../common/Entry/index.js";
import { Segment } from "../common/Segment/index.js";
import useQueryChip from "./useQueryChip.js";

/** A roving toolbar whose stop is elsewhere. */
const wrapper = ({ children }: { children: ReactNode }) => (
  <RovingProvider activeItem="other">{children}</RovingProvider>
);

describe("useQueryChip", () => {
  it("names the group by the label, its remove control out of the tab order", () => {
    const { result } = renderHook(
      () =>
        useQueryChip(
          [
            <Segment key="field" onActivate={vi.fn()}>
              status
            </Segment>,
            <Entry key="entry" value="" onValueChange={vi.fn()} label="V" />,
          ],
          { id: "chip", label: "status" },
        ),
      { wrapper },
    );
    expect(result.current.groupProps).toMatchObject({
      role: "group",
      "aria-label": "status",
    });
    expect(result.current.removeProps.tabIndex).toBe(-1);
  });

  it("describes a read-only chip's remove control by its reason", () => {
    const { result } = renderHook(
      () =>
        useQueryChip(<Segment description="Refused: no">cpu</Segment>, {
          id: "chip",
          severity: "error",
          removeLabel: "Remove",
        }),
      { wrapper },
    );
    expect(result.current.removeProps["data-control"]).toBe("chip:remove");
    expect(result.current.groupProps).toEqual({});
    const [description] = result.current.descriptions;
    expect(description?.isReferenced).toBe(true);
    expect(result.current.removeProps["aria-describedby"]).toBe(
      description?.id,
    );
    expect(result.current.isRemoveLink).toBe(false);
    expect(result.current.isRemoveInert).toBe(false);
  });
});
