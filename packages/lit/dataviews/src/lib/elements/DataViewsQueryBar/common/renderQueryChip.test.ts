import { describe, expect, it, vi } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderQueryChip from "./renderQueryChip.js";
import type { QueryChipProps } from "./types.js";

const SEGMENTS: QueryChipProps["parts"] = [
  { kind: "segment", key: "field", text: "status", control: "c:field" },
  {
    kind: "segment",
    key: "operator",
    text: "≠",
    label: "is not",
    condition: "exclusion",
    control: "c:operator",
  },
  { kind: "segment", key: "value", text: "failed", control: "c:value" },
];

const draw = (props: Partial<QueryChipProps> = {}) => {
  const chip = drawTemplate(
    renderQueryChip({
      id: "chip",
      label: "status is not failed",
      parts: SEGMENTS,
      prefix: "chip",
      scripted: true,
      ...props,
    }),
  ).firstElementChild as HTMLElement;
  return { chip, body: chip.querySelector(":scope > .body") };
};

const activated = (onActivate: () => void): QueryChipProps["parts"] =>
  SEGMENTS.map((part) => ({ ...part, onActivate }));

describe("renderQueryChip", () => {
  it("draws a read-only chip as plain text, a part's name beside what it shows", () => {
    const { chip, body } = draw({ unity: "joined" });

    expect(chip.className).toBe("ds query-chip joined");
    expect(body?.hasAttribute("role")).toBe(false);
    expect(
      [...(body?.children ?? [])].map(({ localName, className }) => [
        localName,
        className,
      ]),
    ).toEqual(Array(3).fill(["span", "ds query-chip-segment"]));
    expect(
      body?.querySelector('[data-condition="exclusion"] .assistive')
        ?.textContent,
    ).toBe("is not");
    expect(body?.querySelector(".glyph")).not.toBeNull();
    expect(chip.querySelector(".remove")).toBeNull();
  });

  it("draws each part that can be activated as a button of the toolbar, one of them its tab stop", () => {
    const onActivate = vi.fn();
    const { body } = draw({ parts: activated(onActivate), tabStop: "c:value" });
    const buttons = [...(body?.querySelectorAll("button") ?? [])];

    buttons[1]?.click();

    expect(body?.getAttribute("role")).toBe("group");
    expect(body?.getAttribute("aria-label")).toBe("status is not failed");
    expect(buttons.map((button) => button.getAttribute("tabindex"))).toEqual([
      "-1",
      "-1",
      "0",
    ]);
    expect(buttons[1]?.dataset.control).toBe("c:operator");
    // A part with no id of its own is never the stop of a toolbar.
    expect(
      draw({
        parts: [{ kind: "segment", key: "one", text: "one", onActivate }],
        tabStop: "elsewhere",
      })
        .body?.querySelector("button")
        ?.getAttribute("tabindex"),
    ).toBe("-1");
    expect(buttons[1]?.getAttribute("aria-label")).toBe("is not");
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it("draws the part being typed as an input, with its format and its fault described, once scripts run", () => {
    const onInput = vi.fn();
    const parts: QueryChipProps["parts"] = [
      {
        ...activated(vi.fn())[0],
        kind: "segment",
        key: "field",
        text: "created",
      },
      {
        kind: "entry",
        key: "entry",
        control: "c:entry",
        label: "Value of created",
        value: "2026",
        template: "YYYY-MM-DD",
        formatDescription: "A date",
        suffix: "UTC",
        invalid: true,
        description: "Not a date.",
        onInput,
      },
    ];
    const { body } = draw({ parts, tabStop: "c:entry" });
    const input = body?.querySelector("input");
    if (input == null) throw new Error("expected the entry");

    input.value = "2026-";
    input.dispatchEvent(new Event("input"));

    expect(
      input.closest(".ds.query-chip-entry")?.hasAttribute("data-invalid"),
    ).toBe(true);
    expect(input.getAttribute("aria-label")).toBe("Value of created");
    expect(input.getAttribute("tabindex")).toBe("0");
    expect(
      (input.getAttribute("aria-describedby") ?? "")
        .split(" ")
        .map((id) => body?.querySelector(`[id="${id}"]`)?.textContent),
    ).toEqual(["A date", "Not a date."]);
    expect(body?.querySelector(".template")?.textContent).toBe("2026-MM-DD");
    expect(body?.querySelector(".suffix")?.textContent).toBe("UTC");
    expect(onInput).toHaveBeenCalledExactlyOnceWith("2026-");
    expect(
      draw({ parts, scripted: false }).body?.querySelector("input"),
    ).toBeNull();
  });

  it("removes by a link before scripts run where it leads somewhere, by a button after, inert without either", () => {
    const onRemove = vi.fn();
    const remove = { label: "Remove status", control: "c:remove", onRemove };
    const link = draw({
      scripted: false,
      remove: { ...remove, href: "/machines" },
    }).chip.querySelector(".remove");
    const button = draw({ remove }).chip.querySelector<HTMLButtonElement>(
      ".remove",
    );
    const inert = draw({
      scripted: false,
      remove,
    }).chip.querySelector<HTMLButtonElement>(".remove");

    button?.click();

    expect(link?.localName).toBe("a");
    expect(link?.getAttribute("href")).toBe("/machines");
    expect(link?.getAttribute("data-control")).toBe("c:remove");
    expect(button?.getAttribute("aria-label")).toBe("Remove status");
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(inert?.disabled).toBe(true);
  });

  it("tells a refused chip's reason through its remove control while no part takes focus", () => {
    const parts: QueryChipProps["parts"] = [
      {
        kind: "segment",
        key: "all",
        text: "status: melted",
        description: "No such option.",
      },
    ];
    const { chip } = draw({
      severity: "error",
      parts,
      remove: { label: "Remove", onRemove: vi.fn() },
    });
    const reason = chip.querySelector(
      `[id="${chip.querySelector(".remove")?.getAttribute("aria-describedby")}"]`,
    );

    expect(chip.className).toBe("ds query-chip error separated");
    expect(reason?.textContent).toBe("No such option.");
    expect(reason?.hasAttribute("hidden")).toBe(true);
    expect(chip.querySelector(".glyph.error")?.hasAttribute("data-fault")).toBe(
      true,
    );
    // With nothing to speak it, the reason is read in its place.
    expect(
      draw({ severity: "error", parts }).chip.querySelector(
        ".body > .assistive",
      )?.textContent,
    ).toBe("No such option.");
  });
});
