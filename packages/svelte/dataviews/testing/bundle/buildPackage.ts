import { execFileSync } from "node:child_process";
import path from "node:path";

/**
 * Build the package as it is published, once before the tests run: the test
 * of what a consumer loads reads the built entries, and a build left over
 * from other sources would make it lie.
 *
 * @note Impure: runs the package's own build, which writes `dist`.
 */
export default function buildPackage(): void {
  execFileSync(
    path.resolve("node_modules", ".bin", "svelte-package"),
    ["-o", "dist", "-i", "src/lib", "--tsconfig", "./tsconfig.build.json"],
    { stdio: "pipe" },
  );
}
