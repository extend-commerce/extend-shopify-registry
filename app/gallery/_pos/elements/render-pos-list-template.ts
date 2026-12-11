import type { PosListRow, PosListTemplateNode, PosListTemplateProp, PosListTemplateSegment } from "./pos-list-types";

/** Reads `item.title` style paths from a row. A path that leads nowhere gives undefined. */
export function readRowValue(row: PosListRow, path: string): unknown {
  let current: unknown = row;
  for (const key of path.split(".")) {
    if (typeof current !== "object" || current === null) return undefined;
    current = Reflect.get(current, key);
  }
  return current;
}

function readSegmentText(segment: PosListTemplateSegment, row: PosListRow): string {
  if (typeof segment === "string") return segment;
  const value = readRowValue(row, segment.path);
  return value === undefined || value === null ? "" : String(value);
}

function joinSegments(segments: readonly PosListTemplateSegment[], row: PosListRow): string {
  return segments.map((segment) => readSegmentText(segment, row)).join("");
}

function applyProp(element: Element, name: string, prop: PosListTemplateProp, row: PosListRow): void {
  if (prop.kind === "field") {
    // A bound field keeps its type, so an array or number reaches the element as one.
    Reflect.set(element, name, readRowValue(row, prop.path));
    return;
  }
  const text = prop.kind === "segments" ? joinSegments(prop.segments, row) : prop.value;
  element.setAttribute(name, text === true ? "" : String(text));
}

function renderNode(node: PosListTemplateNode, row: PosListRow): Node[] {
  if (node.kind === "text") return [document.createTextNode(joinSegments(node.segments, row))];
  if (node.kind === "if") return readRowValue(row, node.path) ? renderTemplateNodes(node.children, row) : [];
  const element = document.createElement(node.tag);
  for (const [name, prop] of Object.entries(node.props ?? {})) applyProp(element, name, prop, row);
  element.append(...renderTemplateNodes(node.children ?? [], row));
  return [element];
}

/** Draws the nodes of one `posListTemplate` item for one row, as Shopify's host does for every visible row. */
export function renderTemplateNodes(nodes: readonly PosListTemplateNode[], row: PosListRow): Node[] {
  return nodes.flatMap((node) => renderNode(node, row));
}
