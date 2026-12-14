import { findAttribute, readAttributeString, type JsxTag } from "./scan-jsx-tags";

export type IconProp = { tag: string; attribute: string };

export type UnknownIconHit = { offset: number; name: string };

/** An icon written as a plain string that is not in the known list. A name kept in a variable passes. */
export function findUnknownIconHits(tags: readonly JsxTag[], iconProps: readonly IconProp[], knownIcons: readonly string[]): UnknownIconHit[] {
  return tags.flatMap((tag) =>
    iconProps
      .filter((iconProp) => iconProp.tag === tag.name)
      .flatMap((iconProp) => {
        const name = readAttributeString(tag, iconProp.attribute);
        const attribute = findAttribute(tag, iconProp.attribute);
        if (name === null || attribute === undefined || knownIcons.includes(name)) return [];
        return [{ offset: attribute.offset, name }];
      }),
  );
}
