import {
  type ReactElement,
  Suspense,
  useCallback,
  useEffect,
  useState,
} from "react";
import { FirstPageGate } from "./common/index.js";
import type { FirstPageBoundaryProps } from "./types.js";

/**
 * The Suspense boundary a streamed first page arrives through: the table
 * over the pending page first, then the table with its rows.
 *
 * @implements ds:apps.subcomponent.data_table-first_page_boundary
 *
 * @note Impure: observes the provider while mounted.
 */
export default function FirstPageBoundary({
  provider,
  children,
}: FirstPageBoundaryProps): ReactElement {
  useEffect(() => provider.observe(), [provider]);
  const [isOpen, setIsOpen] = useState(false);
  const openGate = useCallback(() => {
    setIsOpen(true);
  }, []);
  const live = (
    <Suspense fallback={children}>
      <FirstPageGate provider={provider} onOpen={openGate}>
        {children}
      </FirstPageGate>
    </Suspense>
  );
  const [held] = useState(live);
  return isOpen ? live : held;
}
