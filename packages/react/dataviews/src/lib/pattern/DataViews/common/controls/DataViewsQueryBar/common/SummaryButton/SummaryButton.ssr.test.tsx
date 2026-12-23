import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DataViews from "../../../../../Provider.js";
import SummaryButton from "./SummaryButton.js";

describe("SummaryButton SSR", () => {
  it("sends a native invoker of the sheet, named with its count", () => {
    const { provider } = createMachineProvider();
    const html = renderToString(
      <DataViews provider={provider}>
        <SummaryButton applied={1} sheetId="sheet" onShow={() => {}} />
      </DataViews>,
    );
    expect(html).toContain('commandfor="sheet"');
    expect(html).toContain('command="show-modal"');
    expect(html).toContain('type="button"');
    expect(html).toMatch(/Filters(<!-- -->)?, (<!-- -->)?1 applied/);
  });
});
