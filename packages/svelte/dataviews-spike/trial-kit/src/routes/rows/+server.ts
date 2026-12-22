import { json } from "@sveltejs/kit";
import readLastPage from "../../lib/readLastPage.js";

export const GET = async ({ url }: { url: URL }) => {
  if (url.search.includes("slow")) {
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return json(readLastPage(url.search));
};
