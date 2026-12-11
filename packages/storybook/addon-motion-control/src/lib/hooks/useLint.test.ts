import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BROKEN, TURN_ON } from "../../testing/fixtures.js";
import makeReport from "../../testing/makeReport.js";
import useLint from "./useLint.js";

describe("useLint", () => {
  it("checks the casts, and checks again only when a cast or its frames change", () => {
    const { result, rerender } = renderHook(({ reports }) => useLint(reports), {
      initialProps: { reports: [makeReport(TURN_ON)] },
    });
    const first = result.current;
    expect(first.errors).toBe(0);
    // A new list that says the same, as every message over the channel is, is not checked again.
    rerender({ reports: [makeReport(TURN_ON)] });
    expect(result.current).toBe(first);
    rerender({ reports: [makeReport(TURN_ON), makeReport(BROKEN)] });
    expect(result.current.errors).toBe(1);
  });
  it("checks again when the story's pose changes, against each scene's frames", () => {
    const { result, rerender } = renderHook(({ reports }) => useLint(reports), {
      initialProps: { reports: [makeReport(TURN_ON, { pose: "settings.on" })] },
    });
    expect(result.current.errors).toBe(0);
    rerender({ reports: [makeReport(TURN_ON, { pose: "settings.gone" })] });
    expect(result.current.errors).toBe(1);
  });
});
