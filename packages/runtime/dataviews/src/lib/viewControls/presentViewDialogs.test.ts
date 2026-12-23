import { describe, expect, it } from "vitest";
import { buildStoredView } from "../../../testing/index.js";
import { resolveMessages } from "../messages/index.js";
import presentViewDialogs from "./presentViewDialogs.js";
import type { OpenViewDialog } from "./types.js";

const view = buildStoredView({ name: "Failed" });
const messages = resolveMessages();

const stand = (changes: Partial<OpenViewDialog>): OpenViewDialog => ({
  id: "rename",
  viewId: view.id,
  typed: null,
  refusal: null,
  ...changes,
});

describe("presentViewDialogs", () => {
  it("only names a new view while none is open", () => {
    expect(presentViewDialogs(null, null, messages)).toEqual({
      saveAs: {
        id: "save-as",
        title: "Save as a new view",
        submit: "Save view",
        submitId: "submit-save-as",
        open: false,
        name: "",
        refusal: null,
      },
      rename: null,
      remove: null,
    });
  });

  it("starts a rename with the view's name, and asks before deleting it", () => {
    expect(presentViewDialogs(view, stand({}), messages)).toMatchObject({
      saveAs: { open: false, name: "" },
      rename: {
        id: "rename",
        title: 'Rename "Failed"',
        open: true,
        name: "Failed",
      },
      remove: {
        id: "remove",
        title: 'Delete "Failed"? This cannot be undone.',
        submit: "Delete view",
        open: false,
      },
    });
    expect(
      presentViewDialogs(view, stand({ id: "remove" }), messages).remove?.open,
    ).toBe(true);
  });

  it("shows what was typed, and why it was refused, in its own dialog alone", () => {
    const { saveAs, rename } = presentViewDialogs(
      view,
      stand({ typed: "", refusal: "A view needs a name." }),
      messages,
    );
    expect(rename).toMatchObject({ name: "", refusal: "A view needs a name." });
    expect(saveAs).toMatchObject({ name: "", refusal: null });
  });
});
