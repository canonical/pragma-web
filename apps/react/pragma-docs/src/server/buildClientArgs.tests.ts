// @vitest-environment node

import { describe, expect, it } from "vitest";
import { buildClientArgs } from "./buildClientArgs.js";

describe("buildClientArgs", () => {
  it.each([
    ["no mode variable", undefined, "production"],
    ["an empty mode variable", "", "production"],
    ["a mode variable", "preview", "preview"],
  ])("defaults to the mode from %s", (_, environmentMode, mode) => {
    expect(buildClientArgs(["--outDir", "x"], environmentMode)).toEqual([
      "run",
      "build:client",
      "--mode",
      mode,
      "--outDir",
      "x",
    ]);
  });

  it.each([
    [["--mode", "server"]],
    [["--mode=server"]],
    [["-m", "server"]],
    [["-m=server"]],
  ])("passes an explicit %j through on its own", (args) => {
    for (const environmentMode of [undefined, "preview"]) {
      expect(buildClientArgs(args, environmentMode)).toEqual([
        "run",
        "build:client",
        ...args,
      ]);
    }
  });
});
