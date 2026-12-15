/**
 * The arguments `build.ts` hands to `bun`: `run build:client`, preceded by
 * `--mode` with the environment's mode, else `production`, unless the caller's
 * arguments already name a mode in any form Vite's CLI accepts.
 */
export default function buildClientArgs(
  args: readonly string[],
  environmentMode: string | undefined,
): string[] {
  const namesMode = args.some(
    (arg) =>
      arg === "--mode" ||
      arg === "-m" ||
      arg.startsWith("--mode=") ||
      arg.startsWith("-m="),
  );
  return [
    "run",
    "build:client",
    ...(namesMode ? [] : ["--mode", environmentMode || "production"]),
    ...args,
  ];
}
