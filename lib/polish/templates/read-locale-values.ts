type LocaleTree = { [key: string]: string | LocaleTree };

function isLocaleTree(value: unknown): value is LocaleTree {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.values(value).every((entry) => typeof entry === "string" || isLocaleTree(entry));
}

function collectValues(tree: LocaleTree): string[] {
  return Object.values(tree).flatMap((entry) => (typeof entry === "string" ? [entry] : collectValues(entry)));
}

/** Every string in a locale file, plural forms included, in file order. Throws when the file holds anything but strings and objects. */
export function readLocaleValues(localeFileContent: string): string[] {
  const parsed: unknown = JSON.parse(localeFileContent);
  if (!isLocaleTree(parsed)) throw new Error("A locale file holds only strings and objects of strings");
  return collectValues(parsed);
}
