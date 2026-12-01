#!/usr/bin/env node
/**
 * motion-control check <casts.json> [--frames <frames.json>]
 *
 * Checks casts without a browser. The frames file is a list of frame names, or of objects with an id and perhaps
 * a code. Exits with 1 when something cannot be played, 2 when the command is not understood.
 *
 * @note Impure: it reads files, prints, and sets the exit code.
 */
import { readFileSync } from "node:fs";
import { checkCasts, formatReport, listFrameNames } from "./lib/index.js";

const [command, castsPath, ...rest] = process.argv.slice(2);
const flag = rest.indexOf("--frames");
const framesPath = flag >= 0 ? rest.at(flag + 1) : undefined;

if (command !== "check" || castsPath === undefined) {
  console.error(
    "usage: motion-control check <casts.json> [--frames <frames.json>]",
  );
  process.exitCode = 2;
} else {
  const casts: unknown = JSON.parse(readFileSync(castsPath, "utf8"));
  const names =
    framesPath === undefined
      ? undefined
      : listFrameNames(JSON.parse(readFileSync(framesPath, "utf8")));
  const result = checkCasts(casts, names);
  for (const line of formatReport(casts, result, names !== undefined)) {
    console.log(line);
  }
  process.exitCode = result.errors.length > 0 ? 1 : 0;
}
