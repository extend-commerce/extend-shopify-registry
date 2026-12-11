import { type PosCheck, type PosRawFlag } from "./pos-check";
import { readAttributeString } from "./scan-jsx-tags";

const TIME_TAGS = ["s-time-field", "s-time-picker"];
const VALUE_ATTRIBUTES = ["value", "defaultValue"];
// An empty string is valid: it means no time is selected.
const VALID_TIME = /^(?:(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d)?$/;

export const checkTimeValue: PosCheck = {
  ruleId: "POS-FRM-09",
  needsTarget: false,
  run: ({ tags }): PosRawFlag[] =>
    tags
      .filter((tag) => TIME_TAGS.includes(tag.name))
      .flatMap((tag) =>
        tag.attributes
          .filter((attribute) => VALUE_ATTRIBUTES.includes(attribute.name))
          .flatMap((attribute) => {
            const value = readAttributeString(tag, attribute.name);
            if (value === null || VALID_TIME.test(value)) return [];
            return [
              {
                ruleId: "POS-FRM-09",
                offset: attribute.offset,
                found: `${attribute.name}="${value}"`,
                message: `A ${tag.name} value is a 24-hour time written HH:mm:ss with leading zeros. POS resets any other value to empty.`,
                fixHint: 'Write the time as "09:05:00" or "14:30:00".',
              },
            ];
          }),
      ),
};
