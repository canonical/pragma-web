import type React from "react";
import { useCallback, useEffect, useRef } from "react";
import Context from "./Context.js";
import "./styles.css";
import type {
  ContextOptions,
  ManagedContextOptions,
  ProviderOptions,
} from "./types.js";

const componentCssClassName = "ds file-tree";
export const dataPathHash = "data-path-hash";

const Provider = ({
  className,
  children,
  header,
  selectedFile,
  onSelectFile,
  searchQuery,
  onSearch,
  expandable,
  ...props
}: ProviderOptions): React.ReactElement => {
  const fileTreeRef = useRef<HTMLUListElement>(null);

  const handleFocusNextNode: ManagedContextOptions["focusNextNode"] =
    useCallback((direction) => {
      if (!fileTreeRef.current) return;
      const currentNode = fileTreeRef.current.querySelector<HTMLElement>(
        `[${dataPathHash}]:focus`,
      );
      const currentNodeHash = currentNode?.getAttribute(dataPathHash);
      if (!currentNodeHash) return;

      const nextNode =
        direction === "up"
          ? fileTreeRef.current.querySelector<HTMLElement>(
              `[${dataPathHash}]:has(+ [${dataPathHash}="${currentNodeHash}"])`,
            )
          : fileTreeRef.current.querySelector<HTMLElement>(
              `[${dataPathHash}="${currentNodeHash}"] + [${dataPathHash}]`,
            );
      if (!nextNode || !currentNode) return;
      nextNode.focus();
      currentNode.setAttribute("tabindex", "-1");
      nextNode.setAttribute("tabindex", "0");
    }, []);

  const handleFocusEndNode: ManagedContextOptions["focusEndNode"] = useCallback(
    (end) => {
      if (!fileTreeRef.current) return;
      const endNode = fileTreeRef.current.querySelector<HTMLElement>(
        `[${dataPathHash}]:${end === "start" ? "first" : "last"}-of-type`,
      );
      const currentNode = fileTreeRef.current.querySelector<HTMLElement>(
        `[${dataPathHash}]:focus`,
      );
      if (!endNode || !currentNode) return;
      endNode.focus();
      currentNode.setAttribute("tabindex", "-1");
      endNode.setAttribute("tabindex", "0");
    },
    [],
  );

  const handleFocusNextSiblingCharacter: ManagedContextOptions["focusNextSiblingCharacter"] =
    useCallback((character) => {
      if (!fileTreeRef.current) return;
      const currentNode = fileTreeRef.current.querySelector<HTMLElement>(
        `[${dataPathHash}]:focus`,
      );
      if (!currentNode) return;
      const currentNodeHash = currentNode.getAttribute(dataPathHash);
      if (!currentNodeHash) return;

      const matchingNodes = Array.from(
        fileTreeRef.current.querySelectorAll<HTMLElement>(
          `[data-name^="${character}"]`,
        ),
      );
      const currentNodeIndex = matchingNodes.indexOf(currentNode);

      const nextNodeWithCharacter = matchingNodes.at(
        (currentNodeIndex + 1) % matchingNodes.length,
      );

      if (!nextNodeWithCharacter) return;
      nextNodeWithCharacter.focus();
      currentNode.setAttribute("tabindex", "-1");
      nextNodeWithCharacter.setAttribute("tabindex", "0");
    }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: on search query change, the first node may be filtered out
  useEffect(() => {
    if (!fileTreeRef.current) return;
    const nodes = Array.from(
      fileTreeRef.current.querySelectorAll<HTMLElement>(
        `[${dataPathHash}][tabindex='0']`,
      ),
    );
    for (const node of nodes) {
      node.setAttribute("tabindex", "-1");
    }
    const firstNode = fileTreeRef.current.querySelector<HTMLElement>(
      `[${dataPathHash}]:not([hidden])`,
    );
    firstNode?.setAttribute("tabindex", "0");
  }, [searchQuery, selectedFile]);

  return (
    <Context.Provider
      // Each all-or-none option group arrives whole from the props type;
      // destructuring it out of the native props only hides that pairing.
      value={
        {
          selectedFile,
          onSelectFile,
          searchQuery,
          onSearch,
          expandable: expandable ?? false,
          focusNextNode: handleFocusNextNode,
          focusEndNode: handleFocusEndNode,
          focusNextSiblingCharacter: handleFocusNextSiblingCharacter,
        } as ContextOptions
      }
    >
      <div
        className={[componentCssClassName, className].filter(Boolean).join(" ")}
        {...props}
      >
        {header}
        {/* biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: legacy code */}
        <ul ref={fileTreeRef} role="tree" className="ds spacing-control-group">
          {children}
        </ul>
      </div>
    </Context.Provider>
  );
};

export default Provider;
