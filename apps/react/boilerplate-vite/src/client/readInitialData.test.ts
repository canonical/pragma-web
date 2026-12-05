import { INITIAL_DATA_KEY } from "@canonical/react-ssr/renderer/constants";
import { afterEach, describe, expect, it, vi } from "vitest";
import readInitialData from "./readInitialData.js";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("readInitialData", () => {
  it("returns what the server embedded", () => {
    const embedded = { locale: "fr", graphqlUrl: "/graphql" };
    const page = { [INITIAL_DATA_KEY]: embedded } as unknown as Window;

    expect(readInitialData(page)).toBe(embedded);
  });

  it("builds it from the page without a server render", () => {
    vi.stubEnv("VITE_GRAPHQL_URL", "https://api.example.test/graphql");
    const page = {
      document: { cookie: "theme=dark; locale=ar" },
      navigator: { languages: ["fr-FR", "fr"], language: "fr-FR" },
    } as unknown as Window;

    expect(readInitialData(page)).toEqual({
      locale: "ar",
      graphqlUrl: "https://api.example.test/graphql",
    });
  });

  it("negotiates from the browser's languages without a locale cookie", () => {
    const page = {
      document: { cookie: "" },
      navigator: { languages: ["fr-FR", "fr"], language: "fr-FR" },
    } as unknown as Window;

    expect(readInitialData(page).locale).toBe("fr");
  });
});
