import {
  type MarkdownContent,
  type MarkdownElement,
  readMarkdown,
} from "@canonical/markdown-core";
import { defaultComponents, MarkdownTree } from "@canonical/markdown-react";
import { type ComponentProps, useMemo } from "react";
import { ReferenceGroup, ReferenceSubrow } from "./ReferenceGroup.js";

type OwnProps = {
  source: string;
  heading: string;
  scope: string;
  compact?: boolean;
  /** The component's modifier families, to group their guideline rows. */
  families?: readonly Family[];
};
type Props = OwnProps & Omit<ComponentProps<"section">, keyof OwnProps>;
type Family = { name: string; modifiers: readonly string[] };
type Row = { heading: MarkdownElement; content: MarkdownContent[] };
type Group = {
  id: string;
  /** Absent on a continuation, which belongs to the group it names. */
  heading?: MarkdownElement;
  continuationOf?: string;
  introduction: MarkdownContent[];
  subrows: (Row & { id: string })[];
};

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

function textOf(node: MarkdownContent): string {
  if (node.type === "text") return node.value;
  return node.type === "element" ? node.children.map(textOf).join("") : "";
}

const same = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

const emptyText: MarkdownContent = { type: "text", value: "" };

/**
 * The graph's modifier families, by name. A bold label "<family> modifier
 * family" followed by rows named after that family's modifiers is a group of
 * its own, not a row of the group it sits in: its label is the group heading,
 * its own blocks (text, images, diagrams) the group's introduction, and the
 * modifier rows its rows. The group is cut out where it stands, so the
 * source order holds: rows after the family continue the parent group
 * without a heading of their own.
 */
function pullOutFamilies(group: Group, families: readonly Family[]): Group[] {
  const out: Group[] = [];
  let current: Group = { ...group, subrows: [] };
  let continued = 0;
  let first = true;
  const flush = () => {
    if (first || current.subrows.length > 0) out.push(current);
    first = false;
  };
  let index = 0;
  while (index < group.subrows.length) {
    const label = group.subrows[index];
    const family = label
      ? families.find((candidate) =>
          same(textOf(label.heading), `${candidate.name} modifier family`),
        )
      : undefined;
    let end = index + 1;
    while (
      family &&
      end < group.subrows.length &&
      family.modifiers.some((name) =>
        same(textOf(group.subrows[end]?.heading ?? emptyText), name),
      )
    ) {
      end += 1;
    }
    if (label && family && end > index + 1) {
      flush();
      out.push({
        id: label.id,
        heading: label.heading,
        introduction: label.content,
        subrows: group.subrows.slice(index + 1, end),
      });
      continued += 1;
      current = {
        id: `${group.id}-continued-${continued}`,
        continuationOf: group.id,
        introduction: [],
        subrows: [],
      };
      index = end;
    } else if (label) {
      current.subrows.push(label);
      index += 1;
    }
  }
  flush();
  return out;
}

export default function ComponentProse({
  source,
  heading,
  scope,
  compact = false,
  families = [],
  className,
  ...props
}: Props) {
  const prefix = `${scope}-`;
  const { tree, errors } = useMemo(
    () => readMarkdown(source, { idPrefix: prefix }),
    [source, prefix],
  );
  const { introduction, rows } = groupBlocks(tree.children);
  const groups = rows.flatMap((row, index) => {
    const id =
      typeof row.heading.properties.id === "string"
        ? row.heading.properties.id
        : `${scope}-group-${index}`;
    if (!compact) {
      return [
        { id, heading: row.heading, introduction: row.content, subrows: [] },
      ];
    }
    const { introduction, rows: subrows } = groupBlocks(row.content, true);
    return pullOutFamilies(
      {
        id,
        heading: row.heading,
        introduction,
        subrows: subrows.map((subrow, subindex) => ({
          ...subrow,
          id:
            typeof subrow.heading.properties.id === "string"
              ? subrow.heading.properties.id
              : `${id}-part-${subindex}`,
        })),
      },
      families,
    );
  });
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
      {groups.map((group) => (
        <ReferenceGroup
          id={group.id}
          key={group.id}
          labelledBy={group.continuationOf}
          heading={
            group.heading && (
              <ProseTree nodes={group.heading.children} prefix={prefix} />
            )
          }
        >
          {group.introduction.length > 0 && (
            <div className="reference-reading">
              <ProseTree nodes={group.introduction} prefix={prefix} />
            </div>
          )}
          {group.subrows.map((subrow) => (
            <ReferenceSubrow
              id={subrow.id}
              key={subrow.id}
              heading={
                <ProseTree nodes={subrow.heading.children} prefix={prefix} />
              }
            >
              <ProseTree nodes={subrow.content} prefix={prefix} />
            </ReferenceSubrow>
          ))}
        </ReferenceGroup>
      ))}
    </section>
  );
}
