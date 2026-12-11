import { afterEach, describe, expect, it, vi } from "vitest";
import readGraphqlUrl from "./readGraphqlUrl.js";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("readGraphqlUrl", () => {
  it("reads VITE_GRAPHQL_URL", () => {
    vi.stubEnv("VITE_GRAPHQL_URL", "https://api.example.test/graphql");

    expect(readGraphqlUrl()).toBe("https://api.example.test/graphql");
  });

  it("treats an empty value as unset", () => {
    vi.stubEnv("VITE_GRAPHQL_URL", "");

    expect(readGraphqlUrl()).toBeUndefined();
  });
});
