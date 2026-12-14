import { findDisallowedTags } from "../check-jsx/find-disallowed-tags";
import { BOTH_SURFACES, CHECKOUT_ONLY, createFlag, type ExtensionCheck } from "./extension-check";
import { getSurfaceTags, type ExtensionTarget, type ExtensionTargetSurface } from "./extension-targets";

const SURFACE_LABELS: Record<ExtensionTargetSurface, string> = { checkout: "checkout", "customer-account": "customer account" };
const ANNOUNCEMENT_TARGET = "purchase.thank-you.announcement.render";

function describeAllowed(target: ExtensionTarget): string {
  const surfaceTags = getSurfaceTags(target.surface);
  const excluded = surfaceTags.filter((tag) => !target.tags.includes(tag));
  if (excluded.length === 0) return `Every ${SURFACE_LABELS[target.surface]} component is allowed here.`;
  if (target.tags.length <= 5) return `Use only: ${target.tags.join(", ")}.`;
  return `Every ${SURFACE_LABELS[target.surface]} component is allowed here except ${excluded.join(", ")}.`;
}

/** s-announcement has its own, clearer rule on checkout targets, and an address target has one for all tags. */
export const checkAnnouncementTarget: ExtensionCheck = {
  ruleId: "EXT-TGT-01",
  surfaces: CHECKOUT_ONLY,
  needsTarget: true,
  run: ({ tags }, target) => {
    if (target.name === ANNOUNCEMENT_TARGET || target.tags.length === 0) return [];
    return tags
      .filter((tag) => tag.name === "s-announcement")
      .map((tag) => createFlag("EXT-TGT-01", tag.offset, "<s-announcement>", "s-announcement is only allowed on purchase.thank-you.announcement.render.", "Move the announcement to that target, or use s-banner."));
  },
};

export const checkAddressTarget: ExtensionCheck = {
  ruleId: "EXT-TGT-02",
  surfaces: CHECKOUT_ONLY,
  needsTarget: true,
  run: ({ tags }, target) => {
    if (target.kind !== "runnable") return [];
    return tags
      .filter((tag) => tag.name.startsWith("s-"))
      .map((tag) => createFlag("EXT-TGT-02", tag.offset, `<${tag.name}>`, "An address autocomplete target returns suggestion data and renders no component.", "Return the suggestion object and delete the tag."));
  },
};

export const checkAllowedTags: ExtensionCheck = {
  ruleId: "EXT-TGT-15",
  surfaces: BOTH_SURFACES,
  needsTarget: true,
  run: ({ tags }, target) => {
    if (target.tags.length === 0) return [];
    const surfaceTags = getSurfaceTags(target.surface);
    const isAnnouncementOnCheckout = (tagName: string) => tagName === "s-announcement" && target.surface === "checkout";
    return findDisallowedTags(tags, (tagName) => target.tags.includes(tagName) || isAnnouncementOnCheckout(tagName)).map((tag) =>
      surfaceTags.includes(tag.name)
        ? createFlag("EXT-TGT-15", tag.offset, `<${tag.name}>`, `${tag.name} is not allowed on ${target.name}.`, describeAllowed(target))
        : createFlag(
            "EXT-TGT-15",
            tag.offset,
            `<${tag.name}>`,
            `${tag.name} is not a ${SURFACE_LABELS[target.surface]} component.`,
            "Check the spelling, and run the Shopify Dev MCP's validate for this target.",
          ),
    );
  },
};
