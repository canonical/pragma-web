import readLastPage from "../../lib/readLastPage.js";

/** Reads an address without a query as the page's own initial state does. */
export const load = ({ url }: { url: URL }) => ({
  machines: readLastPage(url.search || "?name__contains=node-1"),
  runs: 0,
});
