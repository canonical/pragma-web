import spacingSeatCss from "@canonical/styles/spacing-seat.css?inline";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import navItemCss from "../../../react/ds-app/src/lib/SideNavigation/common/Item/styles.css?inline";
import navCss from "../../../react/ds-app/src/lib/SideNavigation/styles.css?inline";
import accordionItemCss from "../../../react/ds-global/src/lib/component/Accordion/common/Item/styles.css?inline";
import accordionCss from "../../../react/ds-global/src/lib/component/Accordion/styles.css?inline";
import wrapperCss from "../../../react/ds-global-form/src/lib/common/Wrapper/styles.css?inline";
import toggleCss from "../../../react/ds-global-form/src/lib/common/Wrapper/ToggleWrapper.css?inline";
import choicesCss from "../../../react/ds-global-form/src/lib/component/ChoicesField/styles.css?inline";
import richChoicesCss from "../../../react/ds-global-form/src/lib/component/RichChoicesField/styles.css?inline";
import checkboxCss from "../../../react/ds-global-form/src/lib/subcomponent/CheckboxInput/styles.css?inline";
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
// Size and line height determine eligibility for the root-size text layout.
const roles = {
  site: {
    p: [16, 24, true],
    h1: [42, 48, false],
    h2: [42, 48, false],
    h3: [24, 32, false],
    h4: [24, 32, false],
    h5: [16, 24, true],
    h6: [16, 24, true],
  },
  docs: {
    p: [14, 20, true],
    h1: [32, 40, false],
    h2: [32, 40, false],
    h3: [24, 32, false],
    h4: [24, 32, false],
    h5: [18, 24, false],
    h6: [18, 24, false],
  },
  app: {
    p: [14, 20, true],
    h1: [24, 32, false],
    h2: [24, 32, false],
    h3: [18, 24, false],
    h4: [18, 24, false],
    h5: [14, 20, true],
    h6: [14, 20, true],
  },
} as const;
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
  if (!element) throw new Error(`missing text owner ${id}`);
  const css = computed(doc, element);
  const marker = element.querySelector("i");
  if (!marker) throw new Error(`missing baseline marker ${id}`);
  const rect = element.getBoundingClientRect();
  return {
    font: number(css.fontSize),
    line: number(css.lineHeight),
    start: number(css.paddingBlockStart),
    end: number(css.marginBlockEnd),
    occupied: rect.height + number(css.marginBlockEnd),
    baseline: marker.getBoundingClientRect().top - rect.top,
  };
};
const text = (id: string, tag: string, attributes = "") =>
  `<${tag} id="${id}" ${attributes}>Text<i></i></${tag}>`;
const changed = (doc: Document, tier: Tier, role: string, inset: number) => {
  const before = metrics(doc, `${tier}-before-${role}`);
  const adopted = metrics(doc, `${tier}-adopted-${role}`);
  expect(adopted.start - before.start, `${tier} ${role} start`).toBeCloseTo(
    inset,
    2,
  );
  expect(adopted.end - before.end, `${tier} ${role} end`).toBeCloseTo(inset, 2);
  expect(
    adopted.occupied - before.occupied,
    `${tier} ${role} occupied`,
  ).toBeCloseTo(2 * inset, 2);
  expect(
    adopted.baseline - before.baseline,
    `${tier} ${role} baseline`,
  ).toBeCloseTo(inset, 2);
  return { before, adopted };
};

describe("root-size text seating", () => {
  for (const [entry, css] of [
    ["page", PRAGMA_CSS],
    ["confined island", MIXED_PRAGMA_CSS],
  ] as const) {
    it.each([16, 20])(
      `pins tier roles and used-font eligibility in the ${entry} at %spx rem`,
      async (rootSize) => {
        const scale = rootSize / 16;
        const doc = await render({
          root: "site",
          styles: [
            css,
            spacingSeatCss,
            beforeCss,
            fixtureCss,
            `html {font-size:${rootSize}px}`,
          ],
          body: tiers
            .map(
              (tier) =>
                `<section class="ds ${tier}">${["before", "adopted"]
                  .map(
                    (phase) => `<div class="${phase}">${Object.keys(roles[tier])
                      .map((tag) =>
                        text(
                          `${tier}-${phase}-${tag}`,
                          tag,
                          'class="text-test"',
                        ),
                      )
                      .join("")}
        ${text(`${tier}-${phase}-larger`, "p", 'class="text-test" style="font-size:24px"')}
        ${text(`${tier}-${phase}-root-heading`, "h3", 'class="text-test" style="font-size:var(--ds-typography-body-font-size)"')}
        ${text(`${tier}-${phase}-missing-input`, "p", 'class="text-test" style="--font-size:initial;font-size:var(--ds-typography-body-font-size)"')}
        ${text(`${tier}-${phase}-near-larger`, "p", 'class="text-test" style="font-size:calc(var(--ds-typography-body-font-size) + 0.015625px)"')}
        ${text(`${tier}-${phase}-near-smaller`, "p", 'class="text-test" style="font-size:calc(var(--ds-typography-body-font-size) - 0.015625px)"')}
        ${text(`${tier}-${phase}-helper`, "div", 'class="ds spacing-text-seat text-test"')}
        ${text(`${tier}-${phase}-larger-helper`, "div", 'class="ds spacing-text-seat text-test" style="font-size:24px"')}
        <div role="table"><div role="row"><div role="cell" style="--_density-inset-control-block:19px">${text(`${tier}-${phase}-cell`, "p", 'class="text-test"')}</div></div></div>
        </div>`,
                  )
                  .join("")}</section>`,
            )
            .join(""),
        });
        for (const tier of tiers) {
          const inset = (tier === "site" ? 0 : 4) * scale;
          for (const [role, [font, line, seated]] of Object.entries(
            roles[tier],
          )) {
            const { before, adopted } = changed(
              doc,
              tier,
              role,
              seated ? inset : 0,
            );
            for (const measured of [before, adopted]) {
              expect(measured.font, `${tier} ${role} font`).toBeCloseTo(
                font * scale,
                3,
              );
              expect(measured.line, `${tier} ${role} line`).toBeCloseTo(
                line * scale,
                3,
              );
            }
          }
          for (const role of [
            "root-heading",
            "missing-input",
            "helper",
            "cell",
          ])
            changed(doc, tier, role, inset);
          for (const role of [
            "larger",
            "larger-helper",
            "near-larger",
            "near-smaller",
          ])
            changed(doc, tier, role, 0);
          const missing = metrics(doc, `${tier}-adopted-missing-input`);
          const body = metrics(doc, `${tier}-adopted-p`);
          expect(
            missing.start,
            `${tier} missing --font-size keeps cap nudge`,
          ).toBeCloseTo(body.start, 3);
          expect(missing.start).toBeGreaterThan(inset);
          expect(metrics(doc, `${tier}-adopted-larger`).font).toBeCloseTo(
            24,
            3,
          );
          expect(metrics(doc, `${tier}-adopted-root-heading`).font).toBeCloseTo(
            (tier === "site" ? 16 : 14) * scale,
            3,
          );
        }
      },
    );
  }

  it.each(["app", "docs", "site"] as const)(
    "pins root and nested h6 sizes when html itself is %s",
    async (root) => {
      for (const css of [PRAGMA_CSS, MIXED_PRAGMA_CSS]) {
        const doc = await render({
          root,
          styles: [css],
          body: `<h6 class="ds" id="root">Root</h6><section class="site"><h6 class="ds" id="site">Site</h6><section class="docs"><h6 class="ds" id="docs">Docs</h6><section class="app"><h6 class="ds" id="app">App</h6></section></section></section>`,
        });
        for (const [id, tier] of [
          ["root", root],
          ["site", "site"],
          ["docs", "docs"],
          ["app", "app"],
        ] as const) {
          expect(
            number(computed(doc, id).fontSize),
            `${root} ${id} h6 size`,
          ).toBe(roles[tier].h6[0]);
        }
      }
    },
  );

  it.each(["4.56", "4.61"] as const)(
    "restores both text-seat edges across the Vanilla %s important margin rule",
    async (version) => {
      const spec = mixedPage(version, {
        root: "app comfortable light",
        body: ["before", "adopted"]
          .map(
            (phase) =>
              `<div class="${phase}"><div class="p-content-card__author-and-date">${text(`app-${phase}-boundary-p`, "p", 'class="ds p text-test"')}</div><fieldset class="ds form-rich-choices"><div class="ds option p-content-card__author-and-date"><label id="app-${phase}-boundary-card" class="ds p stroke-paint stroke text-test">Text<i></i></label></div></fieldset></div>`,
          )
          .join(""),
      });
      spec.styles.push(richChoicesCss, beforeCss, fixtureCss);
      const doc = await render(spec);
      const body = changed(doc, "app", "boundary-p", 4);
      expect(body.adopted.occupied).toBeCloseTo(32, 2);
      const card = changed(doc, "app", "boundary-card", 0);
      expect(card.adopted.occupied).toBeCloseTo(48, 2);
    },
  );

  it.each(["h3", "h6", "p"] as const)(
    "keeps the Accordion header shell unseated around an embedded %s",
    async (tag) => {
      const doc = await render({
        root: "site",
        styles: [
          PRAGMA_CSS,
          accordionCss,
          accordionItemCss,
          beforeCss,
          fixtureCss,
        ],
        body: tiers
          .map(
            (tier) =>
              `<section class="${tier}">${["before", "adopted"].map((phase) => `<div class="${phase} ds accordion"><details class="ds accordion-item"><summary id="${tier}-${phase}-shell" class="header"><span class="chevron"></span><span class="heading">${text(`${tier}-${phase}-embedded`, tag, 'class="text-test"')}</span></summary><div class="content editorial"></div></details></div>`).join("")}</section>`,
          )
          .join(""),
      });
      for (const tier of tiers) {
        const before = metrics(doc, `${tier}-before-embedded`);
        const adopted = metrics(doc, `${tier}-adopted-embedded`);
        expect(
          adopted.start - before.start,
          `${tier} ${tag} header start`,
        ).toBeCloseTo(0, 2);
        expect(
          adopted.end - before.end,
          `${tier} ${tag} header end`,
        ).toBeCloseTo(0, 2);
        const oldShell = doc.getElementById(`${tier}-before-shell`);
        const newShell = doc.getElementById(`${tier}-adopted-shell`);
        if (!oldShell || !newShell)
          throw new Error("missing actual Accordion header shell");
        expect(
          newShell.getBoundingClientRect().height -
            oldShell.getBoundingClientRect().height,
          `${tier} ${tag} header closure`,
        ).toBeCloseTo(0, 2);
      }
    },
  );

  it.each(["none", "active"] as const)(
    "inherits one chrome opt-out through nested text helpers in forced colors %s",
    async (forcedColors) => {
      await emulate({ forcedColors });
      for (const css of [PRAGMA_CSS, MIXED_PRAGMA_CSS]) {
        for (const rootSize of [16, 20]) {
          const scale = rootSize / 16;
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
              `html {font-size:${rootSize}px} .nested-shell {display:flow-root}`,
            ],
            body: tiers
              .map(
                (tier) =>
                  `<section class="ds ${tier}">${["before", "adopted"]
                    .map(
                      (phase) => `
              <div class="${phase}">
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
                </div></fieldset>
              </div>`,
                    )
                    .join("")}</section>`,
              )
              .join(""),
          });
          for (const tier of tiers) {
            for (const role of [
              "isolated-helper",
              "isolated-prose",
              "header-helper",
              "card-helper",
            ]) {
              const result = changed(doc, tier, role, 0);
              expect(
                result.before.occupied,
                `${tier} ${role} original closure`,
              ).toBeCloseTo((tier === "site" ? 40 : 24) * scale, 2);
              expect(
                result.adopted.occupied,
                `${tier} ${role} unseated closure`,
              ).toBeCloseTo((tier === "site" ? 40 : 24) * scale, 2);
            }
            for (const shell of [
              "isolated-shell",
              "nested-header-shell",
              "nested-card-shell",
            ]) {
              const oldShell = doc.getElementById(`${tier}-before-${shell}`);
              const newShell = doc.getElementById(`${tier}-adopted-${shell}`);
              if (!oldShell || !newShell) throw new Error(`missing ${shell}`);
              const oldOccupied =
                oldShell.getBoundingClientRect().height +
                number(computed(doc, oldShell).marginBlockEnd);
              const newOccupied =
                newShell.getBoundingClientRect().height +
                number(computed(doc, newShell).marginBlockEnd);
              expect(
                newOccupied,
                `${tier} ${shell} has no second seat or closure`,
              ).toBeCloseTo(oldOccupied, 2);
            }
          }
        }
      }
    },
  );

  it.each([16, 20])(
    "closes the seated label against its control at %spx rem",
    async (rootSize) => {
      const scale = rootSize / 16;
      for (const css of [PRAGMA_CSS, MIXED_PRAGMA_CSS]) {
        const doc = await render({
          root: "site",
          styles: [
            css,
            wrapperCss,
            labelCss,
            beforeCss,
            fixtureCss,
            `html {font-size:${rootSize}px} .before .ds.field {row-gap:var(--ds-spacing-item-block)}`,
          ],
          body: tiers
            .map(
              (tier) =>
                `<section class="ds ${tier}">${["before", "adopted"]
                  .map(
                    (phase) => `
            <form class="${phase} ds form"><div id="${tier}-${phase}-stacked-field" class="ds field" style="grid-template-columns:1fr">
              <label id="${tier}-${phase}-stacked-label" class="ds field-label spacing-text-seat text-test" for="${tier}-${phase}-stacked-input">Label<i></i></label>
              <div class="payload"><div id="${tier}-${phase}-stacked-control" class="ds input text chrome spacing-control-seat stroke-paint stroke-paint-overlay stroke-block-end focus-within"><input id="${tier}-${phase}-stacked-input" value="Value"/></div></div>
            </div></form>`,
                  )
                  .join("")}</section>`,
            )
            .join(""),
        });
        for (const tier of tiers) {
          const inset = (tier === "site" ? 0 : 4) * scale;
          const label = changed(doc, tier, "stacked-label", inset);
          expect(label.before.occupied, `${tier} old label seat`).toBeCloseTo(
            (tier === "site" ? 40 : 24) * scale,
            2,
          );
          expect(
            label.adopted.occupied,
            `${tier} adopted label seat`,
          ).toBeCloseTo((tier === "site" ? 40 : 32) * scale, 2);
          const readings = ["before", "adopted"].map((phase) => {
            const field = doc.getElementById(`${tier}-${phase}-stacked-field`);
            const owner = doc.getElementById(`${tier}-${phase}-stacked-label`);
            const control = doc.getElementById(
              `${tier}-${phase}-stacked-control`,
            );
            if (!field || !owner || !control)
              throw new Error("missing actual stacked field owner");
            const ownerTop = owner.getBoundingClientRect().top;
            const ownerMetrics = metrics(doc, `${tier}-${phase}-stacked-label`);
            return {
              gap: number(computed(doc, field).rowGap),
              controlTop: control.getBoundingClientRect().top - ownerTop,
              baselineToControl:
                control.getBoundingClientRect().top -
                ownerTop -
                ownerMetrics.baseline,
            };
          });
          expect(readings[0].gap, `${tier} original item gap`).toBeCloseTo(
            (tier === "site" ? 8 : 4) * scale,
            2,
          );
          expect(readings[1].gap, `${tier} adopted field gap`).toBe(0);
          expect(
            readings[0].controlTop,
            `${tier} original label to control`,
          ).toBeCloseTo((tier === "site" ? 48 : 28) * scale, 2);
          expect(
            readings[1].controlTop,
            `${tier} adopted label to control`,
          ).toBeCloseTo((tier === "site" ? 40 : 32) * scale, 2);
          expect(
            readings[1].baselineToControl,
            `${tier} label baseline to control follows the new seat and gap`,
          ).toBeCloseTo(
            readings[0].baselineToControl + inset - readings[0].gap,
            2,
          );
        }
      }
    },
  );

  it.each(["text", "toggle", "side-by-side", "choices"] as const)(
    "keeps the field and group row relationships for %s",
    async (variant) => {
      const isToggle = variant === "toggle";
      const isChoice = variant === "choices";
      const isSideBySide = variant === "side-by-side";
      const doc = await render({
        root: "site",
        styles: [
          PRAGMA_CSS,
          wrapperCss,
          labelCss,
          toggleCss,
          checkboxCss,
          choicesCss,
          fixtureCss,
        ],
        body: tiers
          .map((tier) => {
            const heading = text(
              `${tier}-label`,
              isToggle || isChoice ? "span" : "label",
              'class="ds field-label spacing-text-seat text-test"',
            );
            const control = isToggle
              ? '<div class="ds field-toggle-control spacing-text-seat"><input class="ds form-checkbox" type="checkbox"/><label class="ds field-label field-toggle-inline-label">Toggle</label></div>'
              : isChoice
                ? '<fieldset class="ds form-choices stacked"><div class="ds option spacing-text-seat">One</div><div class="ds option spacing-text-seat">Two</div></fieldset>'
                : '<div class="ds input text chrome spacing-control-seat"><input value="Value"/></div>';
            const help = '<p class="ds field-description p">Description</p>';
            const error = '<p class="ds field-error p">Error</p>';
            const columns = isSideBySide
              ? "grid-template-columns:1fr 1fr;--form-label-columns:1;--form-payload-columns:2"
              : "grid-template-columns:1fr";
            return `<section class="${tier}"><form class="ds form"><div id="${tier}-field" class="ds field${isToggle ? " field-toggle" : ""}" style="${columns}">
              ${heading}${isToggle ? control : ""}<div class="payload">${isToggle ? help : isChoice ? control + help : help + control}${error}</div>
            </div><div class="ds field">Next field</div></form>${isChoice ? `<div id="${tier}-reference" class="ds input text chrome spacing-control-seat"><input value="Value"/></div>` : ""}</section>`;
          })
          .join(""),
      });
      for (const tier of tiers) {
        const field = doc.getElementById(`${tier}-field`);
        const label = doc.getElementById(`${tier}-label`);
        const payload = field?.querySelector(":scope > .payload");
        const form = field?.parentElement;
        const nextField = field?.nextElementSibling;
        if (!field || !label || !payload || !form || !nextField)
          throw new Error("missing field composition");
        expect(number(computed(doc, field).rowGap)).toBe(0);
        expect(number(computed(doc, payload).rowGap)).toBe(0);
        expect(number(computed(doc, form).rowGap)).toBe(
          tier === "site" ? 24 : 20,
        );
        expect(
          nextField.getBoundingClientRect().top -
            field.getBoundingClientRect().bottom,
        ).toBeCloseTo(number(computed(doc, form).rowGap), 2);

        const parts = Array.from(payload.children);
        if (isToggle) {
          const control = field.querySelector(":scope > .field-toggle-control");
          if (!control) throw new Error("missing direct-child toggle control");
          parts.unshift(control);
        }
        if (!isSideBySide) parts.unshift(label);
        const fieldGaps = parts.slice(1).map((next, index) => {
          const previous = parts[index];
          return (
            next.getBoundingClientRect().top -
            previous.getBoundingClientRect().bottom -
            number(computed(doc, previous).marginBlockEnd)
          );
        });
        fieldGaps.forEach((gap, index) => {
          expect(gap, `${tier} ${variant} gap ${index + 1}`).toBeCloseTo(0, 2);
        });

        if (isChoice) {
          const options = payload.querySelector(".form-choices");
          if (!options) throw new Error("missing choice list");
          expect(number(computed(doc, options).rowGap)).toBe(0);
          const reference = doc.getElementById(`${tier}-reference`);
          if (!reference) throw new Error("missing reference text input");
          const seat =
            reference.getBoundingClientRect().height +
            number(computed(doc, reference).marginBlockEnd);
          const [one, two] = Array.from(options.children);
          expect(
            two.getBoundingClientRect().top -
              one.getBoundingClientRect().bottom -
              number(computed(doc, one).marginBlockEnd),
          ).toBeCloseTo(0, 2);
          expect(
            two.getBoundingClientRect().top - one.getBoundingClientRect().top,
          ).toBeCloseTo(seat, 2);
        }

        if (isToggle) {
          field.style.setProperty("--form-field-label-gap", "12px");
          field.style.setProperty("--form-field-label-description-gap", "9px");
          expect(computed(doc, field).rowGap).toBe("0px");
          payload.remove();
          expect(computed(doc, field).rowGap).toBe("0px");
        } else {
          field.style.setProperty("--form-field-label-gap", "12px");
          expect(computed(doc, field).rowGap).toBe("12px");
          if (!isChoice) {
            field.style.setProperty(
              "--form-field-label-description-gap",
              "9px",
            );
            expect(computed(doc, field).rowGap).toBe("9px");
          }
        }
      }
    },
  );

  it.each(["none", "active"] as const)(
    "keeps RichChoices card construction unseated in forced colors %s",
    async (forcedColors) => {
      await emulate({ forcedColors });
      const doc = await render({
        root: "site",
        styles: [PRAGMA_CSS, richChoicesCss, beforeCss, fixtureCss],
        body: tiers
          .map(
            (tier) =>
              `<section class="${tier}">${["before", "adopted"].map((phase) => `<div class="${phase}"><fieldset class="ds form-rich-choices"><div class="ds option"><input type="radio" id="${tier}-${phase}-input"/><label id="${tier}-${phase}-card" class="ds p stroke-paint stroke text-test" for="${tier}-${phase}-input">Text<i></i></label></div></fieldset></div>`).join("")}</section>`,
          )
          .join(""),
      });
      for (const tier of tiers) {
        const { before, adopted } = changed(doc, tier, "card", 0);
        const chrome = computed(doc, `${tier}-adopted-card`);
        expect(chrome.borderBlockStartWidth).toBe("0px");
        expect(chrome.outlineStyle).toBe(
          forcedColors === "active" ? "solid" : "none",
        );
        expect(before.occupied, `${tier} original card`).toBeCloseTo(
          tier === "site" ? 72 : 48,
          2,
        );
        expect(adopted.occupied, `${tier} adopted card`).toBeCloseTo(
          tier === "site" ? 72 : 48,
          2,
        );
      }
    },
  );

  it.each(["none", "active"] as const)(
    "paints RichChoices states inside the card in forced colors %s",
    async (forcedColors) => {
      await emulate({ forcedColors, reducedMotion: "reduce" });
      for (const css of [PRAGMA_CSS, MIXED_PRAGMA_CSS]) {
        const doc = await render({
          root: "docs",
          styles: [
            css,
            richChoicesCss,
            ".form-rich-choices { --motion-duration-fast: 0s; }",
          ],
          body: `
            <button id="start">Start</button>
            <fieldset class="ds form-rich-choices">
              <div class="ds option"><input type="radio" id="idle-input" name="idle"><label for="idle-input" id="idle" class="ds p stroke-paint stroke">Idle</label></div>
              <div class="ds option"><input type="radio" id="selected-input" name="selected" checked><label for="selected-input" id="selected" class="ds p stroke-paint stroke">Selected</label></div>
              <div class="ds option"><input type="radio" id="disabled-input" name="disabled" disabled><label for="disabled-input" id="disabled" class="ds p stroke-paint stroke">Disabled</label></div>
              <div class="ds option"><input type="radio" id="disabled-selected-input" name="disabled-selected" checked disabled><label for="disabled-selected-input" id="disabled-selected" class="ds p stroke-paint stroke">Disabled selected</label></div>
            </fieldset>
            <i id="canvas-text" style="color:CanvasText"></i>
            <i id="selection" style="color:SelectedItem"></i>
            <i id="highlight" style="color:Highlight"></i>
            <i id="disabled-text" style="color:GrayText"></i>
          `,
        });
        const read = (id: string) => {
          const label = doc.getElementById(id);
          if (!label || !doc.defaultView)
            throw new Error(`missing ${id} label`);
          const face = computed(doc, label);
          const ring = doc.defaultView.getComputedStyle(label, "::after");
          expect(face.borderBlockStartWidth).toBe("0px");
          expect(
            label.getBoundingClientRect().height + number(face.marginBlockEnd),
          ).toBeCloseTo(48, 2);
          return {
            shadow: face.boxShadow,
            stroke: face.getPropertyValue("--ds-stroke-color"),
            selection: face.getPropertyValue("--ds-selection-slot"),
            focus: face.getPropertyValue("--ds-focus-slot"),
            outline: face.outlineColor,
            outlineWidth: face.outlineWidth,
            outlineOffset: face.outlineOffset,
            color: face.color,
            frame: [ring.borderTopWidth, ring.borderTopColor],
            disabledColor: face.getPropertyValue("--form-input-color-disabled"),
            ring:
              ring.content === "none" || ring.outlineStyle === "none"
                ? null
                : [ring.outlineColor, ring.outlineWidth],
          };
        };
        const idle = read("idle");
        const selected = read("selected");
        const disabled = read("disabled");
        const disabledSelected = read("disabled-selected");
        doc.getElementById("start")?.focus();
        await userEvent.keyboard("{Tab}");
        expect(doc.activeElement?.id).toBe("idle-input");
        expect(doc.activeElement?.matches(":focus-visible")).toBe(true);
        const focused = read("idle");
        await userEvent.keyboard("{Tab}");
        expect(doc.activeElement?.id).toBe("selected-input");
        expect(doc.activeElement?.matches(":focus-visible")).toBe(true);
        const focusedSelected = read("selected");

        const canvasText = computed(doc, "canvas-text").color;
        if (forcedColors === "active") {
          const highlight = computed(doc, "highlight").color;
          expect(idle.outline).toBe(canvasText);
          expect(selected.outline).toBe(computed(doc, "selection").color);
          expect(disabled.outline).toBe(computed(doc, "disabled-text").color);
          expect(idle.outlineWidth).toBe("1px");
          expect(selected.outlineWidth).toBe("1px");
          expect(selected.outlineOffset).toBe("-1px");
          expect(disabled.outlineWidth).toBe("1px");
          expect(disabled.color).toBe(computed(doc, "disabled-text").color);
          expect(disabledSelected.color).toBe(disabled.color);
          expect(disabledSelected.outline).toBe(disabled.outline);
          expect(disabledSelected.outlineWidth).toBe("1px");
          for (const state of [
            idle,
            selected,
            disabled,
            disabledSelected,
            focused,
            focusedSelected,
          ]) {
            expect(state.frame[0]).toBe("0px");
            expect(state.ring).toBeNull();
          }
          for (const state of [focused, focusedSelected]) {
            expect(state.outline).toBe(highlight);
            expect(state.outlineWidth).toBe("2px");
            expect(state.outlineOffset).toBe("-2px");
          }
        } else {
          const outward = (shadow: string) =>
            shadow
              .split(/,(?![^(]*\))/)
              .filter((layer) => !layer.includes("inset"))
              .some((layer) =>
                (layer.match(/-?[\d.]+px/g) ?? []).some(
                  (length) => Number.parseFloat(length) !== 0,
                ),
              );
          for (const state of [idle, selected, disabled, disabledSelected])
            expect(state.frame[0]).toBe("1px");
          expect(
            new Set(
              [idle, selected, disabled, disabledSelected].map(
                (state) => state.frame[1],
              ),
            ).size,
          ).toBe(4);
          expect(idle.shadow).not.toMatch(/inset/);
          expect(selected.stroke).not.toBe(idle.stroke);
          expect(selected.selection).toBe(idle.selection);
          expect(focused.shadow).not.toMatch(/inset/);
          expect(focused.frame[0]).toBe("2px");
          expect(focused.frame[1]).not.toBe(idle.frame[1]);
          expect(focusedSelected.frame).toEqual(focused.frame);
          expect(focusedSelected.shadow).toBe(focused.shadow);
          expect(disabled.selection).toBe(idle.selection);
          expect(disabled.stroke).not.toBe(idle.stroke);
          expect(disabledSelected.stroke).toBe(disabled.disabledColor);
          expect(disabledSelected.stroke).not.toBe(disabled.stroke);
          for (const state of [
            idle,
            focused,
            selected,
            focusedSelected,
            disabled,
            disabledSelected,
          ]) {
            expect(outward(state.shadow)).toBe(false);
          }
        }
        await userEvent.keyboard("{Tab}");
        expect(doc.activeElement?.id).not.toBe("disabled-input");
        expect(doc.activeElement?.id).not.toBe("disabled-selected-input");
      }
    },
  );

  it.each(["none", "active"] as const)(
    "preserves mark gaps and disclosure keylines with the adopted text seat in forced colors %s",
    async (forcedColors) => {
      await emulate({ forcedColors });
      const doc = await render({
        root: "site",
        styles: [
          PRAGMA_CSS,
          spacingSeatCss,
          wrapperCss,
          toggleCss,
          checkboxCss,
          choicesCss,
          accordionCss,
          accordionItemCss,
          navCss,
          navItemCss,
          beforeCss,
          fixtureCss,
          `.proof {width:300px;display:flow-root}.proof .side-navigation-item {width:240px}.proof i{display:inline-block;width:0;height:0}`,
        ],
        body: tiers
          .map(
            (tier) =>
              `<section class="${tier} proof">${["before", "adopted"]
                .map(
                  (phase) => `<div class="${phase}">
      <div class="ds field field-toggle"><div id="${tier}-${phase}-toggle" class="ds field-toggle-control spacing-text-seat"><input type="checkbox" class="ds form-checkbox"/><label class="ds field-label field-toggle-inline-label">Text<i></i></label></div></div>
      <div class="ds accordion"><details class="ds accordion-item" open><summary class="header"><span class="chevron"></span><span class="heading" id="${tier}-${phase}-heading">Heading</span></summary><div class="content editorial"><p id="${tier}-${phase}-content" class="p text-test">Text<i></i></p></div></details></div>
      <ul><li class="ds side-navigation-item"><a class="ds row spacing-control-seat-metrics"><span class="start"></span><span id="${tier}-${phase}-nav" class="ds side-navigation-label spacing-control-seat">Text<i></i></span></a></li></ul>
      </div>`,
                )
                .join("")}</section>`,
          )
          .join(""),
      });
      for (const tier of tiers) {
        const inset = tier === "site" ? 0 : 4;
        changed(doc, tier, "toggle", inset);
        changed(doc, tier, "content", inset);
        const navBefore = metrics(doc, `${tier}-before-nav`);
        const navAfter = metrics(doc, `${tier}-adopted-nav`);
        expect(
          navAfter.occupied,
          `${tier} nav control seat unchanged`,
        ).toBeCloseTo(navBefore.occupied, 2);
        for (const phase of ["before", "adopted"]) {
          const toggle = doc.getElementById(`${tier}-${phase}-toggle`);
          if (!toggle) throw new Error("missing toggle fixture");
          const mark = toggle.querySelector("input");
          const label = toggle.querySelector("label");
          if (!mark || !label) throw new Error("missing actual mark or label");
          expect(
            mark.getBoundingClientRect().width,
            `${tier} body mark size`,
          ).toBeCloseTo(tier === "site" ? 16 : 14, 2);
          expect(
            label.getBoundingClientRect().left -
              mark.getBoundingClientRect().right,
            `${tier} mark gap`,
          ).toBeCloseTo(8, 2);
          const heading = doc.getElementById(`${tier}-${phase}-heading`);
          const content = doc.getElementById(`${tier}-${phase}-content`);
          if (!heading || !content)
            throw new Error("missing actual keyline owner");
          expect(
            content.getBoundingClientRect().left -
              heading.getBoundingClientRect().left,
            `${tier} content keyline`,
          ).toBeCloseTo(0, 2);
        }
      }
    },
  );
});
