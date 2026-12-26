import { html, LitElement } from "lit";
import { describe, expect, it, vi } from "vitest";
import {
  drawPage,
  RESETS,
  resetForm,
  settlePage,
} from "../../../../testing/index.js";
import renderValue from "../forms/renderValue.js";
import FormResetController from "./FormResetController.js";

const clear = vi.fn();

/** Two forms, one of them followed; what the field shows never changes. */
class WithForms extends LitElement {
  readonly reset = new FormResetController(
    this,
    (form) => form.id === "followed",
    clear,
  );

  override performUpdate(): void {
    super.performUpdate();
  }

  protected override render() {
    return html`${["followed", "other"].map(
      (id) =>
        html`<form id=${id}><input .value=${renderValue("applied")} /></form>`,
    )}`;
  }
}
customElements.define("test-with-forms", WithForms);

const draw = () => {
  clear.mockClear();
  const page = drawPage(html`<test-with-forms></test-with-forms>`);
  const host = page.querySelector<WithForms>("test-with-forms");
  const [followed, other] = [
    ...(host?.shadowRoot?.querySelectorAll("form") ?? []),
  ];
  if (host === null || followed === undefined || other === undefined) {
    throw new Error("expected the two forms");
  }
  return { host, followed, other, page };
};

describe("FormResetController", () => {
  it.each(RESETS)(
    "clears once after %s, with the controls emptied by then, and draws them again",
    async (by) => {
      const { followed } = draw();
      const input = followed.querySelector("input");
      let held: string | undefined;
      clear.mockImplementationOnce(() => {
        held = input?.value;
      });

      await resetForm(followed, by);

      expect(clear).toHaveBeenCalledExactlyOnceWith(followed);
      expect(held).toBe("");
      expect(input?.value).toBe("applied");
    },
  );

  it("follows no other form", async () => {
    const { other } = draw();

    await resetForm(other, "a script");

    expect(clear).not.toHaveBeenCalled();
  });

  it.each(RESETS)(
    "changes nothing where the last to hear of %s prevents it",
    async (by) => {
      const { followed, host } = draw();
      host.shadowRoot?.addEventListener("reset", (event) =>
        event.preventDefault(),
      );

      await resetForm(followed, by);

      expect(clear).not.toHaveBeenCalled();
    },
  );

  it("drops a reset as its host leaves, and hears of the next once it is back", async () => {
    const { followed, host, page } = draw();
    followed.reset();
    host.remove();
    await settlePage(page);
    expect(clear).not.toHaveBeenCalled();

    page.append(host);
    await resetForm(followed, "a script");

    expect(clear).toHaveBeenCalledOnce();
  });

  it("follows a form around its host, in the tree the host was last put in", async () => {
    const { host, page } = draw();
    const around = document.createElement("form");
    around.id = "followed";
    page.append(around);
    around.append(host);

    await resetForm(around, "a script");
    expect(clear).toHaveBeenCalledExactlyOnceWith(around);

    const other = document.createElement("div");
    page.append(other);
    other.attachShadow({ mode: "open" }).append(host);
    await resetForm(around, "a script");
    expect(clear).toHaveBeenCalledOnce();
  });
});
