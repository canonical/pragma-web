import { Button, Card, Chip, Modal } from "@canonical/react-ds-global";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { expect, waitFor } from "storybook/test";
import { assertRootTextSeats } from "../../../storybook/spacingRootTextSeatProof.js";
import { Field, Form } from "../../index.js";
import "../../../index.css";
import "./SpacingGaps.css";

const meta = {
  title: "Spacing buckets/05 Gaps",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

type Box = {
  top: number;
  bottom: number;
  height: number;
  left: number;
  right: number;
};
const box = (element: Element): Box => {
  const r = element.getBoundingClientRect();
  return {
    top: r.top,
    bottom: r.bottom,
    height: r.height,
    left: r.left,
    right: r.right,
  };
};
const numeric = (value: string) => Number.parseFloat(value) || 0;

const rootTextSeats = (host: HTMLElement) => {
  const scale =
    numeric(getComputedStyle(document.documentElement).fontSize) / 16;
  return [...host.querySelectorAll<HTMLElement>("p.p")].map((text) => {
    const site = text.closest(".site, .docs, .app")?.matches(".site") ?? true;
    const css = getComputedStyle(text);
    const range = document.createRange();
    range.selectNodeContents(text);
    const lines = new Set(
      [...range.getClientRects()]
        .filter((rect) => rect.height > 0)
        .map((rect) => Math.round(rect.top * 64)),
    ).size;
    const occupied =
      text.getBoundingClientRect().height + numeric(css.marginBlockEnd);
    const expected =
      ((site ? 40 : 32) + (lines - 1) * (site ? 24 : 20)) * scale;
    return {
      text: text.textContent,
      lines,
      occupied,
      expected,
      fontSize: css.fontSize,
      pass:
        lines > 0 &&
        Math.abs(occupied - expected) < 0.05 &&
        Math.abs(numeric(css.fontSize) - (site ? 16 : 14) * scale) < 0.05,
    };
  });
};

// A zero-size inline marker reads the browser's first actual line baseline.
// Prepending it also reads the first line of naturally wrapped public prose.
const baseline = (element: HTMLElement): number | null => {
  if (/flex|grid/.test(getComputedStyle(element).display)) return null;
  const before = box(element);
  const marker = document.createElement("span");
  marker.className = "gaps-baseline-marker";
  element.prepend(marker);
  const result = marker.getBoundingClientRect().top;
  const after = box(element);
  marker.remove();
  return Math.abs(before.height - after.height) < 0.05 ? result : null;
};

const childBaseline = (child: Element): number | null => {
  if (!(child instanceof HTMLElement)) return null;
  const text = child.matches("p, .p, .field-label")
    ? child
    : child.querySelector<HTMLElement>(".field-label, p, .p");
  return text ? baseline(text) : null;
};
const textLineCount = (child: Element): number | null => {
  if (!child.matches("p, .p, .field-label")) return null;
  const range = document.createRange();
  range.selectNodeContents(child);
  return new Set(
    Array.from(range.getClientRects())
      .filter((rect) => rect.height > 0)
      .map((rect) => Math.round(rect.top * 100) / 100),
  ).size;
};

const Measured = ({
  caption,
  children,
  owner,
  reference = false,
}: {
  caption: string;
  children: React.ReactNode;
  owner: string;
  reference?: boolean;
}) => {
  const root = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState<Record<string, unknown> | null>(null);
  const [guides, setGuides] = useState<React.CSSProperties>();
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      const first = host.querySelector<HTMLElement>(owner);
      if (!first) return;
      const hostBox = box(host);
      const firstBox = box(first);
      const row = host.closest<HTMLElement>(".gaps-row");
      const rowBox = row ? box(row) : hostBox;
      const text = first.matches("p")
        ? first
        : first.querySelector<HTMLElement>(".field-label, .label, p, .p");
      const firstBaseline = text ? baseline(text) : null;
      const owners = Array.from(
        host.querySelectorAll<HTMLElement>(
          ".form, .field, .payload, .range-control, .form-choices, .option, .card, .card-header, .card-content, .card-footer, .modal-footer, [data-gap-owner]",
        ),
      );
      const textSeats = rootTextSeats(host);
      if (textSeats.length)
        host.dataset.rootTextSeatProof = textSeats.every((seat) => seat.pass)
          ? "pass"
          : "fail";
      setMetrics({
        caption,
        measuredOwner: first.className,
        box: firstBox,
        firstBaseline,
        rootTextSeats: textSeats,
        tierBaseline: getComputedStyle(first).getPropertyValue(
          "--ds-spacing-baseline",
        ),
        owners: owners.map((element) => {
          const style = getComputedStyle(element);
          const children = Array.from(element.children).filter(
            (child) => !child.matches(".gaps-baseline-marker"),
          );
          return {
            owner: element.className || element.getAttribute("data-gap-owner"),
            box: box(element),
            rowGap: style.rowGap,
            columnGap: style.columnGap,
            rows: style.gridTemplateRows,
            padding: [
              style.paddingBlockStart,
              style.paddingBlockEnd,
              style.paddingInlineStart,
              style.paddingInlineEnd,
            ],
            children: children.map((child) => {
              const cs = getComputedStyle(child);
              return {
                owner: child.className,
                box: box(child),
                margin: [cs.marginBlockStart, cs.marginBlockEnd],
                occupiedBlockSize:
                  box(child).height +
                  numeric(cs.marginBlockStart) +
                  numeric(cs.marginBlockEnd),
                padding: [cs.paddingBlockStart, cs.paddingBlockEnd],
                firstBaseline: childBaseline(child),
                textLineCount: textLineCount(child),
              };
            }),
            inlineVisualAdjacency: [...children]
              .sort((a, b) => box(a).left - box(b).left)
              .flatMap((child) => {
                const current = box(child);
                const next = children
                  .filter((candidate) => {
                    const r = box(candidate);
                    return (
                      r.left >= current.right &&
                      Math.min(r.bottom, current.bottom) >
                        Math.max(r.top, current.top)
                    );
                  })
                  .sort((a, b) => box(a).left - box(b).left)[0];
                return next ? [box(next).left - current.right] : [];
              }),
            adjacent: children.slice(1).map((child, index) => ({
              blockDistance: box(child).top - box(children[index]).bottom,
              precedingPaddingEnd: getComputedStyle(children[index])
                .paddingBlockEnd,
              followingPaddingStart: getComputedStyle(child).paddingBlockStart,
              contentDistance:
                element.matches(".card") &&
                child.firstElementChild &&
                children[index].lastElementChild
                  ? box(child.firstElementChild).top -
                    box(children[index].lastElementChild).bottom
                  : null,
              firstBaselineSeparation:
                childBaseline(child) != null &&
                childBaseline(children[index]) != null
                  ? (childBaseline(child) as number) -
                    (childBaseline(children[index]) as number)
                  : null,
              inlineDistance: box(child).left - box(children[index]).right,
              precedingCompensation: numeric(
                getComputedStyle(children[index]).marginBlockEnd,
              ),
            })),
          };
        }),
      });
      setGuides({
        "--gaps-top": `${firstBox.top - hostBox.top}px`,
        "--gaps-end": `${firstBox.bottom - hostBox.top + numeric(getComputedStyle(first).marginBlockEnd)}px`,
        "--gaps-baseline": `${(firstBaseline ?? firstBox.top) - hostBox.top}px`,
        "--gaps-shared-left": `${rowBox.left - hostBox.left}px`,
        "--gaps-shared-width": `${row?.scrollWidth ?? hostBox.right - hostBox.left}px`,
      } as React.CSSProperties);
    };
    document.fonts.ready.then(() => requestAnimationFrame(measure));
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    window.addEventListener("resize", measure);
    return () => {
      cancelled = true;
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [caption, owner]);
  return (
    <figure className="gaps-sample">
      <figcaption>{caption}</figcaption>
      <div
        ref={root}
        className="gaps-measure"
        style={guides}
        data-metrics={metrics ? JSON.stringify(metrics) : undefined}
      >
        {children}
        <span className="gaps-peer-guides" aria-hidden="true">
          <i className="gaps-top" />
          {metrics?.firstBaseline != null && <i className="gaps-baseline" />}
          <i className="gaps-end" />
        </span>
        {reference && (
          <span className="gaps-shared-guides" aria-hidden="true">
            <i className="gaps-top" />
            {metrics?.firstBaseline != null && <i className="gaps-baseline" />}
            <i className="gaps-end" />
          </span>
        )}
      </div>
    </figure>
  );
};

const help = (lines: 2 | 3): string =>
  lines === 3
    ? "Keep this first line.\nRead the next line.\nThen this third line."
    : "Keep this first line.\nRead the next line.";
const Unit = ({
  lines = 2,
  toggle = false,
}: {
  lines?: 2 | 3;
  toggle?: boolean;
}) => (
  <Form
    defaultValues={{ value: toggle ? true : "alpha", next: "beta" }}
    onSubmit={() => undefined}
  >
    {toggle ? (
      <Field
        name="value"
        inputType="checkbox"
        label="Enabled"
        description={help(lines)}
      />
    ) : (
      <Field
        name="value"
        inputType="text"
        label="Name"
        description={help(lines)}
      />
    )}
    <Field name="next" inputType="text" label="Following field" />
  </Form>
);

const ErrorUnit = ({ repetitions }: { repetitions: 2 | 3 }) => {
  const methods = useForm<Record<string, unknown>>({
    defaultValues: { value: "alpha", next: "beta" },
  });
  useEffect(() => {
    methods.setError("value", {
      type: "manual",
      message: "Please enter valid text. "
        .repeat(repetitions === 3 ? 4 : 2)
        .trim(),
    });
  }, [methods, repetitions]);
  return (
    <Form methods={methods} onSubmit={() => undefined}>
      <Field name="value" inputType="text" label="Name" />
      <Field name="next" inputType="text" label="Following field" />
    </Form>
  );
};

const Tier = ({ title, className }: { title: string; className: string }) => (
  <section className={`gaps-tier ${className} comfortable`}>
    <h2>{title}</h2>
    <h3>Item blocks</h3>
    <div className="gaps-row">
      <Measured
        caption="Field · two-line leading help"
        owner=".field"
        reference
      >
        <Unit />
      </Measured>
      <Measured caption="Field · three-line leading help" owner=".field">
        <Unit lines={3} />
      </Measured>
      <Measured caption="Error: two-line wrapped message" owner=".field">
        <ErrorUnit repetitions={2} />
      </Measured>
      <Measured caption="Error: three-line wrapped message" owner=".field">
        <ErrorUnit repetitions={3} />
      </Measured>
      <Measured caption="Select · leading help" owner=".field">
        <Form defaultValues={{ choice: "one" }} onSubmit={() => undefined}>
          <Field
            name="choice"
            inputType="select"
            label="Choice"
            description={help(2)}
            options={[{ label: "One", value: "one" }]}
          />
        </Form>
      </Measured>
      <Measured
        caption="Toggle · owned body seat and whole-unit closure"
        owner=".field"
      >
        <Unit toggle />
      </Measured>
    </div>
    <h3>Complete groups</h3>
    <div className="gaps-row">
      <Measured caption="Paragraph group reference" owner="p" reference>
        <div data-gap-owner="paragraph-group" className="gaps-group">
          <p className="p">First unit.</p>
          <p className="p">Second unit.</p>
        </div>
      </Measured>
      <Measured caption="Form · complete field units" owner=".form">
        <Form
          defaultValues={{ first: "alpha", second: "beta" }}
          onSubmit={() => undefined}
        >
          <Field name="first" inputType="text" label="First field" />
          <Field name="second" inputType="text" label="Second field" />
        </Form>
      </Measured>
      <Measured caption="Card · adopted frame and section group" owner=".card">
        <div className="gaps-card-grid">
          <Card>
            <Card.Header>
              <p className="p">Card title.</p>
            </Card.Header>
            <Card.Content>
              <p className="p">Card content.</p>
            </Card.Content>
            <Card.Footer>
              <Chip value="One" />
              <Chip value="Two" />
            </Card.Footer>
          </Card>
        </div>
      </Measured>
    </div>
    <h3>Page sections</h3>
    <div className="gaps-row">
      <Measured caption="Paragraph section reference" owner="p" reference>
        <div data-gap-owner="page-sections" className="gaps-sections">
          <p className="p">First section.</p>
          <p className="p">Second section.</p>
        </div>
      </Measured>
      <Measured caption="Page-owned form sections" owner=".form">
        <div data-gap-owner="page-sections" className="gaps-sections">
          <Form defaultValues={{ first: "alpha" }} onSubmit={() => undefined}>
            <Field name="first" inputType="text" label="First section" />
          </Form>
          <Form defaultValues={{ second: "beta" }} onSubmit={() => undefined}>
            <Field name="second" inputType="text" label="Second section" />
          </Form>
        </div>
      </Measured>
    </div>
    <h3>Inline items · selected item gap</h3>
    <div className="gaps-row">
      <Measured caption="Range · selected inline gap" owner=".field" reference>
        <Form defaultValues={{ volume: 50 }} onSubmit={() => undefined}>
          <Field
            name="volume"
            inputType="range"
            label="Volume"
            min={0}
            max={100}
          />
        </Form>
      </Measured>
      <Measured
        caption="Choices columns · selected inline gap"
        owner=".form-choices"
      >
        <Form defaultValues={{ choices: ["one"] }} onSubmit={() => undefined}>
          <Field
            name="choices"
            inputType="choices"
            label="Choices"
            isMultiple
            layout="columns"
            columns={2}
            options={[
              { label: "One", value: "one" },
              { label: "Two", value: "two" },
              { label: "Three", value: "three" },
              { label: "Four", value: "four" },
            ]}
          />
        </Form>
      </Measured>
      <Measured
        caption="Card footer · selected inline tag gap"
        owner=".card-footer"
      >
        <div className="gaps-card-grid">
          <Card>
            <Card.Footer>
              <Chip value="One" />
              <Chip value="Two" />
            </Card.Footer>
          </Card>
        </div>
      </Measured>
      <Measured
        caption="Modal footer · selected inline action gap"
        owner=".modal-footer"
      >
        <Modal.Footer>
          <Button>Cancel</Button>
          <Button>Apply</Button>
        </Modal.Footer>
      </Measured>
    </div>
  </section>
);

export const SiteDocsApp: Story = {
  play: async ({ canvasElement }) => {
    await assertRootTextSeats(canvasElement, 9);
    await waitFor(() => {
      const fields = canvasElement.querySelectorAll(".gaps-tier .field");
      expect(fields.length).toBeGreaterThan(0);
      for (const field of fields) {
        const payload = field.querySelector(":scope > .payload");
        expect(getComputedStyle(field).rowGap).toBe("0px");
        if (field.matches(".field-toggle")) {
          expect(
            field.querySelector(":scope > .field-toggle-control"),
          ).not.toBeNull();
        } else {
          expect(payload).not.toBeNull();
        }
        if (payload) {
          expect(getComputedStyle(payload).rowGap).toBe("0px");
          expect(
            payload.querySelectorAll(".field-description, .field-error"),
          ).toHaveLength(
            field.querySelectorAll(".field-description, .field-error").length,
          );
        }
      }
    });
  },
  render: () => (
    <main className="spacing-gaps">
      <h1>05 Gaps</h1>
      <p className="gaps-note">
        Container-owned block gaps. Red: block start / occupied end. Blue: first
        browser baseline. Help leads text/select controls and follows toggle
        controls, as shipped. Card uses the adopted frame and section group.
        Inline items use the selected gap. One-line Body occupies 40px in Site
        and 32px in Docs/App (previously 24px); wrapped lines add 24/20px. Field
        rows abut. Groups and page sections keep their semantic gaps.
      </p>
      <Tier title="Site" className="site" />
      <Tier title="Docs" className="docs" />
      <Tier title="App" className="app" />
    </main>
  ),
};

const choiceLegendTiers = [
  { name: "Sites", className: "site" },
  { name: "Documentation", className: "docs" },
  { name: "Applications", className: "app" },
] as const;
const plans = [
  { value: "standard", label: "Standard" },
  { value: "extended", label: "Extended" },
];
const quarters = ["One", "Two", "Three", "Four"].map((label) => ({
  value: label.toLowerCase(),
  label,
}));

/** Plain option rows of a wrapped or column list, by first option. */
const optionRows = (list: Element): HTMLElement[] => {
  const rows = new Map<number, HTMLElement>();
  for (const option of Array.from(
    list.querySelectorAll<HTMLElement>(":scope > .ds.option"),
  )) {
    const top = Math.round(box(option).top);
    if (!rows.has(top)) rows.set(top, option);
  }
  return [...rows.entries()].sort(([a], [b]) => a - b).map(([, row]) => row);
};
const plainPlans = [
  plans[0],
  { value: "custom", label: "Custom plan with a label that wraps" },
  plans[1],
];

/** The first and last browser baselines of an option's label. */
const optionBaselines = (option: Element): [number, number] => {
  const label = option.querySelector("label");
  if (!label) throw new Error("Missing option label");
  const first = document.createElement("i");
  const last = document.createElement("i");
  first.className = "gaps-baseline-marker";
  last.className = "gaps-baseline-marker";
  label.prepend(first);
  label.append(last);
  const baselines: [number, number] = [box(first).top, box(last).top];
  first.remove();
  last.remove();
  return baselines;
};

export const ChoiceLegends: Story = {
  render: () => (
    <main className="spacing-gaps">
      <h1>Choice legend spacing</h1>
      <p className="gaps-note">
        0px row gap below the legend in every tier. Plain options abut, and each
        label keeps its root-text seat, so consecutive options step one control
        seat apart: the occupied height of the tier's one-line Text input, plus
        one body line for each extra line of a wrapped label. Wrapped and column
        lists abut the same way, one seat per row. Rich choices keep a
        box-to-box gap.
      </p>
      <div className="gaps-choice-tiers">
        {choiceLegendTiers.map(({ name, className }) => (
          <section
            className={`gaps-tier ${className} comfortable`}
            key={className}
          >
            <h2>{name}</h2>
            <Form
              defaultValues={{
                [`${className}-plain`]: "standard",
                [`${className}-wrapped`]: "one",
                [`${className}-columns`]: ["one"],
                [`${className}-rich`]: "standard",
              }}
              onSubmit={() => undefined}
            >
              <Field
                inputType="choices"
                name={`${className}-plain`}
                label="Plain choices"
                layout="stacked"
                options={plainPlans}
              />
              <Field
                inputType="choices"
                name={`${className}-wrapped`}
                label="Wrapped choices"
                options={quarters}
              />
              <Field
                inputType="choices"
                name={`${className}-columns`}
                label="Column choices"
                isMultiple
                layout="columns"
                columns={2}
                options={quarters}
              />
              <Field
                inputType="rich-choices"
                name={`${className}-rich`}
                label="Rich choices"
                options={plans}
              />
              <Field
                inputType="text"
                name={`${className}-reference`}
                label="Reference text input"
              />
            </Form>
          </section>
        ))}
      </div>
    </main>
  ),
  play: async ({ canvasElement }) => {
    for (const { className } of choiceLegendTiers) {
      const tier = canvasElement.querySelector(`.${className}`);
      const plain = tier?.querySelector(".form-choices.stacked");
      const rich = tier?.querySelector(".form-rich-choices");
      if (!plain || !rich) throw new Error(`Missing choices for ${className}`);
      for (const [options, gap] of [
        [plain, "0px"],
        [rich, "8px"],
      ] as const) {
        const field = options.closest(".field");
        if (!field) throw new Error(`Missing choice field for ${className}`);
        const legend = field.querySelector(":scope > .ds.field-label");
        if (!legend) throw new Error(`Missing choice legend for ${className}`);
        const compensation = numeric(getComputedStyle(legend).marginBlockEnd);
        await expect(getComputedStyle(field).rowGap).toBe("0px");
        await expect(
          box(options).top - box(legend).bottom - compensation,
        ).toBeCloseTo(0, 1);
        await expect(getComputedStyle(options).rowGap).toBe(gap);
      }
      const reference = tier?.querySelector<HTMLElement>(
        ".field:has(input[type=text]) .spacing-control-seat",
      );
      if (!reference) throw new Error(`Missing reference input ${className}`);
      const seat =
        box(reference).height +
        numeric(getComputedStyle(reference).marginBlockEnd);
      const rows = Array.from(plain.querySelectorAll(":scope > .ds.option"));
      const baselines = rows.map(optionBaselines);
      const lines = rows.map((row, index) => {
        const label = row.querySelector("label");
        if (!label) throw new Error("Missing option label");
        const line = numeric(getComputedStyle(label).lineHeight);
        return {
          line,
          count:
            Math.round((baselines[index][1] - baselines[index][0]) / line) + 1,
        };
      });
      await expect(lines[1].count).toBe(2);
      for (let index = 1; index < rows.length; index += 1) {
        const previous = rows[index - 1];
        await expect(
          box(rows[index]).top -
            box(previous).bottom -
            numeric(getComputedStyle(previous).marginBlockEnd),
        ).toBeCloseTo(0, 1);
        await expect(baselines[index][0] - baselines[index - 1][0]).toBeCloseTo(
          seat + (lines[index - 1].count - 1) * lines[index - 1].line,
          1,
        );
      }
      for (const selector of [
        ".form-choices.columns",
        ".form-choices:not(.stacked, .columns)",
      ]) {
        const list = tier?.querySelector(selector);
        if (!list) throw new Error(`Missing ${selector} in ${className}`);
        await expect(getComputedStyle(list).rowGap).toBe("0px");
        const rowStarts = optionRows(list);
        await expect(rowStarts.length).toBeGreaterThan(1);
        const rowBaselines = rowStarts.map(optionBaselines);
        for (let index = 1; index < rowStarts.length; index += 1) {
          const previous = rowStarts[index - 1];
          await expect(
            box(rowStarts[index]).top -
              box(previous).bottom -
              numeric(getComputedStyle(previous).marginBlockEnd),
          ).toBeCloseTo(0, 1);
          await expect(
            rowBaselines[index][0] - rowBaselines[index - 1][0],
          ).toBeCloseTo(seat, 1);
        }
      }
    }
  },
};
