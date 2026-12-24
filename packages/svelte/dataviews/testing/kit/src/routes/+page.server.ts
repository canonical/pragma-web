import { readMachines } from "../lib/machines.js";

/** How many times `load` has run since the server started. */
let runs = 0;

/** Answers the rows for the request's address. */
export const load = ({ url }: { url: URL }) => {
  runs += 1;
  return { machines: readMachines(url.search), runs };
};
