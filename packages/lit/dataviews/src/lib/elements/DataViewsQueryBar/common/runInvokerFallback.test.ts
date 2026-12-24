import { standInDialogs } from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import runInvokerFallback from "./runInvokerFallback.js";

describe("runInvokerFallback", () => {
  it("runs the button's command on the dialog it names in its own tree, where the browser does not", () => {
    standInDialogs();
    const host = document.body.appendChild(document.createElement("div"));
    const root = host.attachShadow({ mode: "open" });
    root.append(
      ...drawTemplate(
        html`<button commandfor="sheet" command="show-modal" @click=${runInvokerFallback}></button
          ><dialog id="sheet"
            ><button commandfor="sheet" command="close" @click=${runInvokerFallback}></button
          ></dialog>`,
      ).children,
    );
    const dialog = root.querySelector("dialog");
    const [show, close] = root.querySelectorAll("button");

    show?.click();
    expect(dialog?.open).toBe(true);
    close?.click();
    expect(dialog?.open).toBe(false);
    host.remove();
  });
});
