import { z } from "zod";

const bannedWordSchema = z.object({
  term: z.string().min(1),
  kind: z.enum(["word", "emoji"]).default("word"),
  replacement: z.string().min(1),
  note: z.string().min(1).optional(),
});

const bannedWordsFileSchema = z.object({ words: z.array(bannedWordSchema).min(1) });

export type BannedWord = z.infer<typeof bannedWordSchema>;

export function parseBannedWords(json: string): BannedWord[] {
  return bannedWordsFileSchema.parse(JSON.parse(json)).words;
}

export function renderBannedWordsMarkdown(words: BannedWord[]): string {
  const lines = words.map((word) => {
    const note = word.note ? ` ${word.note}` : "";
    return `- ${word.term}: ${word.replacement}${note}`;
  });
  return [
    "## Banned words",
    "",
    "Never use these in interface copy. The check flags them, and each has a suggested fix.",
    "",
    ...lines,
    "",
  ].join("\n");
}
