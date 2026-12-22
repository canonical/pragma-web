import { error } from "@sveltejs/kit";
import readMachines from "../../../../src/trial/readMachines.js";

let runs = 0;

export const load = async ({ url }: { url: URL }) => {
  runs += 1;
  const name = [...url.searchParams].join(" ");
  if (name.includes("boom")) error(503, "No machines today");
  if (name.includes("slow")) {
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return { machines: readMachines(url.search), runs };
};
