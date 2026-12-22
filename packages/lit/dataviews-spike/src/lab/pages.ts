import { html, type TemplateResult } from "lit";
import { createItems } from "./lab.js";

const root = (id: string, content: unknown): TemplateResult =>
  html`<ds-data-views id=${id} .provider=${createItems(id)}>${content}</ds-data-views>`;
const part = html`<lab-part></lab-part>`;

const row = (name: string): string =>
  `<tr><td>${name}</td><td>${name} value</td></tr>`;

const settingsColumns = [{ field: "id", header: "Id" }];

/** Pages that ask one question each; the strings are plain markup. */
const labPages: Readonly<Record<string, (() => TemplateResult) | string>> = {
  "/lab/empty": "",
  "/early/empty": "",
  "/early/settings": () =>
    html`<ds-data-table id="one" settings label="Items" .provider=${createItems("a")} .columns=${settingsColumns}></ds-data-table>`,
  "/lab/roots": () =>
    html`${root("a", html`${part}<lab-wrapper></lab-wrapper>${root("b", part)}`)}${root("c", part)}`,
  "/lab/ungated": () =>
    root(
      "a",
      html`<lab-ungated></lab-ungated><lab-ungated placeholder></lab-ungated>`,
    ),
  // Question 1: what the parser makes of custom elements inside a table.
  "/lab/rows": `
<table id="native"><tbody>${row("one")}${row("two")}</tbody></table>
<div id="light"><table id="row-elements"><tbody><lab-row><td>one</td><td>one value</td></lab-row></tbody></table></div>
<div id="shadow"><template shadowrootmode="open"><table><tbody><lab-row><template shadowrootmode="open"><td>one</td></template></lab-row></tbody></table></template></div>
<div role="table" aria-label="aria"><lab-aria-row role="row"><template shadowrootmode="open"><span role="cell">one</span><span role="cell">one value</span></template></lab-aria-row></div>`,
  // Question 2: ids and forms across two roots, and within one.
  "/lab/ids": `
<div id="controls"><template shadowrootmode="open">
 <label for="across-input">Across</label><p id="hint">Hint</p>
 <form id="across-form" method="get" action="/lab/empty"><button>Send</button></form>
 <button id="across-popover-button" popovertarget="across-popover">Open across</button>
</template></div>
<div id="fields"><template shadowrootmode="open">
 <input id="across-input" name="across" value="1" aria-describedby="hint" form="across-form">
 <div id="across-popover" popover>Across popover</div>
</template></div>
<div id="together"><template shadowrootmode="open">
 <label for="within-input">Within</label><p id="within-hint">Within hint</p>
 <form id="within-form" method="get" action="/lab/empty"><button>Send within</button></form>
 <input id="within-input" name="within" value="1" aria-describedby="within-hint" form="within-form">
 <button popovertarget="within-popover">Open within</button><div id="within-popover" popover>Within popover</div>
</template></div>`,
};

export default labPages;
