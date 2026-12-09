import {
  type MarkdownContent,
  type MarkdownElement,
  readMarkdown,
} from "@canonical/markdown-core";
import { defaultComponents, MarkdownTree } from "@canonical/markdown-react";
import { type ComponentProps, useMemo } from "react";

type OwnProps = {
  source: string;
  heading: string;
  scope: string;
  compact?: boolean;
};
type Props = OwnProps & Omit<ComponentProps<"section">, keyof OwnProps>;
type Row = { heading: MarkdownElement; content: MarkdownContent[] };

function headingDepth(node: MarkdownContent): number {
  return node.type === "element" && /^h[1-6]$/.test(node.tagName)
    ? Number(node.tagName.slice(1))
    : Infinity;
}

function groupBlocks(nodes: MarkdownContent[], boldHeadings = false) {
  const depth = Math.min(...nodes.map(headingDepth));
  const introduction: MarkdownContent[] = [];
  const rows: Row[] = [];
  let content = introduction;
  for (const node of nodes) {
    const bold =
      boldHeadings &&
      node.type === "element" &&
      node.tagName === "p" &&
      node.children.length === 1 &&
      node.children[0]?.type === "element" &&
      node.children[0].tagName === "strong"
        ? node.children[0]
        : undefined;
    if (
      node.type === "element" &&
      ((depth !== Infinity && headingDepth(node) === depth) || bold)
    ) {
      content = [];
      rows.push({ heading: bold ?? node, content });
    } else {
      content.push(node);
    }
  }
  return { introduction, rows };
}

function ProseTree({
  nodes,
  prefix,
}: {
  nodes: MarkdownContent[];
  prefix: string;
}) {
  return (
    <MarkdownTree
      tree={{ type: "root", children: nodes }}
      idPrefix={prefix}
      components={{
        ...defaultComponents,
        h1: "h4",
        h2: "h4",
        h3: "h4",
        h4: "h5",
        h5: "h6",
        h6: "h6",
      }}
    />
  );
}

export default function ComponentProse({
  source,
  heading,
  scope,
  compact = false,
  className,
  ...props
}: Props) {
  const prefix = `${scope}-`;
  const { tree, errors } = useMemo(
    () => readMarkdown(source, { idPrefix: prefix }),
    [source, prefix],
  );
  const { introduction, rows } = groupBlocks(tree.children);
  return (
    <section
      {...props}
      className={["reference-prose", className].filter(Boolean).join(" ")}
      aria-labelledby={scope}
      data-layout={compact ? "compact" : "default"}
    >
      <header className="reference-section">
        <h2 id={scope}>{heading}</h2>
        <div className="reference-reading">
          {errors.length > 0 && (
            <p role="alert">Some documentation could not be formatted.</p>
          )}
          <ProseTree nodes={introduction} prefix={prefix} />
        </div>
      </header>
      {rows.map((row, index) => {
        const subgroups = compact ? groupBlocks(row.content, true) : undefined;
        const id =
          typeof row.heading.properties.id === "string"
            ? row.heading.properties.id
            : `${scope}-group-${index}`;
        return (
          <section
            className="reference-prose-row"
            aria-labelledby={id}
            key={id}
          >
            <h3 id={id}>
              <ProseTree nodes={row.heading.children} prefix={prefix} />
            </h3>
            <div className="reference-prose-content">
              <div className="reference-reading">
                <ProseTree
                  nodes={subgroups?.introduction ?? row.content}
                  prefix={prefix}
                />
              </div>
              {subgroups?.rows.map((subgroup, subindex) => {
                const subid =
                  typeof subgroup.heading.properties.id === "string"
                    ? subgroup.heading.properties.id
                    : `${id}-part-${subindex}`;
                return (
                  <section
                    className="reference-prose-subrow"
                    aria-labelledby={subid}
                    key={subid}
                  >
                    <h4 id={subid}>
                      <ProseTree
                        nodes={subgroup.heading.children}
                        prefix={prefix}
                      />
                    </h4>
                    <div className="reference-reading">
                      <ProseTree nodes={subgroup.content} prefix={prefix} />
                    </div>
                  </section>
                );
              })}
            </div>
          </section>
        );
      })}
    </section>
  );
}
