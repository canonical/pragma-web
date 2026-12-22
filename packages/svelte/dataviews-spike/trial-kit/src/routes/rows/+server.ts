import { json } from "@sveltejs/kit";
import readMachines from "../../../../src/trial/readMachines.js";

export const GET = async ({ url }: { url: URL }) => {
  if (url.search.includes("slow")) {
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return json(readMachines(url.search));
};
