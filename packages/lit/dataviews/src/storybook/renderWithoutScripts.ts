import { html, type TemplateResult } from "lit";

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
  disabled: "allow-same-origin",
  // The frame may run scripts, and holds none.
  waiting: "allow-same-origin allow-scripts",
};

/**
 * Draw a server's markup before any script runs: in a frame whose document
 * holds no script, so no element in it is ever defined and each declarative
 * shadow root stays as the server sent it. The frame takes this page's
 * stylesheets and its colour scheme. Story-only.
 *
 * Storybook's accessibility addon looks inside no frame, whatever its sandbox
 * allows, and passes the story. The `frames` project of
 * `testing/playwright.config.ts` checks the page the frame holds.
 *
 * @param markup - What the server sent for the page.
 * @param title - The frame's name, and its document's.
 * @param scripting - What the frame's browser says of scripting: off, by
 * default, or on with nothing started yet.
 * @returns The frame.
 */
export default function renderWithoutScripts(
  markup: string,
  title: string,
  scripting: Scripting = "disabled",
): TemplateResult {
  const page = `<!doctype html>
<html class="${document.documentElement.className}" lang="en">
  <head><title>${spellText(title)}</title>${spellPageStyles()}</head>
  <body style="margin: 0; padding: 0"><div class="app">${markup}</div></body>
</html>`;
  return html`<iframe
    title=${title}
    sandbox=${SANDBOX[scripting]}
    style="display: block; inline-size: 100%; border: 0"
    srcdoc=${page}
    @load=${({ target }: Event) => {
      const frame = target as HTMLIFrameElement;
      const height = frame.contentDocument?.documentElement.scrollHeight;
      if (height !== undefined) {
        frame.style.blockSize = `${height}px`;
      }
    }}
  ></iframe>`;
}
