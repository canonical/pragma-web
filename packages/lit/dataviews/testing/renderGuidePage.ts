import type { AnyDataViewsProvider } from "@canonical/dataviews-core";
import { html, type TemplateResult } from "lit";
import "../src/docs/guides/BuildARenderer/common/PlainList.js";
import "../src/docs/guides/BuildARenderer/common/RecordList.js";

/** The page of the renderer guide: the provider its lists read. */
export type GuideSetup = {
  /** A provider over the machines, which the lists name by `name`. */
  readonly provider: AnyDataViewsProvider;
};

const nameRecord = ({ name }: { readonly name: string }): string => name;

/**
 * Draw the renderer guide's standalone lists, as a server and a browser both
 * draw them: the plain one, and the one with a checkbox per record and a
 * sort, over one provider.
 *
 * @param setup - The provider.
 * @returns The page.
 */
export default function renderGuidePage({
  provider,
}: GuideSetup): TemplateResult {
  return html`<docs-plain-list
      label="Machine names"
      .provider=${provider}
      .nameRecord=${nameRecord}
    ></docs-plain-list
    ><docs-record-list
      label="Machines"
      selectable
      .provider=${provider}
      .nameRecord=${nameRecord}
      .sortBy=${{ field: "name", label: "Sort by host" }}
    ></docs-record-list>`;
}
