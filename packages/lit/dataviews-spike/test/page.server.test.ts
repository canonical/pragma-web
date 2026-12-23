import { describe, expect, it } from "vitest";
import { renderPage } from "../src/server/main.js";

const draw = async (address: string): Promise<string> =>
  (await renderPage(new URL(address, "http://localhost"))) ?? "";
const bare = (page: string): string => page.replaceAll(/<!--.*?-->/g, "");

describe("the server's page", () => {
  it("draws the query of the address, whole rows inside a native table", async () => {
    const page = bare(await draw("/?priority=critical&size=25&sort=id__asc"));
    const table = page.match(/<table[\s\S]*<\/table>/)?.[0] ?? "";
    expect(table.match(/<tr/g)).toHaveLength(26);
    expect(page).toMatch(/aria-sort="ascending"/);
  });

  it("checks only the options applied", async () => {
    const page = bare(await draw("/?priority=critical"));
    const checked = page.match(/<input[^>]*checked[^>]*>/g) ?? [];
    expect(checked).toHaveLength(1);
    expect(checked[0]).toContain('value="critical"');
  });

  it("carries other parameters through its forms and links", async () => {
    const page = bare(await draw("/?theme=dark&sort=id__asc"));
    expect(page).toContain('type="hidden" name="theme" value="dark"');
    expect(page).toMatch(/href="\/\?[^"]*theme=dark[^"]*"/);
  });

  it("hands over the rows it drew, once", async () => {
    const page = await draw("/?size=25");
    const state = page.match(/id="dataviews-state">(.*?)<\/script>/)?.[1] ?? "";
    expect(JSON.parse(state).loaded.page.rows).toHaveLength(25);
  });

  it("escapes what a reader puts in the address", async () => {
    expect(await draw('/?x="><script>alert(1)</script>')).not.toContain(
      "<script>alert",
    );
  });
});
