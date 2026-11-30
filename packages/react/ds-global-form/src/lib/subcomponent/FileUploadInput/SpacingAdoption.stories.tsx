import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";
import {
  failOnceUpload,
  longNamedIso,
  reportPdf,
  sampleFile,
  stalledUpload,
  warnOnLargeFiles,
} from "../../../storybook/fixtures.files.js";
import { Error as FieldError } from "../Field/Error/index.js";
import { FileUploadInput } from "./FileUploadInput.js";
import type { FileUploadInputProps } from "./types.js";

const tiers = ["site", "docs", "app"] as const;
type Tier = (typeof tiers)[number];
const tierLabels: Record<Tier, string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};

/** Distinct values that no tier uses, so each relationship must follow its role. */
const testRoles = {
  "--ds-spacing-item-block": "7px",
  "--ds-spacing-item-inline": "9px",
  "--ds-spacing-mark": "11px",
  "--ds-spacing-field": "13px",
};

const uploading = stalledUpload(0.45);
const failing: Record<Tier, FileUploadInputProps["upload"]> = {
  site: failOnceUpload(),
  docs: failOnceUpload(),
  app: failOnceUpload(),
};
const failingNarrow: Record<Tier, FileUploadInputProps["upload"]> = {
  site: failOnceUpload(),
  docs: failOnceUpload(),
  app: failOnceUpload(),
};

/** Resolves a length in the context of `host`. */
const resolve = (host: Element, value: string): number => {
  const probe = document.createElement("div");
  probe.style.cssText = `display:block;position:absolute;visibility:hidden;inline-size:${value}`;
  host.append(probe);
  const size = probe.getBoundingClientRect().width;
  probe.remove();
  return size;
};

const box = (element: Element) => element.getBoundingClientRect();

const part = (host: Element, selector: string): HTMLElement => {
  const element = host.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
};

const center = (element: Element) => box(element).top + box(element).height / 2;

/** Whether a computed colour paints anything. */
const isPainted = (colour: string) =>
  colour !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(colour);

/** Whether every point of a 24px square centred on `element` hits it. */
const hitsMinimumTarget = (element: HTMLElement) => {
  element.scrollIntoView({ block: "center", inline: "center" });
  const { left, top, width, height } = box(element);
  const x = left + width / 2;
  const y = top + height / 2;
  const reach = 12 - 0.5;
  return [-reach, 0, reach].every((dx) =>
    [-reach, 0, reach].every((dy) =>
      element.contains(
        element.ownerDocument.elementFromPoint(x + dx, y + dy) ?? null,
      ),
    ),
  );
};

/**
 * The drop area's dashed frame is painted above it: the overlay is positioned
 * with a non-negative stacking order and blends normally, all four edges are
 * dashed in a visible colour, nothing on the overlay or its owners up to the
 * input erases it, and nothing covers it — points just inside each edge hit
 * the drop area itself.
 */
const assertFramePainted = async (area: HTMLElement) => {
  const frame = getComputedStyle(area, "::after");
  await expect(frame.position).toBe("absolute");
  await expect(
    frame.zIndex === "auto" || Number.parseInt(frame.zIndex, 10) >= 0,
  ).toBe(true);
  await expect(frame.mixBlendMode).toBe("normal");
  for (const side of ["Top", "Right", "Bottom", "Left"] as const) {
    await expect(frame[`border${side}Style`]).toBe("dashed");
    await expect(
      Number.parseFloat(frame[`border${side}Width`]),
    ).toBeGreaterThan(0);
    await expect(isPainted(frame[`border${side}Color`])).toBe(true);
  }
  const owners = [area, area.parentElement, area.parentElement?.parentElement];
  for (const painted of [
    frame,
    ...owners.map((owner) => getComputedStyle(owner as Element)),
  ]) {
    await expect(painted.visibility).toBe("visible");
    await expect(painted.display).not.toBe("none");
    await expect(Number.parseFloat(painted.opacity)).toBe(1);
    await expect(painted.clipPath).toBe("none");
    await expect(painted.maskImage).toBe("none");
    await expect(painted.filter).toBe("none");
    await expect(painted.transform).toBe("none");
  }
  area.scrollIntoView({ block: "center", inline: "center" });
  const { left, top, right, bottom, width, height } = box(area);
  const inside = Number.parseFloat(frame.borderTopWidth) / 2;
  for (const fraction of [0.25, 0.5, 0.75])
    for (const [x, y] of [
      [left + width * fraction, top + inside],
      [left + width * fraction, bottom - inside],
      [left + inside, top + height * fraction],
      [right - inside, top + height * fraction],
    ] as const)
      await expect(area.ownerDocument.elementFromPoint(x, y)).toBe(area);
};

const Upload = ({
  initial,
  ...props
}: Omit<FileUploadInputProps, "value" | "onChange"> & {
  initial: () => File[];
}) => {
  const [value, setValue] = useState<File[]>(initial);
  return <FileUploadInput {...props} value={value} onChange={setValue} />;
};

interface Roles {
  itemBlock: number;
  itemInline: number;
  mark: number;
  field: number;
  icon: number;
}

const rolesOf = (section: HTMLElement): Roles => ({
  itemBlock: resolve(section, "var(--ds-spacing-item-block)"),
  itemInline: resolve(section, "var(--ds-spacing-item-inline)"),
  mark: resolve(section, "var(--ds-spacing-mark)"),
  field: resolve(section, "var(--ds-spacing-field)"),
  icon: resolve(section, "var(--ds-typography-body-font-size)"),
});

/**
 * One tile: its parts are items of one row, and its actions read like a
 * Select's chevron.
 */
const assertTile = async (item: HTMLElement, roles: Roles) => {
  const details = part(item, ":scope > .tile > .tile-details");
  const info = part(details, ":scope > .file-info");
  const name = part(info, ":scope > .file-name");
  const size = part(info, ":scope > .file-size");
  await expect(box(size).left - box(name).right).toBeCloseTo(
    roles.itemInline,
    1,
  );

  // The file name is root-size text: it takes the body line and its text
  // seat, so the tile's occupied size closes on the tier grid.
  await expect(
    Number.parseFloat(getComputedStyle(name).lineHeight),
  ).toBeCloseTo(resolve(details, "var(--ds-typography-body-line-height)"), 1);
  const units =
    box(details).height / resolve(details, "var(--ds-spacing-baseline)");
  await expect(Math.abs(units - Math.round(units))).toBeLessThan(0.01);

  const status = details.querySelector<HTMLElement>(
    ":scope > .status-and-actions > .file-status",
  );
  const statusShown =
    status !== null && getComputedStyle(status).display !== "none";
  if (status && statusShown) {
    await expect(box(status).left - box(info).right).toBeCloseTo(
      roles.itemInline,
      1,
    );
    await expect(
      Number.parseFloat(getComputedStyle(status).columnGap),
    ).toBeCloseTo(roles.mark, 1);
  }

  // The tile reserves two action slots (retry and remove), each an
  // icon-sized glyph with a field inset on both sides, whatever it shows.
  // The actions abut at the tile's end and span its height.
  const slot = roles.icon + 2 * roles.field;
  await expect(box(status && statusShown ? status : info).right).toBeCloseTo(
    box(details).right - 2 * slot,
    1,
  );
  const actions = [
    ...details.querySelectorAll<HTMLElement>(
      ":scope > .status-and-actions > .file-actions > .file-action",
    ),
  ];
  await expect(actions.length).toBeGreaterThan(0);
  const last = actions[actions.length - 1] as HTMLElement;
  await expect(box(last).right).toBeCloseTo(box(details).right, 1);
  for (const [index, action] of actions.entries()) {
    const style = getComputedStyle(action);
    await expect(Number.parseFloat(style.paddingInlineStart)).toBeCloseTo(
      roles.field,
      1,
    );
    await expect(Number.parseFloat(style.paddingInlineEnd)).toBeCloseTo(
      roles.field,
      1,
    );
    await expect(box(action).width).toBeCloseTo(
      roles.icon + 2 * roles.field,
      1,
    );
    // The rendered glyph is icon-sized, one field inset from each side.
    const glyph = part(action, ".icon");
    await expect(box(glyph).width).toBeCloseTo(roles.icon, 1);
    await expect(box(glyph).height).toBeCloseTo(roles.icon, 1);
    await expect(box(glyph).left - box(action).left).toBeCloseTo(
      roles.field,
      1,
    );
    await expect(box(action).right - box(glyph).right).toBeCloseTo(
      roles.field,
      1,
    );
    await expect(Math.abs(box(action).top - box(details).top)).toBeLessThan(
      0.5,
    );
    await expect(
      Math.abs(box(action).bottom - box(details).bottom),
    ).toBeLessThan(0.5);
    await expect(box(action).width).toBeGreaterThanOrEqual(24);
    await expect(box(action).height).toBeGreaterThanOrEqual(24);
    await expect(hitsMinimumTarget(action)).toBe(true);
    const previous = actions[index - 1];
    if (previous)
      await expect(box(action).left).toBeCloseTo(box(previous).right, 1);
    await expect(action.getAttribute("aria-label")).toMatch(/\S/);
    // Like a Select's chevron, the glyph is centred in the tile.
    await expect(
      Math.abs(center(part(action, ".icon")) - center(details)),
    ).toBeLessThan(0.5);
  }

  // The actions displace nothing: removing them one at a time, down to none,
  // keeps the tile's height, the name's box, its available width and both
  // text edges, and the text baselines.
  const measure = () => [
    box(item).height,
    box(details).height,
    box(name).top,
    box(name).height,
    box(name).left,
    box(name).right,
    box(name).width,
    box(info).width,
    box(size).left,
    box(size).right,
    center(size),
  ];
  const withActions = measure();
  const removed: [HTMLElement, Node, Node | null][] = [];
  try {
    for (const action of actions) {
      const parent = action.parentNode;
      if (!parent) throw new Error("detached action");
      removed.push([action, parent, action.nextSibling]);
      action.remove();
      const fewer = measure();
      for (const [index, value] of withActions.entries())
        await expect(value).toBeCloseTo(fewer[index] ?? Number.NaN, 1);
    }
  } finally {
    for (const [action, parent, next] of removed.reverse())
      parent.insertBefore(action, next);
  }
};

const assertTier = async (section: HTMLElement) => {
  const roles = rolesOf(section);

  const messages = part(section, '[data-upload="messages"] > .file-upload');
  const group = part(messages, ":scope > .drop-area-group");
  const area = part(group, ":scope > .drop-area");
  const error = part(group, ":scope > .field-error");
  const list = part(messages, ":scope > .file-list");

  // The drop area group and the file list are items of one unit; the field
  // error is a field part and abuts the drop area.
  await expect(box(list).top - box(group).bottom).toBeCloseTo(
    roles.itemBlock,
    1,
  );
  await expect(box(error).top - box(area).bottom).toBeCloseTo(0, 1);

  // Inside the drop area, the text and the Choose file button are items of
  // one unit.
  const text = part(area, ":scope > .drop-area-text");
  const choose = part(area, ":scope > .button");
  await expect(box(choose).top - box(text).bottom).toBeCloseTo(
    roles.itemBlock,
    1,
  );

  // The dashed frame takes no layout space and is painted on a layout-free
  // overlay.
  await expect(area.offsetHeight).toBe(area.clientHeight);
  await expect(area.offsetWidth).toBe(area.clientWidth);
  const style = getComputedStyle(area);
  for (const side of [
    "borderTopWidth",
    "borderRightWidth",
    "borderBottomWidth",
    "borderLeftWidth",
  ] as const)
    await expect(Number.parseFloat(style[side])).toBe(0);
  const frame = getComputedStyle(area, "::after");
  await expect(frame.content).not.toBe("none");
  await expect(frame.pointerEvents).toBe("none");
  await expect(frame.boxSizing).toBe("border-box");
  for (const edge of ["top", "right", "bottom", "left"] as const)
    await expect(Number.parseFloat(frame[edge])).toBe(0);
  await assertFramePainted(area);

  // Tiles are small boxes, one item gap apart.
  const tiles = [...list.querySelectorAll<HTMLElement>(":scope > .file-item")];
  await expect(tiles).toHaveLength(3);
  for (let index = 1; index < tiles.length; index += 1)
    await expect(
      box(tiles[index] as HTMLElement).top -
        box(tiles[index - 1] as HTMLElement).bottom,
    ).toBeCloseTo(roles.itemBlock, 1);

  // A per-file message's icon is a mark beside its text.
  const fileMessages = [
    ...list.querySelectorAll<HTMLElement>(".file-item > .file-message"),
  ];
  await expect(fileMessages.length).toBeGreaterThanOrEqual(2);
  for (const message of fileMessages)
    await expect(
      box(part(message, ":scope > .message-text")).left -
        box(part(message, ":scope > .icon")).right,
    ).toBeCloseTo(roles.mark, 1);

  for (const tile of tiles) await assertTile(tile, roles);
  await assertTile(
    part(section, '[data-upload="uploading"] .file-item'),
    roles,
  );
  const failed = part(section, '[data-upload="failed"] .file-item');
  await expect(failed.querySelectorAll(".file-action")).toHaveLength(2);
  await assertTile(failed, roles);

  // In a constrained tile the long name truncates, and its available width
  // and both text edges still don't depend on the actions.
  for (const fixture of ["narrow-failed", "narrow-uploading"]) {
    const tile = part(section, `[data-upload="${fixture}"] .file-item`);
    const name = part(tile, ".file-name");
    await expect(name.scrollWidth).toBeGreaterThan(name.clientWidth);
    await assertTile(tile, roles);
  }
};

/**
 * Keyboard focus on the Choose file button shows the button's own focus
 * indicator. In forced colours an ordinary frame also turns Highlight; an
 * invalid frame keeps its paint.
 */
const assertFocus = async (section: HTMLElement) => {
  for (const [fixture, invalid] of [
    ["uploading", false],
    ["messages", true],
  ] as const) {
    const area = part(section, `[data-upload="${fixture}"] .drop-area`);
    await expect(area.classList.contains("error")).toBe(invalid);
    const choose = part(area, ":scope > .button");
    const frameColour = () => getComputedStyle(area, "::after").borderTopColor;
    await assertFramePainted(area);
    const rest = frameColour();
    choose.focus();
    try {
      await expect(choose.matches(":focus-visible")).toBe(true);
      await assertFramePainted(area);
      const focused = getComputedStyle(choose);
      await expect(focused.outlineStyle).not.toBe("none");
      await expect(Number.parseFloat(focused.outlineWidth)).toBeGreaterThan(0);
      await expect(isPainted(frameColour())).toBe(true);
      if (matchMedia("(forced-colors: active)").matches && !invalid)
        await expect(frameColour()).not.toBe(rest);
      else await expect(frameColour()).toBe(rest);
    } finally {
      choose.blur();
    }
  }
};

const meta = {
  title: "subcomponents/FileUploadInput/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * In each tier: an input with a field error and per-file messages, a live
 * upload with its status, and a failed upload with its retry and remove
 * actions. Each check then repeats with distinct role values that no tier
 * uses.
 */
export const Relationships: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, minmax(0, 28rem))",
        gap: "1.5rem",
        padding: "1rem",
      }}
    >
      {tiers.map((tier) => (
        <section
          className={tier}
          data-upload-tier={tier}
          key={tier}
          style={{ display: "grid", gap: "1.5rem", alignContent: "start" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <div data-upload="messages">
            <Upload
              name={`${tier}-messages`}
              multiple
              accept=".pdf"
              maxSize={10 * 1024 * 1024}
              validateFile={warnOnLargeFiles}
              aria-invalid
              aria-describedby={`${tier}-upload-error`}
              error={
                <FieldError id={`${tier}-upload-error`}>
                  Remove the files that have errors.
                </FieldError>
              }
              initial={() => [
                sampleFile("notes.txt", 2048, "text/plain"),
                sampleFile("brochure.pdf", 3 * 1024 * 1024, "application/pdf"),
                reportPdf(),
              ]}
            />
          </div>
          <div data-upload="uploading">
            <Upload
              name={`${tier}-uploading`}
              multiple
              upload={uploading}
              initial={() => [reportPdf()]}
            />
          </div>
          <div data-upload="failed">
            <Upload
              name={`${tier}-failed`}
              multiple
              upload={failing[tier]}
              initial={() => [reportPdf()]}
            />
          </div>
          <div data-upload="narrow-failed" style={{ inlineSize: "210px" }}>
            <Upload
              name={`${tier}-narrow-failed`}
              multiple
              upload={failingNarrow[tier]}
              initial={() => [longNamedIso()]}
            />
          </div>
          <div data-upload="narrow-uploading" style={{ inlineSize: "210px" }}>
            <Upload
              name={`${tier}-narrow-uploading`}
              multiple
              upload={uploading}
              initial={() => [longNamedIso()]}
            />
          </div>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-upload-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    await waitFor(
      () => {
        for (const section of sections) {
          expect(
            section.querySelectorAll(
              '[data-upload="uploading"] .file-status:not(:empty)',
            ),
          ).toHaveLength(1);
          expect(
            section.querySelectorAll('[data-upload="failed"] .file-action'),
          ).toHaveLength(2);
          expect(
            section.querySelectorAll(
              '[data-upload="narrow-uploading"] .file-status:not(:empty)',
            ),
          ).toHaveLength(1);
          expect(
            section.querySelectorAll(
              '[data-upload="narrow-failed"] .file-action',
            ),
          ).toHaveLength(2);
        }
      },
      { timeout: 15000 },
    );
    for (const section of sections) await assertTier(section);
    for (const section of sections) await assertFocus(section);
    for (const section of sections)
      for (const [name, value] of Object.entries(testRoles))
        section.style.setProperty(name, value);
    try {
      for (const section of sections) await assertTier(section);
    } finally {
      for (const section of sections)
        for (const name of Object.keys(testRoles))
          section.style.removeProperty(name);
    }
  },
};
