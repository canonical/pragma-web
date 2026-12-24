import type { Page } from "playwright/test";

/**
 * Read the names of the rows the table shows, in order.
 *
 * @param page - The application's page.
 * @returns Each row header's text.
 */
export default function readRows(page: Page): Promise<readonly string[]> {
  return page.locator("tbody th[scope=row]").allTextContents();
}
