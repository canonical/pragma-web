import { afterEach, describe, expect, it, vi } from "vitest";
import loadServerPage from "./loadServerPage.js";

const drawInWorker = vi.hoisted(() => vi.fn());
vi.mock("./drawInWorker.js", () => ({ default: drawInWorker }));

const load = async (args: object, initialArgs: object = {}) => {
  const loader = loadServerPage({ href: "as built" }, "href", async () => ({
    default: "worker",
  }));
  const context = { args, initialArgs } as Parameters<typeof loader>[0];
  return ((await loader(context)) as { readonly page: unknown }).page as {
    readonly markup: string;
    readonly follow: (query: string) => Promise<string>;
  };
};

describe("loadServerPage", () => {
  afterEach(() => {
    window.history.replaceState(null, "", "/");
    drawInWorker.mockReset();
  });

  it("hands over the page drawn as Storybook was built, and draws where a link leads", async () => {
    drawInWorker.mockResolvedValue("drawn");
    const page = await load({ label: "Bar" }, { label: "Bar" });
    expect(page.markup).toBe("as built");
    expect(drawInWorker).not.toHaveBeenCalled();

    expect(await page.follow("q=web")).toBe("drawn");
    expect(drawInWorker).toHaveBeenCalledWith("worker", "href", {
      label: "Bar",
      query: "q=web",
    });
  });

  it("draws the address the preview's query names", async () => {
    drawInWorker.mockResolvedValue("drawn");
    window.history.replaceState(null, "", "/?query=status%3Dready%26q%3Dweb");
    expect((await load({})).markup).toBe("drawn");
    expect(drawInWorker).toHaveBeenCalledWith("worker", "href", {
      query: "status=ready&q=web",
    });
  });

  it("draws again for a changed control", async () => {
    drawInWorker.mockResolvedValue("drawn");
    expect((await load({ label: "Machines" })).markup).toBe("drawn");
    expect(drawInWorker).toHaveBeenCalledWith("worker", "href", {
      label: "Machines",
    });
  });
});
