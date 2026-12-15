/**
 * Whether a file matches an `accept` list: extensions such as `.pdf`, exact types such as `application/pdf`, and
 * type families such as `image/*`. An empty list accepts every file, as the types say.
 */
export function isFileAccepted(file: { readonly name: string; readonly type: string }, accept: string): boolean {
  const patterns = accept
    .split(",")
    .map((pattern) => pattern.trim().toLowerCase())
    .filter((pattern) => pattern !== "");
  if (patterns.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return patterns.some((pattern) => {
    if (pattern.startsWith(".")) return name.endsWith(pattern);
    if (pattern.endsWith("/*")) return type.startsWith(pattern.slice(0, -1));
    return type === pattern;
  });
}

/** The value the types describe: the first file's name behind a fake path, or the empty string when nothing is chosen. */
export function writeFakePath(files: readonly { readonly name: string }[]): string {
  return files.length === 0 ? "" : `C:\\fakepath\\${files[0].name}`;
}
