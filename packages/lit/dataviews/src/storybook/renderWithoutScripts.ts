import { html, type TemplateResult } from "lit";
import { guard } from "lit/directives/guard.js";
import followWithinFrame from "./followWithinFrame.js";
import keepFrameInStep from "./keepFrameInStep.js";

/**
 * The page's own stylesheets, for a document of its own: a linked sheet is
 * linked again, so what it refers to is still found beside it, and a sheet
 * written in the page is written again.
 */
const spellPageStyles = (): string =>
  [...document.styleSheets]
    .map((sheet) =>
      sheet.href === null
        ? `<style>${[...sheet.cssRules].map((rule) => rule.cssText).join("\n")}</style>`
        : `<link rel="stylesheet" href="${sheet.href}" />`,
    )
    .join("\n");

/** Spell a text as markup. */
const spellText = (text: string): string =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/**
 * What the frame's browser says of scripting. "disabled" is a browser with
 * scripting off: the stylesheets show a form's submit and hide what waits
 * for scripts. "waiting" is a browser whose scripts have not started yet:
 * the stylesheets show what waits, and nothing in the frame is defined.
 */
type Scripting = "disabled" | "waiting";

const SANDBOX: Readonly<Record<Scripting, string>> = {
  // A frame that may send no form drops a submit before anything hears of it.
  disabled: "allow-same-origin allow-forms",
  // The frame may run scripts, and holds none.
  waiting: "allow-same-origin allow-forms allow-scripts",
};

/** How a story shows its server's page. */
type FrameOptions = {
  /** What the frame's browser says of scripting: off, by default. */
  readonly scripting?: Scripting;
  /**
   * Draws the page at the query a link or a form leads to. Without it a link
   * and a form lead nowhere.
   */
  readonly follow?: (query: string) => Promise<string>;
  /**
   * The least height of the frame, for a page whose popover or dialog takes
   * no room of its own.
   */
  readonly minBlockSize?: string;
};

/** The framed page's body, as the page before scripts would hold it. */
const spellBody = (markup: string): string =>
  `<div class="app">${markup}</div>`;

/**
 * A whole page around a server's markup, with this page's sheets and scheme.
 * It is as high as what it holds, where the sheets would fill the window:
 * the frame reads its size from it.
 */
const spellPage = (markup: string, title: string): string => `<!doctype html>
<html class="${document.documentElement.className}" lang="en" style="block-size: auto">
  <head><title>${spellText(title)}</title>${spellPageStyles()}</head>
  <body style="block-size: auto; margin: 0; padding: 0">${spellBody(markup)}</body>
</html>`;

/**
 * Draw a server's markup before any script runs: in a frame whose document
 * holds no script, so no element in it is ever defined and each declarative
 * shadow root stays as the server sent it. The frame takes this page's
 * stylesheets and its colour scheme, and keeps in step with both. A link
 * followed or a form sent in it shows the page it leads to in the same frame.
 * A browser that runs no script, for which the story was drawn elsewhere,
 * finds the page itself in place of the frame. Story-only.
 *
 * Storybook's accessibility addon looks inside no frame, whatever its sandbox
 * allows, and passes the story. The `frames` project of
 * `testing/playwright.config.ts` checks the page the frame holds.
 *
 * @param markup - What the server sent for the page.
 * @param title - The frame's name, and its document's.
 * @param options - How the frame shows it.
 * @returns The frame.
 */
export default function renderWithoutScripts(
  markup: string,
  title: string,
  { scripting = "disabled", follow, minBlockSize = "0" }: FrameOptions = {},
): TemplateResult {
  const connect = ({ target }: Event): void => {
    const frame = target as HTMLIFrameElement;
    if (frame.contentDocument === null) {
      return;
    }
    keepFrameInStep(frame);
    followWithinFrame(frame.contentDocument, async (query) => {
      if (follow !== undefined) {
        frame.srcdoc = spellPage(await follow(query), title);
      }
    });
  };
  // The page is spelled once for a markup: drawn again for a change of
  // scheme, the frame keeps the page a reader has followed a link to.
  return html`<noscript
      .textContent=${`<style>iframe { display: none; }</style>${spellBody(markup)}`}
    ></noscript
    ><iframe
      title=${title}
      sandbox=${SANDBOX[scripting]}
      style="display: block; inline-size: 100%; min-block-size: ${minBlockSize}; border: 0"
      srcdoc=${guard([markup, title], () => spellPage(markup, title))}
      @load=${connect}
    ></iframe>`;
}
