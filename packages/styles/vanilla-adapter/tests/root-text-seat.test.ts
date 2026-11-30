import spacingSeatCss from "@canonical/styles/spacing-seat.css?inline";
import { describe, expect, it } from "vitest";
import accordionItemCss from "../../../react/ds-global/src/lib/component/Accordion/common/Item/styles.css?inline";
import accordionCss from "../../../react/ds-global/src/lib/component/Accordion/styles.css?inline";
import richChoicesCss from "../../../react/ds-global-form/src/lib/component/RichChoicesField/styles.css?inline";
import labelCss from "../../../react/ds-global-form/src/lib/subcomponent/Field/Label/styles.css?inline";
import {
  computed,
  emulate,
  MIXED_PRAGMA_CSS,
  mixedPage,
  PRAGMA_CSS,
  render,
} from "./support/pages.js";

const number = (value: string): number => Number.parseFloat(value) || 0;
const tiers = ["site", "docs", "app"] as const;
type Tier = (typeof tiers)[number];
const tags = ["p", "h1", "h2", "h3", "h4", "h5", "h6"] as const;
// The `before` phase restores the unseated text layout, so each owner can be
// compared with itself.
const beforeCss = `
  .before :is(p,h1,h2,h3,h4,h5,h6,.p):not(.form-rich-choices > .option > label) {
    --start-nudge: var(--_text-unseated-nudge);
    --grid-compensation: var(--_text-unseated-compensation);
  }
  .before .ds.spacing-text-seat {
    padding-block-start: var(--ds-text-baseline-nudge);
    margin-block-end: var(--ds-text-grid-compensation);
  }
`;
const fixtureCss = `
  .text-test { display: flow-root; }
  .text-test i { display:inline-block; width:0; height:0; }
`;
const metrics = (doc: Document, id: string) => {
  const element = doc.getElementById(id);
  const marker = element?.querySelector("i");
  if (!element || !marker) throw new Error(`missing text owner ${id}`);
  const css = computed(doc, element);
  const rect = element.getBoundingClientRect();
  return {
    font: number(css.fontSize),
    start: number(css.paddingBlockStart),
    end: number(css.marginBlockEnd),
    occupied: rect.height + number(css.marginBlockEnd),
    baseline: marker.getBoundingClientRect().top - rect.top,
  };
};
const text = (id: string, tag: string, attributes = "") =>
  `<${tag} id="${id}" ${attributes}>Text<i></i></${tag}>`;
const phases = (content: (phase: string) => string): string =>
  ["before", "adopted"]
    .map((phase) => `<div class="${phase}">${content(phase)}</div>`)
    .join("");
// The seat adds the same inset to both metric edges and moves the baseline by it.
const changed = (doc: Document, tier: Tier, role: string, inset: number) => {
  const before = metrics(doc, `${tier}-before-${role}`);
  const adopted = metrics(doc, `${tier}-adopted-${role}`);
  expect(adopted.start - before.start, `${tier} ${role} start`).toBeCloseTo(
    inset,
    2,
  );
  expect(adopted.end - before.end, `${tier} ${role} end`).toBeCloseTo(inset, 2);
  expect(adopted.occupied - before.occupied, `${tier} ${role}`).toBeCloseTo(
    2 * inset,
    2,
  );
  expect(adopted.baseline - before.baseline, `${tier} ${role}`).toBeCloseTo(
    inset,
    2,
  );
  return before;
};
const bodyInset = (doc: Document, tier: Tier, role = "p"): number =>
  metrics(doc, `${tier}-adopted-${role}`).start -
  metrics(doc, `${tier}-before-${role}`).start;

describe("root-size text seating", () => {
  it.each([
    ["page", PRAGMA_CSS],
    ["confined island", MIXED_PRAGMA_CSS],
  ] as const)(
    "seats only root-size text, by its used font size, in the %s",
    async (_entry, css) => {
      const doc = await render({
        root: "site",
        styles: [css, spacingSeatCss, beforeCss, fixtureCss],
        body: tiers
          .map(
            (tier) =>
              `<section class="ds ${tier}">${phases(
                (
                  phase,
                ) => `${tags.map((tag) => text(`${tier}-${phase}-${tag}`, tag, 'class="text-test"')).join("")}
        ${text(`${tier}-${phase}-larger`, "p", 'class="text-test" style="font-size:24px"')}
        ${text(`${tier}-${phase}-root-heading`, "h3", 'class="text-test" style="font-size:var(--ds-typography-body-font-size)"')}
        ${text(`${tier}-${phase}-missing-input`, "p", 'class="text-test" style="--font-size:initial;font-size:var(--ds-typography-body-font-size)"')}
        ${text(`${tier}-${phase}-near-larger`, "p", 'class="text-test" style="font-size:calc(var(--ds-typography-body-font-size) + 0.015625px)"')}
        ${text(`${tier}-${phase}-near-smaller`, "p", 'class="text-test" style="font-size:calc(var(--ds-typography-body-font-size) - 0.015625px)"')}
        ${text(`${tier}-${phase}-helper`, "div", 'class="ds spacing-text-seat text-test"')}
        ${text(`${tier}-${phase}-larger-helper`, "div", 'class="ds spacing-text-seat text-test" style="font-size:24px"')}
        <div role="table"><div role="row"><div role="cell" style="--_density-inset-control-block:19px">${text(`${tier}-${phase}-cell`, "p", 'class="text-test"')}</div></div></div>`,
              )}</section>`,
          )
          .join(""),
      });
      expect(bodyInset(doc, "app")).toBeGreaterThan(0);
      for (const tier of tiers) {
        const inset = bodyInset(doc, tier);
        const body = changed(doc, tier, "p", inset);
        for (const tag of tags) {
          const font = metrics(doc, `${tier}-before-${tag}`).font;
          changed(
            doc,
            tier,
            tag,
            Math.abs(font - body.font) < 0.001 ? inset : 0,
          );
        }
        for (const role of ["root-heading", "missing-input", "helper", "cell"])
          changed(doc, tier, role, inset);
        for (const role of [
          "larger",
          "larger-helper",
          "near-larger",
          "near-smaller",
        ])
          changed(doc, tier, role, 0);
        expect(
          metrics(doc, `${tier}-adopted-missing-input`).start,
          `${tier} missing --font-size keeps the cap nudge`,
        ).toBeCloseTo(metrics(doc, `${tier}-adopted-p`).start, 3);
      }
    },
  );

  it.each(["4.56", "4.61"] as const)(
    "restores both text-seat edges across the Vanilla %s important margin rule",
    async (version) => {
      const spec = mixedPage(version, {
        root: "app comfortable light",
        body: phases(
          (phase) =>
            `${text(`app-${phase}-p`, "p", 'class="ds p text-test"')}<div class="p-content-card__author-and-date">${text(`app-${phase}-boundary-p`, "p", 'class="ds p text-test"')}</div><fieldset class="ds form-rich-choices"><div class="ds option p-content-card__author-and-date"><label id="app-${phase}-boundary-card" class="ds p stroke-paint stroke text-test">Text<i></i></label></div></fieldset>`,
        ),
      });
      spec.styles.push(richChoicesCss, beforeCss, fixtureCss);
      const doc = await render(spec);
      const inset = bodyInset(doc, "app");
      expect(inset).toBeGreaterThan(0);
      changed(doc, "app", "boundary-p", inset);
      changed(doc, "app", "boundary-card", 0);
    },
  );

  it.each(["none", "active"] as const)(
    "inherits one chrome opt-out through nested text helpers in forced colors %s",
    async (forcedColors) => {
      await emulate({ forcedColors });
      for (const css of [PRAGMA_CSS, MIXED_PRAGMA_CSS]) {
        const doc = await render({
          root: "site",
          styles: [
            css,
            spacingSeatCss,
            accordionCss,
            accordionItemCss,
            richChoicesCss,
            labelCss,
            beforeCss,
            fixtureCss,
            ".nested-shell {display:flow-root}",
          ],
          body: tiers
            .map(
              (tier) =>
                `<section class="ds ${tier}">${phases(
                  (phase) => `
                <div id="${tier}-${phase}-isolated-shell" class="nested-shell" style="--_text-seat-inset:0px">
                  ${text(`${tier}-${phase}-isolated-helper`, "span", 'class="ds field-label spacing-text-seat text-test"')}
                  ${text(`${tier}-${phase}-isolated-prose`, "p", 'class="p text-test"')}
                </div>
                <div class="ds accordion"><details class="ds accordion-item">
                  <summary id="${tier}-${phase}-nested-header-shell" class="header"><span class="chevron"></span><span class="heading">
                    ${text(`${tier}-${phase}-header-helper`, "span", 'class="ds field-label spacing-text-seat text-test"')}
                  </span></summary><div class="content editorial"></div>
                </details></div>
                <fieldset class="ds form-rich-choices"><div class="ds option"><input type="radio" id="${tier}-${phase}-nested-input"/>
                  <label id="${tier}-${phase}-nested-card-shell" class="ds p stroke-paint stroke" for="${tier}-${phase}-nested-input">
                    ${text(`${tier}-${phase}-card-helper`, "span", 'class="ds field-label spacing-text-seat text-test"')}
                  </label>
                </div></fieldset>`,
                )}</section>`,
            )
            .join(""),
        });
        for (const tier of tiers) {
          for (const role of [
            "isolated-helper",
            "isolated-prose",
            "header-helper",
            "card-helper",
          ])
            changed(doc, tier, role, 0);
          for (const shell of [
            "isolated-shell",
            "nested-header-shell",
            "nested-card-shell",
          ]) {
            const occupied = (phase: string): number => {
              const node = doc.getElementById(`${tier}-${phase}-${shell}`);
              if (!node) throw new Error(`missing ${shell}`);
              return (
                node.getBoundingClientRect().height +
                number(computed(doc, node).marginBlockEnd)
              );
            };
            expect(
              occupied("adopted"),
              `${tier} ${shell} has no second seat or closure`,
            ).toBeCloseTo(occupied("before"), 2);
          }
        }
      }
    },
  );
});
