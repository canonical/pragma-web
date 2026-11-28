import { type ReactElement, use, useLayoutEffect } from "react";
import { useIsHydrated } from "../../../../../../../../../hooks/index.js";
import { readPendingFirstPage } from "../../utils/index.js";
import type { FirstPageGateProps } from "./types.js";

/**
 * Holds the table until its first page is in, on the server and while
 * hydrating, and never once scripts run: a later request keeps the rows
 * drawn and says it is busy. Says when it first draws the table.
 *
 * @implements ds:apps.subcomponent.data_table-first_page_gate
 *
 * @note Impure: suspends on the provider's pending first page.
 */
export default function FirstPageGate({
  provider,
  onOpen,
  children,
}: FirstPageGateProps): ReactElement {
  const hydrated = useIsHydrated();
  const pending = hydrated ? null : readPendingFirstPage(provider);
  if (pending !== null) {
    use(pending);
  }
  useLayoutEffect(() => {
    onOpen();
  }, [onOpen]);
  return children;
}
