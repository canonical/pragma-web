import type { Machine } from "../examples/index.js";

/**
 * One machine record of the given identity and name, in one region and owner.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function buildMachine(
  id: string,
  name: string,
  status: Machine["status"] = "running",
  cores = 4,
): Machine {
  return {
    id,
    name,
    status,
    cores,
    region: "eu-west-1",
    owner: "ex:ana",
    note: "",
  };
}
