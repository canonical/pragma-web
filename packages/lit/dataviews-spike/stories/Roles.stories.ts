/**
 * Whether role queries reach into shadow roots with the tools Storybook uses.
 * Run by hand from a folder whose `node_modules` is `packages/lit/desk`'s:
 * the spike does not depend on Storybook. Not type-checked.
 */
import { html, LitElement } from "lit";
import { expect, userEvent, within } from "storybook/test";

class Table extends LitElement {
  static properties = { sorted: { state: true }, label: {} };
  declare sorted: boolean;
  declare label: string;
  constructor() {
    super();
    this.sorted = false;
    this.label = "Machines";
  }
  render() {
    return html`<table aria-label=${this.label}><tr><th aria-sort=${this.sorted ? "ascending" : "none"}><button @click=${() => {
      this.sorted = true;
    }}>Host</button></th></tr></table>
      <label>Search <input></label><x-story-bar></x-story-bar>`;
  }
}
class Bar extends LitElement {
  render() {
    return html`<nav aria-label="Pages"><button>Next</button></nav>`;
  }
}
customElements.define("x-story-table", Table);
customElements.define("x-story-bar", Bar);
export default {
  title: "Roles",
  render: () => html`<x-story-table></x-story-table>`,
};

const settle = async (canvasElement: HTMLElement) => {
  const table = canvasElement.querySelector("x-story-table") as Table;
  await table.updateComplete;
  await (table.shadowRoot!.querySelector("x-story-bar") as Bar).updateComplete;
  return table;
};
/** React's play as it is. */
export const AsWritten = {
  play: async ({ canvasElement, canvas }: any) => {
    await settle(canvasElement);
    await canvas.findByRole("button", { name: "Host" });
  },
};
/** The same queries, asked of one known root. */
export const OneRoot = {
  play: async ({ canvasElement }: any) => {
    const table = await settle(canvasElement);
    const view = within(table.shadowRoot as unknown as HTMLElement);
    await userEvent.click(await view.findByRole("button", { name: "Host" }));
    await view.findByRole("columnheader", {
      name: "Host",
      sort: undefined,
    } as any);
    await expect(view.getByRole("columnheader")).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
  },
};
export const NextRoot = {
  play: async ({ canvasElement }: any) => {
    const table = await settle(canvasElement);
    within(table.shadowRoot as unknown as HTMLElement).getByRole("button", {
      name: "Next",
    });
  },
};
export const InDocument = {
  play: async ({ canvasElement }: any) => {
    const table = await settle(canvasElement);
    const button = within(table.shadowRoot as unknown as HTMLElement).getByRole(
      "button",
      { name: "Host" },
    );
    await expect(button).toBeInTheDocument();
    await expect(button).toBeVisible();
  },
};
export const Focus = {
  play: async ({ canvasElement }: any) => {
    const table = await settle(canvasElement);
    const button = within(table.shadowRoot as unknown as HTMLElement).getByRole(
      "button",
      { name: "Host" },
    );
    button.focus();
    await expect(button).toHaveFocus();
  },
};
export const Tab = {
  play: async ({ canvasElement }: any) => {
    const table = await settle(canvasElement);
    await userEvent.tab();
    await userEvent.tab();
    const at = table.shadowRoot!.activeElement?.localName;
    if (at !== "input") throw new Error(`two tabs reached ${at}`);
  },
};
export const Type = {
  play: async ({ canvasElement }: any) => {
    const table = await settle(canvasElement);
    const input = within(
      table.shadowRoot as unknown as HTMLElement,
    ).getByLabelText("Search") as HTMLInputElement;
    await userEvent.type(input, "web{ArrowLeft}x");
    await expect(input).toHaveValue("wexb");
  },
};

/* A deep `within`: each query asked of every root under the element. */
const roots = (node: ParentNode): HTMLElement[] => [
  node as HTMLElement,
  ...[...node.querySelectorAll("*")].flatMap((e) =>
    e.shadowRoot ? roots(e.shadowRoot) : [],
  ),
];
const deepAll = (canvasElement: HTMLElement, role: string, options: object) =>
  roots(canvasElement).flatMap((root) =>
    [...root.children].length ? within(root).queryAllByRole(role, options) : [],
  );
export const Deep = {
  play: async ({ canvasElement }: any) => {
    await settle(canvasElement);
    const [next, ...rest] = deepAll(canvasElement, "button", { name: "Next" });
    await userEvent.click(next!);
    if (rest.length > 0) throw new Error("found twice");
    await expect(next).toBeVisible();
  },
};
