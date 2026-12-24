import { html, nothing, type TemplateResult } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import type TooltipController from "./TooltipController.js";

const areaCssClassName = "ds tooltip-area";
// The contrasted surface inverts the tooltip against the page around it.
const componentCssClassName = "ds tooltip contrasted";

/**
 * A private copy of the design system's Tooltip, which has no Lit part yet:
 * what describes a target, shown a moment after the pointer or the keyboard's
 * focus rests on it. The two are drawn apart, so that the message can stand
 * outside what clips or recolours its target.
 *
 * @param tooltips - The state of the tooltips of this shadow root.
 * @param tooltip - Its id among them, its words, and the target they
 * describe, which names the id as its own `aria-describedby`.
 * @returns The target in its area, and the message, for a place where
 * scripts run.
 */
export default function renderTooltip(
  tooltips: TooltipController,
  {
    id,
    message,
    target,
  }: {
    readonly id: string;
    readonly message: string;
    readonly target: TemplateResult;
  },
): { readonly area: TemplateResult; readonly message: TemplateResult } {
  const { placement } = tooltips;
  const isOpen = tooltips.open === id && placement !== undefined;
  const enter = (event: PointerEvent): void => tooltips.enter(id, event);
  return {
    area: html`<span
      class=${areaCssClassName}
      @focusin=${() => tooltips.focus(id)}
      @focusout=${tooltips.blur}
      @pointerdown=${tooltips.press}
      @pointerenter=${enter}
      @pointerleave=${tooltips.leave}
      ><span class="target" aria-describedby=${id}>${target}</span></span
    >`,
    message: html`<div
      id=${id}
      role="tooltip"
      class=${[componentCssClassName, isOpen ? placement.side : undefined]
        .filter(Boolean)
        .join(" ")}
      aria-hidden=${String(!isOpen)}
      style=${
        tooltips.open === id
          ? styleMap({
              top: `${placement?.top ?? 0}px`,
              left: `${placement?.left ?? 0}px`,
              "--tooltip-arrow-offset-left": `${placement?.arrow ?? 0}px`,
            })
          : nothing
      }
      @pointerenter=${enter}
      @pointerleave=${tooltips.leave}
    ><span class="content"><span class="text">${message}</span></span></div>`,
  };
}
