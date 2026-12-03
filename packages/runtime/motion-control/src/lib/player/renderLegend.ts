import { SYMBOLS } from "../cast/index.js";
import { ARC_SVG, POINTER_SVG } from "./constants.js";

/** One specimen of each symbol, as it looks at a telling moment of its interaction. */
const SPECIMENS: Record<keyof typeof SYMBOLS, string> = {
  tap: '<div class="mo-touch down" style="left: 50%; top: 50%"></div><div class="mo-ring" style="left: 50%; top: 50%; transform: translate(-50%,-50%) scale(1.5); opacity: .5"></div>',
  hold: `<div class="mo-touch down" style="left: 50%; top: 50%">${ARC_SVG.replace("0 100", "70 100")}</div>`,
  slide:
    '<div class="mo-tail" style="left: 22px; top: 50%; width: 30px"></div><div class="mo-touch down" style="left: 22px; top: 50%"></div>',
  drag: '<div class="mo-tail v" style="left: 50%; top: 18px; height: 28px"></div><div class="mo-touch down" style="left: 50%; top: 18px"></div>',
  move: POINTER_SVG,
  click: `${POINTER_SVG}<div class="mo-ring sm" style="left: 15px; top: 13px; opacity: .9"></div>`,
  wheel: `${POINTER_SVG}<div class="mo-wheel" style="left: 38px; top: 26px"><i></i></div>`,
  key: '<div class="mo-key" style="position: static">Enter</div>',
  type: '<div class="mo-key mo-typing" style="position: static">abc</div>',
};

/**
 * Fills an element with the legend: one specimen of each symbol, with its name and what it stands for.
 *
 * @param into - The element to fill.
 * @note Impure: it replaces the content of the element.
 */
export default function renderLegend(into: HTMLElement): void {
  into.classList.add("mo-legend");
  into.innerHTML = Object.entries(SYMBOLS)
    .map(
      ([kind, [name, what]]) =>
        `<div class="mo-spec"><div class="mo-spec-box">${SPECIMENS[kind as keyof typeof SYMBOLS]}</div><p><span class="mo-spec-name">${name}</span><br><span class="mo-spec-what">${what}</span></p></div>`,
    )
    .join("");
}
