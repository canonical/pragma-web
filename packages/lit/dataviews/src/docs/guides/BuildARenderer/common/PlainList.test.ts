import {
  buildMachine,
  createMachineProvider,
} from "@canonical/dataviews-core/testing";
import { html, render } from "lit";
import { describe, expect, it } from "vitest";
import { drawPage, settlePage } from "../../../../../testing/index.js";
import "./PlainList.js";

type Provider = ReturnType<typeof createMachineProvider>["provider"];

const nameRecord = ({ name }: { readonly name: string }): string => name;

const renderList = (provider: Provider | undefined) =>
  html`<docs-plain-list
    label="Machines"
    .provider=${provider}
    .nameRecord=${nameRecord}
  ></docs-plain-list>`;

const getList = (page: HTMLElement): HTMLElement => {
  const list = page.querySelector("docs-plain-list");
  if (list === null) throw new Error("expected the list");
  return list;
};

describe("docs-plain-list", () => {
  it("lists the provider's rows by name, under its label", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha"), buildMachine("m-2", "beta")],
    });

    const { shadowRoot } = getList(drawPage(renderList(provider)));

    expect(shadowRoot?.querySelector("ul")?.getAttribute("aria-label")).toBe(
      "Machines",
    );
    expect(
      [...(shadowRoot?.querySelectorAll("li") ?? [])].map(
        ({ textContent }) => textContent,
      ),
    ).toEqual(["alpha", "beta"]);
  });

  it("observes the provider while it is in the page, and again when it is put back", async () => {
    const { provider, source } = createMachineProvider();
    const page = drawPage(renderList(provider));
    // The first drawing is done, and has started nothing.
    expect(source.calls).toHaveLength(0);
    await settlePage(page);
    expect(source.calls).toHaveLength(1);

    const list = getList(page);
    list.remove();
    expect(source.readLatest().releases).toBe(1);

    page.append(list);
    expect(source.calls).toHaveLength(2);
    list.remove();
    expect(source.readLatest().releases).toBe(1);
  });

  it("starts nothing when it leaves the page before its first drawing has ended", async () => {
    const { provider, source } = createMachineProvider();
    const page = drawPage(renderList(provider));

    getList(page).remove();
    await settlePage(page);

    expect(source.calls).toHaveLength(0);
  });

  it("follows another provider, and leaves the first", async () => {
    const first = createMachineProvider();
    const second = createMachineProvider({
      rows: [buildMachine("m-3", "gamma")],
    });
    const page = drawPage(renderList(first.provider));
    await settlePage(page);

    render(renderList(second.provider), page);
    await settlePage(page);

    expect(first.source.readLatest().releases).toBe(1);
    expect(second.source.calls).toHaveLength(1);
    expect(getList(page).shadowRoot?.querySelector("li")?.textContent).toBe(
      "gamma",
    );
  });

  it("leaves a provider taken away, with its rows, and follows it once it is back", async () => {
    const { provider, source } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
    });
    const page = drawPage(renderList(provider));
    await settlePage(page);

    render(renderList(undefined), page);
    await settlePage(page);
    expect(source.readLatest().releases).toBe(1);
    expect(getList(page).shadowRoot?.querySelector("li")).toBeNull();

    render(renderList(provider), page);
    await settlePage(page);
    expect(source.calls).toHaveLength(2);
    expect(getList(page).shadowRoot?.querySelector("li")?.textContent).toBe(
      "alpha",
    );
  });
});
